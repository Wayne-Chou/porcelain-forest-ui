/* =========================================================
 * 詳細報告共用程式（detail-gait.html、detail-sppb.html）
 * 各頁在載入本檔前先設定 window.PAGE_KEY = "gait" | "sppb"
 * 內容：推薦影片設定、倒數與過期、過期／無權限頁、API 共用函式、頂帶、半圓儀表（沿用 result.html 幾何與指針算法）、
 *      測驗數值（大數字、區間條）、行動力狀態、行動建議、推薦商品（js/recommend.js）、最新消息、推薦影片、進場動畫、儲存視窗與存圖、預覽框
 * 文字一律用 t(key)（js/detail-i18n.js）
 * ========================================================= */

/* 推薦影片：資料在 js/video.js 的 KF_VIDEO（與鑑測結果頁共用，網址只寫一次）
 * 沒有 id 時整個區塊隱藏；標題為空字串時不顯示標題那一行 */
const REPORT_VIDEOS = KF_VIDEO?.id ? [{ youtubeId: KF_VIDEO.id, title: KF_VIDEO.title }] : [];

const $ = (sel, root = document) => root.querySelector(sel);
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isCapturing = () => document.body.classList.contains("is-capturing");

/* 圖片不存在：改顯示同尺寸的淺色佔位框（.img-frame 依 --ratio 保留比例） */
function imgMissing(img) {
  const frame = img.closest(".img-frame");
  if (frame) frame.classList.add("is-missing");
}
/* 把元素裡的文字換掉、保留圖示（inline-flex 膠囊的文字不能包 <span>，html2canvas 會漏畫） */
function setTail(el, text) {
  [...el.childNodes].forEach((n) => n.nodeType === 3 && n.remove());
  el.append(text);
}

/* ── 儲存時效倒數計時（檢測日期 + 1 天） ── */
let expireTime = null;
let countdownTimer = null;

/* 本機開發環境：略過過期判斷（不影響 API_BASE_URL） */
const IS_LOCAL =
  window.location.hostname === "localhost" ||
  window.location.hostname === "127.0.0.1" ||
  window.location.protocol === "file:";

/* 預覽模式（開發用）：網址帶 ?preview=1 時不呼叫 API，改用假資料 */
const PREVIEW = new URLSearchParams(window.location.search).get("preview") === "1";

// 儲存膠囊與儲存視窗的倒數文字；膠囊顯示「剩 23:41:08」，開發模式、過期時直接顯示狀態
function setCountdownText(text, kind) {
  const dock = document.getElementById("dockCountdown");
  const modal = document.getElementById("modalCountdown");
  if (dock) {
    dock.textContent = kind === "time" ? t("save.leftShort", { t: text }) : text;
    dock.closest(".save-pill")?.classList.toggle("is-expired", kind === "expired");
  }
  if (modal) modal.textContent = text;
}

function updateCountdown() {
  if (expireTime === null) return;

  const modalWrap = document.getElementById("modalExpire");
  let diff = expireTime - Date.now();

  if (diff <= 0) {
    setCountdownText(t("countdown.expired"), "expired");
    if (modalWrap) modalWrap.classList.add("expired");
    clearInterval(countdownTimer);
    countdownTimer = null;
    showExpiredPage();
    return;
  }

  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  diff -= days * 24 * 60 * 60 * 1000;
  const hours = Math.floor(diff / (60 * 60 * 1000));
  diff -= hours * 60 * 60 * 1000;
  const minutes = Math.floor(diff / (60 * 1000));
  diff -= minutes * 60 * 1000;
  const seconds = Math.floor(diff / 1000);

  const pad = (n) => String(n).padStart(2, "0");
  const text = (days > 0 ? t("countdown.days", { n: days }) : "") + pad(hours) + ":" + pad(minutes) + ":" + pad(seconds);
  setCountdownText(text, "time");
}

function startCountdown(examDateMs) {
  if (IS_LOCAL) {
    console.log("[DEV] 本機環境，已略過過期判斷");
    setCountdownText(t("countdown.dev"), "dev");
    return;
  }
  expireTime = examDateMs + 24 * 60 * 60 * 1000;
  if (countdownTimer) clearInterval(countdownTimer);
  countdownTimer = setInterval(updateCountdown, 1000);
  updateCountdown();
}

/* ── 過期頁／無權限頁：隱藏報告與儲存視窗，顯示狀態卡（卡片右上角同樣有 Language 按鈕） ── */
let statusKind = null;
function showStatusPage(kind) {
  statusKind = kind;
  const view = document.getElementById("statusView");
  view.innerHTML = `
    <div class="expired-card">
      <div class="expired-top" data-html2canvas-ignore>${LangPicker.buttonHTML("light")}</div>
      <div class="expired-icon"><i class="ti ${kind === "expired" ? "ti-clock-x" : "ti-lock"}"></i></div>
      <div class="expired-title" data-i18n="${kind}.title"></div>
      <div class="expired-desc" data-i18n="${kind}.desc"></div>
      ${PREVIEW ? `<button type="button" class="pv-back" id="pvBack" data-html2canvas-ignore data-i18n="pv.back"></button>` : ""}
    </div>`;
  I18N.apply(view);
  view.hidden = false;
  document.getElementById("reportPage").hidden = true;
  document.getElementById("saveModal").classList.remove("show");
  document.getElementById("pvBack")?.addEventListener("click", hideStatusPage);
  window.scrollTo(0, 0);
}
// 預覽：「返回預覽」回到報告頁
function hideStatusPage() {
  statusKind = null;
  document.getElementById("statusView").hidden = true;
  document.getElementById("reportPage").hidden = false;
}
function showExpiredPage() {
  showStatusPage("expired");
}
function showUnauthorizedPage() {
  showStatusPage("unauth");
}

/* ── 回首頁按鈕（頂帶左上）：網址帶 from=result 或 preview=1 時才顯示；只帶 token（手機掃 QR Code）時不顯示 ── */
function initHomeButton() {
  const btn = document.getElementById("bandHome");
  if (!btn) return;
  const q = new URLSearchParams(window.location.search);
  btn.hidden = !(q.get("from") === "result" || PREVIEW);
  btn.addEventListener("click", () => (window.location.href = "home.html"));
}

/* ── API 設定 ── */
const API_BASE_URL = window.location.hostname === "localhost" ? window.location.origin : "https://service.fongai.co";

function getExamTokenFromUrl() {
  const token = new URLSearchParams(window.location.search).get("token");
  return token ? token.trim() : "";
}

/** 訪客模式判斷：token  */
function isGuestToken(token) {
  return token.startsWith("g-");
}

const riskLevelMap = {
  0: "low2",
  1: "low",
  2: "medium",
  3: "high",
  4: "danger",
};

function formatDateFromTimestamp(ms) {
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return "—";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}.${m}.${d}`;
}

/** 依出生時間戳計算實歲：若今年生日尚未到，年齡再減 1 */
function getAge(birthMs) {
  const birthDate = new Date(Number(birthMs));
  if (Number.isNaN(birthDate.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const hasHadBirthdayThisYear =
    today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
  if (!hasHadBirthdayThisYear) age -= 1;
  return age;
}

function formatSpeed(speed) {
  const rounded = Math.round(speed * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

/** 偏移角度：取絕對值，整數不帶小數，其餘取到小數點後一位 */
function formatOffsetAngle(offset) {
  const n = Math.abs(Number(offset));
  if (!Number.isFinite(n)) return "—";
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

function showApiError(message) {
  const banner = document.getElementById("apiErrorBanner");
  const text = document.getElementById("apiErrorMessage");
  if (!banner || !text) return;
  text.textContent = message;
  banner.classList.add("show");
}

function hideApiError() {
  const banner = document.getElementById("apiErrorBanner");
  if (banner) banner.classList.remove("show");
}

/* ── 頂帶：姓名＋稱謂、性別・年齡、檢測日期 ── */
function renderBand(profile, examDate, isGuest) {
  let name;
  if (isGuest) {
    name = t("guest"); // 訪客：不加稱謂
  } else {
    const n = profile?.name ?? "—";
    name = honorName(n, profile?.gender === 1 ? "m" : profile?.gender === 0 ? "f" : "", I18N.lang); // js/pick-lang.js（與結果頁共用）
  }
  document.getElementById("bandName").textContent = name;
  const parts = [];
  if (profile?.gender === 1 || profile?.gender === 0) parts.push(t("gender." + profile.gender));
  const age = getAge(profile?.birth);
  if (age !== null) parts.push(t("age", { n: age }));
  setTail(document.getElementById("bandWho"), parts.join(t("sep")) || "—");
  setTail(document.getElementById("bandDate"), formatDateFromTimestamp(examDate));
}

/* =========================================================
 * 風險等級（固定配色）、半圓儀表
 * ========================================================= */
/* 等級資料與配色共用 js/risk.js（RISK、SEG_ORDER、riskLevelText）
 * 詳細頁的等級 key（low2／low／medium／high／danger，i18n 與 API 用）依序對應 risk.js 的 SEG_ORDER
 * color：儀表色段；bg／border／text：膠囊底、框、字 */
const LEVEL_ORDER = ["low2", "low", "medium", "high", "danger"]; // 由左到右
const riskKeyOf = (level) => SEG_ORDER[LEVEL_ORDER.indexOf(level)];
const riskConfig = Object.fromEntries(
  LEVEL_ORDER.map((level) => {
    const r = RISK[riskKeyOf(level)];
    return [level, { color: r.arc, bg: r.bg, border: r.border, text: r.text }];
  })
);
/* 膠囊與文字用的三個顏色變數（--risk-bg／--risk-border／--risk-text） */
function setRiskVars(el, level) {
  const c = riskConfig[level];
  el.style.setProperty("--risk-bg", c.bg);
  el.style.setProperty("--risk-border", c.border);
  el.style.setProperty("--risk-text", c.text);
}

/* 半圓儀表：幾何沿用 result.html（圓心 (380, 340)、半徑 300、線寬 76、五段等寬各 36°、段間留 0.9° 縫）
 * 色段由左到右：低、稍低、中、高、危險
 * 指針：在所屬色段內依分數擺放（區間 1 個分數 → 段中央；3 個分數 → 1/6、3/6、5/6），分數越高越靠左 */
const SEG_RANGE = { low2: [12, 12], low: [9, 11], medium: [6, 8], high: [3, 5], danger: [0, 2] };
const G = { cx: 380, cy: 340, R: 300, angle: 180, target: null, raf: 0, played: false };
const pt = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180)];

/* 指針角度（度，180 = 最左）。score 為 null（行走頁）或不在該段區間內時，放在段中央 */
function needleAngle(level, score) {
  const k = LEVEL_ORDER.indexOf(level);
  const [min, max] = SEG_RANGE[level];
  const count = max - min + 1;
  let f = 0.5;
  if (score !== null && score >= min && score <= max) {
    const slot = max - score; // 0 = 最高分（最靠左）
    f = (2 * slot + 1) / (2 * count);
  }
  return 180 - 36 * k - 36 * f;
}

function drawGauge() {
  const svg = document.getElementById("gauge");
  if (!svg || svg.dataset.drawn) return;
  const { cx, cy, R } = G;
  const GAP = 0.9; // 每段兩端各留的縫（度）
  let html = "";
  LEVEL_ORDER.forEach((key, k) => {
    const a1 = 180 - 36 * k - (k > 0 ? GAP : 0); // 左端
    const a0 = 180 - 36 * (k + 1) + (k < 4 ? GAP : 0); // 右端
    const [x1, y1] = pt(cx, cy, R, a1);
    const [x0, y0] = pt(cx, cy, R, a0);
    html += `<path data-level="${key}" d="M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 0 1 ${x0.toFixed(1)} ${y0.toFixed(1)}" fill="none" stroke="${riskConfig[key].color}" stroke-width="76" />`;
  });
  // 指針畫成指向最左（180°），再用 rotate 轉到目標角度（用 SVG 屬性，存圖時 html2canvas 也看得到）
  html += `<g id="gaugeNeedle" transform="rotate(0 ${cx} ${cy})"><line x1="${cx}" y1="${cy}" x2="${cx - 230}" y2="${cy}" stroke="#1f3b33" stroke-width="10" stroke-linecap="round" /></g>`;
  html += `<circle cx="${cx}" cy="${cy}" r="14" fill="#1f3b33" /><circle cx="${cx}" cy="${cy}" r="5.5" fill="#b08d57" />`;
  svg.innerHTML = html;
  svg.dataset.drawn = "1";
}
function setNeedle(angle) {
  G.angle = angle;
  document.getElementById("gaugeNeedle")?.setAttribute("transform", `rotate(${(180 - angle).toFixed(2)} ${G.cx} ${G.cy})`);
  document.getElementById("gauge").dataset.angle = angle.toFixed(2);
}

/* cubic-bezier 緩動（與 CSS 相同的曲線） */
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
const EASE_SWING = bezier(0.34, 1.2, 0.64, 1); // 進場：轉到目標位置略為超過再回來
const EASE_OUT = bezier(0.22, 1, 0.36, 1);

/* 指針轉到目標：第一次從最左邊轉入（1.6s）；之後（切換語系、預覽切換）用 .4s 移到新位置 */
const modalOpen = () => document.getElementById("saveModal")?.classList.contains("show");
function gaugeTo(target) {
  drawGauge();
  cancelAnimationFrame(G.raf);
  G.target = target;
  if (REDUCED || isCapturing()) {
    G.played = true;
    return setNeedle(target);
  }
  // 進頁時儲存視窗還開著：先停在最左邊，關閉視窗後才播放進場動畫
  if (!G.played && modalOpen()) {
    G.waiting = true;
    return setNeedle(180);
  }
  const first = !G.played;
  G.played = true;
  const from = first ? 180 : G.angle;
  if (Math.abs(from - target) < 0.01) return setNeedle(target);
  const dur = first ? 1600 : 400;
  const ease = first ? EASE_SWING : EASE_OUT;
  const t0 = performance.now();
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    setNeedle(from + (target - from) * ease(p));
    if (p < 1) G.raf = requestAnimationFrame(step);
  };
  G.raf = requestAnimationFrame(step);
}
function gaugeFinish() {
  cancelAnimationFrame(G.raf);
  if (G.target !== null) setNeedle(G.target);
}

/* 儀表下方：「風險等級：短名稱」（該等級字色；與結果頁同一份文字，js/risk.js）；指針依 score 擺放（null＝段中央） */
function renderGaugeRisk(level, score) {
  const card = document.getElementById("resultCard");
  setRiskVars(card, level);
  card.dataset.level = level;
  // 「風險等級：」和短名稱各包一個不換行的 <span>：窄螢幕（英、日）放不下時只在兩段之間換行
  const key = riskKeyOf(level);
  const short = riskShortName(key, I18N.lang);
  const prefix = riskLevelText(key, I18N.lang).slice(0, -short.length);
  const span = (txt) => Object.assign(document.createElement("span"), { textContent: txt });
  document.getElementById("gaugeValue").replaceChildren(span(prefix.trimEnd()), prefix.endsWith(" ") ? " " : "", span(short));
  gaugeTo(needleAngle(level, score));
}

/* =========================================================
 * SPPB 總分（拱門基座）：第一次從 0 數到目標（約 140ms 一格）；
 * 進頁時儲存視窗開著就等關閉後才播放；之後（切換語系、預覽）、減少動態、存圖時直接顯示最終值
 * ========================================================= */
const COUNT = { timer: 0, target: null, played: false };
function showTotal(v) {
  const el = document.getElementById("totalNum");
  if (el) el.textContent = v;
}
function countTo(target) {
  clearInterval(COUNT.timer);
  COUNT.target = target;
  if (!COUNT.played && !REDUCED && !isCapturing() && modalOpen()) {
    COUNT.waiting = true; // 關閉儲存視窗後才從 0 數起
    return showTotal(0);
  }
  const first = !COUNT.played;
  COUNT.played = true;
  if (!first || REDUCED || isCapturing() || target === 0) return showTotal(target);
  let v = 0;
  showTotal(0);
  COUNT.timer = setInterval(() => {
    v += 1;
    showTotal(v);
    if (v >= target) clearInterval(COUNT.timer);
  }, 140);
}
function countFinish() {
  clearInterval(COUNT.timer);
  if (COUNT.target !== null) showTotal(COUNT.target);
}

/* =========================================================
 * 測驗數值（行走頁步行速度區塊、SPPB 三項測驗儀表格共用）
 * ========================================================= */
/* 大數字：區塊進場（"revealed"）時從 0 數到目標（約 .8s，整數遞增，最後顯示 text）；
 * 之後（切換語系、預覽切換）、減少動態、存圖時直接顯示最終值。value 為 null 時直接顯示 text（例如「無法完成」） */
function makeCounter(card, numEl) {
  const st = { value: null, text: "", played: false, raf: 0 };
  const show = (s) => (numEl.textContent = s);
  const finish = () => {
    cancelAnimationFrame(st.raf);
    show(st.text);
  };
  const play = () => {
    if (st.played || st.value === null) return;
    st.played = true;
    if (REDUCED || isCapturing()) return finish();
    const target = st.value;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 800);
      if (p < 1) {
        show(String(Math.floor(target * EASE_OUT(p))));
        st.raf = requestAnimationFrame(step);
      } else show(st.text);
    };
    show("0");
    st.raf = requestAnimationFrame(step);
  };
  card.addEventListener("revealed", play);
  document.addEventListener("capturestart", () => {
    st.played = true;
    finish();
  });
  return {
    set(value, text) {
      st.value = value === null || value === undefined ? null : Number(value);
      st.text = text;
      if (st.played || st.value === null) return finish();
      if (card.classList.contains("is-in")) return play(); // 資料晚於進場才到
      cancelAnimationFrame(st.raf);
      show("0"); // 進場前（區塊還沒出現）先停在 0
    },
  };
}
/* 區間條：四段，index 為亮起的段（0–3），-1 表示不亮任何一段 */
function setRange(bar, lbls, index) {
  bar.querySelectorAll(".spd-seg").forEach((s, i) => s.classList.toggle("is-on", i === index));
  lbls.querySelectorAll("span").forEach((s, i) => s.classList.toggle("is-on", i === index));
}

/* 狀態膠囊：4 良好、3／2 需留意、1／0 危險 */
const PILL = {
  good: "ti-circle-check",
  warn: "ti-alert-triangle",
  danger: "ti-alert-circle",
};
const PILL_KIND = { 4: "good", 3: "warn", 2: "warn", 1: "danger", 0: "danger" };
function setPill(el, kind, text) {
  el.className = "pill " + kind;
  el.innerHTML = `<i class="ti ${PILL[kind]}"></i>`;
  el.append(text);
}

/* =========================================================
 * 行動力狀態：插圖依晃動切換 good／warn／danger
 * ========================================================= */
function getSwayLevel(leftOffset, rightOffset) {
  const swayDegree = Math.abs(Number(leftOffset)) + Math.abs(Number(rightOffset));
  if (swayDegree < 8.0) return "low";
  if (swayDegree < 14.0) return "medium";
  return "high";
}

function getBalanceStatus(left, right) {
  const swayDegree = Math.abs(parseFloat(left) || 0) + Math.abs(parseFloat(right) || 0);
  if (swayDegree < 8.0) {
    return {
      title: t("mobility.good.title"),
      desc: t("mobility.good.desc"),
      illustration: "../img/detail/balance_status_good.png",
    };
  } else if (swayDegree < 14.0) {
    return {
      title: t("mobility.warn.title"),
      desc: t("mobility.warn.desc"),
      illustration: "../img/detail/balance_status_warn.png",
    };
  } else {
    return {
      title: t("mobility.danger.title"),
      desc: t("mobility.danger.desc"),
      illustration: "../img/detail/balance_status_danger.png",
    };
  }
}

const SWAY_PILL = { low: "good", medium: "warn", high: "danger" };
function renderMobility(leftOffset, rightOffset) {
  const card = $("#mobCard");
  if (!card) return; // 區塊不存在（例如 SPPB 頁暫時註解）時略過
  const level = getSwayLevel(leftOffset, rightOffset);
  const status = getBalanceStatus(leftOffset, rightOffset);
  card.dataset.level = level;
  const img = $("#mobImg");
  if (img.getAttribute("src") !== status.illustration) {
    $("#mobArt").classList.remove("is-missing");
    img.src = status.illustration;
  }
  img.alt = t("mobility.alt");
  $("#mobTitle").textContent = status.title;
  card.querySelectorAll(".mseg").forEach((s) => s.classList.toggle("is-on", s.dataset.l === level));
  setPill($("#swayPill"), SWAY_PILL[level], t("sway.pill." + level));
  $("#mobDesc").textContent = status.desc;
  $("#swayDesc").textContent = t("sway.desc." + level);
}

/* =========================================================
 * 衛教資訊（深綠卡，兩頁共用）：依風險等級顯示一組文字；第一條在亮框裡，第 2 條起為圓點列表（只有 1 條時不顯示列表）
 * 文字依 PAGE_KEY（js/detail-i18n.js 的 actions）
 * ========================================================= */
function renderAdvice(level, list = I18N.actions(window.PAGE_KEY, level)) {
  const card = $("#advCard");
  card.dataset.level = level;
  const pill = $("#advLevel"); // 等級膠囊：固定配色表的底、框、字
  setRiskVars(pill, level);
  setTail(pill, t("risk.name." + level));
  const [first, ...rest] = list;
  $("#advMain").hidden = !first;
  $("#advMainTitle").textContent = first ? first[0] : "";
  $("#advMainDesc").textContent = first ? first[1] : "";
  const ol = $("#advList");
  ol.textContent = "";
  rest.forEach(([title, desc]) => {
    const li = document.createElement("li");
    li.className = "adv-row";
    li.innerHTML = '<div class="adv-row-h"><span class="adv-dot" aria-hidden="true"></span><div class="adv-row-t"></div></div><div class="adv-row-d"></div>';
    li.querySelector(".adv-row-t").textContent = title;
    li.querySelector(".adv-row-d").textContent = desc;
    ol.append(li);
  });
  ol.hidden = rest.length === 0;
  card.classList.toggle("is-single", rest.length === 0);
  renderCareBlock(level);
  renderRecommendBlock(level);
}

/* =========================================================
 * 照護服務（D1 深綠橫幅；行動建議正下方、推薦商品之前）：getReferral(level) 有資料時才出現（js/referral.js）
 * 服務內容（headline、name、points）依語系取值（js/pick-lang.js），退回繁中時標 lang="zh-Hant"；區塊標題、按鈕、小字依語系
 * 存圖時（.is-capturing）按鈕與「將在新分頁開啟」換成網址文字（css/detail.css）
 * ========================================================= */
function renderCareBlock(level) {
  const sec = $("#secCare");
  if (!sec) return;
  const n = REC_LEVEL[level];
  const data = n ? getReferral(n) : null;
  sec.hidden = !data;
  if (!data) return;
  // headline 的 \n：每行一個 <span>；手機換行、平板排成一行（不留空白，見 css/detail.css）
  const hl = $("#careHeadline");
  hl.textContent = "";
  // 英文等用空白分詞的語言：兩行接成一行時中間要有空白（中、日文不加；手機上每行是區塊，空白不影響）
  let prev = "";
  markZhFallback(hl, data.headline);
  pickLang(data.headline).split("\n").forEach((line) => {
    if (/[A-Za-z0-9,.?!]$/.test(prev) && /^[A-Za-z0-9]/.test(line)) hl.append(" ");
    const sp = document.createElement("span");
    sp.textContent = line;
    hl.append(sp);
    prev = line;
  });
  setLangText($("#careName"), data.name);
  const ul = $("#carePoints");
  ul.textContent = "";
  (Array.isArray(data.points) ? data.points : []).forEach((p) => {
    const li = document.createElement("li");
    li.innerHTML = '<i class="ti ti-check" aria-hidden="true"></i>';
    li.append(pickLang(p));
    markZhFallback(li, p);
    ul.append(li);
  });
  $("#careBtn").href = data.url;
  $("#careUrl").textContent = referralUrlText(data.url);
}

/* =========================================================
 * 推薦商品（行動建議之後、最新消息之前）：依風險等級，資料與元件共用 js/recommend.js
 * 找不到對應等級時整個區塊隱藏；商品名稱與說明不翻譯
 * 存圖：優惠券條不存（data-html2canvas-ignore）；跨網域的商品圖片在存圖時暫時換成占位，避免整張存圖失敗
 * ========================================================= */
const REC_LEVEL = { low2: 1, low: 2, medium: 3, high: 4, danger: 5 };
function renderRecommendBlock(level) {
  const sec = $("#secRec");
  if (!sec) return;
  const n = REC_LEVEL[level];
  const rec = n ? getRecommend(n) : null;
  sec.hidden = !rec;
  if (sec.hidden) return;
  const box = $("#recBox");
  // 券號：同一份報告每次打開都一樣（TODO：之後由系統發券）
  const seed = getExamTokenFromUrl() || "preview";
  box.innerHTML = `${recMediaHTML(rec, { detail: true })}
    <div class="rec-info">
      <div class="rec-name"${langAttr(rec.name, I18N.lang)}>${recEsc(recName(rec))}</div>
      ${recDesc(rec) ? `<div class="rec-desc"${langAttr(rec.desc, I18N.lang)}>${recEsc(recDesc(rec))}</div>` : ""}
      ${recTicketHTML(rec, n, seed)}
    </div>`;
  recInit(box);
}
const isCrossOrigin = (src) => {
  try {
    return new URL(src, location.href).origin !== location.origin;
  } catch (e) {
    return true;
  }
};
document.addEventListener("capturestart", () =>
  document.querySelectorAll("#secRec .rec-slide img").forEach((img) => {
    if (!isCrossOrigin(img.currentSrc || img.src)) return;
    const slide = img.closest(".rec-slide");
    slide.dataset.html = slide.innerHTML;
    slide.classList.add("rec-ph");
    slide.innerHTML = REC_PH_HTML();
  }),
);
document.addEventListener("captureend", () =>
  document.querySelectorAll("#secRec .rec-slide[data-html]").forEach((slide) => {
    slide.innerHTML = slide.dataset.html;
    slide.classList.remove("rec-ph");
    delete slide.dataset.html;
  }),
);

/* =========================================================
 * 最新消息（森林封面；沒有消息時整個區塊隱藏，預覽時保留預覽框；標題與內容不翻譯）
 * 資料與內容排版在 js/news.js；樣式在 css/news.css
 * ========================================================= */
// 內容排版 buildNewsContent() 在 js/news.js（與鑑測結果頁共用）；標題、內文依語系取值，退回繁中時標 lang="zh-Hant"
function renderNewsCard(news) {
  const has = !!news;
  $("#newsCard").hidden = !has;
  $("#secNews").hidden = !has && !PREVIEW;
  if (!has) return;
  const title = $("#newsTitle");
  if (!setLangText(title, news.title)) title.textContent = "—"; // 標題裡的 \n 由 css/news.css 的 white-space: pre-line 換行
  const box = $("#newsBox");
  buildNewsContent(box, newsText(news)); // js/news.js：body（相容 API 的 content）
  markZhFallback(box, newsBodyOf(news));
  $("#newsBody").hidden = !box.childNodes.length;
}

/* =========================================================
 * 推薦影片：點擊縮圖（或 Enter／Space）才換成 iframe；資料在 js/video.js（KF_VIDEO）
 * 存圖時播放器暫時換回縮圖（CSS .is-capturing）、連結膠囊改顯示文字網址，存完還原
 * ========================================================= */
let videoOn = true; // 預覽「有／無」
let video = null; // 目前顯示的影片
function videoTitle() {
  return videoTitleOf(video, I18N.lang);
}
function stopVideo() {
  $("#vidMedia .vid-frame")?.remove();
  $("#vidMedia").classList.remove("is-playing");
}
function playVideo() {
  const media = $("#vidMedia");
  if (!video || media.classList.contains("is-playing")) return;
  const f = document.createElement("iframe");
  f.className = "vid-frame";
  f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.youtubeId)}?autoplay=1&rel=0&playsinline=1`;
  f.title = videoTitle() || t("blk.video");
  f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  f.allowFullscreen = true;
  f.referrerPolicy = "strict-origin-when-cross-origin";
  f.setAttribute("data-html2canvas-ignore", "");
  media.append(f);
  media.classList.add("is-playing");
  f.focus();
}
function renderVideo() {
  const v = videoOn ? REPORT_VIDEOS[0] : null;
  const ok = !!(v && v.youtubeId);
  $("#videoCard").hidden = !ok;
  $("#secVideo").hidden = !ok && !PREVIEW;
  if (!ok) {
    stopVideo();
    video = null;
    return;
  }
  const id = v.youtubeId;
  if (!video || video.youtubeId !== id) {
    stopVideo();
    $("#vidImg")?.remove();
    const img = document.createElement("img");
    img.id = "vidImg";
    img.alt = "";
    img.onerror = () => img.remove(); // 縮圖載入失敗：只留深綠底
    // 影片不存在時 YouTube 回傳 120×90 的灰色預設圖（不會觸發 error），同樣移除
    img.onload = () => img.naturalWidth <= 120 && img.remove();
    img.src = `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;
    $("#vidThumb").prepend(img);
  }
  video = v;
  const title = setLangText($("#vidTitle"), video?.title, I18N.lang);
  $("#vidTitle").hidden = !title;
  $("#vidMedia .vid-frame")?.setAttribute("title", title || t("blk.video"));
  const link = $("#vidLink");
  link.href = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  setTail(link, isCapturing() ? `youtu.be/${id}` : t("video.open"));
}
function initVideo() {
  const thumb = $("#vidThumb");
  thumb.addEventListener("click", playVideo);
  thumb.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      playVideo();
    }
  });
  document.addEventListener("capturestart", () => video && setTail($("#vidLink"), `youtu.be/${video.youtubeId}`));
  document.addEventListener("captureend", () => video && setTail($("#vidLink"), t("video.open")));
  renderVideo();
}

/* =========================================================
 * 進場動畫：區塊進入畫面時加 .is-in（淡入上浮）並觸發 "revealed"；1.2 秒後加 .is-settled（之後變化不再延遲）
 * 儲存視窗開著時進入畫面的區塊，等關閉視窗後才播放
 * ========================================================= */
const REVEAL_WAITING = [];
function initReveal() {
  const els = document.querySelectorAll(".reveal");
  const done = (el) => {
    if (!REDUCED && !isCapturing() && modalOpen()) {
      REVEAL_WAITING.push(() => done(el));
      return;
    }
    el.classList.add("is-in");
    el.dispatchEvent(new Event("revealed"));
    setTimeout(() => el.classList.add("is-settled"), REDUCED ? 0 : 1200);
  };
  if (REDUCED || !("IntersectionObserver" in window)) return els.forEach(done);
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        done(e.target);
        io.unobserve(e.target);
      }),
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
  );
  els.forEach((el) => io.observe(el));
}

/* =========================================================
 * 儲存視窗與存圖
 * ========================================================= */
function closeModal() {
  document.getElementById("saveModal").classList.remove("show");
  // 進場動畫延到儲存視窗關閉後播放
  if (G.waiting) {
    G.waiting = false;
    gaugeTo(G.target);
  }
  if (COUNT.waiting) {
    COUNT.waiting = false;
    countTo(COUNT.target);
  }
  REVEAL_WAITING.splice(0).forEach((fn) => fn());
}
function triggerSave() {
  document.getElementById("saveModal").classList.add("show");
}

function isInAppBrowser() {
  const ua = navigator.userAgent || "";
  return /Line/i.test(ua);
}

/* 存圖前加 .is-capturing：進場元素直接顯示、指針與數字為最終值、儲存膠囊與預覽框不顯示；截完移除
 * 存圖前後在 document 觸發 "capturestart"／"captureend"（大數字、推薦影片用） */
async function captureReport() {
  document.body.classList.add("is-capturing");
  gaugeFinish();
  countFinish();
  REVEAL_WAITING.splice(0).forEach((fn) => fn());
  document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-in", "is-settled"));
  document.dispatchEvent(new Event("capturestart"));
  try {
    await document.fonts?.ready; // 日文字型等載入完成再存圖
    return await html2canvas(document.body, {
      useCORS: true,
      scale: 2,
      backgroundColor: "#ece7df",
    });
  } finally {
    document.body.classList.remove("is-capturing");
    document.dispatchEvent(new Event("captureend"));
  }
}

async function saveReport() {
  if (isInAppBrowser()) {
    alert(t("alert.line"));
    return;
  }

  closeModal();
  await new Promise((resolve) => setTimeout(resolve, 300));

  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isAndroid = /Android/i.test(navigator.userAgent);

  let newTab = null;
  if (isIOS) {
    newTab = window.open("", "_blank");
    if (newTab) {
      newTab.document.write(`
        <html lang="${I18N.lang}">
          <head><meta charset="UTF-8"><title>${t("ios.title")}</title></head>
          <body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#ece7df;font-family:sans-serif;color:#1a2420;">
            <p>${t("ios.generating")}</p>
          <\/body>
        <\/html>
      `);
    }
  }

  try {
    const canvas = await captureReport();

    const fileName = `${t(window.PAGE_KEY + ".file")}_${formatDateFromTimestamp(Date.now())}.png`;

    if (isAndroid) {
      const link = document.createElement("a");
      link.download = fileName;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } else if (isIOS) {
      const dataUrl = canvas.toDataURL("image/png");
      if (newTab) {
        newTab.document.open();
        newTab.document.write(`
          <html lang="${I18N.lang}">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>${t("ios.title")}</title>
            </head>
            <body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#ece7df;">
              <div style="text-align:center;padding:20px;">
                <p style="font-family:sans-serif;color:#1a2420;margin-bottom:16px;font-size:24px;font-weight:700;line-height:1.5;">
                  ${t("ios.hold")}
                </p>
                <img src="${dataUrl}" style="max-width:100%;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.15);" />
              </div>
            <\/body>
          <\/html>
        `);
        newTab.document.close();
      } else {
        alert(t("alert.popup"));
      }
    } else {
      const link = document.createElement("a");
      link.download = fileName;
      link.href = canvas.toDataURL("image/png");
      link.click();
    }
  } catch (err) {
    console.error("儲存報告失敗:", err);
    if (newTab) {
      newTab.document.write(`<p style="font-family:sans-serif;padding:20px;">${t("ios.fail")}</p>`);
    } else {
      alert(t("alert.saveFail") + (err.message || err.toString()));
    }
  }
}

/* =========================================================
 * 預覽框（?preview=1）：在 [data-pv] 位置放一組切換按鈕
 * options：[{ label | i18n, value }]
 * ========================================================= */
function buildPreviewBox(slot, key, titleKey, options) {
  const box = document.querySelector(`[data-pv="${slot}"]`);
  if (!box) return; // 區塊不存在時略過
  box.innerHTML =
    `<div class="pv-title"><i class="ti ti-eye"></i><span data-i18n="${titleKey}"></span></div>` +
    `<div class="pv-btns">${options
      .map((o, i) => `<button type="button" data-key="${key}" data-i="${i}"${o.i18n ? ` data-i18n="${o.i18n}"` : ""}>${o.label || ""}</button>`)
      .join("")}</div>`;
  box.hidden = false;
  I18N.apply(box);
}
function syncPreviewButtons(options, state) {
  document.querySelectorAll(".pv-btns button[data-key]").forEach((b) => {
    const v = options[b.dataset.key][b.dataset.i].value;
    b.classList.toggle("is-on", JSON.stringify(v) === JSON.stringify(state[b.dataset.key]));
  });
}

/* =========================================================
 * 趨勢圖（兩頁共用：步態「步行速度趨勢」、SPPB「三項測驗趨勢」）
 * 用 <canvas> 畫（存圖時 html2canvas 直接複製畫布）：平滑曲線、漸層面積、每點數字（墊卡片底色、自動避讓）、
 * 最新一點實心大點、黃銅目標虛線＋圖內標籤（自動避開點與數字）、曲線滿版延伸到右側、多線（平衡三種站姿）、X 軸每一次都顯示日期（放不下先縮到 10px，再放不下改斜放）
 *   drawTrend(canvas, options)：畫一張圖；回傳每個數字的位置（測試用）
 *   makeTrendGroup(card)：同一張卡裡的圖一起播進場動畫（曲線 0.8 秒畫出、點和數字接著淡入）；減少動態、存圖時直接顯示
 *   trendList(history, pick)：依日期由舊到新排序、最多取最近 TREND_MAX 筆
 *   setTrendSum(el, ok, key, v, params)：一句話總結（ok＝打勾圖示＋文字；否則 {v} 換成放大的深綠數字；params 給其他 {…}）
 * ========================================================= */
const TREND_MAX = 6;
// 日期："2026-06-12" 當地日期（避免時區差一天），或時間戳
function trendDate(v) {
  if (typeof v === "string" && /^\d{4}-\d{1,2}-\d{1,2}/.test(v)) {
    const [y, m, d] = v.split(/[-T ]/).map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(typeof v === "string" && /^\d+$/.test(v) ? Number(v) : v);
}
const trendNum = (v) => (v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const trendDateText = (d) => d.getFullYear() + "/" + (d.getMonth() + 1) + "/" + d.getDate();
function trendList(history, pick) {
  return (Array.isArray(history) ? history : [])
    .map((h) => ({ date: trendDate(h?.date), ...pick(h || {}) }))
    .filter((h) => !Number.isNaN(h.date.getTime()))
    .sort((a, b) => a.date - b.date)
    .slice(-TREND_MAX);
}
function setTrendSum(el, ok, key, v, params) {
  el.textContent = "";
  if (ok) {
    el.innerHTML = '<i class="ti ti-circle-check" aria-hidden="true"></i>';
    el.append(t(key, params));
    return;
  }
  const s = t(key, params);
  if (v === undefined || !s.includes("{v}")) return el.append(s);
  const [pre, post = ""] = s.split("{v}");
  const b = document.createElement("b");
  b.className = "trend-v";
  b.textContent = v;
  el.append(pre, b, post);
}

// 平滑曲線：monotone cubic（不會超過相鄰兩點的高低，同 d3 curveMonotoneX）
function trendMonotone(ctx, P) {
  const n = P.length;
  ctx.moveTo(P[0][0], P[0][1]);
  if (n === 2) return ctx.lineTo(P[1][0], P[1][1]);
  const s = [];
  const m = [];
  for (let i = 0; i < n - 1; i++) s.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  m[0] = s[0];
  m[n - 1] = s[n - 2];
  // X 平均分布：中間點的斜率＝兩側斜率同號時取 min(|s0|, |s1|, |平均|)，異號（轉折）時為 0
  for (let i = 1; i < n - 1; i++) {
    const a = s[i - 1];
    const b = s[i];
    m[i] = a * b <= 0 ? 0 : Math.sign(a) * Math.min(Math.abs(a), Math.abs(b), Math.abs(a + b) / 2);
  }
  for (let i = 0; i < n - 1; i++) {
    const dx = (P[i + 1][0] - P[i][0]) / 3;
    ctx.bezierCurveTo(P[i][0] + dx, P[i][1] + m[i] * dx, P[i + 1][0] - dx, P[i + 1][1] - m[i + 1] * dx, P[i + 1][0], P[i + 1][1]);
  }
}

/* options：
 *   pts：[{ date: Date, v: 數值或 null（無法完成：不畫點、不標數字，曲線連到前後兩點；日期照常顯示） }]
 *   series：一張圖畫多條線時用（例：平衡三種站姿）；[{ v: [每一次的數值或 null], color: "--forest" 或色碼, text: 數字文字色（預設同 color）, dy: 重疊時上下錯開的 px }]
 *          有 series 時 pts 只用來給日期；白底圓點、外框同線色；不畫漸層
 *          每個點都標數值（fmt）：同一個日期數值相同的線只標一個、用 --ink；最高的放在點上方、其他放在點下方，框不重疊；
 *          左右兩端的數字不超出畫布、不蓋到 Y 軸數字；下方的數字放不下時，把圖的下緣往上移
 *   labels：單線時每個點標數值（預設 true）
 *   lo、hi：Y 軸預設範圍；pad：資料超出時往外擴的空間；round：擴大時取整數
 *   grid：Y 軸只標這幾條淡格線；gridFmt：格線數字格式；unit：Y 軸單位（畫在最上面的格線數字正上方，點上的數字不加單位）
 *   goal、goalText：黃銅目標虛線與圖內標籤（預設左端虛線上方；碰到點或數字改放下方，上下都碰到改放右端）
 *   invert：Y 軸反過來（數值小的在上面，例：起坐秒數，讓「越往上越好」）
 *   fmt：點上數字的格式
 *   p、q：進場進度（p＝曲線畫到哪裡、q＝點與數字的透明度） */
function drawTrend(canvas, o) {
  const box = canvas.parentElement;
  const pts = o.pts || [];
  const W = box.clientWidth;
  const H = box.clientHeight;
  if (!W || !H || pts.length <= 1) return [];
  const dpr = Math.max(2, window.devicePixelRatio || 1); // 存圖 scale 2 也清楚
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const css = getComputedStyle(document.documentElement);
  const C = (k) => (String(k).startsWith("--") ? css.getPropertyValue(k).trim() : k);
  const forest = C("--forest");
  const brass = C("--brass");
  const brassText = C("--brass-text");
  const muted = C("--muted");
  const line = C("--line");
  const card = C("--card");
  const sans = C("--font-sans");
  const serif = C("--font-serif");
  const fs = W < 480 ? 12 : 13;
  const fmt = o.fmt || String;
  const gridFmt = o.gridFmt || String;
  const p = o.p ?? 1;
  const q = o.q ?? 1;
  const n = pts.length;

  // 線：單線（預設森林綠＋漸層＋每點數字、最新一次大點）或多線（series）
  const multi = Array.isArray(o.series) && o.series.length > 0;
  const series = multi
    ? o.series.map((s) => ({ v: pts.map((_, i) => trendNum(s.v?.[i])), color: C(s.color || "--forest"), text: C(s.text || s.color || "--forest"), dy: s.dy || 0 }))
    : [{ v: pts.map((x) => x.v), color: forest, dy: 0 }];
  const labels = !multi && o.labels !== false;
  // 多線的數字：每一個日期，數值相同的線只標一個（深色字）；只有一條線是那個值時用該線的文字色
  const ink = C("--ink");
  const mFont = "700 11.5px " + sans;
  const mH = 15;
  const mGap = 8.5;
  const colTags = multi
    ? pts.map((_, i) => {
        const groups = [];
        series.forEach((s, k) => {
          if (s.v[i] === null) return;
          const txt = fmt(s.v[i]);
          let g = groups.find((a) => a.txt === txt);
          if (!g) groups.push((g = { txt, ks: [] }));
          g.ks.push(k);
        });
        ctx.font = mFont;
        groups.forEach((g) => {
          g.w = Math.ceil(ctx.measureText(g.txt).width) + 8;
          g.color = g.ks.length > 1 ? ink : series[g.ks[0]].text;
        });
        return groups;
      })
    : [];
  const colW = (i) => Math.max(0, ...(colTags[i] || []).map((g) => g.w));

  // Y 範圍：預設 lo～hi，資料超出時往外擴並留空間
  const sp = series.flatMap((s) => s.v).filter((v) => v !== null);
  const pad = o.pad ?? 0;
  const ext = (v, f) => (o.round ? f(v) : v);
  const lo = sp.length ? Math.min(o.lo, ext(Math.min(...sp) - pad, Math.floor)) : o.lo;
  const hi = sp.length ? Math.max(o.hi, ext(Math.max(...sp) + pad, Math.ceil)) : o.hi;

  // 數字標籤的字與大小（先量，決定左右邊界）
  let lastIdx = -1;
  if (!multi) series[0].v.forEach((v, i) => v !== null && (lastIdx = i));
  const tagSpec = (i) => {
    const big = i === lastIdx;
    const font = big ? "600 " + (fs + 5) + "px " + serif : "700 11.5px " + sans;
    ctx.font = font;
    const txt = fmt(series[0].v[i]);
    return { txt, font, big, w: ctx.measureText(txt).width + 8, h: big ? fs + 8 : 16, gap: (big ? 7 : 4.5) + 4 };
  };
  const dotR = (i) => (!multi && i === lastIdx ? 7 : 4.5);

  // 左邊：Y 軸數字；右邊：滿版，只留最後一個點的半徑、數字一半寬、日期一半寬（約 14px）
  ctx.font = "500 " + fs + "px " + sans;
  const yLblW = Math.ceil(Math.max(...(o.grid || []).map((g) => ctx.measureText(gridFmt(g)).width), 0));
  const L = yLblW + 10;
  const dateLbls = pts.map((x) => x.date.getMonth() + 1 + "/" + x.date.getDate());
  const half = (i) => {
    let w = dotR(i) + 3;
    if (labels && series[0].v[i] !== null) w = Math.max(w, tagSpec(i).w / 2 + 1);
    if (multi) w = Math.max(w, colW(i) / 2 + 1);
    ctx.font = "500 " + fs + "px " + sans;
    return Math.max(w, ctx.measureText(dateLbls[i]).width / 2 + 1);
  };
  // 多線：第一個日期的數字左緣不超過 L − 2（Y 軸數字右緣在 L − 8），不會蓋到 Y 軸數字
  const x0 = Math.max(L + Math.max(10, half(0) - L + 2), multi ? L - 2 + colW(0) / 2 : 0);
  const x1 = W - Math.max(Math.round((14 * fs) / 12), half(n - 1));
  const X = (i) => x0 + ((x1 - x0) * i) / (n - 1);
  const PR = W - 1; // 格線、目標線畫到這裡

  // X 軸日期：每一次都顯示；放不下先縮小到 10px，還是會重疊才斜放
  const stepX = X(1) - X(0);
  let dfs = fs;
  const widest = (size) => {
    ctx.font = "500 " + size + "px " + sans;
    return Math.max(...dateLbls.map((s) => ctx.measureText(s).width));
  };
  let tilt = false;
  if (widest(dfs) + 6 > stepX) {
    dfs = 10;
    tilt = widest(dfs) + 6 > stepX;
  }
  const B0 = H - (tilt ? 40 : 28); // 下緣（多線的數字放不下時往上移）

  // 目標標籤（圖內、黃銅字、墊卡片底色的圓角底）
  const goalText = o.goalText || "";
  const goalFont = "700 " + (fs - 1) + "px " + sans;
  ctx.font = goalFont;
  const gw = Math.ceil(ctx.measureText(goalText).width) + 12;
  const gh = fs + 6;
  const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  // 版面：依上緣 T 算出點、數字、目標標籤的位置；目標標籤放不下時把 T 往下移，再算一次
  // Y 軸單位（例：秒、cm/s）
  const unitText = o.unit || "";
  const unitFont = "500 11px " + sans;
  ctx.font = unitFont;
  const unitW = unitText ? Math.ceil(ctx.measureText(unitText).width) : 0;
  const layout = (T, B) => {
    const Y = (v) => {
      const r = (v - lo) / (hi - lo);
      return o.invert ? T + r * (B - T) : B - r * (B - T);
    };
    // 單位：最上面那條格線的數字正上方、靠左對齊 Y 軸數字
    const ticks = (o.grid || []).filter((g) => g >= lo && g <= hi).map(Y);
    const topY = ticks.length ? Math.min(...ticks) : T;
    const unitBox = unitText ? { x: L - 8 - yLblW, y: topY - 15 - 6.5, w: unitW + 2, h: 13 } : null;
    // 點：多線時同一次的點太近（看起來重疊）就依 dy 上下錯開；同一條線上相同數值的點一起錯開（線不會忽高忽低）
    const nearAt = (k, i) => series.some((o2, k2) => k2 !== k && o2.v[i] !== null && Math.abs(Y(o2.v[i]) - Y(series[k].v[i])) < 4);
    const P = series.map((s, k) => {
      const shifted = new Set(s.v.filter((v, i) => v !== null && nearAt(k, i)));
      return s.v.map((v, i) => (v === null ? null : [X(i), Y(v) + (multi && shifted.has(v) ? s.dy : 0)]));
    });
    const dots = [];
    P.forEach((arr) => arr.forEach((pt, i) => pt && dots.push({ x: pt[0] - dotR(i) - 2, y: pt[1] - dotR(i) - 2, w: dotR(i) * 2 + 4, h: dotR(i) * 2 + 4 })));
    // 數字：每個點上方；相鄰數字撞在一起、太靠近上緣時改放到點的下方
    const tags = [];
    if (labels) {
      P[0].forEach((pt, i) => pt && tags.push({ ...tagSpec(i), x: pt[0], y: pt[1], side: "up" }));
      const rect = (g, side = g.side) => ({ x: g.x - g.w / 2, y: side === "up" ? g.y - g.gap - g.h : g.y + g.gap, w: g.w, h: g.h });
      const bad = (g, side, others) => {
        const b = rect(g, side);
        return b.y < 1 || b.y + b.h > B + 6 || (unitBox && hit(b, unitBox)) || others.some((a) => hit(b, rect(a)));
      };
      tags.forEach((g, k) => {
        const placed = tags.slice(0, k);
        if (!bad(g, "up", placed)) return;
        const prev = placed[placed.length - 1];
        // 和前一個數字撞在一起、且這個點比較高：前一個改放下方（放得下的話），這個留在上方
        if (prev && prev.side === "up" && g.y < prev.y && !bad(prev, "down", placed.slice(0, -1))) {
          prev.side = "down";
          if (!bad(g, "up", placed)) return;
        }
        if (!bad(g, "down", placed) || rect(g, "up").y < 1) g.side = "down";
      });
      tags.forEach((g) => Object.assign(g, { box: rect(g) }));
    }
    // 多線的數字：同一個日期，最高的放在點上方、其他放在點下方（由上往下排，框不重疊、避開其他線的點）
    let needB = 0;
    if (multi) {
      const lim = tilt ? B0 - 2 : B0 + 5; // 數字下緣不能碰到 X 軸日期（日期位置固定，跟著原本的下緣）
      colTags.forEach((groups, i) => {
        if (!groups.length) return;
        const ys = (g) => g.ks.map((k) => P[k][i][1]);
        const sorted = [...groups].sort((a, b) => Math.min(...ys(a)) - Math.min(...ys(b)));
        const x = X(i);
        const colDots = dots.filter((d) => Math.abs(d.x + d.w / 2 - x) < 1);
        let prev = null;
        sorted.forEach((g, j) => {
          const w = g.w;
          const up = j === 0;
          let y = up ? Math.min(...ys(g)) - mGap - mH : Math.max(...ys(g)) + mGap;
          if (!up) {
            if (prev) y = Math.max(y, prev.y + prev.h + 1);
            // 碰到其他線的點：移到那個點的下方
            const own = ys(g);
            for (const d of colDots.slice().sort((a, b) => a.y - b.y)) {
              if (own.some((oy) => Math.abs(oy - (d.y + d.h / 2)) < 0.01)) continue;
              if (hit({ x: x - w / 2, y, w, h: mH }, d)) y = d.y + d.h + 1;
            }
          }
          const box = { x: x - w / 2, y, w, h: mH };
          needB = Math.max(needB, y + mH - lim);
          tags.push({ txt: g.txt, color: g.color, side: up ? "up" : "down", col: i, x, y, box });
          prev = box;
        });
      });
    }
    // 目標標籤：左端上方 → 左端下方 → 右端上方 → 右端下方；都碰到時放在左端、所有點和數字的上方
    const gy = Math.round(Y(o.goal)) + 0.5;
    const obs = [...dots, ...tags.map((g) => g.box), ...(unitBox ? [unitBox] : [])];
    const inside = (b) => b.y >= 1 && b.y + b.h <= B - 2;
    const free = (b) => inside(b) && !obs.some((a) => hit(b, a));
    const gl = Math.max(L + 6, unitBox ? unitBox.x + unitBox.w + 8 : 0); // 和左上角的單位至少隔 8px
    const gr = PR - gw;
    const cands = [
      { x: gl, y: gy - 4 - gh },
      { x: gl, y: gy + 4 },
      { x: gr, y: gy - 4 - gh },
      { x: gr, y: gy + 4 },
    ].map((b) => ({ ...b, w: gw, h: gh }));
    let goal = cands.find(free);
    let need = 0;
    if (!goal) {
      const top = Math.min(gy - 4, ...obs.filter((a) => a.x < gl + gw && gl < a.x + a.w && a.y < gy + gh).map((a) => a.y));
      goal = { x: gl, y: top - 2 - gh, w: gw, h: gh };
      need = Math.max(0, 1 - goal.y);
    }
    if (unitBox) need = Math.max(need, 1 - unitBox.y);
    tags.forEach((g) => (need = Math.max(need, 1 - g.box.y)));
    return { T, B, Y, P, tags, goal, gy, need, needB, unitBox };
  };
  // 上緣、下緣放不下時各自往內移，再算一次（多線最多再算幾次，直到放得下）
  let G = layout(26, B0);
  for (let k = 0; k < 4 && (G.need > 0 || G.needB > 0); k++) G = layout(G.T + Math.ceil(Math.max(0, G.need)), G.B - Math.ceil(Math.max(0, G.needB)));
  const { Y, P, tags, goal, gy, unitBox, B } = G;
  // 單位文字（11px、次要文字色）
  if (unitBox) {
    ctx.font = unitFont;
    ctx.fillStyle = muted;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(unitText, unitBox.x, unitBox.y + unitBox.h / 2);
  }

  // 格線與 Y 軸數字
  ctx.lineWidth = 1;
  ctx.font = "500 " + fs + "px " + sans;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  (o.grid || []).forEach((g) => {
    if (g < lo || g > hi) return;
    ctx.strokeStyle = line;
    ctx.beginPath();
    ctx.moveTo(L, Math.round(Y(g)) + 0.5);
    ctx.lineTo(PR, Math.round(Y(g)) + 0.5);
    ctx.stroke();
    ctx.fillStyle = muted;
    ctx.fillText(gridFmt(g), L - 8, Y(g));
  });
  // 目標線：黃銅虛線（滿版）
  ctx.save();
  ctx.strokeStyle = brass;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(L, gy);
  ctx.lineTo(PR, gy);
  ctx.stroke();
  ctx.restore();

  // X 軸日期
  ctx.font = "500 " + dfs + "px " + sans;
  ctx.fillStyle = muted;
  ctx.textBaseline = "alphabetic";
  dateLbls.forEach((s, i) => {
    if (!tilt) {
      ctx.textAlign = "center";
      ctx.fillText(s, X(i), H - 8);
      return;
    }
    ctx.save();
    ctx.translate(X(i) + 4, B + 16);
    ctx.rotate((-35 * Math.PI) / 180);
    ctx.textAlign = "right";
    ctx.fillText(s, 0, 0);
    ctx.restore();
  });

  // 曲線（跳過無法完成／沒做的點；只有一個點的線只畫點）與下方漸層（單線）
  const all = P.flat().filter(Boolean);
  if (all.length && p > 0) {
    const ax = Math.min(...all.map((a) => a[0]));
    const bx = Math.max(...all.map((a) => a[0]));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, ax + (bx - ax) * p + 4, H);
    ctx.clip();
    P.forEach((arr, k) => {
      const S = arr.filter(Boolean);
      if (S.length < 2) return;
      if (!multi) {
        const grad = ctx.createLinearGradient(0, G.T, 0, B);
        grad.addColorStop(0, "rgba(31, 59, 51, 0.22)");
        grad.addColorStop(1, "rgba(31, 59, 51, 0)");
        ctx.beginPath();
        trendMonotone(ctx, S);
        ctx.lineTo(S[S.length - 1][0], B);
        ctx.lineTo(S[0][0], B);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }
      ctx.beginPath();
      trendMonotone(ctx, S);
      ctx.strokeStyle = series[k].color;
      ctx.lineWidth = multi ? 3 : 3.5;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    });
    ctx.restore();
  }

  // 點、數字、目標標籤（曲線畫完後一起淡入）
  if (q > 0) {
    ctx.save();
    ctx.globalAlpha = q;
    // 目標標籤：卡片底色圓角底＋黃銅字
    ctx.fillStyle = card;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(goal.x, goal.y, goal.w, goal.h, 6);
    else ctx.rect(goal.x, goal.y, goal.w, goal.h);
    ctx.fill();
    ctx.font = goalFont;
    ctx.fillStyle = brassText;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(goalText, goal.x + goal.w / 2, goal.y + goal.h / 2 + 0.5);
    // 數字（墊卡片底色）；最新一次較大、深綠色（多線的數字在點畫完後再畫）
    if (!multi) tags.forEach((g) => {
      const b = g.box;
      ctx.fillStyle = card;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.font = g.font;
      ctx.fillStyle = g.big ? forest : muted;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(g.txt, g.x, b.y + b.h / 2 + 1);
    });
    // 點：單線＝卡片底色圓點、最新一次實心大點；多線＝白底圓點、外框同線色
    P.forEach((arr, k) =>
      arr.forEach((pt, i) => {
        if (!pt) return;
        const big = !multi && i === lastIdx;
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], dotR(i), 0, Math.PI * 2);
        ctx.fillStyle = big ? forest : multi ? "#fff" : card;
        ctx.fill();
        ctx.lineWidth = multi ? 2 : 2.5;
        ctx.strokeStyle = big ? card : series[k].color;
        ctx.stroke();
      }),
    );
    // 多線的數字：卡片底色圓角底＋線色（相同數值合併時用深色）
    if (multi)
      tags.forEach((g) => {
        const b = g.box;
        ctx.fillStyle = card;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(b.x, b.y, b.w, b.h, 5);
        else ctx.rect(b.x, b.y, b.w, b.h);
        ctx.fill();
        ctx.font = mFont;
        ctx.fillStyle = g.color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(g.txt, g.x, b.y + b.h / 2 + 1);
      });
    ctx.restore();
  }
  const out = tags.map((g) => ({ txt: g.txt, big: g.big, side: g.side, color: g.color, col: g.col, ...g.box }));
  return {
    tags: out,
    goal,
    dots: P.map((arr) => arr.map((pt, i) => (pt ? { x: pt[0], y: pt[1], r: dotR(i) } : null))),
    unit: unitBox,
    plot: { L, R: PR, x0: X(0), x1: X(n - 1), T: G.T, B, W },
    dates: { size: dfs, tilt, n, step: stepX },
  };
}

// 同一張卡裡的趨勢圖：一起進場、一起重畫（卡片寬度改變、字型載入、存圖）
function makeTrendGroup(card) {
  const g = { charts: [], has: false, p: 0, q: 0, played: false, raf: 0, last: [] };
  g.draw = () => {
    g.last = g.charts.map((c) => drawTrend(c.canvas, { ...c.opts, p: g.p, q: g.q }));
  };
  g.finish = () => {
    cancelAnimationFrame(g.raf);
    g.played = true;
    g.p = g.q = 1;
    g.draw();
  };
  g.play = () => {
    if (g.played || !g.has) return;
    g.played = true;
    if (REDUCED || isCapturing()) return g.finish();
    const t0 = performance.now();
    const step = (now) => {
      const e = now - t0;
      g.p = EASE_OUT(Math.min(1, e / 800));
      g.q = Math.max(0, Math.min(1, (e - 800) / 300));
      g.draw();
      if (g.q < 1) g.raf = requestAnimationFrame(step);
    };
    g.raf = requestAnimationFrame(step);
  };
  // charts：[{ canvas, opts }]；has：有沒有圖要畫（只有一次檢測時 false）
  g.update = (charts, has) => {
    g.charts = charts;
    g.has = has;
    if (g.played) g.p = g.q = 1;
    else if (has && card.classList.contains("is-in")) g.play(); // 資料晚於進場才到
    g.draw();
  };
  card.addEventListener("revealed", g.play);
  document.addEventListener("capturestart", g.finish);
  if ("ResizeObserver" in window) new ResizeObserver(() => g.draw()).observe(card);
  document.fonts?.addEventListener?.("loadingdone", () => g.draw()); // 字型（含日文）載入後重畫
  return g;
}
