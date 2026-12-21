/* =========================================================
 * 一體機歡迎頁的位置（共用）：kiosk.html、kiosk-yixiang.html（一祥）、kiosk-udcare.html（通用福祉）
 * 從哪一個歡迎頁進來，閒置倒數、首頁鍵、訪客流程結束等就回到同一頁
 *
 *   歡迎頁：<script src="../js/kiosk-home.js" data-kiosk-home></script>
 *     載入時（含從頁面快取回來）把自己的檔名寫進 sessionStorage「kf.kioskHome」
 *   其他頁：<script src="../js/kiosk-home.js"></script>
 *     KioskHome.url()：回歡迎頁的網址（沒有紀錄時用 kiosk.html）
 *     頁面上 href="kiosk.html" 的連結（專家模式的首頁鍵）：載入後自動改成 KioskHome.url()
 * ========================================================= */
(function () {
  const KEY = "kf.kioskHome";
  const DEFAULT = "kiosk.html";
  const self = document.currentScript;

  function url() {
    try {
      return sessionStorage.getItem(KEY) || DEFAULT;
    } catch (e) {
      return DEFAULT;
    }
  }

  // 歡迎頁：記住自己的檔名
  if (self && self.hasAttribute("data-kiosk-home")) {
    const remember = () => {
      try {
        sessionStorage.setItem(KEY, location.pathname.split("/").pop() || DEFAULT);
      } catch (e) {}
    };
    remember();
    addEventListener("pageshow", (e) => e.persisted && remember());
  }

  // 其他頁：寫死 kiosk.html 的連結改成對應的歡迎頁
  function fixLinks() {
    const to = url();
    if (to === DEFAULT) return;
    document.querySelectorAll('a[href="kiosk.html"]').forEach((a) => a.setAttribute("href", to));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", fixLinks);
  else fixLinks();

  window.KioskHome = { KEY, url };
})();
