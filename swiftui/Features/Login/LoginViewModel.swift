import Foundation
import Observation

// MARK: - 登入頁的邏輯
//
// 對應網頁 pages/login.html 的 <script>：
//   - 送出時檢查兩個欄位：去掉前後空白後是空的 → 該欄顯示錯誤，焦點移到第一個空白欄位
//   - 重新輸入時，該欄的錯誤立即消失
//   - 帳號欄按 Enter：密碼還沒填就跳到密碼欄，否則直接送出；密碼欄按 Enter 直接送出
//   - 送出中按鈕停用、顯示「登入中」，不能重複送出
//   - 目前是假登入：任何非空白的帳密都能通過，等 CONFIG.fakeDelay（1000 毫秒）後前往 CONFIG.nextPage（home.html）
//
// 焦點（@FocusState）只能放在 View，所以需要移動焦點的方法會回傳「要聚焦的欄位」，由 LoginView 設定。

@MainActor
@Observable
final class LoginViewModel {
    /// 輸入欄位（焦點用）
    enum Field: Hashable {
        case account
        case password
    }

    /// 網頁的 CONFIG
    enum Config {
        /// 網頁：CONFIG.fakeDelay = 1000（假登入等待時間，毫秒）
        static let fakeDelay: Duration = .milliseconds(1000)
    }

    /// 錯誤訊息（網頁 .error 裡的文字）
    enum Message {
        static let accountRequired: LocalizedStringResource = "請輸入帳號"
        static let passwordRequired: LocalizedStringResource = "請輸入密碼"
    }

    // MARK: 狀態

    var account = ""
    var password = ""
    /// 是否顯示密碼（網頁：password.type === "text"）
    var isPasswordVisible = false
    /// 帳號欄的錯誤；nil 表示沒有錯誤（網頁：#fieldAccount.has-error）
    private(set) var accountError: LocalizedStringResource?
    /// 密碼欄的錯誤（網頁：#fieldPassword.has-error）
    private(set) var passwordError: LocalizedStringResource?
    /// 送出中（網頁：submitting）
    private(set) var isSubmitting = false

    /// 登入成功後要做的事（網頁：location.href = CONFIG.nextPage）
    private let onLoginSuccess: @MainActor () -> Void

    init(onLoginSuccess: @escaping @MainActor () -> Void) {
        self.onLoginSuccess = onLoginSuccess
    }

    /// 目前顯示中的錯誤訊息（讀屏公告用；網頁錯誤列是 role="alert"）
    var visibleErrors: [LocalizedStringResource] {
        [accountError, passwordError].compactMap { $0 }
    }

    // MARK: 輸入

    /// 重新輸入時錯誤立即消失（網頁：input 事件移除 has-error）
    func textChanged(in field: Field) {
        switch field {
        case .account: accountError = nil
        case .password: passwordError = nil
        }
    }

    /// 帳號欄按「下一步」（網頁：帳號欄 keydown Enter）
    /// - Returns: 要聚焦的欄位
    func submitFromAccount() -> Field? {
        // 網頁：if (!password.value) → 跳到密碼欄（這裡不去空白，跟網頁一樣）
        if password.isEmpty {
            return .password
        }
        return submit()
    }

    /// 送出（按登入按鈕、密碼欄按「前往」）
    /// - Returns: 有錯誤時，要聚焦的第一個空白欄位；開始送出或忽略時回傳 nil
    func submit() -> Field? {
        guard !isSubmitting else { return nil }

        // 網頁：!input.value.trim()
        let accountEmpty = account.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        let passwordEmpty = password.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
        accountError = accountEmpty ? Message.accountRequired : nil
        passwordError = passwordEmpty ? Message.passwordRequired : nil
        if accountEmpty { return .account }
        if passwordEmpty { return .password }

        isSubmitting = true
        Task {
            await login()
        }
        return nil
    }

    /// 還原成可以再送出的狀態（網頁：從上一頁返回時 pageshow 還原按鈕）
    /// 之後登出回到登入頁、或登入失敗時使用
    func reset() {
        isSubmitting = false
    }

    // MARK: 登入

    private func login() async {
        /* ---------------------------------------------------------
         * TODO：之後換成真正的登入 API。網頁目前的註解寫的是：
         *   POST /api/login
         *   Content-Type: application/json
         *   body: { "account": 去掉前後空白的帳號, "password": 密碼（原樣） }
         *   成功 → 儲存 token 後前往首頁；失敗 → 還原按鈕（reset()）並顯示錯誤訊息
         *   （失敗時的錯誤文字網頁還沒有定義）
         *
         * 目前為假登入（跟網頁一樣）：任何非空白的帳密都能通過，
         * 等待 Config.fakeDelay（1 秒）後呼叫 onLoginSuccess（網頁：前往 home.html）
         * --------------------------------------------------------- */
        try? await Task.sleep(for: Config.fakeDelay)
        onLoginSuccess()
    }
}
