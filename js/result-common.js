/* =========================================================
 * 鑑測結果頁共用程式（result.html SPPB、result-gait.html 行走測驗）；樣式在 css/result.css
 * 內容：共用小工具、資料讀取（紀錄、受測者，含一體機）、風險等級與五色半圓圖、頁首（左上角膠囊、QR 說明與小卡、一體機閒置提示）、
 *      卡片輪迴輪播（拖曳、圓點、閒置提醒、進場）、同齡比較、推薦商品（js/recommend.js）、最新消息、影片（js/video.js）、風險切換示範鈕
 * 各頁在載入本檔後定義 CONFIG（subjects、records），再呼叫這裡的函式
 * 語系：js/app-i18n.js（t()、AppI18n.lang；文字 key 為 res.*）、js/lang-picker.js（頁首最右邊的地球圓鈕）；
 *      切換後 initResultI18n 立即重畫所有卡片（停在原本那張卡）。後台資料的文字欄位用 js/pick-lang.js 的 pickLang
 * 注意：<script> 內字串裡的結束標籤一律寫成 <\/body>、<\/html>、<\/script>
 * ========================================================= */

/* =========================================================
 * 風險切換示範（展示用；兩個結果頁共用）：頁首下方一排「低｜稍低｜中｜高｜危險」，只切換畫面，不寫回紀錄
 * DEMO_RISK_SWITCH：正式上線改成 false（整排不顯示）
 * DEMO.gait[i]、DEMO.sppb[i]：i = 0–4 依序為 低、稍低、中、高、危險
 *   SPPB：平衡三個站姿（秒；null = 沒有做）、步行速度 speed（cm/s，整數＝ 400 ÷ 走 4 公尺的秒數，與詳細報告 API 相同）、
 *         五次起坐（秒；null = 無法完成），各項分數依 SPPB 標準計分，總分 = 平衡＋步行＋起坐
 *         步行分數：速度超過 83 → 4、65–83 → 3、46–64 → 2、低於 46 → 1（五組都已核對）
 * 行走頁另外有「模擬閒置」按鈕（initDemoRisk 的 idle 選項）：直接出現一體機閒置提示，方便展示
 *   VIVIFRAIL、風險等級由頁面原本的規則從總分算出（與下表一致：12 D 低｜9 C 稍低｜7 C 中｜5 B 高｜2 A 危險）
 * ========================================================= */
const DEMO_RISK_SWITCH = true;
const DEMO = {
  gait: [{ riskLevel: 0 }, { riskLevel: 1 }, { riskLevel: 2 }, { riskLevel: 3 }, { riskLevel: 4 }],
  // 秒數用字串，照表格的寫法顯示（15.0 秒顯示「15.0」）；speed 是 cm/s 整數（原本的步行秒數 4.2、5.5、7.5、8.0、10.5 換算）
  sppb: [
    { stand: { side: "10", semi: "10", tandem: "10" }, speed: 95, chair: "10.5", items: { balance: 4, walk: 4, chair: 4 }, score: 12 },
    { stand: { side: "10", semi: "10", tandem: "10" }, speed: 73, chair: "15.0", items: { balance: 4, walk: 3, chair: 2 }, score: 9 },
    { stand: { side: "10", semi: "10", tandem: "6.0" }, speed: 53, chair: "16.0", items: { balance: 3, walk: 2, chair: 2 }, score: 7 },
    { stand: { side: "10", semi: "10", tandem: "2.0" }, speed: 50, chair: "20.0", items: { balance: 2, walk: 2, chair: 1 }, score: 5 },
    { stand: { side: "10", semi: "5.0", tandem: null }, speed: 38, chair: null, items: { balance: 1, walk: 1, chair: 0 }, score: 2 },
  ],
};
// 示範鈕：current = 目前等級（0–4）；onPick(level) 由各頁重畫；按鈕文字跟著語系（renderDemoRisk）
// options.idle：最後面加「模擬閒置」按鈕（只有行走頁；和示範鈕一起由 DEMO_RISK_SWITCH 控制）
const DEMO_STATE = { level: 0, idle: false };
function initDemoRisk(current, onPick, { idle = false } = {}) {
  const bar = $("#demoRisk");
  if (!bar) return;
  if (!DEMO_RISK_SWITCH) return bar.remove();
  DEMO_STATE.level = current;
  DEMO_STATE.idle = idle;
  renderDemoRisk();
  bar.hidden = false;
  bar.addEventListener("click", (e) => {
    if (e.target.closest(".demo-idle")) {
      // 等這次按下（含放開、click）的事件都結束，下一輪才出現提示：這一下不會把提示立刻關掉
      setTimeout(simulateKioskIdle, 0);
      return;
    }
    const b = e.target.closest(".demo-btn");
    if (!b) return;
    const level = Number(b.dataset.level);
    onPick(level);
    setDemoPressed(level);
  });
}
function renderDemoRisk() {
  const bar = $("#demoRisk");
  if (!bar || !DEMO_RISK_SWITCH) return;
  bar.setAttribute("aria-label", t("res.demoAria"));
  bar.innerHTML =
    `<span class="demo-tag">${esc(t("res.demo"))}</span>` +
    SEG_ORDER.map((key, i) => {
      const r = RISK[key];
      return `<button class="demo-btn" type="button" data-level="${i}" aria-pressed="${i === DEMO_STATE.level}" style="--risk-bg:${r.bg};--risk-border:${r.border};--risk-text:${r.text}">${esc(riskShortName(key, AppI18n.lang))}</button>`;
    }).join("") +
    // 模擬閒置：前面一條分隔線，和風險鈕分開；窄螢幕只顯示圖示（aria-label 保留完整文字）
    (DEMO_STATE.idle
      ? `<span class="demo-sep" aria-hidden="true"></span><button class="demo-idle" type="button" aria-label="${esc(t("res.demoIdle"))}"><i class="ti ti-hourglass" aria-hidden="true"></i><span>${esc(t("res.demoIdle"))}</span></button>`
      : "");
}
function setDemoPressed(level) {
  DEMO_STATE.level = level;
  document.querySelectorAll(".demo-btn").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.level) === level)));
}

/* ===== 共用小工具 ===== */
const $ = (sel) => document.querySelector(sel);
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let toastTimer;
function showToast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2000);
}
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
function isoOf(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
// 依今天往前推 n 天（"YYYY-MM-DD"），各頁 CONFIG.records 使用
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return isoOf(d);
}

/* 跌倒風險等級 RISK、SEG_ORDER、riskLevelText：js/risk.js（與詳細頁共用） */

/* 跌倒風險半圓圖：圓心 (380, 340)、半徑 300、線寬 76；五段等寬（每段 36°），段與段之間留小縫
 * 指針畫成指向最左（180°），再用 rotate 轉到 angle（度，180 = 最左、0 = 最右） */
const pt = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];
const GAUGE = { cx: 380, cy: 340 };
function drawGauge(svg) {
  const { cx, cy } = GAUGE;
  const R = 300, GAP = 0.9; // GAP：每段兩端各留的縫（度）
  let html = "";
  SEG_ORDER.forEach((key, k) => {
    const a1 = 180 - 36 * k - (k > 0 ? GAP : 0); // 左端
    const a0 = 180 - 36 * (k + 1) + (k < 4 ? GAP : 0); // 右端
    const [x1, y1] = pt(cx, cy, R, a1);
    const [x0, y0] = pt(cx, cy, R, a0);
    html += `<path data-level="${key}" d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 0 1 ${x0.toFixed(1)} ${y0.toFixed(1)}" fill="none" stroke="${RISK[key].arc}" stroke-width="76" />`;
  });
  html += `<g class="needle" transform="rotate(0 ${cx} ${cy})"><line x1="${cx}" y1="${cy}" x2="${cx - 230}" y2="${cy}" stroke="#1a2420" stroke-width="10" stroke-linecap="round" /></g>`;
  html += `<circle cx="${cx}" cy="${cy}" r="11" fill="#1a2420" /><circle cx="${cx}" cy="${cy}" r="5" fill="#fff" />`;
  svg.innerHTML = html;
}
function setNeedle(svg, angle) {
  svg.querySelector(".needle").setAttribute("transform", `rotate(${(180 - angle).toFixed(2)} ${GAUGE.cx} ${GAUGE.cy})`);
  svg.dataset.angle = angle.toFixed(2);
}
/* cubic-bezier 緩動：轉到目標位置略為超過再回來 */
function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (s) => ((ax * s + bx) * s + cx) * s;
  const sy = (s) => ((ay * s + by) * s + cy) * s;
  const dx = (s) => (3 * ax * s + 2 * bx) * s + cx;
  return (x) => {
    let s = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(s) - x;
      const d = dx(s);
      if (Math.abs(e) < 1e-5 || !d) break;
      s -= e / d;
    }
    return sy(Math.min(1, Math.max(0, s)));
  };
}
const EASE_SWING = bezier(0.34, 1.2, 0.64, 1);
// 指針從最左轉到目標（卡片轉入後開始，1.6 秒）；減少動態時直接定位
function sweepNeedle(svg, target) {
  if (REDUCED) return setNeedle(svg, target);
  setNeedle(svg, 180);
  const t0 = performance.now() + 300;
  const step = (now) => {
    const p = Math.min(1, Math.max(0, (now - t0) / 1600));
    setNeedle(svg, 180 + (target - 180) * EASE_SWING(p));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// 結果總覽卡半圓圖下方的「風險等級：短名稱」（文字依語系，js/risk.js；兩頁共用）
function renderRiskBlock(key) {
  $("#gaugeText").textContent = riskLevelText(key, AppI18n.lang);
}

/* =========================================================
 * 資料（sessionStorage，關閉分頁即清除；讀取都包 try/catch）
 * kf.records.<fieldId>：測驗頁完成測驗時新增的紀錄；一體機為 kf.records.kiosk（紀錄裡附上訪客或讀卡資料）
 * kf.subjects.<fieldId>：{ added, done, edits }（與其他頁共用）
 * ========================================================= */
function readJSON(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch (e) {
    return null;
  }
}
// 場域：kf.currentField（不論日期）→ kf.recentFields 第一筆
function currentFieldId() {
  const cur = readJSON("kf.currentField");
  if (cur?.id) return cur.id;
  const recent = readJSON("kf.recentFields");
  return Array.isArray(recent) && recent[0] ? recent[0].id || recent[0] : null;
}
// 所有紀錄：CONFIG.records ＋ sessionStorage 中所有 kf.records.*
function allRecords() {
  const list = [...CONFIG.records];
  try {
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (!key || !key.startsWith("kf.records.")) continue;
      const v = readJSON(key);
      if (Array.isArray(v)) list.push(...v);
    }
  } catch (e) {}
  return list;
}
function maskName(name) {
  const c = [...String(name || "")];
  if (c.length <= 1) return c.join("");
  if (c.length === 2) return c[0] + "*";
  return c[0] + "*".repeat(c.length - 2) + c[c.length - 1];
}
// 受測者：一體機紀錄直接附上訪客或讀卡資料（健保卡姓名遮罩中間字：王*明）；其他為後台匯入或現場新增，並套用 edits
function findSubject(record) {
  if (record?.visitor) return { ...record.visitor, visitor: true };
  if (record?.card) return { ...record.card, name: maskName(record.card.name) };
  const fid = record?.fieldId || currentFieldId();
  const local = fid ? readJSON(`kf.subjects.${fid}`) : null;
  const id = record?.subjectId;
  const base =
    (id ? CONFIG.subjects.find((s) => s.id === id) : CONFIG.subjects[0]) ||
    (Array.isArray(local?.added) ? local.added.find((s) => s.id === id) : null);
  if (!base) return null;
  const e = local?.edits?.[base.id];
  return e ? { ...base, name: e.name ?? base.name, gender: e.gender ?? base.gender, birth: e.birth ?? base.birth } : base;
}
// 姓名＋稱謂（js/pick-lang.js 的 honorName，與詳細頁共用）；訪客（「訪客 V-1118-023」）不加稱謂
const honorific = (s) => (s.visitor ? s.name : honorName(s.name, s.gender === "女" ? "f" : s.gender === "男" ? "m" : "", AppI18n.lang));
// 姓名與檢測日期目前隱藏（HTML 已註解）：找不到元素就略過
function renderWho(subject, date) {
  const nameEl = $("#whoName");
  const dateEl = $("#whoDate");
  if (nameEl) nameEl.textContent = honorific(subject);
  if (dateEl) dateEl.textContent = date;
}

/* =========================================================
 * 頁首：返回按鈕、「報告」說明＋QR Code 小卡
 * ========================================================= */
/* 左上角膠囊按鈕（#backBtn：圖示＋文字；三種情況大小完全一樣，樣式在 css/result.css 的 .back-pill）
 *   from=assess（測驗完成進入）：ti-chevron-left「受測名單」（res.back）→ roster.html?test=…&field=…（這個場域的名單）
 *   from=kiosk（一體機測驗進入）：ti-home「回首頁」（res.home）→ kiosk.html（一體機歡迎頁；先清掉這次訪客／讀卡的暫存資料，同閒置自動返回）
 *   其他（網站地圖、報告頁）：ti-home「回首頁」（res.home）→ home.html（專家首頁）
 * aria-label 跟著文字與語系（切換語系時 labelHeader 重設）；res.homeKiosk（回到一體機）不再使用
 * from=kiosk 另外啟用閒置倒數（initKioskIdle） */
const HEADER = { from: "other" }; // "assess"｜"kiosk"｜"other"
const HEADER_KIND = {
  assess: { icon: "ti-chevron-left", key: "res.back" },
  kiosk: { icon: "ti-home", key: "res.home" },
  other: { icon: "ti-home", key: "res.home" },
};
function labelHeader() {
  const btn = $("#backBtn");
  const kind = HEADER_KIND[HEADER.from];
  const text = t(kind.key);
  btn.querySelector(".ti").className = "ti " + kind.icon;
  btn.querySelector("span").textContent = text;
  btn.setAttribute("aria-label", text);
}
function initHeader(testId, record, params) {
  const from = params.get("from");
  HEADER.from = from === "assess" || from === "kiosk" ? from : "other";
  document.querySelector(".header").classList.toggle("has-back", HEADER.from === "assess");
  labelHeader();
  $("#backBtn").addEventListener("click", () => {
    if (HEADER.from === "assess") {
      const fid = record?.fieldId || currentFieldId() || "";
      location.href = `roster.html?test=${testId}&field=${fid}`;
    } else if (HEADER.from === "kiosk") {
      leaveKiosk();
    } else {
      location.href = "home.html";
    }
  });
  if (HEADER.from === "kiosk") initKioskIdle(params);
}

/* =========================================================
 * 一體機結果頁的閒置提示（只有 from=kiosk 啟用；from=assess、沒有 from 完全不啟用；樣式在 css/result.css .ki-*）
 * 閒置 KIOSK_IDLE_MS（90 秒，與 kiosk-consent／kiosk-guest／kiosk-card 相同）→ 畫面正中央出現提示面板
 *   倒數圓環（進度環＋中間的數字，從 KIOSK_COUNTDOWN_S = 10 開始，每秒少一格，10 秒走完一圈）｜「秒後回到首頁」｜「輕觸畫面任一處，繼續查看」
 *   背後一層半透明遮罩；沒有按鈕
 * 提示出現時：手碰到螢幕任何地方（pointerdown、touchstart、滾輪、按鍵）→ 提示消失、重新計時
 *   這一下只用來關閉提示：遮罩接住事件並阻止往下傳（不會翻卡、開影片、觸發左上角按鈕或 QR 連結）；
 *   遮罩等這次觸碰結束（放開）才移除，背後的 #page 在提示期間設 inert
 * 倒數到 0：清掉這次的暫存資料，location.replace 回 kiosk.html（leaveKiosk）
 * 平常的操作（點擊、觸控、按鍵、滾輪、捲動）都會重新計時；捲動用 capture（輪播卡片、彈窗裡的捲動不會冒泡）
 * 推薦影片播放視窗開著時（VM.open）暫停計時，關掉後重新計時
 * 測試：網址加 &idle=秒數 取代 90 秒（例：result.html?from=kiosk&idle=5），倒數一樣是 10 秒
 * 回首頁：和一體機同意頁、讀卡頁的閒置返回一樣，清掉 kf.kioskVisitor（訪客資料）、kf.kioskCard（讀卡資料）、
 *        kf.cardPending（插卡暫存）、kf.consent（同意紀錄）；kf.records.kiosk 是還沒上傳的紀錄，不清
 * ========================================================= */
const KIOSK_IDLE_MS = 90000;
const KIOSK_COUNTDOWN_S = 10;
const KIOSK_HOME_URL = "kiosk.html";
const KIOSK_CLEAR_KEYS = ["kf.kioskVisitor", "kf.kioskCard", "kf.cardPending", "kf.consent"];
const KIOSK_FADE_MS = 300; // 提示淡入淡出（減少動態時直接顯示／隱藏）
// shown：提示顯示中；closing：已經關閉、等這次觸碰結束再移除遮罩
const KIDLE = { enabled: false, ms: KIOSK_IDLE_MS, timer: null, tick: null, safety: null, endAt: 0, shown: false, closing: false, removing: false, leaving: false, el: null };

function initKioskIdle(params) {
  const sec = Number(params.get("idle"));
  KIDLE.ms = sec > 0 ? sec * 1000 : KIOSK_IDLE_MS;
  KIDLE.enabled = true;
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach((type) => document.addEventListener(type, kioskIdleReset, { passive: true }));
  document.addEventListener("scroll", kioskIdleReset, { capture: true, passive: true });
  kioskIdleReset();
}
// 有操作：重新計時（提示顯示中、正在離開時不處理；影片播放中只停止計時）
function kioskIdleReset() {
  if (!KIDLE.enabled || KIDLE.shown || KIDLE.closing || KIDLE.leaving) return;
  clearTimeout(KIDLE.timer);
  KIDLE.timer = null;
  if (VM.open) return;
  KIDLE.timer = setTimeout(showKioskIdle, KIDLE.ms);
}
// 行走頁的「模擬閒置」示範鈕：不用等，直接出現提示（外觀、輕觸關閉、倒數到 0 回 kiosk.html 都和真的閒置一樣）
// 不論有沒有 from=kiosk 都可以用；關閉後：from=kiosk 照常重新計時，其他（KIDLE.enabled 為 false）不計時
function simulateKioskIdle() {
  if (KIDLE.shown || KIDLE.closing || KIDLE.leaving || VM.open) return;
  clearTimeout(KIDLE.timer);
  KIDLE.timer = null;
  showKioskIdle();
}
// 影片播放視窗打開：暫停計時（關閉時 closeVideoModal 呼叫 kioskIdleReset 重新計時）
function kioskIdlePause() {
  clearTimeout(KIDLE.timer);
  KIDLE.timer = null;
}

// 提示（第一次顯示時建立）：遮罩在 body 最後，蓋住整個畫面
function buildKioskIdle() {
  const mask = document.createElement("div");
  mask.className = "ki-mask";
  mask.hidden = true;
  mask.setAttribute("data-html2canvas-ignore", "");
  mask.innerHTML = `
    <div class="ki-panel" role="alert">
      <span class="ki-sr"></span>
      <span class="ki-ring" aria-hidden="true">
        <svg viewBox="0 0 300 300" focusable="false">
          <circle class="ki-ring-bg" cx="150" cy="150" r="143" />
          <circle class="ki-ring-fg" cx="150" cy="150" r="143" pathLength="100" />
        </svg>
        <span class="ki-num"></span>
      </span>
      <span class="ki-body" aria-hidden="true"></span>
      <span class="ki-hint" aria-hidden="true"><i class="ti ti-hand-finger" aria-hidden="true"></i><span></span></span>
    </div>`;
  document.body.append(mask);
  // 接住這一下觸碰：只用來關閉提示，不往下傳（遮罩在最上層，事件的目標本來就是遮罩；這裡再阻止預設動作與冒泡）
  const swallow = (e) => {
    if (!KIDLE.shown && !KIDLE.closing) return;
    e.preventDefault();
    e.stopPropagation();
    if (KIDLE.shown) hideKioskIdle();
    if (e.type === "wheel") finishKioskIdle(); // 滾輪沒有「放開」，之後也不會有 click：淡出後就移除遮罩
  };
  mask.addEventListener("pointerdown", swallow);
  mask.addEventListener("touchstart", swallow, { passive: false }); // 阻止預設：觸控不會再產生 click
  mask.addEventListener("click", swallow);
  mask.addEventListener("wheel", swallow, { passive: false });
  // 放開（或取消）後才移除遮罩，這一下不會落到底下的元素
  ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach((type) =>
    mask.addEventListener(type, (e) => {
      if (!KIDLE.closing) return;
      e.preventDefault();
      e.stopPropagation();
      finishKioskIdle();
    }),
  );
  // 按鍵：捕獲階段最先處理，不讓頁面收到（不換卡、不觸發焦點所在的按鈕）；放開按鍵時也吞掉（空白鍵在放開時觸發按鈕）
  addEventListener(
    "keydown",
    (e) => {
      if (!KIDLE.shown && !KIDLE.closing) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (KIDLE.shown) hideKioskIdle();
    },
    true,
  );
  addEventListener(
    "keyup",
    (e) => {
      if (!KIDLE.closing) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      finishKioskIdle();
    },
    true,
  );
  KIDLE.el = mask;
}
// 文字依語系（顯示時填入）；數字在圓環裡，res.idle.body 在下方，接在數字後面讀
function renderKioskIdleText() {
  const m = KIDLE.el;
  m.querySelector(".ki-body").textContent = t("res.idle.body");
  m.querySelector(".ki-hint span").textContent = t("res.idle.hint");
  m.lang = AppI18n.lang;
}
// 剩餘秒數：數字＋進度環（pathLength 100；剩 n 秒 → 環還剩 n/10，每秒少一格，10 秒走完一圈）
function setKioskIdleNum(n) {
  KIDLE.el.querySelector(".ki-num").textContent = n;
  KIDLE.el.querySelector(".ki-ring-fg").style.strokeDashoffset = String(100 - (100 * n) / KIOSK_COUNTDOWN_S);
}

function showKioskIdle() {
  KIDLE.timer = null;
  if (KIDLE.shown || KIDLE.closing || KIDLE.leaving || VM.open) return;
  if (!KIDLE.el) buildKioskIdle();
  const mask = KIDLE.el;
  KIDLE.shown = true;
  renderKioskIdleText();
  setKioskIdleNum(KIOSK_COUNTDOWN_S); // 遮罩還是隱藏狀態：進度環直接回到滿圈，不播動畫
  mask.hidden = false;
  $("#page").inert = true; // 提示期間背後不能操作、不能聚焦
  void mask.offsetWidth; // 讓淡入從頭開始
  mask.classList.add("is-on");
  // 讀螢幕：出現時唸一次整句（畫面上的數字、文字不朗讀；之後每秒換數字也不再朗讀）
  const stop = /^(zh|ja)/.test(AppI18n.lang) ? "。" : ". ";
  mask.querySelector(".ki-sr").textContent = `${KIOSK_COUNTDOWN_S} ${t("res.idle.body")}${stop}${t("res.idle.hint")}`;
  // 用結束時間計算剩餘秒數（計時器延遲時也不會變慢）
  KIDLE.endAt = Date.now() + KIOSK_COUNTDOWN_S * 1000;
  let shown = KIOSK_COUNTDOWN_S;
  KIDLE.tick = setInterval(() => {
    const left = Math.max(0, Math.ceil((KIDLE.endAt - Date.now()) / 1000));
    if (left !== shown) {
      shown = left;
      setKioskIdleNum(left);
    }
    if (left <= 0) leaveKiosk();
  }, 200);
}
// 關閉提示（觸碰、滾輪、按鍵）：停止倒數、淡出；遮罩等這次觸碰結束才移除
function hideKioskIdle() {
  KIDLE.shown = false;
  KIDLE.closing = true;
  clearInterval(KIDLE.tick);
  KIDLE.tick = null;
  KIDLE.el.classList.remove("is-on");
  // 觸碰、按鍵等放開時移除（finishKioskIdle）；沒收到放開時最晚 1 秒後也移除（保險）
  clearTimeout(KIDLE.safety);
  KIDLE.safety = setTimeout(finishKioskIdle, Math.max(REDUCED ? 0 : KIOSK_FADE_MS, 1000));
}
function finishKioskIdle() {
  if (!KIDLE.closing || KIDLE.removing) return;
  KIDLE.removing = true;
  clearTimeout(KIDLE.safety);
  // 淡出還沒結束：遮罩繼續接住事件（已經不顯示），淡出後再移除
  const remove = () => {
    KIDLE.closing = false;
    KIDLE.removing = false;
    KIDLE.el.hidden = true;
    KIDLE.el.querySelector(".ki-sr").textContent = "";
    $("#page").inert = false;
    kioskIdleReset(); // 重新計時 90 秒
  };
  if (REDUCED) remove();
  else setTimeout(remove, KIOSK_FADE_MS);
}
// 回到一體機歡迎頁：清掉這次訪客／讀卡的暫存資料
function leaveKiosk() {
  if (KIDLE.leaving) return;
  KIDLE.leaving = true;
  clearTimeout(KIDLE.timer);
  clearInterval(KIDLE.tick);
  KIOSK_CLEAR_KEYS.forEach((key) => {
    try {
      sessionStorage.removeItem(key);
    } catch (e) {}
  });
  location.replace(KIOSK_HOME_URL);
}

/* 報告 QR Code 小卡：只有「點一下」（按下到放開移動不超過 8px）才開啟詳細報告；拖曳時取消這次點擊 */
function initQrLink(qrSrc, detailUrl) {
  $("#reportQr").src = qrSrc;
  const a = $("#qrCard");
  a.href = detailUrl;
  let start = null;
  a.addEventListener("pointerdown", (e) => (start = { x: e.clientX, y: e.clientY }));
  a.addEventListener("click", (e) => {
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) e.preventDefault();
    start = null;
  });
  a.addEventListener("dragstart", (e) => e.preventDefault());
}

/* 頁首右邊的說明「手機掃描看詳細內容」＋箭頭：和左邊的膠囊按鈕至少保留 24 單位；放不下時改放在 QR 小卡正下方
 * 膠囊按鈕（三種情況都一樣）和 QR 小卡的垂直中心對齊（說明放到小卡下方時頁首變高，用 align-items 置中會偏低） */
function fitReport() {
  const report = $("#qrCard");
  const pill = $("#backBtn");
  if (!report || !pill) return;
  report.classList.remove("is-below");
  pill.style.alignSelf = "";
  pill.style.marginTop = "";
  const u = Math.min(innerWidth, innerHeight * 0.75) / 1032;
  const header = report.parentElement;
  const r = report.getBoundingClientRect();
  const gap = r.left - pill.getBoundingClientRect().right;
  // 頁首內容的右邊界（扣掉右側內距）：整組被擠出去也算放不下
  const rightEdge = header.getBoundingClientRect().right - parseFloat(getComputedStyle(header).paddingRight);
  const last = header.querySelector(".lp-btn") || report; // 地球圓鈕在最右邊
  if (gap < 24 * u - 0.5 || last.getBoundingClientRect().right > rightEdge + 0.5) report.classList.add("is-below");
  // 說明放到小卡下方時比小卡寬（例如 390 寬的日文）：右邊超出頁首內容區就整行往左移（不換行；上方的膠囊在另一列，不會重疊）
  const hint = report.querySelector(".report-hint");
  hint.style.translate = "";
  if (report.classList.contains("is-below")) {
    // .report-hint 本身寬 0（css/result.css），量裡面的說明與箭頭
    const right = Math.max(...[...hint.children].map((el) => el.getBoundingClientRect().right));
    const over = right - rightEdge;
    if (over > 0.5) hint.style.translate = `${-Math.ceil(over)}px 0`;
  }
  const qr = report.querySelector(".qr-card").getBoundingClientRect();
  const top = header.getBoundingClientRect().top + parseFloat(getComputedStyle(header).paddingTop);
  pill.style.alignSelf = "flex-start";
  pill.style.marginTop = `${qr.top + qr.height / 2 - top - pill.offsetHeight / 2}px`;
}

// 姓名放不下時，以 2px 為單位縮小字級，最多縮到原本的 80%（姓名目前隱藏）
function fitName() {
  const el = $("#whoName");
  if (!el) return;
  el.style.fontSize = "";
  let size = parseFloat(getComputedStyle(el).fontSize);
  const min = size * 0.8;
  while (el.scrollWidth > el.clientWidth && size - 2 >= min) {
    size -= 2;
    el.style.fontSize = `${size}px`;
  }
}

/* =========================================================
 * 同齡比較（兩頁結果總覽卡）：結果句用依語系的整句模板組字（res.peer.*，{n} = 百分比；日文、英文語序不同）
 *   above50 →「優於 50% 同齡長者」；below50 →「低於 50% 同齡長者」；behind80 →「落後 80% 同齡長者」
 *   兩頁都是 B1：整句模板的結果句＋位置尺（renderPeerScale；pos：「您」標記的位置 %）
 * 讀 record.norm；沒有時依風險等級推示範值；值不合法時整段隱藏
 * TODO：之後改成 API 回傳的值（record.norm）
 * ========================================================= */
const PEERS = {
  above50: { n: "50%", tpl: "res.peer.above", pos: 65 },
  below50: { n: "50%", tpl: "res.peer.below", pos: 35 },
  behind80: { n: "80%", tpl: "res.peer.behind", pos: 12 },
};
// 示範規則：低、稍低 → above50；中 → below50；高、危險 → behind80
const demoNorm = (riskKey) => ({ vlow: "above50", low: "above50", mid: "below50", high: "behind80", danger: "behind80" })[riskKey] ?? null;
// 紀錄有 norm 就用它（不合法時回傳 null → 隱藏）；沒有時用示範值
function normOf(record, riskKey) {
  if (record && record.norm !== undefined && record.norm !== null) return Object.hasOwn(PEERS, record.norm) ? record.norm : null;
  return demoNorm(riskKey);
}
// 結果句：模板在 {n} 前後切開 → { before, num, after, text（整句） }；分類不合法時 null
function peerParts(key) {
  const p = Object.hasOwn(PEERS, key ?? "") ? PEERS[key] : null;
  if (!p) return null;
  const [before, after = ""] = t(p.tpl).split("{n}");
  return { before: before.trim(), num: p.n, after: after.trim(), text: t(p.tpl, { n: p.n }), pos: p.pos };
}
// B1 位置尺（兩頁共用；box 是 #peerBox，樣式在 css/result.css .peer-*）：結果句依語系的整句模板組字（peerParts：前文｜數字｜後文）；
// 分類不合法時整區隱藏；標記位置改變時有 0.3 秒位移（減少動態時直接定位）
function renderPeerScale(box, key) {
  const p = peerParts(key);
  box.hidden = !p;
  if (!p) return;
  for (const k of ["before", "num", "after"]) {
    const el = box.querySelector(`[data-f="${k}"]`);
    el.textContent = p[k];
    el.hidden = !p[k];
  }
  box.querySelector(".peer-tag").textContent = t("res.you");
  box.querySelector(".peer-ruler").style.setProperty("--pos", `${p.pos}%`);
  box.setAttribute("aria-label", p.text);
  box.dataset.norm = key;
  fitPeerTag();
}
// 「您」標籤的寬：量文字寬 ÷ 字級（和卡片大小無關，縮放時不用重量；字型載入後再量一次）
function fitPeerTag() {
  const tag = $(".peer-tag");
  if (!tag) return;
  const r = document.createRange();
  r.selectNodeContents(tag);
  const em = r.getBoundingClientRect().width / parseFloat(getComputedStyle(tag).fontSize);
  if (em > 0) $(".peer-ruler").style.setProperty("--tag-em", Math.max(1, em).toFixed(3));
}

/* =========================================================
 * 依風險等級推薦（資料、圖片區、優惠券條共用 js/recommend.js）：五個等級都是同一種商品卡
 * 圖片區｜名稱｜說明（最多 3 行）｜優惠券條（有 discount 才顯示）
 * 優惠券條加 data-html2canvas-ignore（之後若加存圖，不要把券存進圖片）
 * ========================================================= */
// seed：產生券號用（紀錄 id）；圖片區、優惠券條、左右滑都在 js/recommend.js
// 名稱、說明依語系（js/pick-lang.js；缺的語系退回繁中，並標 lang="zh-Hant" 維持繁中字型）
function renderRecommend(card, level, seed = "") {
  const rec = getRecommend(level);
  card.setAttribute("aria-label", t("res.rec"));
  const head = `<div class="card-head"><h2 class="card-title serif">${esc(t("res.rec"))}</h2></div>`;
  if (!rec) {
    card.innerHTML = `${head}<p class="rec-empty">${esc(t("res.recEmpty"))}</p>`;
    return;
  }
  const desc = recDesc(rec);
  card.innerHTML = `${head}${recMediaHTML(rec)}
    <div class="rec-name"${langAttr(rec.name)}>${recEsc(recName(rec))}</div>
    ${desc ? `<div class="rec-desc"${langAttr(rec.desc)}>${recEsc(desc)}</div>` : ""}
    ${recTicketHTML(rec, level, seed)}`;
  recInit(card);
}

/* =========================================================
 * 最新消息（只放一則：getLatestNews()，js/news.js）
 * 由上而下：標題｜圖片（有才顯示）｜日期 YYYY.MM.DD｜消息標題｜內容（保留換行，太長時自己捲動）｜底部提示（固定文字，不能點）
 * ========================================================= */
// 標題、內容是店家輸入的內容（不翻譯；多語物件時依語系，js/pick-lang.js）；其他固定文字依語系
const NEWS_STATE = { card: null, news: null };
function renderNewsOne(card, news) {
  NEWS_STATE.card = card;
  NEWS_STATE.news = news;
  card.setAttribute("aria-label", t("res.news"));
  const head = `<div class="card-head"><h2 class="card-title serif">${esc(t("res.news"))}</h2></div>`;
  if (!news) {
    card.innerHTML = `${head}<p class="rec-empty">${esc(t("res.newsEmpty"))}</p>`;
    return;
  }
  const date = /^\d{4}-\d{2}-\d{2}/.test(news.date || "") ? news.date.slice(0, 10).replaceAll("-", ".") : "";
  card.innerHTML = `${head}
    ${news.image ? `<img class="nw-img" src="${esc(news.image)}" alt="" draggable="false" />` : ""}
    ${date ? `<div class="nw-date">${date}</div>` : ""}
    <h3 class="nw-title${news.image ? " has-img" : ""}"${langAttr(news.title)}><span>${esc(pickLang(news.title))}</span></h3>
    <div class="nw-body"><div class="nw-scroll" tabindex="0"${langAttr(news.body)}>${esc(pickLang(news.body))}</div></div>
    <div class="nw-cta"><i class="ti ti-building-store" aria-hidden="true"></i>${esc(t("res.newsCta"))}</div>`;
}

/* =========================================================
 * 影片卡（最後一張；資料共用 js/video.js 的 KF_VIDEO）：整張卡就是封面，卡片內不放播放器；整張不存進圖片
 *   封面圖撐滿：maxresdefault.jpg → 失敗（或 YouTube 回傳 120×90 的預設灰圖）改 hqdefault.jpg → 再失敗用 --forest 漸層
 *   「點一下」（按下到放開移動不超過 8px）開啟播放視窗；左右滑照常換卡；旁邊露出的卡片點了是轉過來，不開啟
 * ========================================================= */
const VIDEO_CARD = { card: null };
const ytThumb = (id, name) => `https://img.youtube.com/vi/${encodeURIComponent(id)}/${name}.jpg`;
function renderVideoCard(card) {
  VIDEO_CARD.card = card;
  const v = typeof KF_VIDEO !== "undefined" ? KF_VIDEO : null;
  card.setAttribute("aria-label", t("res.video"));
  card.classList.toggle("card--video", !!v?.id);
  card.classList.remove("is-fallback");
  if (!v?.id) {
    card.innerHTML = `<div class="card-head"><h2 class="card-title serif">${esc(t("res.video"))}</h2></div><p class="rec-empty">${esc(t("res.videoEmpty"))}</p>`;
    return;
  }
  const title = videoTitleOf(v, AppI18n.lang);
  card.innerHTML = `
    <button class="vd-hit" type="button" aria-haspopup="dialog" aria-label="${esc(t("res.videoAria") + (title ? "：" + title : ""))}">
      <img class="vd-img" src="${ytThumb(v.id, "maxresdefault")}" alt="" draggable="false" />
      <span class="vd-top"><span class="vd-head">${esc(t("res.video"))}</span></span>
      <span class="vd-play" aria-hidden="true"><i class="ti ti-player-play"></i></span>
      <span class="vd-bottom" aria-hidden="true"><span class="vd-cta"><i class="ti ti-player-play"></i>${esc(t("res.videoTap"))}</span></span>
    </button>`;
  const img = card.querySelector(".vd-img");
  const next = () => {
    if (img.src.includes("/maxresdefault.")) img.src = ytThumb(v.id, "hqdefault");
    else card.classList.add("is-fallback");
  };
  img.addEventListener("error", next);
  img.addEventListener("load", () => img.naturalWidth <= 120 && next());
  const hit = card.querySelector(".vd-hit");
  let start = null;
  hit.addEventListener("pointerdown", (e) => (start = { x: e.clientX, y: e.clientY }));
  hit.addEventListener("click", (e) => {
    const moved = start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8;
    start = null;
    if (moved || card.classList.contains("is-side") || card.getAttribute("aria-hidden") === "true") return;
    e.stopPropagation();
    openVideoModal();
  });
}

/* =========================================================
 * 影片播放視窗：全螢幕遮罩｜標題列（「推薦影片」＋「關閉」）｜16:9 播放器（youtube-nocookie，自動播放）｜下方小字
 * 關閉：「關閉」按鈕、點遮罩的深色區域（播放器以外）、Esc → 移除 iframe（影片完全停止），焦點回到影片卡
 * 開啟期間：背後的 #page 設 inert（不能捲動、換卡、取得焦點），焦點只在視窗內（前後各一個哨兵把 Tab 繞回來）
 * 一體機結果頁的閒置倒數（from=kiosk）：開著時暫停計時（kioskIdlePause），關閉後重新計時（kioskIdleReset）
 * ========================================================= */
const VM = { root: null, open: false };
function buildVideoModal() {
  const root = document.createElement("div");
  root.className = "vm-root";
  root.hidden = true;
  root.setAttribute("data-html2canvas-ignore", "");
  root.innerHTML = `
    <span class="vm-sentinel" tabindex="0"></span>
    <div class="vm-dialog" role="dialog" aria-modal="true" aria-labelledby="vmTitle">
      <div class="vm-head">
        <h2 class="vm-title" id="vmTitle"></h2>
        <button class="vm-close press" type="button"><i class="ti ti-x" aria-hidden="true"></i><span></span></button>
      </div>
      <div class="vm-player"></div>
      <p class="vm-hint"></p>
    </div>
    <span class="vm-sentinel" tabindex="0"></span>`;
  document.body.append(root);
  // 點播放器以外的地方（遮罩、標題列空白、小字）都關閉；「關閉」按鈕也在這裡處理
  root.addEventListener("click", (e) => {
    if (!e.target.closest(".vm-player")) closeVideoModal();
  });
  const [first, last] = root.querySelectorAll(".vm-sentinel");
  // Shift+Tab 從「關閉」往前 → 播放器；Tab 從播放器往後 → 「關閉」
  first.addEventListener("focus", () => (root.querySelector(".vm-player iframe") || root.querySelector(".vm-close")).focus());
  last.addEventListener("focus", () => root.querySelector(".vm-close").focus());
  document.addEventListener("keydown", (e) => {
    if (VM.open && e.key === "Escape") {
      e.preventDefault();
      closeVideoModal();
    }
  });
  VM.root = root;
}
function openVideoModal() {
  const v = typeof KF_VIDEO !== "undefined" ? KF_VIDEO : null;
  if (!v?.id || VM.open) return;
  if (!VM.root) buildVideoModal();
  const root = VM.root;
  const title = videoTitleOf(v, AppI18n.lang);
  root.querySelector(".vm-title").textContent = t("res.video");
  root.querySelector(".vm-close span").textContent = t("res.close");
  root.querySelector(".vm-hint").textContent = t("res.videoHint");
  const f = document.createElement("iframe");
  f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&rel=0&playsinline=1`;
  f.title = title || t("res.video");
  f.allow = "autoplay; encrypted-media; picture-in-picture";
  f.allowFullscreen = true;
  f.referrerPolicy = "strict-origin-when-cross-origin";
  root.querySelector(".vm-player").replaceChildren(f);
  root.hidden = false;
  VM.open = true;
  kioskIdlePause(); // 一體機閒置倒數：播放中暫停計時
  document.body.classList.add("vm-open");
  $("#page").inert = true;
  root.querySelector(".vm-close").focus();
}
function closeVideoModal() {
  if (!VM.open) return;
  const root = VM.root;
  root.querySelector(".vm-player").replaceChildren(); // 移除 iframe：影片完全停止
  root.hidden = true;
  VM.open = false;
  kioskIdleReset(); // 一體機閒置倒數：關閉後重新計時
  document.body.classList.remove("vm-open");
  $("#page").inert = false;
  VIDEO_CARD.card?.querySelector(".vd-hit")?.focus({ preventScroll: true }); // 回到原本那張卡
}

/* =========================================================
 * 照護服務卡（js/referral.js）：getReferral(level) 有資料時插在結果總覽之後（第 2 張），沒有就移除
 * 卡片數量、圓點跟著增減（示範鈕切換時也即時更新）；結果頁只顯示網址文字，不做可點擊的外部連結
 * ========================================================= */
let CAROUSEL = null;
const CARE = { card: null };
function renderCareCard(level) {
  const data = typeof getReferral === "function" ? getReferral(level) : null;
  if (!CARE.card) {
    CARE.card = document.createElement("section");
    CARE.card.className = "card card--care";
  }
  CARE.card.setAttribute("aria-label", t("res.care"));
  const card = CARE.card;
  const shown = card.isConnected;
  if (!data) {
    if (shown) {
      card.remove();
      CAROUSEL?.refresh();
    }
    return;
  }
  const key = SEG_ORDER[level - 1];
  const r = RISK[key];
  const pill = level === 5 ? t("res.careDanger") : level === 4 ? t("res.careHigh") : t("res.careOther", { short: riskShortName(key, AppI18n.lang) });
  const url = referralUrlText(data.url);
  card.style.setProperty("--care-c", r.arc);
  card.innerHTML = `
    <div class="card-head care-head">
      <h2 class="card-title serif">${esc(t("res.care"))}</h2>
      <span class="care-pill">${esc(pill)}</span>
    </div>
    <div class="care-headline"${langAttr(data.headline)}>${esc(pickLang(data.headline))}</div>
    <div class="care-name"${langAttr(data.name)}>${esc(pickLang(data.name))}</div>
    <ul class="care-points">${(Array.isArray(data.points) ? data.points : []).map((p) => `<li${langAttr(p)}><i class="ti ti-check" aria-hidden="true"></i>${esc(pickLang(p))}</li>`).join("")}</ul>
    <div class="care-bar">
      <div class="care-l">
        ${data.phone ? `<div class="care-k">${esc(t("res.hotline"))}</div><div class="care-phone">${esc(pickLang(data.phone))}</div>` : ""}
        ${data.hours ? `<div class="care-hours"${langAttr(data.hours)}>${esc(pickLang(data.hours))}</div>` : ""}
      </div>
      <div class="care-r">
        <img class="care-qr" src="../img/qrcode-demo.png" alt="" draggable="false" />
        ${url ? `<div class="care-url">${esc(url)}</div>` : ""}
        ${QR_DEMO ? `<div class="care-demo">${t("res.qrDemo")}</div>` : ""}
      </div>
    </div>`;
  if (!shown) {
    document.querySelector(".card")?.after(card); // 結果總覽之後
    CAROUSEL?.refresh();
  }
  fitCareUrl();
}
// 網址文字：放不下時從 15 縮到 13
function fitCareUrl() {
  const el = CARE.card?.querySelector(".care-url");
  if (!el) return;
  el.classList.remove("is-small");
  if (el.scrollWidth > el.clientWidth + 1) el.classList.add("is-small");
}

/* =========================================================
 * 輪迴卡片輪播（N 張一圈：行走頁 4 張、SPPB 6 張；危險等級多一張照護服務卡）
 * pos：連續的位置（每轉一張 ±1，可以一直累加）；目前頁 = pos 除以 3 的餘數
 * d：卡片與目前頁的距離，以 N 張為一圈換算到 −N/2～N/2（只顯示 −1、0、1 三張，其他透明）
 * 位移跟卡片寬度 W 連動：translateX = d × W × 0.81；translateZ = −min(|d|, 1.5) × W × 0.51
 * 三張卡片同一個高度（依舞台計算），內容不足留白、超出不捲動
 *   initCarousel({ onMeasure })  onMeasure：卡片大小改變後呼叫；頁數圓點的 aria-label 用各卡片的 aria-label
 *   卡片增減（照護服務卡）後呼叫 refresh()
 * ========================================================= */
function initCarousel({ onMeasure = () => {} } = {}) {
  const stage = $("#stage");
  let cards = [...document.querySelectorAll(".card")];
  let N = cards.length;
  const C = { pos: 0, W: 740 };
  // 上一次「停住」時的位置（拖曳中不更新），用來判斷誰要「繞到另一側」
  let lastD = cards.map(() => null);
  cards.forEach((c, i) => (c.dataset.i = i)); // 照護服務卡可能在輪播建立前插入
  const mod = (n, m) => ((n % m) + m) % m;
  const indexOf = (pos) => mod(Math.round(pos), N);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const distance = (i, pos) => {
    const d = i - pos;
    return d - N * Math.round(d / N);
  };

  // 依舞台大小計算卡片：高 = 舞台高 × 0.98；寬 = min(舞台寬 × 0.72, 卡片高 × 0.79)
  function measure() {
    const ch = stage.clientHeight * 0.98;
    const cw = Math.min(stage.clientWidth * 0.72, ch * 0.79);
    C.W = cw;
    stage.style.setProperty("--card-w", `${cw}px`);
    stage.style.setProperty("--card-h", `${ch}px`);
    onMeasure();
  }

  function placeCard(card, d) {
    const ad = Math.abs(d);
    card.style.transform = `translateX(${d * C.W * 0.81}px) translateZ(${-Math.min(ad, 1.5) * C.W * 0.51}px) rotateY(${-clamp(d, -1.4, 1.4) * 42}deg)`;
    card.style.opacity = ad > 1.45 ? 0 : 1 - Math.min(ad, 1) * 0.3;
    card.style.filter = `brightness(${1 - Math.min(ad, 1) * 0.06})`;
    card.style.zIndex = String(100 - Math.round(ad * 10)); // 越靠近中間越高
    card.style.pointerEvents = ad > 1.45 ? "none" : "auto";
    card.classList.toggle("is-side", Math.round(ad) === 1);
  }

  // settle：換頁定位（套用過場）；拖曳中只即時跟手
  function layout(pos, settle = false) {
    const current = indexOf(pos);
    cards.forEach((card, i) => {
      card.setAttribute("aria-hidden", i !== current);
      if (REDUCED) {
        // 減少動態：不做 3D 旋轉，只顯示目前這一張
        card.style.transform = "none";
        card.style.filter = "none";
        card.style.opacity = i === current ? 1 : 0;
        card.style.zIndex = i === current ? 2 : 1;
        card.style.pointerEvents = i === current ? "auto" : "none";
        return;
      }
      const d = distance(i, pos);
      // 從一側繞到另一側的卡片：不要橫越中央，先直接放到新位置並透明，再淡入
      if (settle && lastD[i] !== null && Math.abs(d - lastD[i]) > 1.5) {
        card.style.transition = "none";
        placeCard(card, d);
        card.style.opacity = 0;
        void card.offsetWidth;
        card.style.transition = "opacity 0.5s 0.2s";
        card.style.opacity = 1 - Math.min(Math.abs(d), 1) * 0.3;
        clearTimeout(card._t);
        card._t = setTimeout(() => (card.style.transition = ""), 750);
      } else {
        placeCard(card, d);
      }
      if (settle || lastD[i] === null) lastD[i] = d;
    });
  }

  function renderDots() {
    const i = indexOf(C.pos);
    document.querySelectorAll(".dot").forEach((t, k) => {
      t.classList.toggle("is-active", k === i);
      t.setAttribute("aria-selected", k === i);
    });
  }

  /* 閒置提醒：6 秒沒有操作（拖曳、點擊、按鍵）時播放一次，之後每 8 秒重複；一操作就停止並重新計時
   * 卡片：一起往左偏移卡片寬度的 6% 再彈回；提示膠囊：放大到 1.06 倍再恢復，外圍金色光暈往外擴散一次
   * 減少動態：只播放光暈 */
  const IDLE = { first: 6000, repeat: 8000, timer: null, anims: [] };
  function playNudge() {
    stopNudge();
    if (VM.open) return (IDLE.timer = setTimeout(playNudge, IDLE.repeat)); // 播放視窗開著：不提醒
    const hint = $("#hint");
    const base = getComputedStyle(hint).getPropertyValue("--hint-shadow").trim();
    IDLE.anims.push(
      hint.animate(
        [{ boxShadow: `${base}, 0 0 0 0 rgba(217, 183, 122, 0.6)` }, { boxShadow: `${base}, 0 0 0 28px rgba(217, 183, 122, 0)` }],
        { duration: 1100, easing: "ease-out" },
      ),
    );
    if (!REDUCED) {
      IDLE.anims.push(hint.animate([{ scale: 1 }, { scale: 1.06, offset: 0.4 }, { scale: 1 }], { duration: 900, easing: "ease-in-out" }));
      const dx = -C.W * 0.06;
      cards.forEach((card) =>
        IDLE.anims.push(
          card.animate(
            [{ translate: "0 0" }, { translate: `${dx}px 0`, offset: 0.35, easing: "cubic-bezier(0.34, 1.4, 0.64, 1)" }, { translate: "0 0" }],
            { duration: 900, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
          ),
        ),
      );
    }
    IDLE.timer = setTimeout(playNudge, IDLE.repeat);
  }
  function stopNudge() {
    IDLE.anims.forEach((a) => a.cancel());
    IDLE.anims = [];
  }
  function resetIdle() {
    stopNudge();
    clearTimeout(IDLE.timer);
    IDLE.timer = setTimeout(playNudge, IDLE.first);
  }

  // step：往右轉一張 +1（顯示右邊那張）、往左轉一張 −1、0 = 彈回
  function turn(step) {
    C.pos = Math.round(C.pos) + step;
    layout(C.pos, true);
    renderDots();
  }
  // 頁數圓點：走最短的方向
  function goToPage(k) {
    const half = Math.floor(N / 2);
    turn(mod(k - indexOf(C.pos) + half, N) - half);
  }

  // 頁數圓點：依目前的卡片產生（aria-label 用卡片的 aria-label）
  function buildDots() {
    $("#dots").innerHTML = cards
      .map((c, k) => `<button class="dot" type="button" role="tab" data-i="${k}" aria-label="${esc(c.getAttribute("aria-label") || "")}"></button>`)
      .join("");
  }
  buildDots();
  $("#dots").addEventListener("click", (e) => {
    const b = e.target.closest(".dot");
    if (b) goToPage(Number(b.dataset.i));
  });
  document.addEventListener("keydown", (e) => {
    if (VM.open) return; // 播放視窗開著：不換卡
    if (e.key === "ArrowRight") turn(1);
    if (e.key === "ArrowLeft") turn(-1);
  });

  // 左右拖曳：跟著手指即時轉動；放開時超過卡片寬度 16% 就往該方向轉一張，否則彈回
  let drag = null;
  let suppressClick = false;
  stage.addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, dx: 0, moved: false, id: e.pointerId };
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 8) return;
    if (!drag.moved) {
      drag.moved = true;
      stage.setPointerCapture(e.pointerId);
      stage.classList.add("is-dragging");
      cards.forEach((c) => (c.style.transition = "")); // 拖曳中不套用任何過場
    }
    drag.dx = dx;
    if (!REDUCED) layout(C.pos - dx / (C.W * 0.81));
  });
  const end = () => {
    if (!drag) return;
    const { dx, moved } = drag;
    drag = null;
    stage.classList.remove("is-dragging");
    if (!moved) return;
    suppressClick = true; // 拖曳後的放開不算點擊
    setTimeout(() => (suppressClick = false), 0);
    const threshold = C.W * 0.16;
    if (dx < -threshold) turn(1);
    else if (dx > threshold) turn(-1);
    else turn(0);
  };
  stage.addEventListener("pointerup", end);
  stage.addEventListener("pointercancel", end);

  // 點兩側露出的卡片：轉到那一張
  stage.addEventListener("click", (e) => {
    if (suppressClick) return;
    const card = e.target.closest(".card");
    if (!card) return;
    const d = Math.round(distance(Number(card.dataset.i), C.pos));
    if (d) turn(d);
  });

  // 視窗大小改變（包含 iPad 旋轉）：即時重新計算卡片大小和位置（不播過場）
  let first = true;
  new ResizeObserver(() => {
    if (first) return (first = false); // 第一次由下面的進場處理
    measure();
    stage.classList.add("no-anim");
    layout(C.pos);
    fitName();
    fitReport();
    fitCareUrl();
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove("no-anim")));
  }).observe(stage);

  // 進場：卡片從遠處（translateZ、透明）轉入定位（0.8s）
  measure();
  if (REDUCED) {
    layout(C.pos);
    renderDots();
  } else {
    cards.forEach((c) => {
      c.style.transition = "none";
      c.style.transform = `translateZ(${-C.W * 0.81}px)`;
      c.style.opacity = 0;
    });
    void document.body.offsetWidth;
    requestAnimationFrame(() => {
      cards.forEach((c) => (c.style.transition = "transform 0.8s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.8s, filter 0.8s"));
      layout(C.pos);
      renderDots();
      setTimeout(() => cards.forEach((c) => (c.style.transition = "")), 850);
    });
  }

  // 閒置提醒：任何拖曳、點擊、按鍵都算操作（capture 階段先處理）
  document.addEventListener("pointerdown", resetIdle, true);
  document.addEventListener("keydown", resetIdle, true);
  resetIdle();

  // 卡片增減後（例如照護服務卡）：重新編號、重建圓點；目前所在的卡被移除時回到第 1 張
  function refresh() {
    const current = cards[indexOf(C.pos)];
    cards = [...document.querySelectorAll(".card")];
    N = cards.length;
    cards.forEach((c, i) => (c.dataset.i = i));
    lastD = cards.map(() => null);
    const k = cards.indexOf(current);
    C.pos = k < 0 ? 0 : k;
    buildDots();
    stage.classList.add("no-anim");
    layout(C.pos);
    renderDots();
    requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove("no-anim")));
  }
  CAROUSEL = { refresh };
  return { measure, turn, goToPage, refresh, get index() { return indexOf(C.pos); } };
}

/* =========================================================
 * 語系（js/app-i18n.js、js/lang-picker.js）：頁首最右邊的地球圓鈕（與首頁、一體機同一個元件，只有圖示）
 * initResultI18n({ titleKey, rerender, refit })：各頁啟動時先呼叫（套用 data-i18n，再產生卡片與圓點）
 *   切換語系（app:langchange）：標題、頁首、示範鈕、各頁的卡片（rerender：用目前的等級／資料重畫）、最新消息、影片、圓點名稱；
 *   停在原本那張卡；語系存在 sessionStorage「kf.lang」，與詳細頁共用
 *   日文字型載入完成（app:fontsready）：重新量測（refit）
 * ========================================================= */
function initResultI18n({ titleKey, rerender = () => {}, refit = () => {} }) {
  AppI18n.apply();
  document.title = t(titleKey);
  const slot = $("#langBtn");
  if (slot && window.LangPicker) slot.outerHTML = LangPicker.buttonHTML("light", { iconOnly: true });
  const fit = () => {
    fitReport();
    fitCareUrl();
    refit();
  };
  document.addEventListener("app:langchange", () => {
    document.title = t(titleKey);
    labelHeader();
    renderDemoRisk();
    rerender();
    if (NEWS_STATE.card) renderNewsOne(NEWS_STATE.card, NEWS_STATE.news);
    if (VIDEO_CARD.card) renderVideoCard(VIDEO_CARD.card);
    CAROUSEL?.refresh(); // 圓點名稱；停在原本那張卡
    fit();
  });
  document.addEventListener("app:fontsready", fit);
}

/* 頁面共用的啟動收尾：顯示頁面、量頁首、字型載入後再量一次 */
function showPage(afterFonts = () => {}) {
  $("#page").hidden = false;
  fitName();
  fitReport();
  document.fonts?.ready.then(() => {
    fitName();
    fitReport();
    afterFonts();
  });
}
