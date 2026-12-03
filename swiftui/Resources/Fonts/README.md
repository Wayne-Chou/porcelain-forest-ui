# 字型安裝

網頁用 Google Fonts 載入這兩套字型，App 要自己把字型檔放進專案。
字型檔很大（每個約 5～10 MB），**不放進這個 repo**（`swiftui/.gitignore` 已經擋掉 .ttf、.otf）。

| 用途 | 字型 | 字重 | 需要的檔案 | 程式裡的名稱（PostScript） |
|---|---|---|---|---|
| 標題（網頁 `--font-serif`） | Noto Serif TC | 600 SemiBold | `NotoSerifTC-SemiBold.ttf` | `NotoSerifTC-SemiBold` |
| 內文（網頁 `--font-sans`） | Noto Sans TC | 500 Medium | `NotoSansTC-Medium.ttf` | `NotoSansTC-Medium` |
| 內文粗體 | Noto Sans TC | 700 Bold | `NotoSansTC-Bold.ttf` | `NotoSansTC-Bold` |

只要這三個字重（網頁也只載入這三個）。

## 1. 下載

- Noto Serif TC：<https://fonts.google.com/noto/specimen/Noto+Serif+TC>
- Noto Sans TC：<https://fonts.google.com/noto/specimen/Noto+Sans+TC>

按「Get font」→「Download all」，解壓縮後在 `static/` 資料夾裡找上表的檔案。
不要用 `static/` 外面的 Variable 字型檔（`…-VariableFont_wght.ttf`），用 `Font.custom` 指定字重比較麻煩。

授權：SIL Open Font License 1.1，可以內嵌在 App 裡。

## 2. 加進 Xcode

1. 把三個 .ttf 拖進專案（例如放在 `Resources/Fonts/`），勾選「Copy items if needed」和 App 的 Target。
2. 確認 Target →「Build Phases」→「Copy Bundle Resources」有這三個檔案。
3. Info.plist 加上 `UIAppFonts`（Xcode 顯示為「Fonts provided by application」），值是檔名：

```xml
<key>UIAppFonts</key>
<array>
    <string>NotoSerifTC-SemiBold.ttf</string>
    <string>NotoSansTC-Medium.ttf</string>
    <string>NotoSansTC-Bold.ttf</string>
</array>
```

如果專案沒有 Info.plist 檔案，在 Target →「Info」分頁的「Custom iOS Target Properties」新增。

## 3. 確認字型名稱

`Theme/Typography.swift` 的 `PFFontName` 用的是 PostScript 名稱。
不同來源的字型檔名稱可能不同，第一次加進專案時請跑一次下面的程式，看實際名稱：

```swift
import UIKit

for family in UIFont.familyNames.sorted() where family.contains("Noto") {
    print(family, UIFont.fontNames(forFamilyName: family))
}
```

印出來的名稱和 `PFFontName` 不一樣時，改 `PFFontName` 的常數。

## 沒有安裝字型時

`Font.pfSans`、`Font.pfSerif` 找不到字型會退回系統字型（中文是 PingFang TC），畫面不會壞掉，只是字形和網頁不同、文字寬度可能有差。
