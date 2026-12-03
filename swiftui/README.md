# 瓷白森林 SwiftUI 版（iOS 工程師參考用）

> ⚠️ **這裡的程式碼未經編譯，請在 Xcode 中確認。**
> 寫的電腦沒有 Xcode，每個檔案都逐行檢查過語法、型別和 import，但沒有實際建置、執行過。

## 1. 這個資料夾是什麼

網頁原型（`pages/`、`css/`、`js/`、`img/`，部署在 GitHub Pages）轉成的 SwiftUI 版本。
**目前只有登入頁**（`pages/login.html`）。外觀、尺寸、動畫、互動都照網頁換算，每個數值旁邊都有註解，寫出對應網頁的哪個 CSS 變數或規則。

- 最低支援 iOS 17，只用 SwiftUI 和系統內建框架（UIKit、Observation），沒有第三方套件。
- 沒有 Xcode 專案檔（.xcodeproj），請把檔案加進你自己的專案。

## 2. 怎麼放進 Xcode

1. 新建或打開 iOS App 專案（Interface 選 SwiftUI，Minimum Deployments 設 iOS 17.0）。
2. 把這四個資料夾拖進專案導覽列：`App/`、`Theme/`、`Components/`、`Features/`
   - 勾「Copy items if needed」
   - 選「Create groups」
   - 「Add to targets」勾你的 App
3. 資源：
   - **Assets**：專案已經有 `Assets.xcassets` 的話，把 `Resources/Assets.xcassets/` 裡的 `logo.imageset` 和所有 `tabler-*.imageset` 資料夾拖進你的 Assets（Finder 裡直接拖進 Xcode 的 Assets 編輯畫面也可以）。沒有的話，整個 `Resources/Assets.xcassets` 拖進專案並勾選 Target。
   - **多語系**：把 `Resources/Localizable.xcstrings` 拖進專案並勾選 Target。到 Project →「Info」→「Localizations」加上 Chinese, Traditional (zh-Hant)、Japanese、English，並把 Development Language 設成 zh-Hant（或確認 xcstrings 的來源語言是 zh-Hant）。
   - **字型**：見 [Resources/Fonts/README.md](Resources/Fonts/README.md)。
4. App 進入點：`App/FongAIApp.swift` 有 `@main`。如果專案範本已經有自己的 `XXXApp.swift`，刪掉其中一個；或保留你的，在 `WindowGroup` 裡放 `RootView()`。
5. Build Settings：
   - 「Use Compiler to Extract Swift Strings」維持 Yes（Xcode 預設）
   - Swift 5 或 Swift 6 語言模式都應該可以（程式都標了 `@MainActor`），如果 Swift 6 嚴格並行檢查出現錯誤，請回報

## 3. 字型安裝

網頁用 **Noto Serif TC 600**（標題）和 **Noto Sans TC 500、700**（內文）。
下載位置、要哪幾個檔案、`UIAppFonts` 設定、檢查字型名稱的程式，都寫在 [Resources/Fonts/README.md](Resources/Fonts/README.md)。
字型檔不放進這個 repo。沒裝字型時會退回系統字型，畫面不會壞。

## 4. 資料夾說明

```
swiftui/
├─ README.md                    這份說明
├─ .gitignore                   擋掉字型檔、Xcode 產生的檔案
├─ App/
│   └─ FongAIApp.swift          App 進入點、畫面路由（RootView）、首頁占位畫面
├─ Theme/                       對應網頁 :root 的 CSS 變數
│   ├─ Colors.swift             色票（Color.pfForest…）
│   ├─ Typography.swift         字型、字級（u.fsBody…）、行高
│   ├─ Scale.swift              縮放單位 u（網頁的 --u）
│   └─ Motion.swift             動畫曲線、時間、進場動畫 .pfRise、載入中旋轉 .pfSpin
├─ Components/                  共用元件（PF 開頭），文字、圖示都用參數傳入
│   ├─ PFTextField.swift        輸入框（左側圖示、錯誤提示）＋輸入框共用的外框、標籤、錯誤列
│   ├─ PFSecureField.swift      密碼欄（顯示／隱藏按鈕）
│   ├─ PFPrimaryButton.swift    主按鈕（按下縮放、載入中）
│   └─ PFIcon.swift             Tabler 圖示
├─ Features/                    每個畫面一個資料夾
│   └─ Login/
│       ├─ LoginView.swift      畫面
│       └─ LoginViewModel.swift 邏輯（檢查欄位、送出、錯誤）
├─ Resources/
│   ├─ Assets.xcassets/         Logo、Tabler 圖示（向量、template）
│   ├─ Fonts/README.md          字型下載與安裝說明
│   └─ Localizable.xcstrings    登入頁的文字（來源語言 zh-Hant）
└─ Reference/
    └─ login/                   網頁登入頁的參考截圖
```

## 5. 網頁與 SwiftUI 對照表

| 網頁 | SwiftUI |
|---|---|
| `pages/*.html` | `Features/<畫面>/`（View ＋ ViewModel） |
| CSS 變數（`:root`） | `Theme/` |
| `--bg`、`--forest`… | `Color.pfBg`、`Color.pfForest`… |
| `--fs-body`、`--fs-lead`… | `u.fsBody`、`u.fsLead`… |
| `--ease-out`、`--ease-spring` | `PFMotion.easeOut(秒)`、`PFMotion.easeSpring(秒)` |
| `class="rise" style="--d: 0.15"` | `.pfRise(delay: 0.15)` |
| 共用樣式和元件 | `Components/`（PF 開頭） |
| js 的邏輯 | `ViewModel`（`@Observable`） |
| `js/app-i18n.js` | `Resources/Localizable.xcstrings` |
| `img/` | `Resources/Assets.xcassets` |
| Tabler 圖示 `<i class="ti ti-user">` | `PFIcon("user", size:)` |
| `--u` | `Scale.swift` 的 `u`：`u(48)`、`u(26, min: 16)` |

### 縮放單位 u

網頁：`--u: calc(min(100vw, 100dvh * 0.75) / 1032)`，設計稿是 iPad 13 吋直式 1032 × 1376，這個尺寸時 1u = 1pt。

```swift
@Environment(\.pfUnit) private var u

.padding(u(56))              // 網頁 calc(56 * var(--u))
.frame(height: u(104, min: 48))  // 網頁 max(48px, calc(104 * var(--u)))
.font(.pfSans(u.fsBody, weight: .bold))
```

`RootView` 已經加了 `.pfScaled()`，它量整個螢幕大小算出 u。鍵盤彈出時 u 不變（跟網頁一樣）。
網頁的 px（例如框線 `2px`）直接寫成 pt，不乘 u。

## 6. 寫法規則（之後轉其他畫面照同樣規則）

- **命名**：共用元件 `PF` 開頭（`PFTextField`）；每個畫面一個資料夾 `Features/<畫面>/`，裡面放 `<畫面>View.swift` 和 `<畫面>ViewModel.swift`。
- **尺寸**：一律用 u（`u(48)`），網頁有 `max(16px, …)` 下限的用 `u(26, min: 16)`。不要憑感覺抓數字，先在網頁量（Chrome DevTools 的 Computed）。
- **顏色**：一律用 `Theme/Colors.swift`。網頁寫死的色碼也加進 Colors.swift 並註明來源。
- **字型**：一律用 `Font.pfSans`、`Font.pfSerif`，字級用 `u.fs…`。單行文字用 `.pfLineBox(字級 × 網頁 line-height)` 對齊網頁的行高。
- **文字**：一律走多語系（`Text("帳號")`、`LocalizedStringResource`），key 用中文原文，加進 `Localizable.xcstrings`。
- **註解**：每個數值旁邊寫出對應網頁的規則，例如 `// 網頁：.card padding: calc(56 * var(--u))`。
- **動畫**：曲線、時間用 `PFMotion`；要遵守「減少動態效果」（`accessibilityReduceMotion`）。
- **圖示**：用 Tabler 的 SVG，不用 SF Symbols 代替（見 `PFIcon.swift` 的說明）。

## 7. 目前是假的功能

- **登入沒有接 API**：跟網頁一樣是假登入。帳號、密碼都不是空白就通過，等 1 秒後進入首頁。`LoginViewModel.login()` 有 TODO，寫了網頁預計要接的 API 格式（`POST /api/login`）。
- **首頁是占位畫面**：`HomePlaceholderView`，只顯示「首頁（尚未轉換）」。
- **多語系**：`js/app-i18n.js` 沒有登入頁的字串（網頁登入頁只有中文），xcstrings 裡日文、英文先填中文，狀態是「Needs Review」，待補。

## 8. 已知限制

- **未經編譯**。
- **文字排版**：網頁和 iOS 的文字排版不同，可能有一兩個字的換行差異，字的垂直位置也可能差 1～2pt（iOS 的行高是字型本身的行高，單行文字用 `.pfLineBox` 對齊網頁 line-height，多行文字沒有處理）。
- **密碼欄切換顯示／隱藏**：SwiftUI 要在 `TextField` 和 `SecureField` 之間互換。互換時會短暫失去焦點，程式會再把焦點放回來，鍵盤可能會閃一下。另外 iOS 的 `SecureField` 重新開始輸入時，系統會清空原本的內容，這是 iOS 的行為，網頁沒有。
- **鍵盤彈出時的捲動**：網頁會捲到「登入按鈕下緣 ＋ 24px」可見，SwiftUI 版捲到按鈕下緣貼齊鍵盤上方（少了 24pt 餘白）。
- **網頁從上一頁返回**（bfcache）時按鈕會變成「登入 →」（多一個箭頭圖示，跟初始的「登入」不一樣）。iOS 沒有這個情境，沒有轉換；`LoginViewModel.reset()` 留給之後登出、登入失敗時還原按鈕用。
- **Tabler SVG**：線條是 stroke（不是填色）。Xcode 支援 SVG 的 stroke，但請確認 `alert-circle` 中間的小圓點（長度 0.01 的線段，靠圓頭畫成點）有顯示出來。

## 9. 怎麼比對

`Reference/login/` 是網頁登入頁的截圖（Chrome，2 倍解析度，字型已載入）：

| 尺寸（pt） | 對應裝置 | 檔案 |
|---|---|---|
| 1032 × 1376 | iPad Pro 13 吋（設計稿） | `login-1032-*.png` |
| 744 × 1133 | iPad mini | `login-744-*.png` |
| 390 × 844 | iPhone 14／15 等 | `login-390-*.png` |

每種尺寸 4 種狀態：
- `default`：一般
- `error`：兩個欄位都空白時按登入
- `password-shown`：密碼顯示中
- `submitting`：送出中

比對方式：

1. 在相同尺寸的模擬器執行（例如 iPad Pro 13-inch (M4) 直式、iPad mini (A17 Pro) 直式、iPhone 15）。
2. 模擬器截圖（⌘S）和 `Reference/login` 的同名狀態並排比對。截圖都是 2 倍解析度；iPhone 模擬器是 3 倍，比對前先縮放到相同 pt 寬度。
3. 重點看：Logo、標題、卡片的位置和大小，輸入框高度、圓角、圖示大小，錯誤列的位置，按鈕高度。

量到的網頁數值（Chrome 實測，可以用來核對）：

| 項目 | 1032 × 1376 | 744 × 1133 | 390 × 844 |
|---|---|---|---|
| u | 1 | 0.7208 | 0.3779 |
| Logo（左, 上, 寬） | 456, 239.1, 120 | 328.8, 242.4, 86.5 | 172.3, 231.9, 45.3 |
| 標題字級／高度 | 88 / 96.8 | 63.4 / 69.8 | 33.3 / 36.6 |
| 卡片（左, 上, 寬, 高） | 96, 543.9, 840, 593 | 69.2, 462.4, 605.6, 428.6 | 36.3, 347.1, 317.5, 265 |
| 輸入框高度 | 104 | 75 | 48（下限） |
| 登入按鈕高度 | 112 | 80.7 | 48（下限） |
| 標籤／輸入文字／按鈕字級 | 26 / 32 / 36 | 18.7 / 23.1 / 26.0 | 16 / 16 / 20.3 |
| 輸入框圖示 | 36 × 36 | 26 × 26 | 18 × 18 |
| 錯誤列高度／字級 | 30 / 24 | 21.6 / 17.3 | 16 / 16 |

## 授權

- Tabler Icons（<https://tabler.io/icons>）：MIT License。SVG 取自 `@tabler/icons` 3.52.0 的 `icons/outline/`，只把 `stroke="currentColor"` 換成黑色（template 圖示只看透明度），並移除 24 × 24 的透明外框路徑，路徑本身沒有改。
- Noto Serif TC、Noto Sans TC：SIL Open Font License 1.1。
