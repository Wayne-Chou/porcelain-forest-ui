import SwiftUI

// MARK: - 縮放單位（對應網頁的 --u）
//
// 網頁：--u: calc(min(100vw, 100dvh * 0.75) / 1032)
//   設計稿是 iPad 13 吋直式 1032 × 1376：這個尺寸時 1u = 1pt（網頁的 1px = iOS 的 1pt）
//   較小的螢幕依「寬度」與「高度 × 0.75」中較小者等比縮小
//
// 用法：
//   1. 最外層加一次 .pfScaled()（FongAIApp 已經加了），它用 GeometryReader 算出 u，放進 Environment
//   2. 畫面裡：@Environment(\.pfUnit) private var u
//      u(48)              → 網頁 calc(48 * var(--u))
//      u(26, min: 16)     → 網頁 max(16px, calc(26 * var(--u)))
//
// 注意：網頁的 100dvh 不含鍵盤（鍵盤彈出時 --u 不變），所以這裡量的是「忽略安全區域與鍵盤」的整個畫面大小。

/// 設計稿寬度（網頁 --u 公式的分母）
let pfDesignWidth: CGFloat = 1032

/// 一個 u 的大小（pt）。用 callAsFunction 讓畫面裡寫成 u(48)
struct PFUnit: Equatable {
    /// 1u 等於多少 pt
    let value: CGFloat

    /// 網頁：calc(n * var(--u))
    func callAsFunction(_ n: CGFloat) -> CGFloat {
        n * value
    }

    /// 網頁：max(min, calc(n * var(--u)))，min 是 px（＝ pt）
    func callAsFunction(_ n: CGFloat, min minimum: CGFloat) -> CGFloat {
        Swift.max(minimum, n * value)
    }

    /// 依畫面大小算出 u（網頁 --u 的公式）
    static func from(size: CGSize) -> PFUnit {
        let base = Swift.min(size.width, size.height * 0.75)
        // 畫面大小還沒量到（0）時先用 1，避免所有尺寸變成 0
        return PFUnit(value: base > 0 ? base / pfDesignWidth : 1)
    }

    /// 設計稿尺寸（1032 × 1376）：1u = 1pt。#Preview 和沒有加 .pfScaled() 時的預設值
    static let design = PFUnit(value: 1)
}

// MARK: - Environment

private struct PFUnitKey: EnvironmentKey {
    static let defaultValue: PFUnit = .design
}

extension EnvironmentValues {
    /// 目前的縮放單位：@Environment(\.pfUnit) private var u
    var pfUnit: PFUnit {
        get { self[PFUnitKey.self] }
        set { self[PFUnitKey.self] = newValue }
    }
}

// MARK: - 在最外層算出 u

// 在背景放一個 GeometryReader 量畫面大小；畫面本身的安全區域、鍵盤避讓維持系統預設，不受影響
private struct PFScaledModifier: ViewModifier {
    @State private var unit = PFUnit.design

    func body(content: Content) -> some View {
        content
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .environment(\.pfUnit, unit)
            .background {
                GeometryReader { proxy in
                    Color.clear
                        .onAppear { unit = PFUnit.from(size: proxy.size) }
                        .onChange(of: proxy.size) { _, newSize in
                            unit = PFUnit.from(size: newSize)
                        }
                }
                // 量整個螢幕（對應網頁 viewport-fit=cover 的 100vw、100dvh）：含安全區域，也不扣掉鍵盤，所以鍵盤彈出時 u 不變
                .ignoresSafeArea()
            }
    }
}

extension View {
    /// 依畫面大小算出 u 並放進 Environment（App 最外層加一次）
    func pfScaled() -> some View {
        modifier(PFScaledModifier())
    }
}
