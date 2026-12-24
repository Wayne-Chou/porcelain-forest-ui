// 行動版：由一體機版 js/video.js 複製，內容相同（後台資料 kf.admin.* 與一體機共用；圖片在 mobile/img/）
/* =========================================================
 * 推薦影片（共用資料）：詳細報告（detail-gait.html、detail-sppb.html 的推薦影片區塊）、鑑測結果頁（result.html、result-gait.html 的影片卡）
 *   id：YouTube 影片 id；沒有 id 時兩邊都不顯示影片
 *   title：影片標題，依語系的 { "zh-TW", ja, en }（也接受單一字串）；空字串時不顯示標題那一行
 *   desc：說明文字，格式同 title（目前畫面上還沒有用到）
 *   都用 js/pick-lang.js 的 pickLang 取值：缺的語系退回 zh-TW
 * ========================================================= */
const KF_VIDEO = {
  id: "ugWW7nimKUI",
  title: { "zh-TW": "", ja: "", en: "" },
  desc: { "zh-TW": "", ja: "", en: "" },
};

// 依語系取標題、說明（js/pick-lang.js 的 pickLang；缺的語系退回 zh-TW）
const videoTitleOf = (v, lang) => pickLang(v?.title, lang);
const videoDescOf = (v, lang) => pickLang(v?.desc, lang);
