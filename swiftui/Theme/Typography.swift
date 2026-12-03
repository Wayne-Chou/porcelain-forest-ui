import SwiftUI
import UIKit

// MARK: - 字型
//
// 網頁：
//   --font-sans:  "Noto Sans TC", "PingFang TC", -apple-system, sans-serif   （內文，500、700）
//   --font-serif: "Noto Serif TC", "Songti TC", serif                       （標題，600）
//   Google Fonts 只載入 Noto Sans TC 500、700 和 Noto Serif TC 600
//
// 字型檔要另外加進 App（見 Resources/Fonts/README.md）。
// 沒有安裝時退回系統字型（中文會用 PingFang TC），畫面不會壞掉，只是字形不同。

enum PFFontName {
    /// Noto Serif TC SemiBold（600）
    static let serifSemiBold = "NotoSerifTC-SemiBold"
    /// Noto Sans TC Medium（500）
    static let sansMedium = "NotoSansTC-Medium"
    /// Noto Sans TC Bold（700）
    static let sansBold = "NotoSansTC-Bold"

    /// 已經安裝（UIAppFonts 有登錄、名稱正確）的字型；只檢查一次
    static let installed: Set<String> = Set(
        [serifSemiBold, sansMedium, sansBold].filter { UIFont(name: $0, size: 12) != nil }
    )

    static func isInstalled(_ name: String) -> Bool {
        installed.contains(name)
    }
}

/// 內文字重（網頁只用 500、700）
enum PFSansWeight {
    /// 網頁：font-weight: 500（body 預設）
    case medium
    /// 網頁：font-weight: 700
    case bold
}

extension Font {
    /// 內文：Noto Sans TC。size 用 u 算好的 pt（例如 u.fsBody）
    /// 用 fixedSize：網頁的字級跟著 --u 縮放，不跟系統「文字大小」設定變動
    static func pfSans(_ size: CGFloat, weight: PFSansWeight = .medium) -> Font {
        let name = weight == .bold ? PFFontName.sansBold : PFFontName.sansMedium
        if PFFontName.isInstalled(name) {
            return .custom(name, fixedSize: size)
        }
        // 退回系統字型（網頁的 "PingFang TC", -apple-system）
        return .system(size: size, weight: weight == .bold ? .bold : .medium)
    }

    /// 標題：Noto Serif TC 600
    static func pfSerif(_ size: CGFloat) -> Font {
        if PFFontName.isInstalled(PFFontName.serifSemiBold) {
            return .custom(PFFontName.serifSemiBold, fixedSize: size)
        }
        // 退回系統襯線字型（iOS 沒有網頁備用的 Songti TC；中文字會由系統補上）
        return .system(size: size, weight: .semibold, design: .serif)
    }
}

// MARK: - 字級（網頁 :root 的 --fs-* 變數；四頁共用，同一種用途用同一個變數）
//
// 大小順序：small < body < button < lead < title < display；cardName、heroNum 為大字專用
// 用法：@Environment(\.pfUnit) private var u → .font(.pfSans(u.fsBody))

extension PFUnit {
    /// 網頁：--fs-display: max(16px, calc(72 * var(--u)))（頁面大標題）
    var fsDisplay: CGFloat { callAsFunction(72, min: 16) }
    /// 網頁：--fs-hero-num: max(16px, calc(88 * var(--u)))（大數字）
    var fsHeroNum: CGFloat { callAsFunction(88, min: 16) }
    /// 網頁：--fs-card-name: max(16px, calc(84 * var(--u)))（測驗卡片名稱）
    var fsCardName: CGFloat { callAsFunction(84, min: 16) }
    /// 網頁：--fs-title: max(16px, calc(44 * var(--u)))（面板與對話框標題）
    var fsTitle: CGFloat { callAsFunction(44, min: 16) }
    /// 網頁：--fs-lead: max(16px, calc(32 * var(--u)))（重要內文、欄位輸入文字）
    var fsLead: CGFloat { callAsFunction(32, min: 16) }
    /// 網頁：--fs-button: max(18px, calc(30 * var(--u)))（按鈕文字）
    var fsButton: CGFloat { callAsFunction(30, min: 18) }
    /// 網頁：--fs-body: max(16px, calc(26 * var(--u)))（一般內文、欄位標籤）
    var fsBody: CGFloat { callAsFunction(26, min: 16) }
    /// 網頁：--fs-small: max(16px, calc(24 * var(--u)))（輔助小字、錯誤訊息）
    var fsSmall: CGFloat { callAsFunction(24, min: 16) }
}

// MARK: - 行高
//
// 網頁用 line-height（例如 1.25）決定一行文字佔的高度；iOS 的 Text 高度是字型本身的行高
// （Noto Sans TC 約 1.45 倍字級），直接放會比網頁高。單行文字用 .pfLineBox() 指定成網頁的行高。

extension View {
    /// 單行文字的高度＝網頁的 line-height（文字在這個高度內垂直置中，跟網頁一樣）
    /// 例：網頁 font-size 26px、line-height: 1.25 → .pfLineBox(26 * 1.25)
    /// 只用在不會換行的文字
    func pfLineBox(_ height: CGFloat) -> some View {
        frame(height: height)
    }
}
