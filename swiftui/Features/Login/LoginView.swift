import SwiftUI
import UIKit

// MARK: - 登入畫面
//
// 對應網頁 pages/login.html（專為 iPad 13 吋直式 1032 × 1376 設計，其他尺寸依 --u 等比縮放）
//
// 版面（網頁 .login）：Logo → 標題 → 表單卡片，水平、垂直置中
//   內容高度（瀏覽器在 1032 × 1376 實測）：Logo 120 → 間距 32 → 標題 96.8 → 間距 56 → 卡片 593 ＝ 約 898u
//   （網頁註解寫的「卡片 647、約 952」是舊的數字）
//   左右：padding calc(var(--pad) + var(--gutter))，--pad ＝ 96u；--gutter 讓橫式時內容維持 1032u 寬並置中
//         → 內容寬度永遠是 1032u − 96u × 2 ＝ 840u
//   上下：env(safe-area-inset-top/bottom)（ScrollView 預設就會避開安全區域）
//   放不下時（.login.is-tight）：改成靠上排列、上方多 24u、可以捲動，並捲到讓登入按鈕看得到
//   網頁沒有窄螢幕的 @media 規則（只有減少動態效果），iPhone 也是同一個版面依 --u 縮小，
//   加上各字級、高度的 max(16px…) 下限
//
// 鍵盤（網頁用 visualViewport 把版面高度縮成鍵盤上方的可見高度，內容重新置中）：
//   SwiftUI 的 ScrollView 會自動避開鍵盤；可見高度改變時捲到讓登入按鈕看得到

@MainActor
struct LoginView: View {
    @State private var model: LoginViewModel
    @FocusState private var focus: LoginViewModel.Field?

    @Environment(\.pfUnit) private var u

    /// 登入按鈕的捲動目標
    private enum ScrollTarget: Hashable {
        case submit
    }

    init(onLoginSuccess: @escaping @MainActor () -> Void) {
        _model = State(initialValue: LoginViewModel(onLoginSuccess: onLoginSuccess))
    }

    var body: some View {
        GeometryReader { proxy in
            ScrollViewReader { reader in
                ScrollView(.vertical) {
                    content
                        // 網頁 .login.is-tight 的 padding-top: calc(24 * var(--u))；
                        // 上下各留 24u：內容放得下時一樣置中（上下對稱），放不下時上方是 24u（同網頁）
                        .padding(.vertical, u(24))
                        // 放得下時垂直置中（網頁 justify-content: center）
                        .frame(maxWidth: .infinity, minHeight: proxy.size.height)
                }
                .scrollIndicators(.hidden) // 網頁：scrollbar-width: none
                .scrollBounceBehavior(.basedOnSize) // 放得下時不能捲（網頁只有 is-tight 才 overflow-y: auto）
                // 鍵盤彈出、錯誤訊息讓內容變高時：捲到讓登入按鈕看得到（網頁 fitLayout）
                .onChange(of: proxy.size.height) { _, _ in
                    guard focus != nil else { return }
                    scrollToSubmit(reader)
                }
            }
        }
        // 底色延伸到螢幕邊緣（網頁 body background: var(--bg)，viewport-fit=cover）
        .background(Color.pfBg.ignoresSafeArea())
    }

    // MARK: 內容

    private var content: some View {
        VStack(spacing: 0) {
            logo
                .pfRise(delay: 0.05) // 網頁：<img class="logo rise" style="--d: 0.05">
            title
                .padding(.top, u(32)) // 網頁：.title margin: calc(32 * var(--u)) 0 0
                .pfRise(delay: 0.15) // 網頁：<h1 class="title rise" style="--d: 0.15">
            card
                .padding(.top, u(56)) // 網頁：.card margin-top: calc(56 * var(--u))
                .pfRise(delay: 0.25) // 網頁：<form class="card rise" style="--d: 0.25">
        }
        .frame(width: u(1032 - 96 * 2)) // 網頁：--pad 96u ＋ --gutter（見檔案開頭說明）
    }

    /// Logo：瓷白圓角方框。網頁：.logo
    private var logo: some View {
        let radius = u(34) // 網頁：border-radius: calc(34 * var(--u))
        return Image("logo")
            .resizable()
            .scaledToFit() // 網頁：object-fit: contain
            .padding(u(18) + 2) // 網頁：padding: calc(18 * var(--u))（box-sizing: border-box，再加 2px 框線）
            .frame(width: u(120), height: u(120)) // 網頁：width/height: calc(120 * var(--u))
            .background(Color.pfCard, in: RoundedRectangle(cornerRadius: radius)) // 網頁：background: var(--card)
            .overlay {
                RoundedRectangle(cornerRadius: radius)
                    .strokeBorder(Color.pfLine, lineWidth: 2) // 網頁：border: 2px solid var(--line)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text("建豐健康科技")) // 網頁：alt="建豐健康科技"
            .accessibilityAddTraits(.isImage)
    }

    /// 標題。網頁：<h1 class="title serif">登入</h1>
    private var title: some View {
        // 網頁：font-size: max(16px, calc(var(--fs-display) + calc(16 * var(--u))))
        let size = max(16, u.fsDisplay + u(16))
        return Text("登入")
            .font(.pfSerif(size)) // 網頁：.serif、font-weight: 600
            .foregroundStyle(Color.pfInk) // 網頁：繼承 body color: var(--ink)
            .multilineTextAlignment(.center) // 網頁：text-align: center
            .pfLineBox(size * 1.1) // 網頁：line-height: 1.1
            .accessibilityAddTraits(.isHeader)
    }

    /// 表單卡片。網頁：.card
    private var card: some View {
        let radius = u(48) // 網頁：border-radius: calc(48 * var(--u))
        return VStack(alignment: .leading, spacing: 0) {
            PFTextField(
                "帳號",
                icon: "user",
                text: $model.account,
                error: model.accountError,
                focus: $focus,
                equals: .account,
                submitLabel: .next, // 網頁：enterkeyhint="next"
                contentType: .username, // 網頁：autocomplete="username"
                disablesAutoCorrection: true, // 網頁：autocapitalize="off" autocorrect="off" spellcheck="false"
                onSubmit: { apply(model.submitFromAccount()) }
            )

            PFSecureField(
                "密碼",
                icon: "lock",
                text: $model.password,
                isRevealed: $model.isPasswordVisible,
                revealLabel: "顯示密碼", // 網頁：aria-label="顯示密碼"
                concealLabel: "隱藏密碼", // 網頁：顯示中改成 aria-label="隱藏密碼"
                error: model.passwordError,
                focus: $focus,
                equals: .password,
                submitLabel: .go, // 網頁：enterkeyhint="go"
                contentType: .password, // 網頁：autocomplete="current-password"
                onSubmit: { apply(model.submit()) }
            )
            .padding(.top, u(24)) // 網頁：.field + .field { margin-top: calc(24 * var(--u)) }

            PFPrimaryButton("登入", loadingTitle: "登入中", isLoading: model.isSubmitting) {
                apply(model.submit())
            }
            .padding(.top, u(48)) // 網頁：.submit margin-top: calc(48 * var(--u))
            .id(ScrollTarget.submit)
        }
        .padding(u(56) + 2) // 網頁：padding: calc(56 * var(--u))（box-sizing: border-box，再加 2px 框線）
        .frame(maxWidth: .infinity) // 網頁：width: 100%
        .background(Color.pfCard, in: RoundedRectangle(cornerRadius: radius)) // 網頁：background: var(--card)
        .overlay {
            RoundedRectangle(cornerRadius: radius)
                .strokeBorder(Color.pfLine, lineWidth: 2) // 網頁：border: 2px solid var(--line)
        }
        // 重新輸入時錯誤立即消失（網頁：input 事件）
        .onChange(of: model.account) { _, _ in model.textChanged(in: .account) }
        .onChange(of: model.password) { _, _ in model.textChanged(in: .password) }
    }

    // MARK: 動作

    /// 依 ViewModel 的結果移動焦點；有錯誤時公告錯誤訊息
    private func apply(_ nextFocus: LoginViewModel.Field?) {
        guard let nextFocus else { return }
        focus = nextFocus
        // 網頁的錯誤列是 role="alert"，出現時讀屏會唸出來
        let messages = model.visibleErrors.map { String(localized: $0) }
        if !messages.isEmpty {
            UIAccessibility.post(notification: .announcement, argument: messages.joined(separator: "，"))
        }
    }

    /// 捲到讓登入按鈕看得到
    /// 網頁 fitLayout：等版面高度轉場（0.35s）結束後，捲到登入按鈕下緣 ＋ 24px 可見
    /// 這裡捲到按鈕下緣貼齊可見區域底部（少了 24px 的餘白）
    private func scrollToSubmit(_ reader: ScrollViewProxy) {
        withAnimation(PFMotion.layoutResize) {
            reader.scrollTo(ScrollTarget.submit, anchor: .bottom)
        }
    }
}

// MARK: - Preview

#Preview("登入（iPad 13 吋 1032 × 1376）") {
    LoginView(onLoginSuccess: {})
        .pfScaled()
}
