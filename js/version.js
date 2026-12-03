/* =========================================================
 * 版本號：每次發佈時更新
 * 引用：settings.html、kiosk-consent.html，以及載入 js/recommend.js 的頁面（要在 recommend.js 之前）
 *
 * APP_VERSION：日期格式（年.月.日-當天第幾次），只用在檔案網址的 ?v= 快取參數，不顯示給使用者看
 *   - js/recommend.js 的商品圖網址加上 ?v=APP_VERSION（換了同檔名的圖片時，瀏覽器與 GitHub Pages 才不會用舊的快取）
 *   - kiosk-consent.html 載入 js/privacy-policy.js 時加上 ?v=APP_VERSION（隱私權政策更新後不會用到舊的快取）
 *   - 每次發佈都要更新
 *
 * APP_DISPLAY_VERSION：顯示給使用者看的版本號（設定頁「關於 → 版本」），格式 主版本.次版本.修訂
 *   - 修 bug、小調整 → 最後一碼加 1（1.0.0 → 1.0.1）
 *   - 加新功能       → 中間加 1、最後歸零（1.0.1 → 1.1.0）
 *   - 大改版         → 第一碼加 1、後面歸零（1.1.0 → 2.0.0）
 * ========================================================= */
const APP_VERSION = "2026.12.03-1";
const APP_DISPLAY_VERSION = "1.0.0";
