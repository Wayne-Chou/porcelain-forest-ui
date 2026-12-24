// 行動版：由一體機版 js/news.js 複製，內容相同（後台資料 kf.admin.* 與一體機共用；圖片在 mobile/img/）
/* =========================================================
 * 最新消息（共用）：詳細報告（detail-gait.html、detail-sppb.html）、鑑測結果頁（result-gait.html）
 * 樣式在 css/news.css
 *
 *   KF_NEWS                    預設消息：{ title, body, image, date, published }（對應之後的後台欄位）
 *   getLatestNews()            已上架中最新的一則（先讀 localStorage「kf.admin.news」）；詳細頁預覽、結果頁第 3 張卡都用它
 *   newsText(news)             詳細頁用的內文：body（相容 API 的 content）
 *   buildNewsContent(box, text) 依換行切行：含「：」或「:」的行拆成「項目／內容」；沒有冒號的行接在上一項內容後面換行，
 *                               前面還沒有項目時獨立成一段。一律用 textContent。半形冒號在數字之間（9:00）或網址（https://）不當作分隔
 * 標題與內容是店家輸入的內容：欄位可以是多語物件 { "zh-TW", ja, en }，或單一字串（後台只輸入一種語言時）；
 * 一律用 js/pick-lang.js 的 pickLang 取值（字串直接回傳；缺的語系退回 zh-TW，並由 langAttr／setLangText 標 lang="zh-Hant" 維持繁中字型）
 * ========================================================= */

// 預設消息（之後由後台維護）：{ title（≤30 字）, body（≤300 字，可換行）, image（選填，一張）, date（系統帶入發布時間）, published }
const KF_NEWS = [
  { title: {
      "zh-TW": "保健品滿千折百，會員點數加倍",
      ja: "健康食品 NT$1,000以上で NT$100引き・会員ポイント2倍",
      en: "Supplements: NT$100 off over NT$1,000, double member points" },
    body: {
      "zh-TW": "即日起，店內保健品單筆消費滿 1,000 元折 100 元，會員結帳另享點數兩倍回饋。\n活動期間：11/20 – 12/31",
      ja: "本日より、店内の健康食品を1回のお会計で NT$1,000 以上お買い上げの方は NT$100 引き。会員の方はさらにポイント2倍。\n期間：11/20 – 12/31",
      en: "Starting today, get NT$100 off when you spend NT$1,000 or more on supplements in a single purchase. Members also earn double points.\nPromotion period: 11/20 – 12/31" },
    image: "", date: "2026-11-20", published: true },
  { title: {
      "zh-TW": "12/6 免費足部壓力檢測",
      ja: "12/6 足圧測定 無料体験会",
      en: "Free Foot Pressure Check on 12/6" },
    body: {
      "zh-TW": "現場由專人協助量測腳底受力狀況，並提供鞋墊挑選建議。\n時間：12/6（六）14:00 – 17:00\n每場限 20 位，請至櫃檯登記。",
      ja: "専門スタッフが足裏にかかる圧力を測定し、インソール選びのアドバイスをします。\n日時：12/6（土）14:00 – 17:00\n各回20名限定。カウンターでお申し込みください。",
      en: "Our staff will measure the pressure on your soles and help you choose the right insoles.\nTime: Sat 12/6, 14:00 – 17:00\nLimited to 20 people per session. Please sign up at the counter." },
    image: "", date: "2026-11-15", published: true },
  { title: {
      "zh-TW": "夜間感應燈到貨了",
      ja: "人感センサーナイトライト入荷",
      en: "Motion-Sensor Night Lights Now In Stock" },
    body: {
      "zh-TW": "人一靠近就自動亮燈，門市已有展示品，歡迎現場試用。\n上架首週第二件 8 折。",
      ja: "近づくと自動で点灯します。店頭に展示品がありますので、ぜひお試しください。\n発売1週目は2点目が20%オフ。",
      en: "The light turns on automatically when you come near. Try the display model in store.\nFirst week only: 20% off your second item." },
    image: "", date: "2026-11-02", published: false },
];

/* 最新一則消息：先讀 localStorage「kf.admin.news」（之後的後台寫入；這次不做寫入），沒有就用 KF_NEWS
 * 只取 published 為 true 的消息中 date 最新的一則；一則都沒有時回傳 null */
function getLatestNews() {
  let list = null;
  try {
    const v = JSON.parse(localStorage.getItem("kf.admin.news"));
    if (Array.isArray(v)) list = v;
  } catch (e) {}
  return (
    (list ?? KF_NEWS)
      .filter((n) => n && n.published === true && pickLang(n.title))
      .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0] || null
  );
}

// 詳細頁的內文：只用 body（標題另外顯示）；也相容 API 回傳的 content 字串（單一字串，pickLang 直接回傳）
const newsBodyOf = (news) => (typeof news?.content === "string" ? news.content : news?.body);
function newsText(news) {
  return pickLang(newsBodyOf(news));
}

function newsKeyIndex(line) {
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === "：") return i;
    if (c === ":") {
      const isTime = /\d/.test(line[i - 1] || "") && /\d/.test(line[i + 1] || "");
      const isUrl = line.slice(i + 1, i + 3) === "//";
      if (!isTime && !isUrl) return i;
    }
  }
  return -1;
}

function buildNewsContent(box, text) {
  box.textContent = "";
  let dl = null;
  let lastDd = null;
  String(text ?? "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .forEach((line) => {
      const i = newsKeyIndex(line);
      const key = i > 0 ? line.slice(0, i).trim() : "";
      if (key) {
        if (!dl) {
          dl = document.createElement("dl");
          dl.className = "news-dl";
          box.append(dl);
        }
        const dt = document.createElement("dt");
        const dd = document.createElement("dd");
        dt.textContent = key;
        dd.textContent = line.slice(i + 1).trim();
        dl.append(dt, dd);
        lastDd = dd;
      } else if (lastDd) {
        lastDd.append(document.createElement("br"), document.createTextNode(line));
      } else {
        const p = document.createElement("p");
        p.className = "news-p";
        p.textContent = line;
        box.append(p);
      }
    });
}
