/* =========================================================
 * 行動版（由一體機版 js/sit-stand-figure.js 複製，內容相同）：線條顏色由頁面 CSS 指定（mobile/pages/assess.html 用行動版變數）
 * SPPB 起坐測驗的示範動畫（人＋椅子，SVG 線條插畫；pages/assess.html 右側欄）：側面、正面兩個角度
 *
 *   const fig = SitStandFigure.create(stage, { labels: { side, front }, view: "side" })
 *     stage 裡放兩張 SVG（側面、正面）疊在一起，同一個時鐘、同一組姿勢參數 → 切換角度時動作接續
 *   fig.start()          從頭開始播放（已在播放也會從頭開始）
 *   fig.stop()           停止
 *   fig.setView(view)    "side"｜"front"：兩張交叉淡入淡出（0.25 秒，css .sf-view），動作不從頭開始
 *   fig.view             目前的角度
 *   fig.drawAt(t)        停住並畫出 t（0–1）的姿勢（截圖、測試用）
 *
 * 一次循環 CYCLE_MS（2.6 秒），無限循環；各段 ease-in-out：
 *   0% 坐姿｜20% 身體前傾 30°｜50% 完全站直｜60% 站姿停一下｜100% 坐回（坐下途中稍微前傾）
 * 姿勢參數：thigh 大腿角度（0 = 水平、90 = 垂直）、torso 軀幹前傾（度）、shin 小腿前傾（度）
 *   側面：腳踝固定在地面 → 膝 → 髖 → 肩 → 頭，依角度算座標（關節不會斷開、腳不會滑動）
 *   正面：人面向畫面、椅子在後方；大腿朝向觀看者 → 看到的長度依 sin(thigh)（坐姿很短、站直完整）
 *         前傾 → 軀幹看起來變短（cos(torso)），頭和肩膀往下移；坐姿兩膝略微分開；雙腳與肩同寬，固定在地面
 *         雙手交叉搭肩：兩前臂在胸前交叉成 X，手掌搭在對側肩膀
 * 減少動態（prefers-reduced-motion）：不播放，停在站直的姿勢（兩個角度都一樣）
 * 顏色：人 --forest、椅子 --line-soft、地面 --line（樣式在 pages/assess.html 的 .sf-*）
 * ========================================================= */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const CYCLE_MS = 2600;
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 尺寸（viewBox 180 × 260）；兩個角度共用：線寬、頭的大小、身體各段長度都一樣
  const VB = { w: 180, h: 260 };
  const GROUND = 246;
  const L = { shin: 62, thigh: 62, torso: 70, neck: 9, head: 16, foot: 22 };
  const STROKE = { body: 10, chair: 7 };

  // 關鍵影格：t（0–1）→ 姿勢參數
  const KEYS = [
    { t: 0, thigh: 0, torso: 0, shin: 0 },
    { t: 0.2, thigh: 0, torso: 30, shin: 0 },
    { t: 0.35, thigh: 38, torso: 26, shin: 10 }, // 臀部離開椅面：還前傾、小腿微微前傾
    { t: 0.5, thigh: 90, torso: 0, shin: 0 },
    { t: 0.6, thigh: 90, torso: 0, shin: 0 },
    { t: 0.8, thigh: 40, torso: 18, shin: 8 }, // 坐下途中：稍微前傾
    { t: 1, thigh: 0, torso: 0, shin: 0 },
  ];
  const STAND_T = 0.55; // 站直（減少動態時停在這裡）
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2); // ease-in-out
  const rad = (d) => (d * Math.PI) / 180;

  function poseAt(t) {
    let i = 0;
    while (i < KEYS.length - 2 && t >= KEYS[i + 1].t) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const p = b.t === a.t ? 1 : ease(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))));
    const mix = (k) => a[k] + (b[k] - a[k]) * p;
    return { thigh: mix("thigh"), torso: mix("torso"), shin: mix("shin") };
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
  function newSvg(view, label) {
    const svg = el("svg", { viewBox: `0 0 ${VB.w} ${VB.h}`, class: `sit-figure sf-view sf-${view}`, role: "img", "aria-label": label, focusable: "false" });
    el("line", { x1: 8, y1: GROUND + STROKE.body / 2, x2: VB.w - 8, y2: GROUND + STROKE.body / 2, class: "sf-ground" }, svg);
    return svg;
  }

  /* ===== 側面：人面向右，腳踝固定在 (AX, GROUND) ===== */
  const AX = 116;
  function sideJoints({ thigh, torso, shin }) {
    const ankle = [AX, GROUND];
    const knee = [ankle[0] + L.shin * Math.sin(rad(shin)), ankle[1] - L.shin * Math.cos(rad(shin))];
    const hip = [knee[0] - L.thigh * Math.cos(rad(thigh)), knee[1] - L.thigh * Math.sin(rad(thigh))];
    const up = [Math.sin(rad(torso)), -Math.cos(rad(torso))]; // 軀幹往上的方向
    const fwd = [Math.cos(rad(torso)), Math.sin(rad(torso))]; // 軀幹的前方
    const shoulder = [hip[0] + up[0] * L.torso, hip[1] + up[1] * L.torso];
    const head = [shoulder[0] + up[0] * (L.neck + L.head), shoulder[1] + up[1] * (L.neck + L.head)];
    // 雙手交叉搭肩：上臂從肩膀往前下方、手肘在胸前，前臂斜著回到肩膀前方（在胸前折成 V 字，手不碰椅子）
    const at = (base, f, u) => [base[0] + fwd[0] * f + up[0] * u, base[1] + fwd[1] * f + up[1] * u];
    const elbow = at(shoulder, 26, -26);
    const hand = at(shoulder, 13, 1);
    const toe = [AX + L.foot, GROUND];
    return { ankle, knee, hip, shoulder, head, elbow, hand, toe };
  }
  function buildSide(label) {
    const svg = newSvg("side", label);
    // 椅子（固定）：椅面在坐姿大腿下方，椅背在臀部後方
    const seatY = GROUND - L.shin + STROKE.body / 2 + STROKE.chair / 2 + 1;
    const seatBack = AX - L.thigh - 14;
    const seatFront = AX - 14;
    const chair = el("g", { class: "sf-chair" }, svg);
    el("line", { x1: seatBack, y1: seatY, x2: seatFront, y2: seatY }, chair); // 椅面
    el("line", { x1: seatBack, y1: seatY, x2: seatBack - 6, y2: seatY - 78 }, chair); // 椅背
    el("line", { x1: seatBack + 2, y1: seatY, x2: seatBack + 2, y2: GROUND + 1 }, chair); // 後腳
    el("line", { x1: seatFront - 2, y1: seatY, x2: seatFront - 2, y2: GROUND + 1 }, chair); // 前腳
    const body = el("g", { class: "sf-body" }, svg);
    const p = {
      shin: el("line", {}, body),
      thigh: el("line", {}, body),
      torso: el("line", {}, body),
      foot: el("line", {}, body),
      upperArm: el("line", {}, body),
      forearm: el("line", {}, body),
      head: el("circle", { r: L.head }, body),
    };
    function draw(pose) {
      const j = sideJoints(pose);
      seg(p.foot, j.ankle, j.toe);
      seg(p.shin, j.ankle, j.knee);
      seg(p.thigh, j.knee, j.hip);
      seg(p.torso, j.hip, j.shoulder);
      seg(p.upperArm, j.shoulder, j.elbow);
      seg(p.forearm, j.elbow, j.hand);
      p.head.setAttribute("cx", j.head[0].toFixed(2));
      p.head.setAttribute("cy", j.head[1].toFixed(2));
    }
    return { svg, draw };
  }

  /* ===== 正面：人面向畫面，中心 CX；雙腳與肩同寬，固定在地面 ===== */
  const CX = 90;
  const FRONT = { feet: 18, hips: 11, shoulders: 22, kneeSpread: 6, thighMin: 8 };
  function frontJoints({ thigh, torso, shin }) {
    const s = Math.sin(rad(thigh)); // 0 = 坐（大腿朝向觀看者）、1 = 站直
    const side = (sign) => {
      const ankle = [CX + sign * FRONT.feet, GROUND];
      // 小腿：朝觀看者前傾時看起來稍短；坐姿兩膝略微分開
      const knee = [ankle[0] + sign * FRONT.kneeSpread * (1 - s), GROUND - L.shin * Math.cos(rad(shin))];
      // 大腿：透視縮短（坐姿很短、站直完整）
      const hip = [CX + sign * FRONT.hips, knee[1] - (FRONT.thighMin + (L.thigh - FRONT.thighMin) * s)];
      const toe = [ankle[0] + sign * 9, GROUND];
      return { ankle, knee, hip, toe };
    };
    const left = side(-1);
    const right = side(1);
    const pelvisY = left.hip[1];
    // 前傾：軀幹看起來變短，頭和肩膀往下移
    const lean = Math.cos(rad(torso));
    const shoulderY = pelvisY - L.torso * lean;
    const headY = shoulderY - (L.neck + L.head) * lean;
    return { left, right, pelvisY, shoulderY, headY };
  }
  function buildFront(label) {
    const svg = newSvg("front", label);
    // 椅子（固定，在人的後方）：椅背（較高的框）＋椅面（一條橫線）＋椅腳
    const seatY = GROUND - L.shin - FRONT.thighMin + STROKE.body / 2 + 2; // 坐姿臀部的高度
    const chair = el("g", { class: "sf-chair" }, svg);
    const half = 34;
    el("line", { x1: CX - half, y1: seatY - 84, x2: CX + half, y2: seatY - 84 }, chair); // 椅背上緣
    el("line", { x1: CX - half, y1: seatY - 84, x2: CX - half, y2: GROUND + 1 }, chair); // 左邊（椅背＋後腳）
    el("line", { x1: CX + half, y1: seatY - 84, x2: CX + half, y2: GROUND + 1 }, chair); // 右邊
    el("line", { x1: CX - half, y1: seatY, x2: CX + half, y2: seatY }, chair); // 椅面
    const body = el("g", { class: "sf-body" }, svg);
    const leg = () => ({ foot: el("line", {}, body), shin: el("line", {}, body), thigh: el("line", {}, body) });
    const p = {
      l: leg(),
      r: leg(),
      pelvis: el("line", {}, body),
      torso: el("line", {}, body),
      shoulders: el("line", {}, body),
      upperL: el("line", {}, body),
      upperR: el("line", {}, body),
      foreL: el("line", {}, body),
      foreR: el("line", {}, body),
      head: el("circle", { r: L.head }, body),
    };
    function draw(pose) {
      const j = frontJoints(pose);
      for (const [k, side] of [["l", j.left], ["r", j.right]]) {
        seg(p[k].foot, side.ankle, side.toe);
        seg(p[k].shin, side.ankle, side.knee);
        seg(p[k].thigh, side.knee, side.hip);
      }
      seg(p.pelvis, j.left.hip, j.right.hip);
      seg(p.torso, [CX, j.pelvisY], [CX, j.shoulderY]);
      const sL = [CX - FRONT.shoulders, j.shoulderY];
      const sR = [CX + FRONT.shoulders, j.shoulderY];
      seg(p.shoulders, sL, sR);
      // 雙手交叉搭肩：手肘在身體兩側（往下 34），前臂斜過胸前交叉成 X，手掌搭在對側肩膀
      const eL = [CX - 20, j.shoulderY + 34];
      const eR = [CX + 20, j.shoulderY + 34];
      seg(p.upperL, sL, eL);
      seg(p.upperR, sR, eR);
      seg(p.foreL, eL, [CX + 20, j.shoulderY + 2]);
      seg(p.foreR, eR, [CX - 20, j.shoulderY + 2]);
      p.head.setAttribute("cx", CX);
      p.head.setAttribute("cy", j.headY.toFixed(2));
    }
    return { svg, draw };
  }

  function create(stage, { labels = {}, view = "side" } = {}) {
    const views = { side: buildSide(labels.side || ""), front: buildFront(labels.front || "") };
    stage.append(views.side.svg, views.front.svg);
    let current = views[view] ? view : "side";
    const applyView = () => {
      for (const [k, v] of Object.entries(views)) {
        const on = k === current;
        v.svg.classList.toggle("is-on", on);
        v.svg.setAttribute("aria-hidden", String(!on));
      }
    };
    const drawBoth = (pose) => {
      views.side.draw(pose);
      views.front.draw(pose);
    };

    let raf = 0;
    let t0 = 0;
    function frame(now) {
      drawBoth(poseAt(((now - t0) % CYCLE_MS) / CYCLE_MS));
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    function start() {
      stop();
      if (REDUCED) return drawBoth(poseAt(STAND_T)); // 減少動態：靜態的站直姿勢
      t0 = performance.now();
      drawBoth(poseAt(0));
      raf = requestAnimationFrame(frame);
    }
    function setView(v) {
      if (!views[v] || v === current) return;
      current = v; // 同一個時鐘：動作接續，只換角度
      applyView();
    }
    function drawAt(t) {
      stop();
      drawBoth(poseAt(t));
    }
    applyView();
    drawBoth(poseAt(REDUCED ? STAND_T : 0));
    return {
      start,
      stop,
      setView,
      drawAt,
      poseAt,
      get view() {
        return current;
      },
      svgs: { side: views.side.svg, front: views.front.svg },
    };
  }

  window.SitStandFigure = { create, CYCLE_MS };
})();
