/* =========================================================
 * 行動版手機號碼欄位（選填）：受測者頁（subjects.html）的新增／編輯人員面板
 * 由一體機版 js/phone-field.js 複製（內容相同）
 * 規則與一體機讀卡頁（kiosk-card.html）相同：只能輸入數字、最多 10 碼；可留空；有填時須為 09 開頭的 10 碼
 *
 *   KFPhone.bind(input, field)  輸入時去掉非數字並截到 10 碼（貼上「0912-345-678」→ 0912345678），
 *                               重新輸入時清除錯誤（field 上的 .has-error）；Enter 收起鍵盤
 *   KFPhone.digits(v)           只留數字、最多 10 碼
 *   KFPhone.ok(v)               空字串或 09 開頭的 10 碼
 *
 * 不加 maxlength：貼上含連字號的號碼時，maxlength 會先截掉後面的數字
 * TODO：iPad 沒有純數字鍵盤（inputmode="numeric" 仍是數字符號鍵盤）；kiosk-card 的自製數字鍵盤寫在頁面裡，之後可抽成共用元件
 * ========================================================= */
(function () {
  const LEN = 10;
  const digits = (v) =>
    String(v ?? "")
      .replace(/\D/g, "")
      .slice(0, LEN);
  const ok = (v) => v === "" || /^09\d{8}$/.test(v);

  function bind(input, field) {
    input.addEventListener("input", () => {
      const v = digits(input.value);
      if (v !== input.value) {
        input.value = v;
        input.setSelectionRange(v.length, v.length);
      }
      field?.classList.remove("has-error");
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        input.blur();
      }
    });
  }

  window.KFPhone = { LEN, digits, ok, bind };
})();
