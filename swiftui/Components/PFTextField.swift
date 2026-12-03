import SwiftUI
import UIKit

// MARK: - 輸入框（左側圖示、錯誤提示）
//
// 網頁（pages/login.html）：
//   <div class="field">
//     <label class="label">帳號</label>
//     <div class="input-wrap"><i class="ti ti-user input-icon"></i><input class="input"></div>
//     <div class="error" role="alert"><i class="ti ti-alert-circle"></i><span>請輸入帳號</span></div>
//   </div>
//
// 文字、圖示、錯誤訊息都由參數傳入。聚焦用呼叫端的 @FocusState（Focus 是呼叫端的欄位列舉）。
// 錯誤：error 不是 nil 時顯示錯誤列、框線變成 --danger。網頁的錯誤列沒有動畫（display: none → flex），這裡也直接出現。
// 讀屏：網頁錯誤列是 role="alert"（出現時會唸）；SwiftUI 由呼叫端在顯示錯誤時發出公告（見 LoginView）。

struct PFTextField<Focus: Hashable>: View {
    let label: LocalizedStringResource
    /// Tabler 圖示名稱（例如 "user"）
    let icon: String
    @Binding var text: String
    /// 錯誤訊息；nil 表示沒有錯誤
    let error: LocalizedStringResource?
    /// 網頁的 placeholder（登入頁沒有用）
    let placeholder: LocalizedStringResource?
    let focus: FocusState<Focus?>.Binding
    let focusValue: Focus
    /// 網頁的 enterkeyhint
    let submitLabel: SubmitLabel
    /// 網頁的 autocomplete
    let contentType: UITextContentType?
    let keyboardType: UIKeyboardType
    /// 網頁的 autocapitalize="off"、autocorrect="off"、spellcheck="false"
    let disablesAutoCorrection: Bool
    /// 按鍵盤的送出鍵（網頁：Enter）
    let submitAction: () -> Void

    @Environment(\.pfUnit) private var u

    init(
        _ label: LocalizedStringResource,
        icon: String,
        text: Binding<String>,
        error: LocalizedStringResource? = nil,
        placeholder: LocalizedStringResource? = nil,
        focus: FocusState<Focus?>.Binding,
        equals focusValue: Focus,
        submitLabel: SubmitLabel = .return,
        contentType: UITextContentType? = nil,
        keyboardType: UIKeyboardType = .default,
        disablesAutoCorrection: Bool = false,
        onSubmit: @escaping () -> Void = {}
    ) {
        self.label = label
        self.icon = icon
        self._text = text
        self.error = error
        self.placeholder = placeholder
        self.focus = focus
        self.focusValue = focusValue
        self.submitLabel = submitLabel
        self.contentType = contentType
        self.keyboardType = keyboardType
        self.disablesAutoCorrection = disablesAutoCorrection
        self.submitAction = onSubmit
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            PFFieldLabel(label)
            PFInputBox(isFocused: focus.wrappedValue == focusValue, hasError: error != nil) {
                PFInputIcon(icon)
                TextField(text: $text, prompt: placeholder.map { pfInputPlaceholder($0) }) {
                    Text(label)
                }
                .pfInputText()
                .textContentType(contentType)
                .keyboardType(keyboardType)
                .textInputAutocapitalization(disablesAutoCorrection ? TextInputAutocapitalization.never : .sentences)
                .autocorrectionDisabled(disablesAutoCorrection)
                .submitLabel(submitLabel)
                .onSubmit(submitAction)
                .focused(focus, equals: focusValue)
                .accessibilityHint(error.map { Text($0) } ?? Text(verbatim: ""))
            }
            if let error {
                PFFieldError(error)
            }
        }
    }
}

// MARK: - 輸入框共用的部分（PFSecureField 也用）

/// 欄位標籤。網頁：.label
struct PFFieldLabel: View {
    let text: LocalizedStringResource
    @Environment(\.pfUnit) private var u

    init(_ text: LocalizedStringResource) {
        self.text = text
    }

    var body: some View {
        // 網頁：font-size: max(16px, var(--fs-body))（--fs-body 本身已有 16px 下限）
        let size = u.fsBody
        Text(text)
            .font(.pfSans(size, weight: .bold)) // 網頁：font-weight: 700
            .foregroundStyle(Color.pfInk) // 網頁：繼承 body color: var(--ink)
            .pfLineBox(size * 1.25) // 網頁：line-height: 1.25
            .padding(.bottom, u(10)) // 網頁：margin-bottom: calc(10 * var(--u))
            // 讀屏由輸入框本身的 label 唸出（網頁 <label for>），這裡不重複
            .accessibilityHidden(true)
    }
}

/// 輸入框外框。網頁：.input-wrap
struct PFInputBox<Content: View>: View {
    let isFocused: Bool
    let hasError: Bool
    let content: Content

    @Environment(\.pfUnit) private var u

    init(isFocused: Bool, hasError: Bool, @ViewBuilder content: () -> Content) {
        self.isFocused = isFocused
        self.hasError = hasError
        self.content = content()
    }

    /// 網頁：border: 2px solid（px 不跟 --u 縮放）
    static var borderWidth: CGFloat { 2 }

    var body: some View {
        let radius = u(28) // 網頁：border-radius: calc(28 * var(--u))
        let ring = u(6) // 網頁：:focus-within box-shadow: 0 0 0 calc(6 * var(--u))
        // 網頁：.field.has-error .input-wrap 的優先順序比 :focus-within 高 → 錯誤時一律紅框、沒有光圈
        let borderColor: Color = hasError ? .pfDanger : (isFocused ? .pfForest : .pfLine)
        let showsRing = isFocused && !hasError

        HStack(spacing: 0) {
            content
        }
        // 網頁是 box-sizing: border-box，內容從框線內側開始算
        .padding(.horizontal, Self.borderWidth)
        .frame(maxWidth: .infinity)
        .frame(height: u(104, min: 48)) // 網頁：height: max(48px, calc(104 * var(--u)))（觸控目標至少 44px）
        .background(Color.pfBg, in: RoundedRectangle(cornerRadius: radius)) // 網頁：background: var(--bg)
        .overlay {
            RoundedRectangle(cornerRadius: radius)
                .strokeBorder(borderColor, lineWidth: Self.borderWidth) // 網頁：border: 2px solid var(--line)；聚焦 --forest；錯誤 --danger
        }
        .background {
            // 聚焦光圈：網頁 box-shadow: 0 0 0 calc(6 * var(--u)) rgba(31, 59, 51, 0.12)（畫在框外，不影響版面）
            RoundedRectangle(cornerRadius: radius + ring)
                .fill(Color.pfFocusRing)
                .padding(-ring)
                .opacity(showsRing ? 1 : 0)
        }
        // 網頁：transition: border-color 0.2s, box-shadow 0.2s
        .animation(PFMotion.fieldFocus, value: isFocused)
        .animation(PFMotion.fieldFocus, value: hasError)
    }
}

/// 輸入框左側圖示。網頁：.input-icon
struct PFInputIcon: View {
    let name: String
    @Environment(\.pfUnit) private var u

    init(_ name: String) {
        self.name = name
    }

    var body: some View {
        // 網頁：font-size: max(16px, calc(var(--fs-lead) * 1.125))
        PFIcon(name, size: max(16, u.fsLead * 1.125))
            .foregroundStyle(Color.pfBrassText) // 網頁：color: var(--brass-text)
            .padding(.leading, u(30)) // 網頁：margin-left: calc(30 * var(--u))
    }
}

/// 輸入框 placeholder 文字。網頁：.input::placeholder { color: var(--line-soft) }
func pfInputPlaceholder(_ text: LocalizedStringResource) -> Text {
    Text(text).foregroundStyle(Color.pfLineSoft)
}

/// 錯誤列。網頁：.error（.field.has-error .error 時顯示）
struct PFFieldError: View {
    let message: LocalizedStringResource
    @Environment(\.pfUnit) private var u

    init(_ message: LocalizedStringResource) {
        self.message = message
    }

    var body: some View {
        // 網頁：font-size: max(16px, var(--fs-small))；圖示繼承同樣的 font-size
        let size = u.fsSmall
        HStack(spacing: u(8)) { // 網頁：display: flex; align-items: center; gap: calc(8 * var(--u))
            PFIcon("alert-circle", size: size)
            Text(message)
                .font(.pfSans(size, weight: .bold)) // 網頁：font-weight: 700
        }
        .foregroundStyle(Color.pfDanger) // 網頁：color: var(--danger)
        .pfLineBox(max(u(30), size)) // 網頁：line-height: calc(30 * var(--u))；字比行高大時（窄螢幕，字級下限 16px）列高是字級（瀏覽器實測 390 寬：16）
        .padding(.top, u(10)) // 網頁：margin-top: calc(10 * var(--u))
        // 讀屏：錯誤已經接在輸入框的提示（accessibilityHint），出現時由呼叫端公告
        .accessibilityHidden(true)
    }
}

extension View {
    /// 輸入文字的樣式。網頁：.input
    func pfInputText() -> some View {
        modifier(PFInputTextModifier())
    }
}

private struct PFInputTextModifier: ViewModifier {
    @Environment(\.pfUnit) private var u

    func body(content: Content) -> some View {
        content
            .font(.pfSans(u.fsLead)) // 網頁：font-size: max(16px, var(--fs-lead))；字重繼承 body 500
            .foregroundStyle(Color.pfInk) // 網頁：color: var(--ink)
            .tint(Color.pfInk) // 游標：網頁沒有指定 caret-color（預設＝文字顏色）
            .padding(.horizontal, u(24)) // 網頁：padding: 0 calc(24 * var(--u))
            .frame(maxWidth: .infinity, maxHeight: .infinity) // 網頁：flex: 1; height: 100%
    }
}

// MARK: - Preview

private struct PFTextFieldPreview: View {
    @State private var empty = ""
    @State private var filled = "demo"
    @FocusState private var focus: Int?

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            PFTextField("帳號", icon: "user", text: $empty, focus: $focus, equals: 1)
            PFTextField("帳號", icon: "user", text: $filled, focus: $focus, equals: 2)
            PFTextField("帳號", icon: "user", text: $empty, error: "請輸入帳號", focus: $focus, equals: 3)
        }
        .padding(56)
        .frame(width: 840)
        .background(Color.pfCard)
    }
}

#Preview("一般、已輸入、錯誤") {
    PFTextFieldPreview()
}
