import SwiftUI

// MARK: - 色票（瓷白森林 Porcelain Forest）
//
// 來源：pages/login.html 的 :root 色彩變數（名稱沿用網頁語意：--forest → Color.pfForest）
// 畫面裡一律用這裡的顏色，不要另外寫色碼。

extension Color {
    /// 網頁：--bg #ece7df（暖瓷白：頁面底色、輸入框底色）
    static let pfBg = Color(pfHex: 0xECE7DF)
    /// 網頁：--card #f7f4ee（卡片底色、Logo 方框底色）
    static let pfCard = Color(pfHex: 0xF7F4EE)
    /// 網頁：--card-deep #e6dccb（圖示底；登入頁用在顯示密碼按鈕按下時的底色）
    static let pfCardDeep = Color(pfHex: 0xE6DCCB)
    /// 網頁：--line #d9cfbe（邊框）
    static let pfLine = Color(pfHex: 0xD9CFBE)
    /// 網頁：--line-soft #c7bba6（虛線、未選中指示點；登入頁用在 placeholder 文字）
    static let pfLineSoft = Color(pfHex: 0xC7BBA6)
    /// 網頁：--forest #1f3b33（森林綠：主色）
    static let pfForest = Color(pfHex: 0x1F3B33)
    /// 網頁：--brass #b08d57（黃銅：重點色）
    static let pfBrass = Color(pfHex: 0xB08D57)
    /// 網頁：--brass-text #8f6e3c（淺底上的黃銅文字；登入頁用在輸入框左側圖示）
    static let pfBrassText = Color(pfHex: 0x8F6E3C)
    /// 網頁：--ink #1a2420（主要文字）
    static let pfInk = Color(pfHex: 0x1A2420)
    /// 網頁：--muted #6f6656（次要文字；登入頁用在顯示密碼按鈕的圖示）
    static let pfMuted = Color(pfHex: 0x6F6656)
    /// 網頁：--on-forest #f6f1e8（森林綠上的文字）
    static let pfOnForest = Color(pfHex: 0xF6F1E8)
    /// 網頁：--danger #b5473a（錯誤訊息、錯誤時的輸入框框線）
    static let pfDanger = Color(pfHex: 0xB5473A)

    // MARK: 登入頁寫死的色碼

    /// 網頁：.input-wrap:focus-within box-shadow 的 rgba(31, 59, 51, 0.12)（聚焦時輸入框外圍的光圈，＝ --forest 12%）
    static let pfFocusRing = Color(pfHex: 0x1F3B33, opacity: 0.12)
}

extension Color {
    /// 用 0xRRGGBB 建立顏色（sRGB）
    init(pfHex hex: UInt32, opacity: Double = 1) {
        self.init(
            .sRGB,
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255,
            opacity: opacity
        )
    }
}
