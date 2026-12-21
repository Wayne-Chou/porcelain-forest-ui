/* =========================================================
 * 一體機閒置倒數（共用；樣式在 css/kiosk-idle.css）
 * 用在：鑑測結果頁（result.html、result-gait.html 的 from=kiosk）、同意頁（kiosk-consent.html）、
 *      訪客頁（kiosk-guest.html）、健保卡頁（kiosk-card.html）
 *
 * 閒置 idleMs（預設 90 秒）→ 畫面正中央出現提示面板：
 *   倒數圓環（進度環＋中間的數字，從 10 開始，每秒少一格，10 秒走完一圈）｜「秒後回到首頁」｜「輕觸畫面任一處，繼續…」
 *   背後一層半透明遮罩；沒有按鈕
 * 提示出現時：手碰到螢幕任何地方（pointerdown、touchstart、滾輪、按鍵）→ 提示消失、重新計時
 *   這一下只用來關閉提示：遮罩接住事件並阻止往下傳；遮罩等這次觸碰結束（放開）才移除，背後的內容在提示期間設 inert
 * 倒數到 0：呼叫 onLeave()（各頁自己清掉暫存資料、回 kiosk.html）
 * 平常的操作（點擊、觸控、按鍵、滾輪、捲動）都會重新計時；捲動用 capture（彈窗裡的捲動不會冒泡）
 * 測試：網址加 ?idle=秒數（或 &idle=）取代 90 秒，倒數一樣是 10 秒
 *
 * 介面：
 *   KioskIdle.start({ idleMs, onLeave, hint })  開始計時（hint：提示文字 [語系 key, 沒有語系檔時的中文]）
 *   KioskIdle.setup({ onLeave, hint })          只設定、不計時（例如結果頁不是 from=kiosk 時，「模擬閒置」仍可用）
 *   KioskIdle.pause() / KioskIdle.resume()      暫停／恢復計時（影片播放中、讀卡中）；暫停期間「模擬閒置」也不出現
 *   KioskIdle.simulate()                        「模擬閒置」：立刻出現提示（等這次按下的事件都結束才出現，這一下不會把提示關掉）
 *   KioskIdle.demoButton()                      建立「模擬閒置」按鈕（DEMO 關掉時回傳 null）
 *   KioskIdle.DEMO                              展示用開關：「模擬閒置」按鈕、結果頁的風險示範鈕、健保卡頁的模擬按鈕都看這個
 *   KioskIdle.isOpen                            提示顯示中（含淡出中）
 *
 * 文字：有 js/app-i18n.js 時用 t()（res.idle.body、kidle.hint 等）；沒有（訪客頁、健保卡頁只有中文）時用中文
 * ========================================================= */
(function () {
  // 展示用開關：正式上線改成 false，各頁的「模擬閒置」「模擬成功／失敗／拔卡」、結果頁的風險示範鈕一起消失
  const DEMO = true;

  const IDLE_MS = 90000;
  const COUNTDOWN_S = 10;
  const FADE_MS = 300; // 提示淡入淡出（減少動態時直接顯示／隱藏）
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BODY = ["res.idle.body", "秒後回到首頁"];
  const HINT = ["kidle.hint", "輕觸畫面任一處，繼續操作"];

  const tr = ([key, zh]) => (window.AppI18n && AppI18n.has(key) ? AppI18n.t(key) : zh);
  const lang = () => (window.AppI18n ? AppI18n.lang : "zh-TW");

  // shown：提示顯示中；closing：已經關閉、等這次觸碰結束再移除遮罩
  const S = {
    enabled: false,
    paused: false,
    ms: IDLE_MS,
    onLeave: null,
    hint: HINT,
    timer: null,
    tick: null,
    safety: null,
    endAt: 0,
    shown: false,
    closing: false,
    removing: false,
    leaving: false,
    el: null,
    inerted: [],
    listening: false,
  };

  // 網址的 idle=秒數（測試用）
  function idleFromUrl() {
    const sec = Number(new URLSearchParams(location.search).get("idle"));
    return sec > 0 ? sec * 1000 : 0;
  }

  function setup({ onLeave, hint, idleMs } = {}) {
    if (onLeave) S.onLeave = onLeave;
    if (hint) S.hint = hint;
    S.ms = idleFromUrl() || idleMs || IDLE_MS;
  }
  function start(opts = {}) {
    setup(opts);
    S.enabled = true;
    if (!S.listening) {
      S.listening = true;
      ["pointerdown", "keydown", "wheel", "touchstart"].forEach((type) => document.addEventListener(type, reset, { passive: true }));
      document.addEventListener("scroll", reset, { capture: true, passive: true });
    }
    reset();
  }

  // 有操作：重新計時（提示顯示中、正在離開時不處理；暫停中只停止計時）
  function reset() {
    if (!S.enabled || S.shown || S.closing || S.leaving) return;
    clearTimeout(S.timer);
    S.timer = null;
    if (S.paused) return;
    S.timer = setTimeout(show, S.ms);
  }
  function pause() {
    S.paused = true;
    clearTimeout(S.timer);
    S.timer = null;
  }
  function resume() {
    S.paused = false;
    reset();
  }
  // 模擬閒置：下一輪才出現（這次按下的 pointerup、click 都已經結束），外觀和行為與真的閒置相同
  function simulate() {
    setTimeout(() => {
      if (S.shown || S.closing || S.leaving || S.paused) return;
      clearTimeout(S.timer);
      S.timer = null;
      show();
    }, 0);
  }

  // 提示（第一次顯示時建立）：遮罩在 body 最後，蓋住整個畫面
  function build() {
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
      if (!S.shown && !S.closing) return;
      e.preventDefault();
      e.stopPropagation();
      if (S.shown) hide();
      if (e.type === "wheel") finish(); // 滾輪沒有「放開」，之後也不會有 click：淡出後就移除遮罩
    };
    mask.addEventListener("pointerdown", swallow);
    mask.addEventListener("touchstart", swallow, { passive: false }); // 阻止預設：觸控不會再產生 click
    mask.addEventListener("click", swallow);
    mask.addEventListener("wheel", swallow, { passive: false });
    // 放開（或取消）後才移除遮罩，這一下不會落到底下的元素
    ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach((type) =>
      mask.addEventListener(type, (e) => {
        if (!S.closing) return;
        e.preventDefault();
        e.stopPropagation();
        finish();
      }),
    );
    // 按鍵：捕獲階段最先處理，不讓頁面收到（不觸發焦點所在的按鈕）；放開按鍵時也吞掉（空白鍵在放開時觸發按鈕）
    addEventListener(
      "keydown",
      (e) => {
        if (!S.shown && !S.closing) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        if (S.shown) hide();
      },
      true,
    );
    addEventListener(
      "keyup",
      (e) => {
        if (!S.closing) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        finish();
      },
      true,
    );
    S.el = mask;
  }
  // 文字依語系（顯示時填入）；數字在圓環裡，「秒後回到首頁」在下方，接在數字後面讀
  function renderText() {
    const m = S.el;
    m.querySelector(".ki-body").textContent = tr(BODY);
    m.querySelector(".ki-hint span").textContent = tr(S.hint);
    m.lang = lang();
  }
  // 剩餘秒數：數字＋進度環（pathLength 100；剩 n 秒 → 環還剩 n/10，每秒少一格，10 秒走完一圈）
  function setNum(n) {
    S.el.querySelector(".ki-num").textContent = n;
    S.el.querySelector(".ki-ring-fg").style.strokeDashoffset = String(100 - (100 * n) / COUNTDOWN_S);
  }
  // 提示期間背後不能操作、不能聚焦：body 底下除了遮罩以外都設 inert（關閉時只還原這裡設的）
  function setInert(on) {
    if (on) {
      S.inerted = [...document.body.children].filter((el) => el !== S.el && !el.inert);
      S.inerted.forEach((el) => (el.inert = true));
    } else {
      S.inerted.forEach((el) => (el.inert = false));
      S.inerted = [];
    }
  }

  function show() {
    S.timer = null;
    if (S.shown || S.closing || S.leaving || S.paused) return;
    if (!S.el) build();
    const mask = S.el;
    S.shown = true;
    renderText();
    setNum(COUNTDOWN_S); // 遮罩還是隱藏狀態：進度環直接回到滿圈，不播動畫
    mask.hidden = false;
    setInert(true);
    void mask.offsetWidth; // 讓淡入從頭開始
    mask.classList.add("is-on");
    // 讀螢幕：出現時唸一次整句（畫面上的數字、文字不朗讀；之後每秒換數字也不再朗讀）
    const stop = /^(zh|ja)/.test(lang()) ? "。" : ". ";
    mask.querySelector(".ki-sr").textContent = `${COUNTDOWN_S} ${tr(BODY)}${stop}${tr(S.hint)}`;
    // 用結束時間計算剩餘秒數（計時器延遲時也不會變慢）
    S.endAt = Date.now() + COUNTDOWN_S * 1000;
    let shown = COUNTDOWN_S;
    S.tick = setInterval(() => {
      const left = Math.max(0, Math.ceil((S.endAt - Date.now()) / 1000));
      if (left !== shown) {
        shown = left;
        setNum(left);
      }
      if (left <= 0) leave();
    }, 200);
  }
  // 關閉提示（觸碰、滾輪、按鍵）：停止倒數、淡出；遮罩等這次觸碰結束才移除
  function hide() {
    S.shown = false;
    S.closing = true;
    clearInterval(S.tick);
    S.tick = null;
    S.el.classList.remove("is-on");
    // 觸碰、按鍵等放開時移除（finish）；沒收到放開時最晚 1 秒後也移除（保險）
    clearTimeout(S.safety);
    S.safety = setTimeout(finish, Math.max(REDUCED ? 0 : FADE_MS, 1000));
  }
  function finish() {
    if (!S.closing || S.removing) return;
    S.removing = true;
    clearTimeout(S.safety);
    // 淡出還沒結束：遮罩繼續接住事件（已經不顯示），淡出後再移除
    const remove = () => {
      S.closing = false;
      S.removing = false;
      S.el.hidden = true;
      S.el.querySelector(".ki-sr").textContent = "";
      setInert(false);
      reset(); // 重新計時
    };
    if (REDUCED) remove();
    else setTimeout(remove, FADE_MS);
  }
  // 倒數到 0：停止計時，交給頁面清理資料並回 kiosk.html
  function leave() {
    if (S.leaving) return;
    S.leaving = true;
    clearTimeout(S.timer);
    clearInterval(S.tick);
    if (S.onLeave) S.onLeave();
    else location.replace(window.KioskHome ? KioskHome.url() : "kiosk.html"); // js/kiosk-home.js
  }
  // 離開頁面（換頁、進入頁面快取）：停止所有計時器（閒置、倒數、淡出保險），不在背景跑；回來時由 pageshow 重新計時
  addEventListener("pagehide", () => {
    clearTimeout(S.timer);
    clearInterval(S.tick);
    clearTimeout(S.safety);
    S.timer = S.tick = S.safety = null;
  });
  // 從瀏覽器上一頁回來（頁面快取）：離開前的提示收掉，解除離開狀態，重新計時
  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    clearInterval(S.tick);
    clearTimeout(S.safety);
    if (S.el) {
      S.el.classList.remove("is-on");
      S.el.hidden = true;
    }
    S.shown = S.closing = S.removing = S.leaving = false;
    setInert(false);
    reset();
  });

  // 「模擬閒置」展示按鈕（同意頁、訪客頁用；樣式 .kidle-demo）：KioskIdle.DEMO 關掉時回傳 null（頁面不放按鈕）
  // 文字跟著語系（res.demoIdle；沒有語系檔時中文），窄螢幕只顯示圖示，aria-label 保留完整文字
  function demoButton() {
    if (!DEMO) return null;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "kidle-demo";
    b.innerHTML = '<i class="ti ti-hourglass" aria-hidden="true"></i><span></span>';
    const label = () => {
      const text = tr(["res.demoIdle", "模擬閒置"]);
      b.querySelector("span").textContent = text;
      b.setAttribute("aria-label", text);
    };
    label();
    document.addEventListener("app:langchange", label);
    b.addEventListener("click", simulate);
    return b;
  }

  window.KioskIdle = {
    DEMO,
    demoButton,
    start,
    setup,
    pause,
    resume,
    simulate,
    reset,
    get isOpen() {
      return S.shown || S.closing;
    },
  };
})();
