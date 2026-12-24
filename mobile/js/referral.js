// 行動版：由一體機版 js/referral.js 複製，內容相同（後台資料 kf.admin.* 與一體機共用；圖片在 mobile/img/）
/* =========================================================
 * 照護服務轉介（共用資料）：鑑測結果頁（危險等級時多一張「照護服務」卡）、詳細報告（行動建議下方的深綠橫幅）
 *   levels：要顯示的風險等級（1–5 = 低…危險），目前只有 5（危險）
 *   文字欄位可以是字串，或多語物件 { "zh-TW", ja, en }（js/pick-lang.js 的 pickLang 取值，缺的語系退回 zh-TW）
 *   headline 是固定的引導句；name、points、hours 是合作平台提供的內容；目前全部都有三語（後台只輸入單一字串時，其他語系退回繁中並維持繁中字型）
 *   headline 可用 \n 換行；url 只在詳細頁做成按鈕，結果頁只顯示網址文字（一體機、專家 iPad 都不可以跳離檢測流程）
 * getReferral(level)：先讀 localStorage「kf.admin.referral」（之後的後台寫入；這次不做寫入），沒有就用預設值；
 *   level 不在 levels 裡時回傳 null
 * ========================================================= */
const KF_REFERRAL = {
  levels: [5],
  name: { "zh-TW": "全台照護服務平台", ja: "台湾全土の介護サービスプラットフォーム", en: "Taiwan-wide Care Service Platform" },
  headline: { "zh-TW": "需要有人\n在旁照顧嗎？", ja: "そばで支えてくれる人が\n必要ですか？", en: "Need someone\nto help care for you?" },
  points: [
    { "zh-TW": "居家照護、醫院看護與陪伴", ja: "在宅介護、病院での看護・付き添い", en: "Home care, hospital care and companionship" },
    { "zh-TW": "照服員媒合，可快速安排", ja: "介護スタッフをマッチングし、迅速に手配", en: "Caregiver matching with fast arrangement" },
    { "zh-TW": "線上照護日誌，家人隨時掌握", ja: "オンライン介護日誌で、ご家族もいつでも確認", en: "Online care journal keeps family updated" },
  ],
  url: "https://nurseaide.simpler.com.tw/",
  phone: "03-561-5265",
  hours: { "zh-TW": "週一至週五 09:00–18:00", ja: "月〜金 09:00–18:00", en: "Mon–Fri 09:00–18:00" },
};
// 結果頁的 QR：目前是示範圖片（img/qrcode-demo.png），true 時 QR 下方加「示意 QR」小字
// TODO：正式版要產生內容是 url 的 QR（這次不加 QR 套件），完成後改成 false
const QR_DEMO = true;

function getReferral(level) {
  let data = null;
  try {
    const v = JSON.parse(localStorage.getItem("kf.admin.referral"));
    if (v && typeof v === "object") data = v;
  } catch (e) {}
  const r = data ?? KF_REFERRAL;
  return Array.isArray(r.levels) && r.levels.map(Number).includes(Number(level)) && r.name ? r : null;
}
// 顯示用的網址文字：去掉 https:// 和結尾的 /
const referralUrlText = (url) => String(url || "").replace(/^https?:\/\//i, "").replace(/\/+$/, "");
