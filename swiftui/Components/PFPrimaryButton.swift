import SwiftUI

// MARK: - 主按鈕（含載入中狀態）
//
// 網頁（pages/login.html）：<button class="submit">登入</button>
//   按下：transform: scale(0.98)，transition 0.2s var(--ease-out)
//   載入中：disabled、opacity 0.85，內容換成 <i class="ti ti-loader-2 spin"></i> 登入中
//   載入中不能重複點（網頁用 submitting 旗標＋disabled）
//
// 文字由參數傳入；載入中的文字沒給時沿用 title。

struct PFPrimaryButton: View {
    let title: LocalizedStringResource
    /// 載入中的文字（網頁：「登入中」）
    let loadingTitle: LocalizedStringResource?
    let isLoading: Bool
    let action: () -> Void

    @Environment(\.pfUnit) private var u

    init(
        _ title: LocalizedStringResource,
        loadingTitle: LocalizedStringResource? = nil,
        isLoading: Bool = false,
        action: @escaping () -> Void
    ) {
        self.title = title
        self.loadingTitle = loadingTitle
        self.isLoading = isLoading
        self.action = action
    }

    var body: some View {
        // 網頁：font-size: max(18px, calc(var(--fs-button) + calc(6 * var(--u))))
        let fontSize = max(18, u.fsButton + u(6))
        Button {
            guard !isLoading else { return } // 載入中不重複送出
            action()
        } label: {
            HStack(spacing: u(14)) { // 網頁：gap: calc(14 * var(--u))
                if isLoading {
                    // 網頁：ti-loader-2，大小繼承按鈕 font-size
                    PFIcon("loader-2", size: fontSize)
                        .pfSpin()
                }
                Text(isLoading ? (loadingTitle ?? title) : title)
                    .font(.pfSans(fontSize, weight: .bold)) // 網頁：font-weight: 700
            }
            .foregroundStyle(Color.pfOnForest) // 網頁：color: var(--on-forest)
            .frame(maxWidth: .infinity) // 網頁：width: 100%
            .frame(height: u(112, min: 48)) // 網頁：height: max(48px, calc(112 * var(--u)))
            .background(Color.pfForest, in: Capsule()) // 網頁：background: var(--forest); border-radius: calc(999 * var(--u))
            .contentShape(Capsule())
        }
        .buttonStyle(PFPrimaryButtonStyle(isLoading: isLoading))
        .disabled(isLoading)
    }
}

private struct PFPrimaryButtonStyle: ButtonStyle {
    let isLoading: Bool

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.98 : 1) // 網頁：.submit:active { transform: scale(0.98) }
            .opacity(isLoading ? 0.85 : 1) // 網頁：.submit:disabled { opacity: 0.85 }
            // 網頁：transition: transform 0.2s var(--ease-out), opacity 0.2s
            .animation(PFMotion.buttonPress, value: configuration.isPressed)
            .animation(PFMotion.cssEase(0.2), value: isLoading)
    }
}

// MARK: - Preview

#Preview("一般、載入中") {
    VStack(spacing: 24) {
        PFPrimaryButton("登入") {}
        PFPrimaryButton("登入", loadingTitle: "登入中", isLoading: true) {}
    }
    .padding(56)
    .frame(width: 840)
    .background(Color.pfCard)
}
