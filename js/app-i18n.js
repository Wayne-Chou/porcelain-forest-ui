/* =========================================================
 * iPad 端多語系：kiosk.html、kiosk-consent.html、home.html、settings.html、result.html、result-gait.html、report.html、subjects.html 整頁翻譯（含共用的選擇場域面板 js/field-sheet.js、健保卡帶入 js/card-fill.js）；assess.html 只翻譯測驗完成彈窗；其他有底部導覽的頁面只翻譯導覽列（js/nav.js）
 * 語系：zh-TW、ja、en；來源 sessionStorage「kf.lang」（與詳細頁相同），預設 zh-TW
 *
 *   t(key, params)          目前語系的文字；params 代入 {name}；沒有這個 key 時回傳 key
 *   AppI18n.has(key)        字典有沒有這個 key
 *   AppI18n.lang            目前語系
 *   AppI18n.apply(root)     套用 data-i18n（文字）、data-i18n-html（含 <br>／<wbr>）、
 *                           data-i18n-attr="aria-label:key;title:key"（屬性）
 *
 * 整頁翻譯的頁面：<html data-app-i18n>，<html lang> 跟著切換；其他頁不改 <html lang>（內容仍是中文）
 * 切換：收到 js/lang-picker.js 的 "kf:langchange" → 套用 → 在 document 觸發 "app:langchange"
 *       日文字型載入完成後觸發 "app:fontsready"（需要重新量測版面的頁面使用）
 * 樣式在 css/app-i18n.css
 * ========================================================= */
// 清除殘留設定：設定頁上一版的「畫面版面」（自動／一體機版／手機版）存在 localStorage「kf.layoutMode」
//   已移除（受測名單改回依螢幕寬度切換手機版），但選過「一體機版」的瀏覽器會一直留著這個值；
//   受測名單、設定、首頁等頁面都會載入本檔，載入時順手清掉。之後可以連同這幾行一起刪除
try {
  localStorage.removeItem("kf.layoutMode");
} catch (e) {}
// 清除殘留設定：設定頁的「測驗畫面樣式」（三欄式／直式）存在 localStorage「kf.assessStyle」
//   已移除（測驗頁一律三欄式），選過的瀏覽器會一直留著這個值；載入時順手清掉。之後可以連同這幾行一起刪除
try {
  localStorage.removeItem("kf.assessStyle");
} catch (e) {}

(function () {
  const DICT = {
    "zh-TW": {
      /* 鑑測紀錄、受測者頁共用（list.*）：場域卡、搜尋、日期格式、年齡、性別、日期滾輪 */
      "list.curField": "目前場域",
      "list.switch": "切換",
      "list.noFieldTitle": "請先選擇場域",
      "list.pickField": "選擇場域",
      "list.fieldAria": "目前場域 {name}，切換場域",
      "list.switchTitle": "切換場域",
      "list.confirmField": "確認場域",
      "list.switched": "已切換至 {name}",
      "list.search": "搜尋姓名",
      "list.clearSearch": "清除搜尋",
      "list.close": "關閉",
      "list.cancel": "取消",
      "list.ok": "確定",
      "list.age": "{n} 歲",
      "list.g.male": "男",
      "list.g.female": "女",
      "list.date": "民國 {roc} 年 {m} 月 {d} 日",
      "list.dateMD": "{m} 月 {d} 日",
      "list.dateShort": "{roc}/{mm}/{dd}",
      "list.unitY": "{roc} 年",
      "list.unitM": "{m} 月",
      "list.unitD": "{d} 日",
      "list.wheelY": "民國年",
      "list.wheelM": "月",
      "list.wheelD": "日",
      /* 鑑測紀錄頁（report.html） */
      "rpt.docTitle": "建豐健康科技 - 鑑測紀錄",
      "rpt.title": "鑑測紀錄",
      "rpt.nfSub": "選擇場域後即可查看該場域的鑑測紀錄",
      "rpt.testAria": "測驗篩選",
      "rpt.all": "全部",
      "rpt.segGait": "行走<span class=\"seg-long\">測驗</span>",
      "rpt.dateAria": "日期篩選",
      "rpt.calAria": "篩選日期，目前：{range}",
      "rpt.allDates": "全部日期",
      "rpt.today": "今天",
      "rpt.week": "本週",
      "rpt.month": "本月",
      "rpt.custom": "自訂日期",
      "rpt.customClear": "清除自訂日期",
      "rpt.rangeTitle": "選擇日期範圍",
      "rpt.rangeTitlePhone": "篩選日期",
      "rpt.quickAria": "快速選擇",
      "rpt.start": "開始日期",
      "rpt.startShort": "開始",
      "rpt.end": "結束日期",
      "rpt.endShort": "結束",
      "rpt.endErr": "結束日期不能早於開始日期",
      "rpt.apply": "套用",
      "rpt.pickStart": "選擇開始日期",
      "rpt.pickEnd": "選擇結束日期",
      "rpt.test.sppb": "SPPB",
      "rpt.test.gait": "行走測驗",
      "rpt.short.gait": "行走",
      "rpt.rowAria": "查看 {name} {test} 鑑測結果",
      "rpt.result": "鑑測結果",
      "rpt.count": "共 {n} 筆紀錄",
      "rpt.countShort": "共 {n} 筆",
      "rpt.emptyTitle": "目前沒有鑑測紀錄",
      "rpt.emptySub": "完成鑑測後會出現在這裡",
      "rpt.noMatch": "沒有符合條件的紀錄",
      "rpt.noMatchSub": "試試調整搜尋或篩選條件",
      "rpt.clearFilters": "清除篩選",
      "rpt.todayTag": "（今天）",
      "rpt.fieldSub": "選擇要查看紀錄的場域",
      /* 受測者頁（subjects.html） */
      "sub.docTitle": "建豐健康科技 - 受測者管理",
      "sub.title": "受測者管理",
      "sub.add": "新增人員",
      "sub.nfSub": "選擇場域後即可管理該場域的受測者",
      "sub.found": "找到 {n} 位",
      "sub.total": "共 {n} 位",
      "sub.emptyTitle": "目前沒有受測人員",
      "sub.emptySub": "點右上角「新增人員」加入名單",
      "sub.noMatch": "找不到符合的人員",
      "sub.noMatchSub": "試試其他姓名",
      "sub.fieldSub": "選擇要管理的場域",
      "sub.sheetSub": "加入 {field} 的受測名單",
      "sub.name": "姓名",
      "sub.namePh": "請輸入姓名",
      "sub.nameErr": "請輸入姓名",
      "sub.gender": "性別",
      "sub.birth": "出生年月日",
      "sub.birthPh": "請選擇出生日期",
      "sub.birthErr": "請選擇出生日期",
      "sub.phone": "手機",
      "sub.optional": "選填",
      "sub.phoneErr": "請輸入 09 開頭的 10 碼手機號碼",
      "sub.submit": "確認新增",
      "sub.pickerTitle": "選擇出生日期",
      "sub.discardTitle": "要放棄新增嗎？",
      "sub.discardDesc": "已輸入的資料不會保存",
      "sub.keep": "繼續填寫",
      "sub.discard": "放棄",
      "sub.added": "已新增 {name}",
      /* 選擇場域面板（js/field-sheet.js） */
      "fs.title": "選擇場域",
      "fs.confirm": "確認場域",
      "fs.close": "關閉",
      "fs.search": "搜尋場域名稱",
      "fs.clear": "清除搜尋",
      "fs.add": "新增",
      "fs.listAria": "場域",
      "fs.back": "返回場域列表",
      "fs.custom": "自訂",
      "fs.picked": "已選取",
      "fs.editAria": "編輯場域名稱",
      "fs.recent": "最近使用",
      "fs.allN": "全部場域（{n}）",
      "fs.results": "搜尋結果（{n}）",
      "fs.notFound": "找不到「{q}」相關場域",
      "fs.addQuery": "新增「{q}」為場域",
      "fs.pickFirst": "請先選擇場域",
      "fs.addTitle": "新增場域",
      "fs.editTitle": "編輯場域",
      "fs.nameLabel": "場域名稱",
      "fs.namePh": "例如：松山社區關懷據點",
      "fs.addHint": "新增後會自動選取這個場域",
      "fs.editHint": "儲存後，各處都會顯示新的名稱",
      "fs.save": "儲存",
      "fs.addSelect": "新增並選取",
      "fs.renamed": "已更新為 {name}",
      "fs.errEmpty": "請輸入場域名稱",
      "fs.errMax": "場域名稱最多 {n} 字",
      "fs.errDup": "此場域已存在",
      "fs.errNotCustom": "只能編輯自訂場域",
      "fs.errNotFound": "找不到這個場域",
      /* 健保卡自動帶入（js/card-fill.js） */
      "cf.idle": "插入健保卡，可自動帶入姓名、性別與出生年月日",
      "cf.reading": "讀取中…",
      "cf.done": "已從健保卡帶入資料，請確認後按確認新增",
      "cf.demo": "模擬讀卡",
      /* 底部導覽 */
      "nav.menu": "主選單",
      "nav.home": "鑑測",
      "nav.report": "紀錄",
      "nav.upload": "上傳",
      "nav.subjects": "受測者",
      "nav.settings": "設定",
      "nav.pending": "上傳（{n} 筆待上傳）",
      "nav.wip": "「{name}」頁面製作中",

      /* 首頁 */
      "home.docTitle": "建豐健康科技 - 鑑測首頁",
      "home.morning": "早安，",
      "home.afternoon": "午安，",
      "home.evening": "晚安，",
      "home.kiosk": "首頁",
      "home.output": "產出", // 不再使用（首頁改顯示時間 home.duration）
      "home.duration": "約 {m} 分鐘", // 首頁測驗卡的時間；{m}＝CONFIG.tests 的 minutes
      "home.start": "開始測驗",
      // 測驗名稱：\n 是斷行位置（畫面上兩行，讀屏唸完整名稱）；同一語言下每張卡的行數要相同
      "test.sppb.name": "簡易身體\n功能評估",
      "test.sppb.desc": "SPPB",
      "test.sppb.output": "跌倒風險評估", // 不再使用
      "test.gait.name": "行走\n測驗",
      "test.gait.desc": "步態分析",
      "test.gait.output": "步速與步態報告", // 不再使用

      /* 一體機歡迎頁 */
      "kiosk.docTitle": "建豐健康科技 - 一體機歡迎頁",
      "kiosk.docTitle.yixiang": "建豐健康科技 - 一體機歡迎頁（一祥）", // 合作夥伴歡迎頁（pages/kiosk-yixiang.html）
      "kiosk.docTitle.udcare": "建豐健康科技 - 一體機歡迎頁（通用福祉）", // 合作夥伴歡迎頁（pages/kiosk-udcare.html）
      "kiosk.title": "AI跌倒風險檢測",
      "kiosk.expert": "專家模式",
      "kiosk.step1": "插入健保卡",
      "kiosk.step2": "走一段路",
      "kiosk.step3": "看結果",
      "kiosk.carousel": "檢測介紹",
      "kiosk.carouselRole": "輪播",
      "kiosk.slideRole": "頁",
      "kiosk.tabUse": "使用步驟",
      "kiosk.tabHow": "檢測怎麼做",
      "kiosk.tabReport": "報告搶先看",
      "kiosk.useTitle": "只要三個步驟",
      "kiosk.howTitle": "照平常的速度<br />從起點走到終點就完成",
      "kiosk.walkStart": "起點",
      "kiosk.walkEnd": "終點",
      "kiosk.sample": "示意",
      "kiosk.riskLevel": "跌倒風險等級",
      "kiosk.riskLow": "稍低風險",
      "kiosk.reportTitle": "做完就能拿到<br />您的跌倒風險報告",
      "kiosk.report1": "一眼看懂風險等級",
      "kiosk.report2": "掃 QR Code 用手機帶走",
      "kiosk.report3": "附上專屬的改善建議",
      "kiosk.guest": "訪客模式",
      "kiosk.guestSub": "不用插卡，直接開始",
      "kiosk.insert": "插入健保卡",
      "kiosk.insertSub": "插入螢幕下方讀卡機",
      "kiosk.insertAria": "請將健保卡插入螢幕下方讀卡機",
      "kiosk.standby": "待機中",
      "kiosk.standbySub": "點兩下螢幕喚醒",
      /* 設定頁 */
      "set.docTitle": "建豐健康科技 - 設定",
      "set.title": "設定",
      "set.device": "裝置",
      "set.general": "一般",
      "set.about": "關於",
      "set.language": "語言",
      "set.version": "版本",
      // 不再使用：設定頁的「測驗畫面樣式」已移除（測驗頁一律三欄式）；以下 set.style～set.styleChanged 保留不刪
      "set.style": "測驗畫面樣式",
      "set.styleNote": "點選可預覽，手機和平板都適用",
      "set.styleColumns": "三欄式",
      "set.styleColumnsDesc": "鏡頭在中間／<wbr />人員和說明在兩側",
      "set.styleStacked": "直式",
      "set.styleStackedDesc": "鏡頭在上／<wbr />說明和按鈕在下",
      "set.pvColumns": "預覽：三欄式（鏡頭在中間）",
      "set.pvStacked": "預覽：直式（鏡頭在上）",
      "set.pvFrame": "測驗畫面預覽",
      "set.pvUse": "使用這個樣式",
      "set.pvCurrent": "目前使用中",
      "set.pvClose": "關閉",
      "set.styleChanged": "已改為{name}",
      "set.layout": "畫面版面", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutAuto": "自動", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutKiosk": "一體機版", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutPhone": "手機版", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutNote": "自動：依螢幕寬度切換。手機版目前套用在受測名單和測驗頁。", // 不再使用（設定頁「畫面版面」已移除）
      /* 裝置：待機／關機確認視窗（js/confirm-dialog.js，設定頁與一體機歡迎頁共用） */
      "dev.sleep": "待機",
      "dev.shutdown": "關機",
      "dev.shutdownNote": "關機後，如需重新開機，請拔除電源插頭後再重新插上。", // 設定頁關機列下方的說明
      "dev.sleepEyebrow": "裝置・待機",
      "dev.shutdownEyebrow": "裝置・關機",
      "dev.sleepTitle": "確定要進入待機嗎？",
      "dev.sleepBody": "按「確定」後，畫面將暫停使用。",
      "dev.shutdownTitle": "確定要關機嗎？",
      "dev.shutdownBody": "按「確定」後，裝置將關機。", // 不再使用（關機視窗不顯示說明）
      "dev.wakeLabel": "喚醒方式",
      "dev.wakeText": "在螢幕上連點 2 下",
      "dev.cancel": "取消",
      /* 插入健保卡：先選場域、再選測驗（pages/home.html、mobile/pages/home.html；畫面與讀屏都不顯示姓名） */
      "card.read": "已讀取健保卡",
      "card.pickField": "請選擇場域",
      "card.next": "下一步",
      "card.field": "場域",
      "card.ask": "要做哪一項測驗？",
      "card.testSppb": "簡易身體功能評估（SPPB）", // 不再使用（選擇測驗改成單選：card.optSppb＋card.subSppb）
      "card.testGait": "行走測驗", // 選項名稱（副標 card.subGait）
      "card.optSppb": "簡易身體功能評估",
      "card.subSppb": "SPPB・起坐、平衡、步行 3 項",
      "card.subGait": "步態分析・走一段路即可",
      "card.start": "開始測驗",
      "card.back": "上一步",
      "card.cancel": "取消",
      "card.demo": "模擬插入健保卡",
      "dev.ok": "確定",

      /* 專家模式「聲明」（js/expert-notice.js，用 js/confirm-dialog.js 顯示）；{co} = 公司名稱，三語都不翻譯 */
      "notice.title": "聲明",
      "notice.p1": "感謝您使用由{co}研發的AI動態骨架鑑測APP。為了提供精準的鑑測服務，本APP會請您同意蒐集特定個人資料及錄影，僅作為分析判讀之用。",
      "notice.p2": "除非獲得您的同意，本公司不會將您的個人資料提供給任何第三方。您有權要求本公司提供、更正或刪除您的個人資料。",
      "notice.p3": "本APP遵守歐盟一般資料保護規範(GDPR)有關個人資料處理原則。如有任何問題，歡迎聯繫我們的資料保護主管(DPO)。",
      "notice.p4": "本服務條款適用中華民國法律，爭議以台灣台北地方法院為第一審管轄法院。",
      "notice.agree": "同意",
      "notice.decline": "不同意",
      /* 一體機首頁「專家模式」前的「安全提醒」（js/confirm-dialog.js 的 expertUnlock）：只是畫面，不驗證密碼 */
      "unlock.title": "安全提醒",
      "unlock.body": "為確保測驗安全，測驗期間請務必有人陪同。請洽工作人員協助解鎖。",
      "unlock.label": "解鎖密碼",
      "unlock.placeholder": "請輸入密碼",
      "unlock.ok": "確認",
      "unlock.show": "顯示密碼",
      "unlock.hide": "隱藏密碼",

      /* 測驗完成彈窗（assess.html） */
      "finish.title": "完成檢測",
      "finish.question": "步行時\n是否使用輔具？",
      "finish.no": "否",
      "finish.yes": "是",
      "finish.submit": "送出結果",
      "finish.retake": "重測",
      "finish.hint": "請先回答是否使用輔具", // 「是／否」下方的狀態字：還沒回答時顯示
      "finish.chosenYes": "已選擇「是」", // 狀態字：選了「是」
      "finish.chosenNo": "已選擇「否」", // 狀態字：選了「否」
      "assess.balNow": "{name}・維持 {n} 秒", // 手機版說明卡（平衡）：目前這一關；{name} 站姿名稱、{n} 秒數

      /* 一體機同意頁、隱私權政策（kiosk-consent.html）。注意：同意頁與政策的外文翻譯要經過法務確認 */
      "consent.docTitle": "建豐健康科技 - 個人資料蒐集與檢測同意",
      "consent.title": "個人資料蒐集與檢測同意",
      "consent.intro": "完成本次檢測，我們會：",
      "consent.item1": "蒐集您的基本資料",
      "consent.item2": "錄製行走畫面",
      "consent.item3": "使用 AI 分析步態與平衡",
      "consent.item4": "產出跌倒風險評估",
      "consent.note": "＊本結果僅供健康評估參考，不等同醫療診斷。",
      "consent.attach": "附件",
      "consent.policy": "完整隱私權政策",
      "consent.policySub": "共{n}條，點此查看全文", // {n}：條數（中文數字），依 js/privacy-policy.js 的條數產生
      "consent.view": "查看",
      "consent.decline": "不同意並離開",
      "consent.agree": "已瞭解\n並同意",
      "consent.agreeSub": "點此確認",
      "policy.title": "隱私權政策",
      "policy.close": "關閉",
      "policy.langNote": "",

      /* 鑑測結果頁（result.html、result-gait.html）：js/result-common.js、各頁 data-i18n */
      "res.docTitle.gait": "建豐健康科技 - 行走測驗鑑測結果",
      "res.docTitle.sppb": "建豐健康科技 - SPPB 鑑測結果",
      "res.home": "回首頁",
      "res.homeKiosk": "回到一體機", // 不再使用（一體機結果頁左上角改用 res.home）
      "res.back": "受測名單",
      /* 一體機結果頁閒置提示（js/result-common.js）：圓圈裡是倒數數字，右邊 res.idle.body（接在數字後面讀）、下面 res.idle.hint */
      "res.idle.body": "秒後回到首頁",
      "res.idle.hint": "輕觸畫面任一處，繼續查看",
      "kidle.hint": "輕觸畫面任一處，繼續操作", // 共用閒置倒數（js/kiosk-idle.js）：同意頁、訪客頁、健保卡頁的提示
      "res.report": "報告", // 不再使用（QR 說明只留 res.reportSub）
      "res.reportSub": "手機掃描看詳細內容",
      "res.reportAria.gait": "開啟行走測驗詳細報告",
      "res.reportAria.sppb": "開啟 SPPB 詳細報告",
      "res.demo": "示範",
      "res.demoAria": "示範：切換風險等級",
      "res.demoIdle": "模擬閒置",
      "res.pager": "頁面切換",
      "res.swipe": "左右滑動查看",
      "res.notFound": "找不到鑑測紀錄",
      "res.overview": "結果總覽", // 不再使用（SPPB 結果頁第一張卡改用 res.riskSub）
      "res.riskSub": "跌倒風險評估",
      "res.gaugeAria": "跌倒風險半圓圖",
      "res.viviK": "VIVIFRAIL 等級", // 不再使用（標籤上行改用 res.viviShort）
      "res.viviShort": "VIVIFRAIL",
      "res.viviAria": "VIVIFRAIL 等級 {l}，{name}",
      "res.scoreLabel": "SPPB 總分", // 結果總覽的總分列
      "res.outOf12": "滿分 12 分", // 不再使用（結果總覽改用 res.scoreLabel；卡片 2 只留「9 /12」）
      "res.peer.above": "優於 {n} 的 {range} 歲長者", // 同齡比較（{n} 百分比、{range} 5 歲年齡區間）
      "res.peer.aboveNoAge": "優於 {n} 同齡長者", // 拿不到年齡時
      "res.peer.range": "{a}~{b}", // 年齡區間（{a} 下限、{b} 上限）
      "res.peer.below": "低於 {n} 同齡長者", // 不再使用（一律寫「優於 X%」）
      "res.peer.behind": "落後 {n} 同齡長者", // 不再使用（一律寫「優於 X%」）
      "res.you": "您",
      "res.weaker": "表現較弱", // 不再使用（位置尺下方的 peer-ends 已移除）
      "res.middle": "中間", // 不再使用
      "res.stronger": "表現較好", // 不再使用
      "res.cardChart": "行動力評估 SPPB 評分",
      "res.cardData": "檢測數據 各項結果",
      "res.details": "詳細數據", // 不再使用（卡片 3 改用 res.testData）
      "res.testData": "檢測數據",
      "res.kindItems": "· 各項結果",
      "res.kindChart": "· 圖表", // 不再使用（卡片 2 改用 res.mobility、res.kindSppb）
      "res.mobility": "行動力評估",
      "res.kindSppb": "· SPPB 評分",
      "res.kindData": "· 數據", // 不再使用（卡片 3 改用 res.kindItems）
      "res.radarAria": "三項分數雷達圖",
      "res.balance": "平衡",
      "res.gait": "步行",
      "res.chair": "起坐",
      "res.measures": "測量數據", // 不再使用（卡片 3 拿掉小標）
      "res.m.walk": "步行速度",
      "res.m.chair": "五次起坐測試",
      "res.unable": "無法完成",
      "res.sec": "秒",
      "res.rec": "推薦商品",
      "res.recEmpty": "目前沒有推薦內容",
      "res.news": "最新消息",
      "res.newsEmpty": "目前沒有最新消息",
      "res.newsCta": "詳情請洽門市櫃檯",
      "res.video": "推薦影片",
      "res.videoEmpty": "目前沒有影片",
      "res.videoTap": "點一下觀看影片",
      "res.videoAria": "開啟影片播放視窗",
      "res.close": "關閉",
      "res.videoHint": "按「關閉」回到結果頁",
      "res.care": "照護服務",
      "res.careDanger": "危險等級建議",
      "res.careHigh": "高風險建議",
      "res.careOther": "{short}風險建議",
      "res.hotline": "諮詢專線",
      "res.qrDemo": "示意 QR，<br>正式版可掃描前往網站",
    },

    ja: {
      /* 鑑測紀錄、受測者頁共用（list.*）：場域卡、搜尋、日期格式、年齡、性別、日期滾輪 */
      "list.curField": "現在の会場",
      "list.switch": "切替",
      "list.noFieldTitle": "会場を選んでください",
      "list.pickField": "会場を選択",
      "list.fieldAria": "現在の会場：{name}（会場を切り替え）",
      "list.switchTitle": "会場を切り替え",
      "list.confirmField": "この会場にする",
      "list.switched": "{name} に切り替えました",
      "list.search": "名前で検索",
      "list.clearSearch": "検索をクリア",
      "list.close": "閉じる",
      "list.cancel": "キャンセル",
      "list.ok": "決定",
      "list.age": "{n}歳",
      "list.g.male": "男性",
      "list.g.female": "女性",
      "list.date": "{y}年{m}月{d}日",
      "list.dateMD": "{m}月{d}日",
      "list.dateShort": "{y}/{mm}/{dd}",
      "list.unitY": "{y}年",
      "list.unitM": "{m}月",
      "list.unitD": "{d}日",
      "list.wheelY": "年",
      "list.wheelM": "月",
      "list.wheelD": "日",
      /* 鑑測紀錄頁（report.html） */
      "rpt.docTitle": "建豐健康科技 - 測定記録",
      "rpt.title": "測定記録",
      "rpt.nfSub": "会場を選ぶと、その会場の測定記録を見られます",
      "rpt.testAria": "テストで絞り込む",
      "rpt.all": "すべて",
      "rpt.segGait": "歩行<span class=\"seg-long\">テスト</span>",
      "rpt.dateAria": "日付で絞り込む",
      "rpt.calAria": "日付で絞り込む（現在：{range}）",
      "rpt.allDates": "すべての日付",
      "rpt.today": "今日",
      "rpt.week": "今週",
      "rpt.month": "今月",
      "rpt.custom": "期間を指定",
      "rpt.customClear": "指定した期間をクリア",
      "rpt.rangeTitle": "期間を選択",
      "rpt.rangeTitlePhone": "日付で絞り込む",
      "rpt.quickAria": "クイック選択",
      "rpt.start": "開始日",
      "rpt.startShort": "開始",
      "rpt.end": "終了日",
      "rpt.endShort": "終了",
      "rpt.endErr": "終了日は開始日より後にしてください",
      "rpt.apply": "適用",
      "rpt.pickStart": "開始日を選択",
      "rpt.pickEnd": "終了日を選択",
      "rpt.test.sppb": "SPPB",
      "rpt.test.gait": "歩行テスト",
      "rpt.short.gait": "歩行",
      "rpt.rowAria": "{name} さんの{test}の結果を見る",
      "rpt.result": "測定結果",
      "rpt.count": "全 {n} 件",
      "rpt.countShort": "{n} 件",
      "rpt.emptyTitle": "測定記録はまだありません",
      "rpt.emptySub": "測定が終わるとここに表示されます",
      "rpt.noMatch": "条件に合う記録はありません",
      "rpt.noMatchSub": "検索や絞り込みの条件を変えてみてください",
      "rpt.clearFilters": "絞り込みを解除",
      "rpt.todayTag": "（今日）",
      "rpt.fieldSub": "記録を見る会場を選んでください",
      /* 受測者頁（subjects.html） */
      "sub.docTitle": "建豐健康科技 - 対象者管理",
      "sub.title": "対象者管理",
      "sub.add": "対象者を追加",
      "sub.nfSub": "会場を選ぶと、その会場の対象者を管理できます",
      "sub.found": "{n} 人見つかりました",
      "sub.total": "全 {n} 人",
      "sub.emptyTitle": "対象者はまだいません",
      "sub.emptySub": "右上の「対象者を追加」からリストに追加できます",
      "sub.noMatch": "該当する対象者がいません",
      "sub.noMatchSub": "別の名前で検索してください",
      "sub.fieldSub": "管理する会場を選んでください",
      "sub.sheetSub": "{field} の対象者リストに追加",
      "sub.name": "氏名",
      "sub.namePh": "氏名を入力",
      "sub.nameErr": "氏名を入力してください",
      "sub.gender": "性別",
      "sub.birth": "生年月日",
      "sub.birthPh": "生年月日を選んでください",
      "sub.birthErr": "生年月日を選んでください",
      "sub.phone": "携帯電話",
      "sub.optional": "任意",
      "sub.phoneErr": "09 から始まる 10 桁の携帯番号を入力してください",
      "sub.submit": "追加する",
      "sub.pickerTitle": "生年月日を選択",
      "sub.discardTitle": "追加をやめますか？",
      "sub.discardDesc": "入力した内容は保存されません",
      "sub.keep": "入力を続ける",
      "sub.discard": "やめる",
      "sub.added": "{name} さんを追加しました",
      /* 選擇場域面板（js/field-sheet.js） */
      "fs.title": "会場を選択",
      "fs.confirm": "この会場にする",
      "fs.close": "閉じる",
      "fs.search": "会場名で検索",
      "fs.clear": "検索をクリア",
      "fs.add": "追加",
      "fs.listAria": "会場",
      "fs.back": "会場リストに戻る",
      "fs.custom": "カスタム",
      "fs.picked": "選択中",
      "fs.editAria": "会場名を編集",
      "fs.recent": "最近使った会場",
      "fs.allN": "すべての会場（{n}）",
      "fs.results": "検索結果（{n}）",
      "fs.notFound": "「{q}」に一致する会場はありません",
      "fs.addQuery": "「{q}」を会場として追加",
      "fs.pickFirst": "会場を選んでください",
      "fs.addTitle": "会場を追加",
      "fs.editTitle": "会場名を編集",
      "fs.nameLabel": "会場名",
      "fs.namePh": "例：松山コミュニティケア拠点",
      "fs.addHint": "追加するとこの会場が選択されます",
      "fs.editHint": "保存すると、すべての画面に新しい名前が表示されます",
      "fs.save": "保存",
      "fs.addSelect": "追加して選択",
      "fs.renamed": "{name} に変更しました",
      "fs.errEmpty": "会場名を入力してください",
      "fs.errMax": "会場名は {n} 文字までです",
      "fs.errDup": "この会場はすでにあります",
      "fs.errNotCustom": "編集できるのはカスタム会場だけです",
      "fs.errNotFound": "この会場が見つかりません",
      /* 健保卡自動帶入（js/card-fill.js） */
      "cf.idle": "保険証を挿入すると、氏名・性別・生年月日が自動で入力されます",
      "cf.reading": "読み取り中…",
      "cf.done": "保険証から入力しました。内容を確認して「追加する」を押してください",
      "cf.demo": "読み取り（デモ）",
      "nav.menu": "メインメニュー",
      "nav.home": "測定",
      "nav.report": "記録",
      "nav.upload": "アップロード",
      "nav.subjects": "対象者",
      "nav.settings": "設定",
      "nav.pending": "アップロード（未送信 {n} 件）",
      "nav.wip": "「{name}」は準備中です",

      "home.docTitle": "建豐健康科技 - 測定ホーム",
      "home.morning": "おはようございます、",
      "home.afternoon": "こんにちは、",
      "home.evening": "こんばんは、",
      "home.kiosk": "ホーム",
      "home.output": "結果", // 不再使用
      "home.duration": "約{m}分",
      "home.start": "テスト開始",
      "test.sppb.name": "簡易身体\n機能評価",
      "test.sppb.desc": "SPPB",
      "test.sppb.output": "転倒リスク<wbr>評価", // 不再使用
      "test.gait.name": "歩行\nテスト",
      "test.gait.desc": "歩行分析",
      "test.gait.output": "歩行速度・<wbr>歩行レポート", // 不再使用

      "kiosk.docTitle": "建豐健康科技 - キオスク ウェルカム画面",
      "kiosk.docTitle.yixiang": "建豐健康科技 - キオスク ウェルカム画面（一祥）", // 合作夥伴歡迎頁（pages/kiosk-yixiang.html）
      "kiosk.docTitle.udcare": "建豐健康科技 - キオスク ウェルカム画面（通用福祉）", // 合作夥伴歡迎頁（pages/kiosk-udcare.html）
      "kiosk.title": "AI転倒リスク検査",
      "kiosk.expert": "専門家モード",
      "kiosk.step1": "健康保険証を<wbr>挿入",
      "kiosk.step2": "少し歩く",
      "kiosk.step3": "結果を見る",
      "kiosk.carousel": "検査のご案内",
      "kiosk.carouselRole": "カルーセル",
      "kiosk.slideRole": "ページ",
      "kiosk.tabUse": "ご利用の手順",
      "kiosk.tabHow": "検査のやり方",
      "kiosk.tabReport": "レポート紹介",
      "kiosk.useTitle": "たった3つの手順です",
      "kiosk.howTitle": "いつもの速さで<br />出発から到着まで歩くだけです",
      "kiosk.walkStart": "出発",
      "kiosk.walkEnd": "到着",
      "kiosk.sample": "見本",
      "kiosk.riskLevel": "転倒リスクレベル",
      "kiosk.riskLow": "やや低リスク",
      "kiosk.reportTitle": "検査が終わると<br />転倒リスクレポートを<br />お渡しします",
      "kiosk.report1": "リスクがひと目でわかります",
      "kiosk.report2": "QRコードでスマホに保存",
      "kiosk.report3": "あなた向けの改善アドバイス",
      "kiosk.guest": "ゲストモード",
      "kiosk.guestSub": "カード不要で<wbr>すぐ始められます",
      "kiosk.insert": "健康保険証を挿入",
      "kiosk.insertSub": "画面下のカードリーダーへ",
      "kiosk.insertAria": "健康保険証を画面下のカードリーダーに挿入してください",
      "kiosk.standby": "待機中",
      "kiosk.standbySub": "画面を2回タップすると再開します",
      /* 設定頁 */
      "set.docTitle": "建豐健康科技 - 設定",
      "set.title": "設定",
      "set.device": "デバイス",
      "set.general": "一般",
      "set.about": "情報",
      "set.language": "言語",
      "set.version": "バージョン",
      // 不再使用：設定頁的「測驗畫面樣式」已移除（測驗頁一律三欄式）；以下 set.style～set.styleChanged 保留不刪
      "set.style": "測定画面のスタイル",
      "set.styleNote": "タップでプレビュー。スマホとタブレットの両方に適用されます",
      "set.styleColumns": "3カラム",
      "set.styleColumnsDesc": "カメラは中央／<wbr />対象者と説明は両側",
      "set.styleStacked": "縦並び",
      "set.styleStackedDesc": "カメラは上／<wbr />説明とボタンは下",
      "set.pvColumns": "プレビュー：3カラム（カメラは中央）",
      "set.pvStacked": "プレビュー：縦並び（カメラは上）",
      "set.pvFrame": "測定画面のプレビュー",
      "set.pvUse": "このスタイルを使う",
      "set.pvCurrent": "使用中",
      "set.pvClose": "閉じる",
      "set.styleChanged": "{name}に変更しました",
      "set.layout": "画面レイアウト", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutAuto": "自動", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutKiosk": "キオスク版", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutPhone": "スマホ版", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutNote": "自動：画面の幅に合わせて切り替えます。スマホ版は現在、対象者リストと測定画面に適用されます。", // 不再使用（設定頁「畫面版面」已移除）
      /* 裝置：待機／關機確認視窗（js/confirm-dialog.js，設定頁與一體機歡迎頁共用） */
      "dev.sleep": "スリープ",
      "dev.shutdown": "電源オフ",
      "dev.shutdownNote": "電源を切った後に再起動するには、電源プラグを抜いてから差し直してください。", // 設定頁關機列下方的說明
      "dev.sleepEyebrow": "デバイス・スリープ",
      "dev.shutdownEyebrow": "デバイス・電源オフ",
      "dev.sleepTitle": "スリープしますか？",
      "dev.sleepBody": "「OK」を押すと、画面は一時停止します。",
      "dev.shutdownTitle": "電源を切りますか？",
      "dev.shutdownBody": "「OK」を押すと、デバイスの電源が切れます。", // 不再使用（關機視窗不顯示說明）
      "dev.wakeLabel": "復帰方法",
      "dev.wakeText": "画面をダブルタップ",
      "dev.cancel": "キャンセル",
      /* 插入健保卡：先選場域、再選測驗（pages/home.html、mobile/pages/home.html；畫面與讀屏都不顯示姓名） */
      "card.read": "保険証を読み取りました",
      "card.pickField": "会場を選んでください",
      "card.next": "次へ",
      "card.field": "会場",
      "card.ask": "どのテストを行いますか？",
      "card.testSppb": "簡易身体機能評価（SPPB）", // 不再使用（選擇測驗改成單選：card.optSppb＋card.subSppb）
      "card.testGait": "歩行テスト", // 選項名稱（副標 card.subGait）
      "card.optSppb": "簡易身体機能評価",
      "card.subSppb": "SPPB・椅子立ち上がり・バランス・歩行の3項目",
      "card.subGait": "歩行分析・少し歩くだけ",
      "card.start": "測定を開始",
      "card.back": "戻る",
      "card.cancel": "キャンセル",
      "card.demo": "保険証挿入（デモ）",
      "dev.ok": "OK",

      /* 專家模式「聲明」 */
      "notice.title": "声明",
      "notice.p1": "{co}が開発した AI 動態骨格測定アプリをご利用いただき、ありがとうございます。正確な測定サービスを提供するため、本アプリでは特定の個人情報の収集および録画へのご同意をお願いしております。これらは分析・判定の目的にのみ使用されます。",
      "notice.p2": "ご本人の同意がない限り、当社がお客様の個人情報を第三者に提供することはありません。お客様は、当社に対してご自身の個人情報の開示、訂正、削除を求めることができます。",
      "notice.p3": "本アプリは、個人情報の取り扱いについて、EU一般データ保護規則（GDPR）の原則に準拠しています。ご不明な点がございましたら、当社のデータ保護責任者（DPO）までお問い合わせください。",
      "notice.p4": "本サービス規約には中華民国（台湾）の法律が適用され、紛争については台湾台北地方裁判所を第一審の管轄裁判所とします。",
      "notice.agree": "同意する",
      "notice.decline": "同意しない",
      "unlock.title": "安全のお知らせ",
      "unlock.body": "安全に測定を行うため、測定中は必ず付き添いの方が同伴してください。スタッフにロック解除をご依頼ください。",
      "unlock.label": "ロック解除パスワード",
      "unlock.placeholder": "パスワードを入力",
      "unlock.ok": "確認",
      "unlock.show": "パスワードを表示",
      "unlock.hide": "パスワードを隠す",

      /* 測驗完成彈窗（assess.html） */
      "finish.title": "検査完了",
      "finish.question": "歩行時に補助具を\n使用しましたか？",
      "finish.no": "いいえ",
      "finish.yes": "はい",
      "finish.submit": "結果を送信",
      "finish.retake": "やり直す",
      "finish.hint": "補助具の使用を先にお答えください", // 狀態字一行放得下（390 寬 16px）
      "finish.chosenYes": "「はい」を選択しました",
      "finish.chosenNo": "「いいえ」を選択しました",
      "assess.balNow": "{name}・{n} 秒キープ",

      /* 一體機同意頁、隱私權政策（kiosk-consent.html）。注意：同意頁與政策的外文翻譯要經過法務確認 */
      "consent.docTitle": "建豐健康科技 - 個人情報の収集および検査への同意",
      "consent.title": "個人情報の収集および検査への同意",
      "consent.intro": "本検査の実施にあたり、次のことを行います：",
      "consent.item1": "基本情報の収集",
      "consent.item2": "歩行の様子を録画",
      "consent.item3": "AIによる歩行とバランスの分析",
      "consent.item4": "転倒リスク評価の作成",
      "consent.note": "＊本結果は健康評価の参考であり、医療診断ではありません。",
      "consent.attach": "添付",
      "consent.policy": "プライバシーポリシー全文",
      "consent.policySub": "全{n}条・タップして全文を表示",
      "consent.view": "表示",
      "consent.decline": "同意せずに終了",
      "consent.agree": "内容を理解し\n同意する",
      "consent.agreeSub": "タップして確認",
      "policy.title": "プライバシーポリシー",
      "policy.close": "閉じる",
      "policy.langNote": "※日本語版は準備中です。",

      /* 鑑測結果頁（result.html、result-gait.html）：js/result-common.js、各頁 data-i18n */
      "res.docTitle.gait": "建豐健康科技 - 歩行テストの結果",
      "res.docTitle.sppb": "建豐健康科技 - SPPB の結果",
      "res.home": "ホームへ戻る",
      "res.homeKiosk": "キオスク画面へ戻る",
      "res.back": "対象者リスト",
      "res.idle.body": "秒後にホームへ戻ります",
      "res.idle.hint": "画面のどこかに触れると続けて見られます",
      "kidle.hint": "画面のどこかに触れると操作を続けられます",
      "res.report": "レポート",
      "res.reportSub": "スマホで読み取って詳細を確認",
      "res.reportAria.gait": "歩行テストの詳細レポートを開く",
      "res.reportAria.sppb": "SPPB の詳細レポートを開く",
      "res.demo": "デモ",
      "res.demoAria": "デモ：リスクレベルの切り替え",
      "res.demoIdle": "放置をシミュレート",
      "res.pager": "ページ切り替え",
      "res.swipe": "左右にスワイプ",
      "res.notFound": "測定記録が見つかりません",
      "res.overview": "結果の概要", // 不再使用
      "res.riskSub": "転倒リスク評価",
      "res.gaugeAria": "転倒リスクの半円グラフ",
      "res.viviK": "VIVIFRAIL レベル", // 不再使用
      "res.viviShort": "VIVIFRAIL",
      "res.viviAria": "VIVIFRAIL レベル {l}、{name}",
      "res.outOf12": "満点 12 点",
      "res.scoreLabel": "SPPB 合計点",
      "res.peer.above": "{range}歳の方の {n} より上", // 同齡比較（{n} 百分比、{range} 5 歲年齡區間）
      "res.peer.aboveNoAge": "同年代の {n} より上", // 拿不到年齡時
      "res.peer.range": "{a}〜{b}", // 年齡區間（{a} 下限、{b} 上限）
      "res.peer.below": "同年代の {n} より下", // 不再使用（一律寫「優於 X%」）
      "res.peer.behind": "同年代の {n} に及ばない", // 不再使用（一律寫「優於 X%」）
      "res.you": "あなた",
      "res.weaker": "低め", // 不再使用（位置尺下方的 peer-ends 已移除）
      "res.middle": "中間", // 不再使用
      "res.stronger": "高め", // 不再使用
      "res.cardChart": "移動能力評価 SPPB スコア",
      "res.cardData": "測定データ 項目別の結果",
      "res.details": "詳細データ",
      "res.testData": "測定データ",
      "res.kindItems": "· 項目別の結果",
      "res.kindChart": "· グラフ",
      "res.mobility": "移動能力評価",
      "res.kindSppb": "· SPPB スコア",
      "res.kindData": "· 数値",
      "res.radarAria": "3項目の点数のレーダーチャート",
      "res.balance": "バランス",
      "res.gait": "歩行",
      "res.chair": "椅子立ち上がり",
      "res.measures": "測定データ",
      "res.m.walk": "歩行速度",
      "res.m.chair": "5回立ち上がりテスト",
      "res.unable": "実施不可",
      "res.sec": "秒",
      "res.rec": "おすすめ商品",
      "res.recEmpty": "現在おすすめはありません",
      "res.news": "お知らせ",
      "res.newsEmpty": "お知らせはありません",
      "res.newsCta": "詳しくは店頭カウンターへ",
      "res.video": "おすすめ動画",
      "res.videoEmpty": "動画はありません",
      "res.videoTap": "タップして動画を見る",
      "res.videoAria": "動画の再生画面を開く",
      "res.close": "閉じる",
      "res.videoHint": "「閉じる」を押すと結果画面に戻ります",
      "res.care": "介護サービス",
      "res.careDanger": "危険レベル向け",
      "res.careHigh": "高リスク向け",
      "res.careOther": "{short}リスク向け",
      "res.hotline": "相談ダイヤル",
      "res.qrDemo": "サンプルの QR です。<br>正式版では読み取ってサイトを開けます",
    },

    en: {
      /* 鑑測紀錄、受測者頁共用（list.*）：場域卡、搜尋、日期格式、年齡、性別、日期滾輪 */
      "list.curField": "Current site",
      "list.switch": "Change",
      "list.noFieldTitle": "Please choose a site",
      "list.pickField": "Choose a site",
      "list.fieldAria": "Current site: {name}. Change site",
      "list.switchTitle": "Change site",
      "list.confirmField": "Confirm site",
      "list.switched": "Switched to {name}",
      "list.search": "Search by name",
      "list.clearSearch": "Clear search",
      "list.close": "Close",
      "list.cancel": "Cancel",
      "list.ok": "OK",
      "list.age": "{n} yrs",
      "list.g.male": "Male",
      "list.g.female": "Female",
      "list.date": "{mon} {d}, {y}",
      "list.dateMD": "{mon} {d}",
      "list.dateShort": "{y}/{mm}/{dd}",
      "list.unitY": "{y}",
      "list.unitM": "{mon}",
      "list.unitD": "{d}",
      "list.wheelY": "Year",
      "list.wheelM": "Month",
      "list.wheelD": "Day",
      /* 鑑測紀錄頁（report.html） */
      "rpt.docTitle": "建豐健康科技 - Records",
      "rpt.title": "Records",
      "rpt.nfSub": "Choose a site to see its assessment records",
      "rpt.testAria": "Filter by test",
      "rpt.all": "All",
      "rpt.segGait": "Walk<span class=\"seg-long\">ing test</span>",
      "rpt.dateAria": "Filter by date",
      "rpt.calAria": "Filter by date (now: {range})",
      "rpt.allDates": "All dates",
      "rpt.today": "Today",
      "rpt.week": "This week",
      "rpt.month": "This month",
      "rpt.custom": "Custom",
      "rpt.customClear": "Clear custom dates",
      "rpt.rangeTitle": "Choose a date range",
      "rpt.rangeTitlePhone": "Filter by date",
      "rpt.quickAria": "Quick select",
      "rpt.start": "Start date",
      "rpt.startShort": "Start",
      "rpt.end": "End date",
      "rpt.endShort": "End",
      "rpt.endErr": "End date can't be before the start date",
      "rpt.apply": "Apply",
      "rpt.pickStart": "Choose start date",
      "rpt.pickEnd": "Choose end date",
      "rpt.test.sppb": "SPPB",
      "rpt.test.gait": "Walking test",
      "rpt.short.gait": "Walk",
      "rpt.rowAria": "View {name}'s {test} results",
      "rpt.result": "Results",
      "rpt.count": "{n} records",
      "rpt.countShort": "{n} records",
      "rpt.emptyTitle": "No records yet",
      "rpt.emptySub": "Completed assessments will appear here",
      "rpt.noMatch": "No matching records",
      "rpt.noMatchSub": "Try changing your search or filters",
      "rpt.clearFilters": "Clear filters",
      "rpt.todayTag": " (Today)",
      "rpt.fieldSub": "Choose a site to view its records",
      /* 受測者頁（subjects.html） */
      "sub.docTitle": "建豐健康科技 - Subjects",
      "sub.title": "Subjects",
      "sub.add": "Add subject",
      "sub.nfSub": "Choose a site to manage its subjects",
      "sub.found": "{n} found",
      "sub.total": "{n} subjects",
      "sub.emptyTitle": "No subjects yet",
      "sub.emptySub": "Tap “Add subject” at the top right to add someone",
      "sub.noMatch": "No matching subjects",
      "sub.noMatchSub": "Try a different name",
      "sub.fieldSub": "Choose a site to manage",
      "sub.sheetSub": "Add to the subject list for {field}",
      "sub.name": "Name",
      "sub.namePh": "Enter a name",
      "sub.nameErr": "Please enter a name",
      "sub.gender": "Sex",
      "sub.birth": "Date of birth",
      "sub.birthPh": "Choose a date of birth",
      "sub.birthErr": "Please choose a date of birth",
      "sub.phone": "Mobile",
      "sub.optional": "Optional",
      "sub.phoneErr": "Enter a 10-digit mobile number starting with 09",
      "sub.submit": "Add",
      "sub.pickerTitle": "Choose date of birth",
      "sub.discardTitle": "Discard this new subject?",
      "sub.discardDesc": "What you've entered won't be saved",
      "sub.keep": "Keep editing",
      "sub.discard": "Discard",
      "sub.added": "Added {name}",
      /* 選擇場域面板（js/field-sheet.js） */
      "fs.title": "Choose a site",
      "fs.confirm": "Confirm site",
      "fs.close": "Close",
      "fs.search": "Search sites",
      "fs.clear": "Clear search",
      "fs.add": "Add",
      "fs.listAria": "Sites",
      "fs.back": "Back to site list",
      "fs.custom": "Custom",
      "fs.picked": "Selected",
      "fs.editAria": "Edit site name",
      "fs.recent": "Recent",
      "fs.allN": "All sites ({n})",
      "fs.results": "Results ({n})",
      "fs.notFound": "No sites match “{q}”",
      "fs.addQuery": "Add “{q}” as a site",
      "fs.pickFirst": "Please choose a site",
      "fs.addTitle": "Add site",
      "fs.editTitle": "Edit site",
      "fs.nameLabel": "Site name",
      "fs.namePh": "e.g. Songshan Community Care Center",
      "fs.addHint": "This site will be selected after you add it",
      "fs.editHint": "The new name will appear everywhere after you save",
      "fs.save": "Save",
      "fs.addSelect": "Add and select",
      "fs.renamed": "Renamed to {name}",
      "fs.errEmpty": "Please enter a site name",
      "fs.errMax": "Site names can be up to {n} characters",
      "fs.errDup": "This site already exists",
      "fs.errNotCustom": "Only custom sites can be edited",
      "fs.errNotFound": "Site not found",
      /* 健保卡自動帶入（js/card-fill.js） */
      "cf.idle": "Insert a health insurance card to fill in name, sex and date of birth",
      "cf.reading": "Reading…",
      "cf.done": "Filled in from the card. Check the details, then tap “Add”.",
      "cf.demo": "Simulate card",
      "nav.menu": "Main menu",
      "nav.home": "Assess",
      "nav.report": "Records",
      "nav.upload": "Upload",
      "nav.subjects": "Subjects",
      "nav.settings": "Settings",
      "nav.pending": "Upload ({n} pending)",
      "nav.wip": "\"{name}\" is coming soon",

      "home.docTitle": "建豐健康科技 - Assessment home",
      "home.morning": "Good morning,",
      "home.afternoon": "Good afternoon,",
      "home.evening": "Good evening,",
      "home.kiosk": "Home",
      "home.output": "Output", // 不再使用
      "home.duration": "About {m} min",
      "home.start": "Start test",
      "test.sppb.name": "Physical\nFunction Test",
      "test.sppb.desc": "SPPB",
      "test.sppb.output": "Fall risk assessment", // 不再使用
      "test.gait.name": "Walking\ntest",
      "test.gait.desc": "Gait analysis",
      "test.gait.output": "Gait speed &amp;&nbsp;gait&nbsp;report", // 不再使用

      "kiosk.docTitle": "建豐健康科技 - Kiosk Welcome",
      "kiosk.docTitle.yixiang": "建豐健康科技 - Kiosk Welcome (一祥)", // 合作夥伴歡迎頁（pages/kiosk-yixiang.html）
      "kiosk.docTitle.udcare": "建豐健康科技 - Kiosk Welcome (通用福祉)", // 合作夥伴歡迎頁（pages/kiosk-udcare.html）
      "kiosk.title": "AI Fall Risk Assessment",
      "kiosk.expert": "Expert Mode",
      "kiosk.step1": "Insert NHI&nbsp;card",
      "kiosk.step2": "Take a short&nbsp;walk",
      "kiosk.step3": "See your results",
      "kiosk.carousel": "About the assessment",
      "kiosk.carouselRole": "carousel",
      "kiosk.slideRole": "slide",
      "kiosk.tabUse": "How to use",
      "kiosk.tabHow": "How it works",
      "kiosk.tabReport": "Your report",
      "kiosk.useTitle": "Just three steps",
      "kiosk.howTitle": "Walk at your usual pace<br />from start to finish. That's it!",
      "kiosk.walkStart": "Start",
      "kiosk.walkEnd": "End",
      "kiosk.sample": "Sample",
      "kiosk.riskLevel": "Fall risk level",
      "kiosk.riskLow": "Slightly low",
      "kiosk.reportTitle": "Get your fall risk<br />report right away",
      "kiosk.report1": "Risk level at a glance",
      "kiosk.report2": "Scan the QR code to keep it",
      "kiosk.report3": "Tips made just for you",
      "kiosk.guest": "Guest mode",
      "kiosk.guestSub": "No card needed,<br />start right away",
      "kiosk.insert": "Insert NHI card",
      "kiosk.insertSub": "Card reader below the screen",
      "kiosk.insertAria": "Please insert your NHI card into the card reader below the screen",
      "kiosk.standby": "Standby",
      "kiosk.standbySub": "Double-tap the screen to wake",
      /* 設定頁 */
      "set.docTitle": "建豐健康科技 - Settings",
      "set.title": "Settings",
      "set.device": "Device",
      "set.general": "General",
      "set.about": "About",
      "set.language": "Language",
      "set.version": "Version",
      // 不再使用：設定頁的「測驗畫面樣式」已移除（測驗頁一律三欄式）；以下 set.style～set.styleChanged 保留不刪
      "set.style": "Test screen style",
      "set.styleNote": "Tap to preview. Applies to both phones and tablets.",
      "set.styleColumns": "Three-column",
      "set.styleColumnsDesc": "Camera in the middle / person and guide on the sides",
      "set.styleStacked": "Stacked",
      "set.styleStackedDesc": "Camera on top / guide and buttons below",
      "set.pvColumns": "Preview: Three-column (camera in the middle)",
      "set.pvStacked": "Preview: Stacked (camera on top)",
      "set.pvFrame": "Test screen preview",
      "set.pvUse": "Use this style",
      "set.pvCurrent": "Currently in use",
      "set.pvClose": "Close",
      "set.styleChanged": "Changed to {name}",
      "set.layout": "Screen layout", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutAuto": "Auto", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutKiosk": "Kiosk", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutPhone": "Phone", // 不再使用（設定頁「畫面版面」已移除）
      "set.layoutNote": "Auto switches by screen width. The phone layout currently applies to the subject list and test screens.", // 不再使用（設定頁「畫面版面」已移除）
      /* 裝置：待機／關機確認視窗（js/confirm-dialog.js，設定頁與一體機歡迎頁共用） */
      "dev.sleep": "Sleep",
      "dev.shutdown": "Shut Down",
      "dev.shutdownNote": "After shutting down, unplug the power cord and plug it back in to restart.", // 設定頁關機列下方的說明
      "dev.sleepEyebrow": "Device · Sleep",
      "dev.shutdownEyebrow": "Device · Shut down",
      "dev.sleepTitle": "Put the device to sleep?",
      "dev.sleepBody": "After you tap \"OK\", the screen will pause.",
      "dev.shutdownTitle": "Shut down the device?",
      "dev.shutdownBody": "After you tap \"OK\", the device will shut down.", // 不再使用（關機視窗不顯示說明）
      "dev.wakeLabel": "To wake",
      "dev.wakeText": "Double-tap the screen",
      "dev.cancel": "Cancel",
      /* 插入健保卡：先選場域、再選測驗（pages/home.html、mobile/pages/home.html；畫面與讀屏都不顯示姓名） */
      "card.read": "Health insurance card read",
      "card.pickField": "Please choose a site",
      "card.next": "Next",
      "card.field": "Site",
      "card.ask": "Which test would you like to do?",
      "card.testSppb": "Physical Function Test (SPPB)", // 不再使用（選擇測驗改成單選：card.optSppb＋card.subSppb）
      "card.testGait": "Walking test", // 選項名稱（副標 card.subGait）
      "card.optSppb": "Physical Function Test",
      "card.subSppb": "SPPB · chair stand, balance, walk",
      "card.subGait": "Gait analysis · just a short walk",
      "card.start": "Start test",
      "card.back": "Back",
      "card.cancel": "Cancel",
      "card.demo": "Simulate card insert",
      "dev.ok": "OK",

      /* 專家模式「聲明」 */
      "notice.title": "Notice",
      "notice.p1": "Thank you for using the AI Motion Skeleton Assessment app developed by {co}. To provide accurate assessments, this app asks for your consent to collect certain personal data and record video, which are used only for analysis and interpretation.",
      "notice.p2": "We will not provide your personal data to any third party without your consent. You have the right to ask us to provide, correct, or delete your personal data.",
      "notice.p3": "This app follows the personal data processing principles of the EU General Data Protection Regulation (GDPR). If you have any questions, please contact our Data Protection Officer (DPO).",
      "notice.p4": "These terms of service are governed by the laws of the Republic of China (Taiwan), and the Taiwan Taipei District Court shall be the court of first instance for any disputes.",
      "notice.agree": "Agree",
      "notice.decline": "Decline",
      "unlock.title": "Safety reminder",
      "unlock.body": "For safety, someone must accompany you during the assessment. Please ask a staff member to unlock it.",
      "unlock.label": "Unlock password",
      "unlock.placeholder": "Enter password",
      "unlock.ok": "Confirm",
      "unlock.show": "Show password",
      "unlock.hide": "Hide password",

      /* 測驗完成彈窗（assess.html） */
      "finish.title": "Test Complete",
      "finish.question": "Did you use a walking aid?",
      "finish.no": "No",
      "finish.yes": "Yes",
      "finish.submit": "Submit Results",
      "finish.retake": "Retake",
      "finish.hint": "Please answer Yes or No first",
      "finish.chosenYes": "You selected \u201cYes\u201d",
      "finish.chosenNo": "You selected \u201cNo\u201d",
      "assess.balNow": "{name} · hold {n} s",

      /* 一體機同意頁、隱私權政策（kiosk-consent.html）。注意：同意頁與政策的外文翻譯要經過法務確認 */
      "consent.docTitle": "建豐健康科技 - Consent to Data Collection and Testing",
      "consent.title": "Consent to Data Collection and Testing",
      "consent.intro": "To complete this test, we will:",
      "consent.item1": "Collect your basic information",
      "consent.item2": "Record video of your walking",
      "consent.item3": "Use AI to analyze gait and balance",
      "consent.item4": "Generate a fall risk assessment",
      "consent.note": "* Results are for health reference only and are not a medical diagnosis.",
      "consent.attach": "Attachment",
      "consent.policy": "Full Privacy Policy",
      "consent.policySub": "{n} sections · Tap to read",
      "consent.view": "View",
      "consent.decline": "Decline and Exit",
      "consent.agree": "I Agree",
      "consent.agreeSub": "Tap to confirm",
      "policy.title": "Privacy Policy",
      "policy.close": "Close",
      "policy.langNote": "※ English version coming soon.",

      /* 鑑測結果頁（result.html、result-gait.html）：js/result-common.js、各頁 data-i18n */
      "res.docTitle.gait": "建豐健康科技 - Walking Test Results",
      "res.docTitle.sppb": "建豐健康科技 - SPPB Results",
      "res.home": "Back to home",
      "res.homeKiosk": "Back to kiosk",
      "res.back": "Subject list",
      "res.idle.body": "seconds until returning home",
      "res.idle.hint": "Touch anywhere to keep viewing",
      "kidle.hint": "Touch anywhere to continue",
      "res.report": "Report",
      "res.reportSub": "Scan for full details",
      "res.reportAria.gait": "Open the detailed walking test report",
      "res.reportAria.sppb": "Open the detailed SPPB report",
      "res.demo": "Demo",
      "res.demoAria": "Demo: switch risk level",
      "res.demoIdle": "Simulate idle",
      "res.pager": "Page navigation",
      "res.swipe": "Swipe to see more",
      "res.notFound": "Record not found",
      "res.overview": "Results Overview", // 不再使用
      "res.riskSub": "Fall risk assessment",
      "res.gaugeAria": "Fall risk gauge",
      "res.viviK": "VIVIFRAIL level", // 不再使用
      "res.viviShort": "VIVIFRAIL",
      "res.viviAria": "VIVIFRAIL level {l}: {name}",
      "res.outOf12": "Out of 12 points",
      "res.scoreLabel": "SPPB total score",
      "res.peer.above": "Better than {n} of people aged {range}", // 同齡比較（{n} 百分比、{range} 5 歲年齡區間）
      "res.peer.aboveNoAge": "Better than {n} of peers", // 拿不到年齡時
      "res.peer.range": "{a}–{b}", // 年齡區間（{a} 下限、{b} 上限）
      "res.peer.below": "Below {n} of peers", // 不再使用（一律寫「優於 X%」）
      "res.peer.behind": "Behind {n} of peers", // 不再使用（一律寫「優於 X%」）
      "res.you": "You",
      "res.weaker": "Weaker", // 不再使用（位置尺下方的 peer-ends 已移除）
      "res.middle": "Middle", // 不再使用
      "res.stronger": "Stronger", // 不再使用
      "res.cardChart": "Mobility assessment: SPPB score",
      "res.cardData": "Test data: results by item",
      "res.details": "Details",
      "res.testData": "Test data",
      "res.kindItems": "· Results by item",
      "res.kindChart": "· Chart",
      "res.mobility": "Mobility assessment",
      "res.kindSppb": "· SPPB score",
      "res.kindData": "· Data",
      "res.radarAria": "Radar chart of the three test scores",
      "res.balance": "Balance",
      "res.gait": "Gait",
      "res.chair": "Chair stand",
      "res.measures": "Measurements",
      "res.m.walk": "Gait speed",
      "res.m.chair": "Five chair stands",
      "res.unable": "Unable",
      "res.sec": "s",
      "res.rec": "Recommended Product",
      "res.recEmpty": "No recommendation available",
      "res.news": "News",
      "res.newsEmpty": "No news yet",
      "res.newsCta": "Ask at the store counter for details",
      "res.video": "Recommended Video",
      "res.videoEmpty": "No video available",
      "res.videoTap": "Tap to watch",
      "res.videoAria": "Open the video player",
      "res.close": "Close",
      "res.videoHint": "Tap “Close” to return to your results",
      "res.care": "Care Services",
      "res.careDanger": "For danger level",
      "res.careHigh": "For high risk",
      "res.careOther": "For {short} risk",
      "res.hotline": "Hotline",
      "res.qrDemo": "Sample QR.<br>Scannable in the final version",
    },
  };
  const LANGS = Object.keys(DICT);
  const DEFAULT = "zh-TW";
  const FULL = document.documentElement.hasAttribute("data-app-i18n"); // 整頁翻譯

  function stored() {
    try {
      const v = sessionStorage.getItem("kf.lang");
      if (LANGS.includes(v)) return v;
    } catch (e) {}
    return DEFAULT;
  }
  let lang = stored();

  const has = (key) => key in DICT[DEFAULT];
  function t(key, params) {
    const s = DICT[lang][key] ?? DICT[DEFAULT][key] ?? key;
    return params ? s.replace(/\{(\w+)\}/g, (m, k) => params[k] ?? m) : s;
  }

  /* 日文字型：切到日文才載入（css/app-i18n.css 讓它優先） */
  let jaFonts = false;
  function loadJaFonts() {
    if (jaFonts) return;
    jaFonts = true;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@500;700&family=Noto+Serif+JP:wght@600&display=swap";
    link.onload = () =>
      requestAnimationFrame(() => document.fonts?.ready.then(() => document.dispatchEvent(new Event("app:fontsready"))));
    document.head.appendChild(link);
  }
  function applyLang() {
    const root = document.documentElement;
    if (FULL) root.lang = lang;
    root.dataset.navLang = lang; // 導覽列的字級與行數
    if (lang === "ja") loadJaFonts();
  }

  function apply(root = document) {
    root.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    root.querySelectorAll("[data-i18n-html]").forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    root.querySelectorAll("[data-i18n-attr]").forEach((el) =>
      el.dataset.i18nAttr.split(";").forEach((pair) => {
        const [attr, key] = pair.split(":");
        el.setAttribute(attr.trim(), t(key.trim()));
      }),
    );
  }

  function sync() {
    const next = stored();
    if (next === lang) return;
    lang = next;
    applyLang();
    apply();
    document.dispatchEvent(new CustomEvent("app:langchange", { detail: { lang } }));
  }

  applyLang();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => apply());
  else apply();
  document.addEventListener("kf:langchange", sync);
  // 從瀏覽器上一頁回來（頁面快取）：語系可能已在別頁改變
  addEventListener("pageshow", (e) => e.persisted && sync());

  window.t = t;
  window.AppI18n = { LANGS, t, has, apply, get lang() { return lang; } };
})();
