/* =========================================================
 * 專家模式「聲明」：進入專家模式的頁面時，這次還沒同意過就跳出（用共用確認視窗 js/confirm-dialog.js）
 * 載入的頁面：home、roster、report、subjects、settings、assess、result、result-gait
 *   需要先載入 js/app-i18n.js（文字 notice.*）、js/confirm-dialog.js（＋css/confirm-dialog.css、css/app-i18n.css）
 *
 * sessionStorage「kf.expertNotice」：{ agreedAt: ISO 時間, version: "V1.1" }
 *   同意：寫入，留在目前頁面；之後在專家模式裡切換頁面不再跳
 *   不同意：回到一體機歡迎頁（kiosk.html）
 *   kiosk.html 載入時清掉（按首頁鍵、閒置自動返回、從結果頁回一體機），下次進專家模式重新詢問
 *   改了聲明內容要重新詢問：調高 VERSION
 *
 * 一體機流程不屬於專家模式，不跳：kiosk=1 的測驗、from=kiosk 的結果頁（kiosk-consent／guest／card 不載入本檔）
 * ========================================================= */
(function () {
  const KEY = "kf.expertNotice";
  const VERSION = "V1.1";
  const KIOSK_URL = window.KioskHome ? KioskHome.url() : "kiosk.html"; // 從哪一個歡迎頁進來就回哪一頁（js/kiosk-home.js）

  const params = new URLSearchParams(location.search);
  if (params.get("kiosk") === "1" || params.get("from") === "kiosk") return;
  // 設定頁的測驗畫面預覽（assess.html?demo=1，放在 iframe 裡、不能操作）：不跳
  if (params.get("demo") === "1") return;

  function agreed() {
    try {
      return JSON.parse(sessionStorage.getItem(KEY))?.version === VERSION;
    } catch (e) {
      return false;
    }
  }
  function agree() {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ agreedAt: new Date().toISOString(), version: VERSION }));
    } catch (e) {}
  }

  function check() {
    if (agreed() || ConfirmDialog.isOpen) return;
    ConfirmDialog.open("expertNotice", {
      onConfirm: agree,
      onCancel: () => location.replace(KIOSK_URL),
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", check);
  else check();
  // 從瀏覽器上一頁回來（頁面快取）：中間可能回過一體機（同意紀錄已清掉）
  addEventListener("pageshow", (e) => e.persisted && check());
})();
