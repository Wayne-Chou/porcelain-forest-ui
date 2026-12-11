/* =========================================================
 * 行動版「聲明」（由一體機版 js/expert-notice.js 複製）：行動版沒有一體機，專家模式首頁就是入口
 * 第一次進首頁時（這次還沒同意過）跳出，用共用確認視窗 mobile/js/confirm-dialog.js
 *   需要先載入 js/app-i18n.js（文字 notice.*）、js/confirm-dialog.js（＋css/confirm-dialog.css、css/app-i18n.css）
 *
 * sessionStorage「kfm.expertNotice」：{ agreedAt: ISO 時間, version: "V1.0" }（與一體機版的 kf.expertNotice 分開）
 *   同意：寫入，留在目前頁面；之後切換頁面不再跳
 *   不同意：回到行動版登入頁（login.html），並清掉這次登入的暫存資料（目前登入頁沒有存任何資料，見 clearLogin）
 *   改了聲明內容要重新詢問：調高 VERSION
 * ========================================================= */
(function () {
  const KEY = "kfm.expertNotice";
  const VERSION = "V1.0";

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
    if (window.KFM_REDIRECTING) return; // 只有不再使用的 KfmDevices.requireCalibration() 會設定（轉到校準頁時不跳聲明）；首頁、設定頁已不呼叫
    if (agreed() || ConfirmDialog.isOpen) return;
    ConfirmDialog.open("expertNotice", {
      onConfirm: agree,
      onCancel: () => {
        clearLogin();
        location.replace("login.html");
      },
    });
  }

  // 登入相關的暫存資料：目前的假登入沒有存（沒有 token），之後接登入 API 時把存的 key 加在這裡一起清掉
  // TODO：例如 sessionStorage.removeItem("kfm.authToken")
  const LOGIN_KEYS = [];
  function clearLogin() {
    try {
      LOGIN_KEYS.forEach((k) => sessionStorage.removeItem(k));
    } catch (e) {}
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", check);
  else check();
  // 從瀏覽器上一頁回來（頁面快取）：中間可能回過一體機（同意紀錄已清掉）
  addEventListener("pageshow", (e) => e.persisted && check());
})();
