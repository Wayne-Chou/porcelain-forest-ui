/* =========================================================
 * 行動版（由一體機版 js/walk-figure.js 複製，內容相同）：線條顏色由頁面 CSS 指定（mobile/pages/assess.html 用行動版變數）
 * 行走示範動畫（起點 → 終點；SVG 線條插畫；pages/assess.html 右側欄）：側面、正面兩個角度
 * SPPB 的「步行」項目、行走測驗（含一體機 kiosk=1）共用
 *
 *   const fig = WalkFigure.create(stage, { labels: { side, front }, view: "side", start: "起點", end: "終點" })
 *     stage 裡放兩張 SVG（側面、正面）疊在一起；同一個時鐘、同一組腳步資料 → 切換角度時位置和動作接續
 *   fig.start()          從頭開始播放（人在起點）
 *   fig.stop()           停止
 *   fig.setView(view)    "side"｜"front"：兩張交叉淡入淡出（0.25 秒，css .wf-view）
 *   fig.view             目前的角度
 *   fig.drawAt(ms)       停住並畫出循環中 ms 毫秒的畫面（截圖、測試用）
 *
 * 一次循環 CYCLE_MS（4.7 秒）：
 *   起點站著 0.5 秒（第二圈起，前 0.3 秒淡入）→ 走到終點 3 秒 → 終點站直 0.9 秒 → 淡出 0.3 秒 → 回到起點
 * 腳步：落腳點排好（雙腳併在起點 → 左右輪流往前 → 最後一步併在終點），移動中的腳畫成弧線抬起，
 *       支撐腳固定在地面（不會滑動，步伐和前進的距離一致）；髖的高度依支撐腳的距離算（輕微上下起伏）
 * 側面：人朝右走；膝蓋用雙連桿反向運動計算、往前彎；雙手和腳反方向擺動；遠側的手腳顏色較淡
 * 正面：人朝畫面走來；步道是上窄下寬的梯形（透視），起點在上方遠處、終點（--brass）在下方近處
 *       依透視縮放：距離 d 從 2.5（起點）到 1（終點），畫面上的大小 ∝ 1/d、地面位置 y ＝ 地平線 ＋ K/d
 *       每隻腳依自己的距離換算（踩地的腳固定不滑動）；終點時的大小和線寬等於側面的人
 *       往前跨的腳稍微抬起、膝蓋微彎；手臂往前擺時看起來變短、往內收（正面看是前後擺）
 * 人比起坐動畫小（約步道長度的 0.6），線寬 7
 * 減少動態：不播放，人站在起點，加一條到終點的虛線箭頭（正面沿著步道往下）
 * 樣式在 pages/assess.html 的 .wf-*（人 --forest、地面與步道 --line、起點 --muted、終點 --brass、字 --muted）
 * ========================================================= */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const LEG = { thigh: 18, shin: 18, foot: 6 };
  const BODY = { torso: 24, neck: 3, head: 8, upperArm: 13, foreArm: 13, lean: 4 };
  const STROKE = 7;

  /* ===== 腳步資料（兩個角度共用）：沿步道的位置用側面的 x（X0 起點 → X1 終點） ===== */
  const X0 = 26;
  const X1 = 154;
  const STEPS = 6; // 起點到終點分成 6 個步距
  const STRIDE = (X1 - X0) / STEPS; // 兩腳前後相距（約 21）
  const LIFT = 5; // 擺動腳抬起的高度
  const T = { standStart: 500, walk: 3000, standEnd: 900, fade: 300 };
  const CYCLE_MS = T.standStart + T.walk + T.standEnd + T.fade;
  const rad = (d) => (d * Math.PI) / 180;
  const easeInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

  // 落腳點：每一步「哪隻腳、從哪裡、到哪裡」；A、B 兩腳一開始都在起點
  const MOVES = [];
  {
    const pos = { A: X0, B: X0 };
    let foot = "A";
    for (let k = 1; k <= STEPS; k++) {
      MOVES.push({ foot, from: pos[foot], to: X0 + k * STRIDE });
      pos[foot] = X0 + k * STRIDE;
      foot = foot === "A" ? "B" : "A";
    }
    MOVES.push({ foot, from: pos[foot], to: X1 }); // 最後一步：後腳收到終點，雙腳併攏
  }
  const STEP_MS = T.walk / MOVES.length;

  // 走路階段 w（0–T.walk 毫秒）→ 兩腳位置、抬起高度、髖的位置
  function feetAt(w) {
    const pos = { A: X0, B: X0 };
    const lift = { A: 0, B: 0 };
    const k = Math.min(MOVES.length - 1, Math.floor(w / STEP_MS));
    for (let i = 0; i < k; i++) pos[MOVES[i].foot] = MOVES[i].to;
    const m = MOVES[k];
    const s = Math.min(1, Math.max(0, (w - k * STEP_MS) / STEP_MS));
    const before = (pos.A + pos.B) / 2;
    pos[m.foot] = m.from + (m.to - m.from) * easeInOut(s);
    lift[m.foot] = LIFT * Math.sin(Math.PI * s);
    const other = m.foot === "A" ? "B" : "A";
    const after = (m.to + pos[other]) / 2;
    const hipX = before + (after - before) * s; // 身體在這一步裡等速前進
    return { pos, lift, hipX, stance: other };
  }

  // 一個時間點的狀態：兩腳位置、抬起、髖（沿步道位置、離地高度）、透明度
  function frameAt(ms, loop) {
    let pos = { A: X0, B: X0 };
    let lift = { A: 0, B: 0 };
    let hipX = X0;
    let stance = "A";
    let opacity = 1;
    if (ms < T.standStart) {
      if (loop > 0 && ms < T.fade) opacity = ms / T.fade; // 第二圈起：在起點淡入
    } else if (ms < T.standStart + T.walk) {
      ({ pos, lift, hipX, stance } = feetAt(ms - T.standStart));
    } else {
      pos = { A: X1, B: X1 };
      hipX = X1;
      const outStart = T.standStart + T.walk + T.standEnd;
      if (ms >= outStart) opacity = 1 - (ms - outStart) / T.fade; // 在終點淡出
    }
    // 髖離地的高度：支撐腳（在地上的腳）到髖的水平距離越大，髖越低
    const legLen = LEG.thigh + LEG.shin;
    const dx = Math.abs(pos[stance] - hipX);
    const hipH = Math.sqrt(legLen * legLen - dx * dx) * 0.985;
    return { pos, lift, hipX, hipH, opacity: Math.max(0, Math.min(1, opacity)) };
  }

  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.append(e);
    return e;
  }
  const seg = (line, a, b) => {
    line.setAttribute("x1", a[0].toFixed(2));
    line.setAttribute("y1", a[1].toFixed(2));
    line.setAttribute("x2", b[0].toFixed(2));
    line.setAttribute("y2", b[1].toFixed(2));
  };
  const svgOf = (view, viewBox, label) =>
    el("svg", { viewBox, class: `walk-figure wf-view wf-${view}`, role: "img", "aria-label": label, focusable: "false" });

  /* ===== 側面：人朝右走，地面 y = GROUND ===== */
  const SIDE = { w: 180, h: 132, ground: 100 };
  // 雙連桿：髖 → 膝 → 腳踝，膝蓋往前（+x）彎
  function knee(hip, ankle) {
    const dx = ankle[0] - hip[0];
    const dy = ankle[1] - hip[1];
    const d = Math.min(Math.hypot(dx, dy), LEG.thigh + LEG.shin - 0.01);
    const h = Math.sqrt(Math.max(0, LEG.thigh * LEG.thigh - (d / 2) * (d / 2)));
    let px = dy / d;
    let py = -dx / d;
    if (px < 0) {
      px = -px;
      py = -py;
    }
    return [hip[0] + dx / 2 + px * h, hip[1] + dy / 2 + py * h];
  }
  function buildSide(label, startText, endText) {
    const G = SIDE.ground;
    const svg = svgOf("side", `0 0 ${SIDE.w} ${SIDE.h}`, label);
    // 步道：地面、起點（--muted）、終點（--brass）短線；字在地面下方，不會被人擋住
    el("line", { x1: 4, y1: G + 4, x2: SIDE.w - 4, y2: G + 4, class: "wf-ground" }, svg);
    el("line", { x1: X0, y1: G - 8, x2: X0, y2: G + 12, class: "wf-mark wf-start" }, svg);
    el("line", { x1: X1, y1: G - 8, x2: X1, y2: G + 12, class: "wf-mark wf-end" }, svg);
    el("text", { x: X0, y: G + 33, class: "wf-label", "text-anchor": "middle" }, svg).textContent = startText;
    el("text", { x: X1, y: G + 33, class: "wf-label", "text-anchor": "middle" }, svg).textContent = endText;
    // 減少動態：從人到終點的虛線箭頭
    const arrow = el("g", { class: "wf-arrow" }, svg);
    el("line", { x1: X0 + 16, y1: G - 34, x2: X1 - 8, y2: G - 34 }, arrow);
    el("path", { d: `M ${X1 - 16} ${G - 41} L ${X1 - 7} ${G - 34} L ${X1 - 16} ${G - 27}` }, arrow);
    arrow.style.display = REDUCED ? "" : "none";
    // 人：遠側（B 腳、A 側的手）較淡，畫在後面
    const person = el("g", { class: "wf-body" }, svg);
    const far = el("g", { class: "wf-far" }, person);
    const near = el("g", {}, person);
    const limb = (g) => ({ a: el("line", {}, g), b: el("line", {}, g), c: el("line", {}, g) });
    const P = {
      legB: limb(far),
      armFar: { a: el("line", {}, far), b: el("line", {}, far) },
      legA: limb(near),
      torso: el("line", {}, near),
      armNear: { a: el("line", {}, near), b: el("line", {}, near) },
      head: el("circle", { r: BODY.head }, near),
    };
    function drawLeg(L, hip, x, lift) {
      const ankle = [x, G - lift];
      const k = knee(hip, ankle);
      seg(L.a, hip, k);
      seg(L.b, k, ankle);
      seg(L.c, ankle, [x + LEG.foot, G - lift]);
    }
    function drawArm(A, shoulder, swing) {
      // swing：-1（往後）～ 1（往前）；上臂從垂直往前後擺 24°，前臂再往前彎一點
      const a1 = rad(24 * swing);
      const elbow = [shoulder[0] + Math.sin(a1) * BODY.upperArm, shoulder[1] + Math.cos(a1) * BODY.upperArm];
      const a2 = a1 + rad(18);
      const hand = [elbow[0] + Math.sin(a2) * BODY.foreArm, elbow[1] + Math.cos(a2) * BODY.foreArm];
      seg(A.a, shoulder, elbow);
      seg(A.b, elbow, hand);
    }
    function draw(f) {
      person.style.opacity = f.opacity;
      const hip = [f.hipX, G - f.hipH];
      drawLeg(P.legA, hip, f.pos.A, f.lift.A);
      drawLeg(P.legB, hip, f.pos.B, f.lift.B);
      const lean = rad(BODY.lean);
      const shoulder = [hip[0] + Math.sin(lean) * BODY.torso, hip[1] - Math.cos(lean) * BODY.torso];
      seg(P.torso, hip, shoulder);
      const headC = [shoulder[0] + Math.sin(lean) * (BODY.neck + BODY.head), shoulder[1] - Math.cos(lean) * (BODY.neck + BODY.head)];
      P.head.setAttribute("cx", headC[0].toFixed(2));
      P.head.setAttribute("cy", headC[1].toFixed(2));
      // 雙手和腳反方向：A 腳在前時，近側（A 側）的手往後、遠側的手往前
      const sA = Math.max(-1, Math.min(1, (f.pos.A - f.hipX) / (STRIDE / 2)));
      drawArm(P.armNear, shoulder, -sA);
      drawArm(P.armFar, shoulder, sA);
    }
    return { svg, draw };
  }

  /* ===== 正面：人朝畫面走來（透視的步道） =====
   * 距離 d：起點 2.5、終點 1（沿步道的位置線性換算）；畫面上的縮放 s ＝ 1/d、地面 y ＝ HORIZON ＋ K/d */
  const FRONT = { w: 180, top: 40, h: 182, cx: 90, horizon: 20, near: 184, dFar: 2.5, halfW: 75, feet: 7, hips: 5, shoulders: 9 };
  const K = FRONT.near - FRONT.horizon; // d = 1 時地面在 near
  const depthOf = (x) => FRONT.dFar - ((FRONT.dFar - 1) * (x - X0)) / (X1 - X0);
  const groundY = (d) => FRONT.horizon + K / d;
  function buildFront(label, startText, endText) {
    const svg = svgOf("front", `0 ${FRONT.top} ${FRONT.w} ${FRONT.h}`, label);
    const cx = FRONT.cx;
    const yFar = groundY(FRONT.dFar);
    const yNear = groundY(1);
    const half = (d) => FRONT.halfW / d;
    // 步道：上窄下寬的梯形（兩條邊線）＋幾條很淡的橫向分隔線
    const road = el("g", { class: "wf-road" }, svg);
    el("line", { x1: cx - half(FRONT.dFar), y1: yFar, x2: cx - half(1), y2: yNear }, road);
    el("line", { x1: cx + half(FRONT.dFar), y1: yFar, x2: cx + half(1), y2: yNear }, road);
    for (const d of [2, 1.5, 1.25]) el("line", { x1: cx - half(d), y1: groundY(d), x2: cx + half(d), y2: groundY(d), class: "wf-road-tick" }, road);
    // 起點（上方遠處，--muted）、終點（下方近處，--brass）；字：起點在線的左邊、終點在線的下方，不會被人擋住
    el("line", { x1: cx - half(FRONT.dFar), y1: yFar, x2: cx + half(FRONT.dFar), y2: yFar, class: "wf-mark wf-start" }, svg);
    el("line", { x1: cx - half(1), y1: yNear, x2: cx + half(1), y2: yNear, class: "wf-mark wf-end" }, svg);
    el("text", { x: cx - half(FRONT.dFar) - 6, y: yFar + 8, class: "wf-label", "text-anchor": "end" }, svg).textContent = startText;
    el("text", { x: cx, y: yNear + 32, class: "wf-label", "text-anchor": "middle" }, svg).textContent = endText; // 和終點時的腳底留一段距離
    // 減少動態：從人（起點）沿著步道往下到終點的虛線箭頭
    const arrow = el("g", { class: "wf-arrow" }, svg);
    el("line", { x1: cx, y1: yFar + 12, x2: cx, y2: yNear - 10 }, arrow);
    el("path", { d: `M ${cx - 7} ${yNear - 18} L ${cx} ${yNear - 9} L ${cx + 7} ${yNear - 18}` }, arrow);
    arrow.style.display = REDUCED ? "" : "none";
    // 人
    const person = el("g", { class: "wf-body" }, svg);
    const legs = { A: { thigh: el("line", {}, person), shin: el("line", {}, person), foot: el("line", {}, person) }, B: { thigh: el("line", {}, person), shin: el("line", {}, person), foot: el("line", {}, person) } };
    const P = {
      pelvis: el("line", {}, person),
      torso: el("line", {}, person),
      shoulders: el("line", {}, person),
      armA: { a: el("line", {}, person), b: el("line", {}, person) },
      armB: { a: el("line", {}, person), b: el("line", {}, person) },
      head: el("circle", {}, person),
    };
    // A 腳在畫面右邊、B 腳在左邊（人面向畫面）
    const SIDE_SIGN = { A: 1, B: -1 };
    function draw(f) {
      person.style.opacity = f.opacity;
      const dH = depthOf(f.hipX);
      const sH = 1 / dH;
      person.style.strokeWidth = (STROKE * sH).toFixed(2); // 線寬跟著透視縮放，終點時是 7
      const hipY = groundY(dH) - f.hipH * sH;
      for (const k of ["A", "B"]) {
        const sign = SIDE_SIGN[k];
        const dF = depthOf(f.pos[k]);
        const sF = 1 / dF;
        const ankle = [cx + sign * FRONT.feet * sF, groundY(dF) - f.lift[k] * sF];
        const hipJ = [cx + sign * FRONT.hips * sH, hipY];
        // 膝蓋：大腿和小腿的中間；往前跨（抬起）時微彎（往外一點、往上一點）
        const bend = f.lift[k] / LIFT;
        const kneeP = [(hipJ[0] + ankle[0]) / 2 + sign * 2.5 * bend * sH, (hipJ[1] + ankle[1]) / 2 - 2 * bend * sH];
        seg(legs[k].thigh, hipJ, kneeP);
        seg(legs[k].shin, kneeP, ankle);
        seg(legs[k].foot, [ankle[0] - 2.5 * sF, ankle[1]], [ankle[0] + 2.5 * sF, ankle[1]]);
      }
      seg(P.pelvis, [cx - FRONT.hips * sH, hipY], [cx + FRONT.hips * sH, hipY]);
      const shY = hipY - BODY.torso * sH;
      seg(P.torso, [cx, hipY], [cx, shY]);
      seg(P.shoulders, [cx - FRONT.shoulders * sH, shY], [cx + FRONT.shoulders * sH, shY]);
      P.head.setAttribute("cx", cx);
      P.head.setAttribute("cy", (shY - (BODY.neck + BODY.head) * sH).toFixed(2));
      P.head.setAttribute("r", (BODY.head * sH).toFixed(2));
      // 手臂：和同側的腳反方向；往前擺（朝觀看者）時看起來變短、手往內收；往後擺時稍微往外
      const fA = Math.max(-1, Math.min(1, (f.pos.A - f.hipX) / (STRIDE / 2)));
      for (const [k, fwd] of [["A", -fA], ["B", fA]]) {
        const sign = SIDE_SIGN[k];
        const sh = [cx + sign * FRONT.shoulders * sH, shY];
        const len = (BODY.upperArm + BODY.foreArm) * (1 - 0.22 * Math.max(0, fwd));
        const handX = sh[0] + sign * (2 - 3 * fwd) * sH;
        const hand = [handX, shY + len * sH];
        const elbow = [(sh[0] + hand[0]) / 2 + sign * 1.5 * sH, (sh[1] + hand[1]) / 2];
        seg(P["arm" + k].a, sh, elbow);
        seg(P["arm" + k].b, elbow, hand);
      }
    }
    return { svg, draw };
  }

  function create(stage, { labels = {}, view = "side", start: startText = "起點", end: endText = "終點" } = {}) {
    const views = { side: buildSide(labels.side || "", startText, endText), front: buildFront(labels.front || "", startText, endText) };
    stage.append(views.side.svg, views.front.svg);
    let current = views[view] ? view : "side";
    const applyView = () => {
      for (const [k, v] of Object.entries(views)) {
        const on = k === current;
        v.svg.classList.toggle("is-on", on);
        v.svg.setAttribute("aria-hidden", String(!on));
      }
    };
    const drawBoth = (f) => {
      views.side.draw(f);
      views.front.draw(f);
    };

    let raf = 0;
    let t0 = 0;
    function frame(now) {
      const e = now - t0;
      drawBoth(frameAt(e % CYCLE_MS, Math.floor(e / CYCLE_MS)));
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    function start() {
      stop();
      drawBoth(frameAt(0, 0));
      if (REDUCED) return; // 減少動態：靜態，人站在起點＋虛線箭頭
      t0 = performance.now();
      raf = requestAnimationFrame(frame);
    }
    function setView(v) {
      if (!views[v] || v === current) return;
      current = v; // 同一個時鐘：位置和動作接續，只換角度
      applyView();
    }
    function drawAt(ms, loop = 0) {
      stop();
      drawBoth(frameAt(ms, loop));
    }
    applyView();
    drawBoth(frameAt(0, 0));
    return {
      start,
      stop,
      setView,
      drawAt,
      frameAt,
      CYCLE_MS,
      get view() {
        return current;
      },
      svgs: { side: views.side.svg, front: views.front.svg },
      svg: views.side.svg, // 相容：側面
    };
  }

  window.WalkFigure = { create, CYCLE_MS, depthOf, groundY };
})();
