/* =========================================================
 * 行動版設備狀態（共用）：鏡頭校準、健保卡讀卡機、展示開關
 * 用在：mobile/pages/calibrate.html、home.html、settings.html
 *
 * 鏡頭校準：localStorage「kfm.calibration」= { at: ISO 時間, height: 165, tilt: { vertical: 88, lateral: 2 } }（關掉 App 再開還在）
 *   舊格式（只有 at）仍然有效，height、tilt 回傳 null（畫面顯示空白）
 *   超過 CONFIG.calibrationValidHours 小時＝過期（紀錄保留，畫面顯示「需重新校準」和上次校準時間）
 *   KfmDevices.calibration() → { status: "valid" | "expired" | "none", at, height, tilt }（expired 時 at 是上次校準時間，height、tilt 為 null）
 *   KfmDevices.saveCalibration({ height, tilt })：寫入目前時間＋身高＋鏡頭角度
 *   KfmDevices.clearCalibration()：清除校準紀錄（不再使用：校準頁已拿掉「清除校準紀錄」，每次都會重新校準）
 *   KfmDevices.ensureCalibrated(onReady, resume)：開始檢測前檢查（首頁「開始測驗」、之後的插卡直接進測驗）
 *     有效 → 直接執行 onReady()；沒有紀錄或過期 → 確認視窗（../js/confirm-dialog.js，需先載入）
 *     「稍後」：關閉、留在原頁；「前往校準」：calibrate.html?force=1&back=home.html&resume={resume}（校準完回首頁並接著打開那項測驗）
 *   登入後直接進首頁；首頁、設定頁不再強制校準（沒有紀錄也照常顯示）
 *   KfmDevices.requireCalibration()：不再使用（原本首頁、設定頁一開始呼叫，沒有有效紀錄就轉到校準頁）
 *
 * 健保卡讀卡機（選用設備，不擋任何功能）：sessionStorage「kfm.reader」= "connected" | "disconnected"（預設 disconnected）
 *   KfmDevices.readerConnected()、setReader(connected)：改變時在 document 觸發 "kfm:readerchange"
 *   KfmDevices.detectReader() → Promise：先「偵測中…」約 1 秒，再更新狀態（模擬時維持原狀態）
 *   window.onReaderChange(connected)：TODO 之後由讀卡機服務呼叫
 *
 * 時間文字：KfmDevices.whenText(iso) →「今天 09:12」「昨天 09:12」「12/3 09:12」（不顯示有效時間）
 * 展示開關：KfmDevices.DEMO（正式上線改成 false，各頁的「模擬…」按鈕一起消失）
 * ========================================================= */
(function () {
  // 展示用開關：模擬讀卡機連線／斷線、模擬插入健保卡
  const DEMO = true;

  const CONFIG = {
    // 校準有效時間（小時）
    // TODO：時間待確認
    calibrationValidHours: 12,
  };

  const CAL_KEY = "kfm.calibration";
  const READER_KEY = "kfm.reader";
  const DETECT_MS = 1000;

  /* ===== 鏡頭校準 ===== */
  function calibration() {
    let v = null;
    try {
      v = JSON.parse(localStorage.getItem(CAL_KEY));
    } catch (e) {}
    const at = v && v.at ? new Date(v.at) : null;
    const empty = { at: null, height: null, tilt: null };
    if (!at || isNaN(at)) return { status: "none", ...empty };
    if (Date.now() - at.getTime() > CONFIG.calibrationValidHours * 3600 * 1000) {
      return { status: "expired", ...empty, at: v.at }; // 過期：紀錄保留（顯示上次校準時間），重新校準時覆蓋
    }
    const num = (x) => (typeof x === "number" && isFinite(x) ? x : null);
    const t = v.tilt && typeof v.tilt === "object" ? v.tilt : null;
    return {
      status: "valid",
      at: v.at,
      height: num(v.height),
      tilt: t ? { vertical: num(t.vertical), lateral: num(t.lateral) } : null,
    };
  }
  function saveCalibration(data = {}) {
    const rec = { at: new Date().toISOString() };
    if (data.height != null) rec.height = Number(data.height);
    if (data.tilt) rec.tilt = { vertical: data.tilt.vertical, lateral: data.tilt.lateral };
    try {
      localStorage.setItem(CAL_KEY, JSON.stringify(rec));
    } catch (e) {}
  }
  // 不再使用（校準頁已拿掉「清除校準紀錄」按鈕）；先保留
  function clearCalibration() {
    try {
      localStorage.removeItem(CAL_KEY);
    } catch (e) {}
  }
  // 開始檢測前：校準有效才執行 onReady；否則跳出確認視窗（稍後／前往校準）
  function ensureCalibrated(onReady, resume) {
    const st = calibration().status;
    if (st === "valid") {
      if (typeof onReady === "function") onReady();
      return true;
    }
    const go = () => {
      const q = new URLSearchParams({ force: "1", back: "home.html" });
      if (resume) q.set("resume", resume);
      location.href = "calibrate.html?" + q;
    };
    if (window.ConfirmDialog) ConfirmDialog.open(st === "expired" ? "calibrateExpired" : "calibrateNeeded", { onConfirm: go });
    else go();
    return false;
  }

  // 不再使用（登入後直接進首頁，首頁、設定頁不強制校準；改在開始檢測前用 ensureCalibrated）
  // 沒有有效的校準紀錄：帶回校準頁（回傳 true 表示已經轉頁，頁面不必繼續初始化）
  function requireCalibration() {
    if (calibration().status === "valid") return false;
    document.documentElement.style.visibility = "hidden"; // 轉頁前不顯示這一頁（也不跳專家聲明）
    window.KFM_REDIRECTING = true;
    location.replace("calibrate.html");
    return true;
  }

  /* ===== 讀卡機 ===== */
  function readerConnected() {
    try {
      return sessionStorage.getItem(READER_KEY) === "connected";
    } catch (e) {
      return false;
    }
  }
  function setReader(connected) {
    try {
      sessionStorage.setItem(READER_KEY, connected ? "connected" : "disconnected");
    } catch (e) {}
    document.dispatchEvent(new CustomEvent("kfm:readerchange", { detail: { connected: !!connected } }));
  }
  // 重新偵測：約 1 秒「偵測中…」後回傳目前狀態
  // TODO：之後改成詢問讀卡機服務；目前模擬，維持原狀態
  function detectReader() {
    return new Promise((resolve) =>
      setTimeout(() => {
        const c = readerConnected();
        setReader(c);
        resolve(c);
      }, DETECT_MS),
    );
  }
  // TODO：之後由讀卡機服務在連線／斷線時呼叫
  window.onReaderChange = (connected) => setReader(connected);

  /* ===== 時間文字 ===== */
  const pad2 = (n) => String(n).padStart(2, "0");
  function whenText(iso) {
    const d = new Date(iso);
    if (isNaN(d)) return "";
    const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((day(new Date()) - day(d)) / 86400000);
    if (diff === 0) return `今天 ${hm}`;
    if (diff === 1) return `昨天 ${hm}`;
    return `${d.getMonth() + 1}/${d.getDate()} ${hm}`;
  }

  window.KfmDevices = {
    DEMO,
    CONFIG,
    calibration,
    saveCalibration,
    clearCalibration,
    ensureCalibrated,
    requireCalibration, // 不再使用
    readerConnected,
    setReader,
    detectReader,
    whenText,
  };
})();
