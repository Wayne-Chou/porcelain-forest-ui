import SwiftUI

// MARK: - 動畫曲線與時間
//
// 來源：pages/login.html
//   --ease-out:    cubic-bezier(0.22, 1, 0.36, 1)
//   --ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1)（登入頁沒用到，其他頁會用）
//   CSS transition 沒寫曲線時是 ease ＝ cubic-bezier(0.25, 0.1, 0.25, 1)
//
// 減少動態效果：網頁的 @media (prefers-reduced-motion: reduce) 把所有動畫、轉場縮成 0.01ms。
// SwiftUI 這邊用 @Environment(\.accessibilityReduceMotion)：開啟時不做位移、不旋轉，直接顯示。

enum PFMotion {
    // MARK: 曲線

    /// 網頁：--ease-out: cubic-bezier(0.22, 1, 0.36, 1)
    static func easeOut(_ duration: Double) -> Animation {
        .timingCurve(0.22, 1, 0.36, 1, duration: duration)
    }

    /// 網頁：--ease-spring: cubic-bezier(0.34, 1.4, 0.64, 1)（會稍微超過再回來）
    static func easeSpring(_ duration: Double) -> Animation {
        .timingCurve(0.34, 1.4, 0.64, 1, duration: duration)
    }

    /// 網頁：CSS 預設的 ease: cubic-bezier(0.25, 0.1, 0.25, 1)
    static func cssEase(_ duration: Double) -> Animation {
        .timingCurve(0.25, 0.1, 0.25, 1, duration: duration)
    }

    // MARK: 登入頁用到的動畫

    /// 網頁：.rise { animation: rise 0.9s calc(var(--d) * 1s) var(--ease-out) both }
    static let riseDuration: Double = 0.9
    /// 網頁：@keyframes rise from { transform: translateY(calc(40 * var(--u))) }（單位：u）
    static let riseDistance: CGFloat = 40

    /// 網頁：.input-wrap { transition: border-color 0.2s, box-shadow 0.2s }（沒寫曲線＝ ease）
    static let fieldFocus = cssEase(0.2)

    /// 網頁：.submit { transition: transform 0.2s var(--ease-out), opacity 0.2s }
    static let buttonPress = easeOut(0.2)

    /// 網頁：.spin { animation: spin 0.9s linear infinite }（一圈 0.9 秒）
    static let spinDuration: Double = 0.9

    /// 網頁：.login { transition: height 0.35s var(--ease-out) }（鍵盤彈出時版面高度變化）
    static let layoutResize = easeOut(0.35)
}

// MARK: - 進場動畫 rise：往上淡入，依 delay 延遲

private struct PFRiseModifier: ViewModifier {
    /// 網頁的 --d（秒）
    let delay: Double

    @Environment(\.pfUnit) private var u
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var shown = false

    func body(content: Content) -> some View {
        content
            .opacity(shown ? 1 : 0)
            // 網頁用 transform，不影響版面；offset 也一樣只移動畫面、不影響排版
            .offset(y: shown || reduceMotion ? 0 : u(PFMotion.riseDistance))
            .onAppear {
                guard !shown else { return }
                if reduceMotion {
                    // 減少動態效果：不做位移，直接顯示
                    shown = true
                } else {
                    // 網頁：animation-fill-mode: both → 延遲期間維持起始狀態（透明、往下 40u）
                    withAnimation(PFMotion.easeOut(PFMotion.riseDuration).delay(delay)) {
                        shown = true
                    }
                }
            }
    }
}

extension View {
    /// 進場動畫（網頁 class="rise" style="--d: 0.15" → .pfRise(delay: 0.15)）
    func pfRise(delay: Double) -> some View {
        modifier(PFRiseModifier(delay: delay))
    }
}

// MARK: - 載入中旋轉（網頁 .spin）

private struct PFSpinModifier: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func body(content: Content) -> some View {
        // 用 TimelineView 依時間算角度：不受外層版面動畫影響，畫面切換時也不會停住
        TimelineView(.animation(minimumInterval: nil, paused: reduceMotion)) { context in
            let t = context.date.timeIntervalSinceReferenceDate
            let turn = t.truncatingRemainder(dividingBy: PFMotion.spinDuration) / PFMotion.spinDuration
            content
                // 減少動態效果：網頁的動畫只跑 0.01ms，看起來是靜止的圖示
                .rotationEffect(.degrees(reduceMotion ? 0 : turn * 360))
        }
    }
}

extension View {
    /// 持續旋轉（一圈 0.9 秒、等速），用在載入中的圖示
    func pfSpin() -> some View {
        modifier(PFSpinModifier())
    }
}
