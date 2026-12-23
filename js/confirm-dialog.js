/* =========================================================
 * 共用確認視窗：設定頁的待機／關機、一體機歡迎頁長按 Logo 的待機、專家模式的「聲明」、一體機進專家模式前的「安全提醒」（樣式在 css/confirm-dialog.css）
 * 文字跟著語系（js/app-i18n.js 的 dev.*、notice.*、unlock.*，需在本檔之前載入；沒有載入時用中文）
 *
 *   ConfirmDialog.open("sleep" | "shutdown" | "expertNotice" | "expertUnlock", { trigger, onConfirm, onCancel })
 *     trigger：關閉後焦點回到這個元素（沒有傳就用打開時的焦點）
 *     onConfirm：按確定（右邊按鈕）時，關閉視窗後呼叫
 *     onCancel：按取消（左邊按鈕）、點遮罩、Esc 關閉時，關閉視窗後呼叫
 *   ConfirmDialog.close()   關閉（等同取消）
 *   ConfirmDialog.isOpen
 *
 * 打開時焦點在左邊按鈕（有輸入框時在輸入框），Tab 只在視窗內循環；打開期間背後頁面設為 inert 且不能捲動
 * 輸入框（選填，preset.input = { type, label, placeholder, reveal }）：在說明下方；按 Enter 等同按確定；
 *   打開、關閉時都清空，值不會傳出去（目前只有安全提醒用，不驗證）；reveal：右側顯示／隱藏密碼的眼睛按鈕
 * dismissible: false 的視窗（聲明）：點遮罩、Esc 都不會關閉，一定要選一個按鈕
 * 說明可以是一段或多段（body 為陣列），也可以沒有（body: null）；說明最後可再加一段小字附註（note，例如關機的重新開機方式）；內容超過畫面高度時說明區在視窗內捲動，按鈕固定在底部
 * ========================================================= */
(function () {
  const tr = (key, fallback) => (window.AppI18n && AppI18n.has(key) ? AppI18n.t(key) : fallback);
  const CO = "建豐健康科技股份有限公司"; // 公司名稱：三語都不翻譯（文字裡的 {co}）

  // tone 決定顏色（css .cd--sleep／.cd--danger／.cd--notice）；eyebrow、hint 選填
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
      body: null, // 不顯示一般說明（dev.shutdownBody 不再使用）
      note: ["dev.shutdownNote", "關機後，如需重新開機，請拔除電源插頭後再重新插上。"], // 內文最後的小字附註
      hint: null,
    },
    // 專家模式「聲明」（js/expert-notice.js）
    expertNotice: {
      tone: "notice",
      icon: "ti-shield-check",
      okIcon: "ti-check",
      eyebrow: null,
      title: ["notice.title", "聲明"],
      body: [
        ["notice.p1", "感謝您使用由{co}研發的AI動態骨架鑑測APP。為了提供精準的鑑測服務，本APP會請您同意蒐集特定個人資料及錄影，僅作為分析判讀之用。"],
        ["notice.p2", "除非獲得您的同意，本公司不會將您的個人資料提供給任何第三方。您有權要求本公司提供、更正或刪除您的個人資料。"],
        ["notice.p3", "本APP遵守歐盟一般資料保護規範(GDPR)有關個人資料處理原則。如有任何問題，歡迎聯繫我們的資料保護主管(DPO)。"],
        ["notice.p4", "本服務條款適用中華民國法律，爭議以台灣台北地方法院為第一審管轄法院。"],
      ],
      hint: null,
      cancel: ["notice.decline", "不同意"],
      ok: ["notice.agree", "同意"],
      dismissible: false,
    },
    // 一體機首頁「專家模式」前的「安全提醒」（pages/kiosk.html）：密碼輸入框只是畫面，不驗證、不保存
    expertUnlock: {
      tone: "notice",
      icon: "ti-shield-lock",
      okIcon: "ti-check",
      eyebrow: null,
      title: ["unlock.title", "安全提醒"],
      body: [["unlock.body", "為確保測驗安全，測驗期間請務必有人陪同。請洽工作人員協助解鎖。"]],
      hint: null,
      input: {
        type: "password",
        label: ["unlock.label", "解鎖密碼"],
        placeholder: ["unlock.placeholder", "請輸入密碼"],
        reveal: { show: ["unlock.show", "顯示密碼"], hide: ["unlock.hide", "隱藏密碼"] },
      },
      cancel: ["dev.cancel", "取消"],
      ok: ["unlock.ok", "確認"],
      dismissible: true,
    },
  };

  let root = null;
  let cur = null; // { preset, trigger, onConfirm, onCancel }
  let inerted = [];
  // 最近一次是鍵盤還是觸控／滑鼠：只有鍵盤操作打開時才顯示焦點外框（長按 Logo 由計時器打開、頁面載入時打開都不顯示）
  let lastKey = false;
  addEventListener("pointerdown", () => (lastKey = false), true);
  addEventListener("keydown", () => (lastKey = true), true);
  const $ = (s) => root.querySelector(s);
  const curLang = () => (window.AppI18n ? AppI18n.lang : "zh-TW");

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
          <div class="cd-body" id="cdBody"></div>
          <div class="cd-field" hidden>
            <label class="cd-label" for="cdInput"></label>
            <div class="cd-input-wrap">
              <input class="cd-input" id="cdInput" autocomplete="off" autocapitalize="off" spellcheck="false" />
              <button class="cd-eye" type="button" aria-pressed="false" hidden><i class="ti ti-eye" aria-hidden="true"></i></button>
            </div>
          </div>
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
    // 輸入框按 Enter：等同按確定（選字中的 Enter 不算）
    $(".cd-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        close(true);
      }
    });
    // 眼睛按鈕：切換顯示／隱藏密碼，焦點回到輸入框
    $(".cd-eye").addEventListener("click", () => {
      const input = $(".cd-input");
      setReveal(input.type === "password");
      input.focus({ preventScroll: true });
    });
    root.addEventListener("click", (e) => {
      if (e.target === root && cur?.preset.dismissible !== false) close(false);
    });
    // 鍵盤：掛在 document 的捕獲階段（點了視窗內的文字時焦點可能不在按鈕上，Esc、Tab 仍然有效；頁面自己的 Esc 不會動作）
    document.addEventListener(
      "keydown",
      (e) => {
        if (!cur) return;
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (cur.preset.dismissible !== false) close(false);
        } else if (e.key === "Tab") {
          // 說明區需要捲動時也可以聚焦（用方向鍵捲動）
          const body = $(".cd-body");
          const f = [...(body.tabIndex === 0 ? [body] : []), ...[...root.querySelectorAll("input, button")].filter((el) => !el.closest("[hidden]"))];
          const i = f.indexOf(document.activeElement);
          e.preventDefault();
          // 焦點不在可聚焦的元素上（例如在卡片本身）：Tab 到第一個、Shift+Tab 到最後一個
          if (i < 0) return f[e.shiftKey ? f.length - 1 : 0].focus();
          f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
        }
      },
      true,
    );
  }

  // 一段文字：{co} 換成公司名稱；非中文時公司名稱標 lang="zh-Hant"（維持繁中字型）
  function para(text) {
    const p = document.createElement("p");
    String(text)
      .split("{co}")
      .forEach((part, i) => {
        if (i > 0) {
          const co = document.createElement("span");
          co.className = "cd-co";
          co.textContent = CO;
          if (!/^zh/.test(curLang())) co.lang = "zh-Hant";
          p.append(co);
        }
        p.append(part);
      });
    return p;
  }

  // 依目前的視窗類型與語系填入文字
  function render() {
    const p = cur.preset;
    root.lang = curLang(); // 沒有整頁翻譯的頁面（<html lang> 不變）也能套用語系字型與換行規則
    root.classList.remove("cd--sleep", "cd--danger", "cd--notice");
    root.classList.add("cd--" + p.tone);
    $(".cd-seal .ti").className = "ti " + p.icon;
    $(".cd-ok .ti").className = "ti " + (p.okIcon || p.icon);
    const eyebrow = $(".cd-eyebrow");
    eyebrow.hidden = !p.eyebrow;
    eyebrow.textContent = p.eyebrow ? tr(...p.eyebrow) : "";
    $(".cd-title").textContent = tr(...p.title);
    // 沒有說明也沒有附註的視窗：說明區隱藏，標題列下面直接是按鈕；也不用 aria-describedby
    const bodyEl = $(".cd-body");
    const card = $(".cd-card");
    bodyEl.hidden = !p.body && !p.note;
    if (p.body || p.note) {
      const paras = !p.body ? [] : Array.isArray(p.body[0]) ? p.body : [p.body];
      const nodes = paras.map((b) => para(tr(...b)));
      // 附註：放在內文最後，小字、次要色
      if (p.note) {
        const n = para(tr(...p.note));
        n.className = "cd-note";
        nodes.push(n);
      }
      bodyEl.replaceChildren(...nodes);
      card.setAttribute("aria-describedby", "cdBody");
    } else {
      bodyEl.replaceChildren();
      card.removeAttribute("aria-describedby");
    }
    // 輸入框（選填）：標籤、提示文字、眼睛按鈕的讀屏文字（值不動，切換語系時保留已輸入的字）
    const field = $(".cd-field");
    const input = $(".cd-input");
    field.hidden = !p.input;
    if (p.input) {
      $(".cd-label").textContent = tr(...p.input.label);
      input.placeholder = p.input.placeholder ? tr(...p.input.placeholder) : "";
      $(".cd-eye").hidden = !p.input.reveal;
      updateEye();
    }
    const hint = $(".cd-hint");
    hint.hidden = !p.hint;
    if (p.hint) {
      $(".cd-hint-label").textContent = tr(...p.hint.label);
      $(".cd-hint-text").textContent = tr(...p.hint.text);
    }
    $(".cd-cancel").textContent = tr(...(p.cancel || ["dev.cancel", "取消"]));
    $(".cd-ok span").textContent = tr(...(p.ok || ["dev.ok", "確定"]));
    updateScroll();
  }
  // 眼睛按鈕：show = true 顯示密碼（type 改成 text）
  function setReveal(show) {
    $(".cd-input").type = show ? "text" : cur?.preset.input?.type || "text";
    updateEye();
  }
  function updateEye() {
    const r = cur?.preset.input?.reveal;
    if (!r) return;
    const shown = $(".cd-input").type === "text";
    const eye = $(".cd-eye");
    eye.setAttribute("aria-pressed", String(shown));
    eye.setAttribute("aria-label", tr(...(shown ? r.hide : r.show)));
    eye.querySelector(".ti").className = "ti " + (shown ? "ti-eye-off" : "ti-eye");
  }
  // 清空輸入框並回到預設類型（密碼不保存）
  function resetInput() {
    const input = $(".cd-input");
    input.value = "";
    input.type = cur?.preset.input?.type || "text";
  }

  // 說明區需要捲動時才可以聚焦
  function updateScroll() {
    const body = $(".cd-body");
    body.tabIndex = !body.hidden && body.scrollHeight > body.clientHeight + 1 ? 0 : -1;
  }

  function open(name, { trigger, onConfirm, onCancel } = {}) {
    const preset = PRESETS[name];
    if (!preset || cur) return;
    if (!root) build();
    cur = { preset, trigger: trigger || document.activeElement, onConfirm, onCancel };
    // 背後頁面：不能點、不能聚焦、不能捲動
    inerted = [...document.body.children].filter((el) => el !== root && !el.inert && el.tagName !== "SCRIPT");
    inerted.forEach((el) => (el.inert = true));
    document.documentElement.classList.add("cd-lock");
    root.setAttribute("aria-hidden", "false");
    void root.offsetWidth; // 讓淡入／放大動畫從頭開始
    root.classList.add("is-open");
    resetInput();
    render();
    $(".cd-body").scrollTop = 0;
    // 有輸入框：焦點放在輸入框；沒有：放在左邊按鈕
    if (preset.input) $(".cd-input").focus({ preventScroll: true });
    else $(".cd-cancel").focus({ preventScroll: true, focusVisible: lastKey });
  }

  function close(confirmed = false) {
    if (!cur) return;
    const { trigger, onConfirm, onCancel } = cur;
    resetInput(); // 不論確定或取消都清空，密碼不保存也不傳出去
    cur = null;
    root.classList.remove("is-open");
    root.setAttribute("aria-hidden", "true");
    inerted.forEach((el) => (el.inert = false));
    inerted = [];
    document.documentElement.classList.remove("cd-lock");
    if (trigger && trigger.isConnected && typeof trigger.focus === "function") trigger.focus({ preventScroll: true });
    const cb = confirmed ? onConfirm : onCancel;
    if (typeof cb === "function") cb();
  }

  // 打開期間切換語系（例如 App 端改語系）：文字跟著更新；畫面大小改變時重新判斷說明區要不要捲動
  document.addEventListener("app:langchange", () => cur && render());
  addEventListener("resize", () => cur && updateScroll());

  window.ConfirmDialog = {
    open,
    close: () => close(false),
    get isOpen() {
      return !!cur;
    },
  };
})();
