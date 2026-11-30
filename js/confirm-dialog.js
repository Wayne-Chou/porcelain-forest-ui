/* =========================================================
 * 共用確認視窗：設定頁的待機／關機、一體機歡迎頁長按 Logo 的待機（樣式在 css/confirm-dialog.css）
 * 文字跟著語系（js/app-i18n.js 的 dev.*，需在本檔之前載入；沒有載入時用中文）
 *
 *   ConfirmDialog.open("sleep" | "shutdown", { trigger, onConfirm })
 *     trigger：關閉後焦點回到這個元素（沒有傳就用打開時的焦點）
 *     onConfirm：按「確定」時，關閉視窗後呼叫
 *   ConfirmDialog.close()   關閉（等同取消）
 *   ConfirmDialog.isOpen
 *
 * 取消、點遮罩、Esc：關閉，不執行任何動作；打開時焦點在「取消」，Tab 只在視窗內循環
 * 打開期間背後頁面設為 inert 且不能捲動
 * ========================================================= */
(function () {
  const tr = (key, fallback) => (window.AppI18n && AppI18n.has(key) ? AppI18n.t(key) : fallback);

  // 兩種視窗：tone 決定顏色（css .cd--sleep／.cd--danger）；hint 選填
  const PRESETS = {
    sleep: {
      tone: "sleep",
      icon: "ti-moon",
      eyebrow: ["dev.sleepEyebrow", "裝置・待機"],
      title: ["dev.sleepTitle", "確定要進入待機嗎？"],
      body: ["dev.sleepBody", "按「確定」後，畫面將暫停使用。"],
      hint: { label: ["dev.wakeLabel", "喚醒方式"], text: ["dev.wakeText", "在螢幕上連點 2 下"] },
    },
    shutdown: {
      tone: "danger",
      icon: "ti-power",
      eyebrow: ["dev.shutdownEyebrow", "裝置・關機"],
      title: ["dev.shutdownTitle", "確定要關機嗎？"],
      body: ["dev.shutdownBody", "按「確定」後，裝置將關機。"],
      hint: null,
    },
  };

  let root = null;
  let cur = null; // { preset, trigger, onConfirm }
  let inerted = [];
  // 最近一次是觸控／滑鼠還是鍵盤：觸控打開時「取消」拿到焦點但不顯示焦點外框（長按 Logo 由計時器打開，瀏覽器會當成鍵盤）
  let lastPointer = false;
  addEventListener("pointerdown", () => (lastPointer = true), true);
  addEventListener("keydown", () => (lastPointer = false), true);
  const $ = (s) => root.querySelector(s);

  function build() {
    root = document.createElement("div");
    root.className = "cd-mask";
    root.setAttribute("aria-hidden", "true");
    root.innerHTML = `
      <div class="cd-card" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="cdTitle" aria-describedby="cdBody">
        <div class="cd-inner">
          <div class="cd-head">
            <span class="cd-seal" aria-hidden="true"><i class="ti"></i></span>
            <div class="cd-titles">
              <span class="cd-eyebrow"></span>
              <h2 class="cd-title" id="cdTitle"></h2>
            </div>
          </div>
          <p class="cd-body" id="cdBody"></p>
          <div class="cd-hint" hidden>
            <span class="cd-hint-icon" aria-hidden="true"><i class="ti ti-hand-finger"></i></span>
            <div>
              <span class="cd-hint-label"></span>
              <span class="cd-hint-text"></span>
            </div>
          </div>
          <div class="cd-actions">
            <button class="cd-btn cd-cancel" type="button"></button>
            <button class="cd-btn cd-ok" type="button"><i class="ti" aria-hidden="true"></i><span></span></button>
          </div>
        </div>
      </div>`;
    document.body.append(root);
    $(".cd-cancel").addEventListener("click", () => close(false));
    $(".cd-ok").addEventListener("click", () => close(true));
    root.addEventListener("click", (e) => {
      if (e.target === root) close(false);
    });
    // 鍵盤：掛在 document（點了視窗內的文字時焦點可能不在按鈕上，Esc、Tab 仍然有效）
    document.addEventListener("keydown", (e) => {
      if (!cur) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close(false);
      } else if (e.key === "Tab") {
        const f = [...root.querySelectorAll("button")];
        const i = f.indexOf(document.activeElement);
        e.preventDefault();
        // 焦點不在按鈕上（例如在卡片本身）：Tab 到「取消」、Shift+Tab 到「確定」
        if (i < 0) return f[e.shiftKey ? f.length - 1 : 0].focus();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
  }

  // 依目前的視窗類型與語系填入文字
  function render() {
    const p = cur.preset;
    root.classList.remove("cd--sleep", "cd--danger");
    root.classList.add("cd--" + p.tone);
    $(".cd-seal .ti").className = "ti " + p.icon;
    $(".cd-ok .ti").className = "ti " + p.icon;
    $(".cd-eyebrow").textContent = tr(...p.eyebrow);
    $(".cd-title").textContent = tr(...p.title);
    $(".cd-body").textContent = tr(...p.body);
    const hint = $(".cd-hint");
    hint.hidden = !p.hint;
    if (p.hint) {
      $(".cd-hint-label").textContent = tr(...p.hint.label);
      $(".cd-hint-text").textContent = tr(...p.hint.text);
    }
    $(".cd-cancel").textContent = tr("dev.cancel", "取消");
    $(".cd-ok span").textContent = tr("dev.ok", "確定");
  }

  function open(name, { trigger, onConfirm } = {}) {
    const preset = PRESETS[name];
    if (!preset || cur) return;
    if (!root) build();
    cur = { preset, trigger: trigger || document.activeElement, onConfirm };
    render();
    // 背後頁面：不能點、不能聚焦、不能捲動
    inerted = [...document.body.children].filter((el) => el !== root && !el.inert && el.tagName !== "SCRIPT");
    inerted.forEach((el) => (el.inert = true));
    document.documentElement.classList.add("cd-lock");
    root.setAttribute("aria-hidden", "false");
    void root.offsetWidth; // 讓淡入／放大動畫從頭開始
    root.classList.add("is-open");
    $(".cd-cancel").focus({ preventScroll: true, focusVisible: !lastPointer });
  }

  function close(confirmed = false) {
    if (!cur) return;
    const { trigger, onConfirm } = cur;
    cur = null;
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    inerted.forEach((el) => (el.inert = false));
    inerted = [];
    document.documentElement.classList.remove("cd-lock");
    if (trigger && trigger.isConnected && typeof trigger.focus === "function") trigger.focus({ preventScroll: true });
    if (confirmed && typeof onConfirm === "function") onConfirm();
  }

  // 打開期間切換語系（例如 App 端改語系）：文字跟著更新
  document.addEventListener("app:langchange", () => cur && render());

  window.ConfirmDialog = {
    open,
    close: () => close(false),
    get isOpen() {
      return !!cur;
    },
  };
})();
