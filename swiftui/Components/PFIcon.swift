import SwiftUI

// MARK: - Tabler 圖示
//
// 網頁用 Tabler Icons webfont 3.52（outline）：<i class="ti ti-user"></i>，大小＝ font-size、顏色＝ color。
// 為了外觀一致，不用 SF Symbols 代替：SVG 從 Tabler 官方套件（@tabler/icons 3.52.0 icons/outline/）取出，
// 放在 Assets.xcassets，每個圖示一個 imageset（tabler-<名稱>），向量、template（可以改顏色）。
//
// 用法：
//   PFIcon("user", size: u.fsLead * 1.125)
//       .foregroundStyle(Color.pfBrassText)
//   網頁 <i class="ti ti-user"> 的 font-size → size（Tabler 的圖示畫在整個字身框內，寬高都等於 font-size）
//
// 目前有的圖示（新增時照同樣方式加 imageset，命名 tabler-<Tabler 名稱>）：
//   user、lock、eye、eye-off、alert-circle、loader-2

struct PFIcon: View {
    /// Tabler 圖示名稱（不含 ti- 或 tabler-），例如 "user"、"eye-off"
    let name: String
    /// 圖示寬高（網頁 font-size）
    let size: CGFloat

    init(_ name: String, size: CGFloat) {
        self.name = name
        self.size = size
    }

    var body: some View {
        Image("tabler-" + name)
            .renderingMode(.template)
            .resizable()
            .interpolation(.high)
            .scaledToFit()
            .frame(width: size, height: size)
            // 網頁的圖示都是裝飾（aria-hidden），意思由旁邊的文字或按鈕的讀屏文字表達
            .accessibilityHidden(true)
    }
}

private let previewIconNames = ["user", "lock", "eye", "eye-off", "alert-circle", "loader-2"]

#Preview("圖示") {
    VStack(spacing: 24) {
        HStack(spacing: 24) {
            ForEach(previewIconNames, id: \.self) { name in
                PFIcon(name, size: 36)
            }
        }
        .foregroundStyle(Color.pfBrassText)
        HStack(spacing: 24) {
            ForEach(previewIconNames, id: \.self) { name in
                PFIcon(name, size: 18)
            }
        }
        .foregroundStyle(Color.pfDanger)
    }
    .padding(40)
    .background(Color.pfBg)
}
