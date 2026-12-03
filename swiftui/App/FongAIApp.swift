import SwiftUI

// MARK: - App 進入點
//
// 先顯示登入頁；登入成功後換到首頁（首頁還沒轉換，先放占位畫面）。
// 網頁登入成功是整頁跳轉（location.href = "home.html"），沒有轉場動畫，這裡也直接切換。
//
// 如果 Xcode 專案已經有自己的 @main App，把這個檔案拿掉（或拿掉 @main），
// 在自己的 App 裡放 RootView() 即可。

@main
struct FongAIApp: App {
    var body: some Scene {
        WindowGroup {
            RootView()
        }
    }
}

/// 畫面路由（之後轉換其他畫面時加在這裡）
enum AppRoute: Hashable {
    /// 網頁：pages/login.html
    case login
    /// 網頁：pages/home.html（尚未轉換）
    case home
}

struct RootView: View {
    @State private var route: AppRoute = .login

    var body: some View {
        Group {
            switch route {
            case .login:
                LoginView(onLoginSuccess: { route = .home })
            case .home:
                HomePlaceholderView()
            }
        }
        // 依畫面大小算出縮放單位 u（網頁的 --u），所有畫面共用
        .pfScaled()
        // 網頁只有淺色版（沒有深色模式），狀態列也是深色字（apple-mobile-web-app-status-bar-style: default）
        .preferredColorScheme(.light)
    }
}

/// 首頁的占位畫面
/// TODO：轉換 pages/home.html 後換成真正的首頁
struct HomePlaceholderView: View {
    @Environment(\.pfUnit) private var u

    var body: some View {
        Text("首頁（尚未轉換）")
            .font(.pfSerif(u.fsTitle))
            .foregroundStyle(Color.pfInk)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color.pfBg.ignoresSafeArea())
    }
}

#Preview("占位首頁") {
    HomePlaceholderView()
        .pfScaled()
}
