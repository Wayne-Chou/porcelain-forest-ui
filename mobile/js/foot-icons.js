/* =========================================================
 * 行動版（由一體機版 js/foot-icons.js 複製，內容相同）：顏色由呼叫端傳入（mobile/pages/assess.html 傳行動版變數）
 * 平衡測驗三種站姿的腳位圖示（共用）：SPPB 測驗頁的三關小卡與鏡頭畫面
 *
 *   footIcon(type, backColor, frontColor, width) → SVG 字串
 *     type：'side' 並排站立／'semi' 半並排站立／'tandem' 直線站立
 *     backColor：後腳顏色；frontColor：前腳顏色（並排時兩腳都用 backColor）
 *     顏色可以是色碼或 CSS 變數（例如 "var(--brass)"，用 style 的 fill 套用）
 *     width：寬度（px，高度為寬度 × 1.75）；頁面也可以用 CSS 指定 svg 寬度，高度依比例
 * 名稱不在這裡：站姿名稱讀 js/risk.js 的 sppbTerm("stand.side" …)
 * ========================================================= */
(function () {
  // 一隻腳：腳掌＋五個腳趾；mirror 為左腳（水平翻轉）
  function foot(x, y, mirror, color) {
    const s = mirror ? -1 : 1;
    let g = `<g transform="translate(${x} ${y}) scale(${s} 1)" style="fill:${color}">`;
    g += '<path d="M-2 -20 C 8 -22 12 -10 11 2 C 10 14 8 24 1 27 C -6 29 -10 22 -10 12 C -10 2 -12 -18 -2 -20 Z"/>';
    [
      [-6, -27, 4.2],
      [1, -29, 3.4],
      [6.5, -27, 3],
      [10.5, -23, 2.6],
      [13, -18, 2.2],
    ].forEach(([cx, cy, r]) => (g += `<circle cx="${cx}" cy="${cy}" r="${r}"/>`));
    return g + "</g>";
  }

  // 兩隻腳的位置（後腳 L、前腳 R；並排時同一排）
  const LAYOUT = {
    side: [[-13, 6, true, "back"], [13, 6, false, "back"]],
    semi: [[-7, 20, true, "back"], [9, -16, false, "front"]],
    tandem: [[0, 34, true, "back"], [0, -30, false, "front"]],
  };

  function footIcon(type, backColor, frontColor, width) {
    const feet = LAYOUT[type] || LAYOUT.side;
    const color = { back: backColor, front: frontColor || backColor };
    const body = feet.map(([x, y, mirror, which]) => foot(x, y, mirror, color[which])).join("");
    return `<svg viewBox="-40 -70 80 140" width="${width}" height="${width * 1.75}" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  window.footIcon = footIcon;
})();
