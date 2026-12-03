import SwiftUI
import UIKit

// MARK: - 密碼欄（含顯示／隱藏按鈕）
//
// 網頁（pages/login.html）：
//   <div class="input-wrap">
//     <i class="ti ti-lock input-icon"></i>
//     <input type="password">
//     <button class="eye-btn" aria-label="顯示密碼"><i class="ti ti-eye"></i></button>
//   </div>
//   按下按鈕：type 在 password ↔ text 切換，圖示 ti-eye ↔ ti-eye-off，aria-label「顯示密碼」↔「隱藏密碼」
//
// 外框、標籤、錯誤列和 PFTextField 共用（PFInputBox、PFFieldLabel、PFFieldError）。
// 讀屏文字（顯示／隱藏）也由參數傳入，不寫死。

struct PFSecureField<Focus: Hashable>: View {
    let label: LocalizedStringResource
    /// Tabler 圖示名稱（例如 "lock"）
    let icon: String
    @Binding var text: String
    /// 目前是否顯示密碼
    @Binding var isRevealed: Bool
    /// 按鈕的讀屏文字：密碼隱藏中（按下會顯示）
    let revealLabel: LocalizedStringResource
    /// 按鈕的讀屏文字：密碼顯示中（按下會隱藏）
    let concealLabel: LocalizedStringResource
    let error: LocalizedStringResource?
    let focus: FocusState<Focus?>.Binding
    let focusValue: Focus
    /// 網頁的 enterkeyhint
    let submitLabel: SubmitLabel
    /// 網頁的 autocomplete="current-password" → .password
    let contentType: UITextContentType?
    /// 按鍵盤的送出鍵（網頁：Enter）
    let submitAction: () -> Void

    @Environment(\.pfUnit) private var u

    init(
        _ label: LocalizedStringResource,
        icon: String,
        text: Binding<String>,
        isRevealed: Binding<Bool>,
        revealLabel: LocalizedStringResource,
        concealLabel: LocalizedStringResource,
        error: LocalizedStringResource? = nil,
        focus: FocusState<Focus?>.Binding,
        equals focusValue: Focus,
        submitLabel: SubmitLabel = .return,
        contentType: UITextContentType? = .password,
        onSubmit: @escaping () -> Void = {}
    ) {
        self.label = label
        self.icon = icon
        self._text = text
        self._isRevealed = isRevealed
        self.revealLabel = revealLabel
        self.concealLabel = concealLabel
        self.error = error
        self.focus = focus
        self.focusValue = focusValue
        self.submitLabel = submitLabel
        self.contentType = contentType
        self.submitAction = onSubmit
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            PFFieldLabel(label)
            PFInputBox(isFocused: focus.wrappedValue == focusValue, hasError: error != nil) {
                PFInputIcon(icon)
                input
                eyeButton
            }
            if let error {
                PFFieldError(error)
            }
        }
    }

    // 顯示中用 TextField、隱藏中用 SecureField（兩者綁同一個文字）
    @ViewBuilder
    private var input: some View {
        Group {
            if isRevealed {
                TextField(text: $text) { Text(label) }
            } else {
                SecureField(text: $text) { Text(label) }
            }
        }
        .pfInputText()
        .textContentType(contentType)
        // 網頁 type="password" 本來就不會自動大寫、自動修正；切成顯示（type="text"）時也維持
        .textInputAutocapitalization(.never)
        .autocorrectionDisabled()
        .submitLabel(submitLabel)
        .onSubmit(submitAction)
        .focused(focus, equals: focusValue)
        .accessibilityHint(error.map { Text($0) } ?? Text(verbatim: ""))
    }

    private var eyeButton: some View {
        Button {
            // TextField、SecureField 互換時會失去焦點；原本在輸入就把焦點放回來（網頁按這個按鈕時輸入框也不會失去焦點）
            let wasFocused = focus.wrappedValue == focusValue
            isRevealed.toggle()
            if wasFocused {
                // 等新的輸入框出現後（下一輪）再設定焦點
                Task { @MainActor in
                    focus.wrappedValue = focusValue
                }
            }
        } label: {
            // 網頁：font-size: max(18px, calc(var(--fs-lead) * 1.125))
            PFIcon(isRevealed ? "eye-off" : "eye", size: max(18, u.fsLead * 1.125))
        }
        .buttonStyle(PFEyeButtonStyle())
        .accessibilityLabel(Text(isRevealed ? concealLabel : revealLabel))
        .padding(.trailing, u(8)) // 網頁：margin-right: calc(8 * var(--u))
    }
}

/// 顯示／隱藏密碼按鈕。網頁：.eye-btn
private struct PFEyeButtonStyle: ButtonStyle {
    @Environment(\.pfUnit) private var u

    func makeBody(configuration: Configuration) -> some View {
        let size = u(88, min: 44) // 網頁：width/height: max(44px, calc(88 * var(--u)))
        configuration.label
            .foregroundStyle(Color.pfMuted) // 網頁：color: var(--muted)
            .frame(width: size, height: size) // 網頁：display: grid; place-items: center
            .background(
                // 網頁：.eye-btn:active { background: var(--card-deep) }（沒有轉場，按下立即變色）
                configuration.isPressed ? Color.pfCardDeep : Color.clear,
                in: RoundedRectangle(cornerRadius: u(22)) // 網頁：border-radius: calc(22 * var(--u))
            )
            .contentShape(Rectangle())
    }
}

// MARK: - Preview

private struct PFSecureFieldPreview: View {
    @State private var empty = ""
    @State private var password = "abc12345"
    @State private var hidden = false
    @State private var shown = true
    @FocusState private var focus: Int?

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            PFSecureField(
                "密碼", icon: "lock", text: $password, isRevealed: $hidden,
                revealLabel: "顯示密碼", concealLabel: "隱藏密碼",
                focus: $focus, equals: 1
            )
            PFSecureField(
                "密碼", icon: "lock", text: $password, isRevealed: $shown,
                revealLabel: "顯示密碼", concealLabel: "隱藏密碼",
                focus: $focus, equals: 2
            )
            PFSecureField(
                "密碼", icon: "lock", text: $empty, isRevealed: $hidden,
                revealLabel: "顯示密碼", concealLabel: "隱藏密碼",
                error: "請輸入密碼",
                focus: $focus, equals: 3
            )
        }
        .padding(56)
        .frame(width: 840)
        .background(Color.pfCard)
    }
}

#Preview("隱藏、顯示、錯誤") {
    PFSecureFieldPreview()
}
