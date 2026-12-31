/* Drawing on the chart: lines, boxes, notes. A shape is {k: kind, c: colour, p: [[time, price], ...], x: words}; times are real and prices are in the
   thing's own money, so a shape stays put when the candle size changes. */
(function () {
  "use strict";
  // name, icon, points needed (0: freehand), what to do
  const TOOLS = {
    line: ["Trend line", "M6 18 18 6M4 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0M16 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0", 2], ray: ["Long line, keeps going right", "M7 17 21 5M3 18.500a2 2 0 1 0 4 0a2 2 0 1 0-4 0", 2],
    level: ["Price level", "M2 12h7m6 0h7M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0", 1], when: ["Moment in time", "M12 2v7m0 6v7M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0", 1],
    arrow: ["Arrow", "M5 19 19 5M10 5h9v9", 2], box: ["Box", "M4 6h16v12H4z", 2], circle: ["Circle", "M3 12a9 6.500 0 1 0 18 0a9 6.500 0 1 0-18 0", 2],
    fib: ["Fibonacci levels", "M3 4h18M3 9h12M3 13h15M3 20h18", 2], pen: ["Free drawing", "M4 20l1-5L16 4l4 4L9 19zM14 6l4 4", 0], text: ["Note", "M5 7V4h14v3M12 4v16M9 20h6", 1], ruler: ["Measure a move", "M3 16 16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2", 2],
  };
  const COLORS = { "#ffb81c": "Yellow", "#eef6f7": "White", "#34b896": "Green", "#f0563f": "Red", "#6db7ff": "Blue" };
  const FIB = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];

  /** Makes one chart drawable. o: {el, ch, main, data() -> [{t}], size (ms in a candle), scale() -> shown price for 1 of its own money, fmt(own price), get() -> shapes, set(shapes), say(tool, step, selected shape), ask(done) for a note's words} */
  function attach(o) {
    const { el, ch, main } = o, ts = ch.timeScale();
    let shapes = o.get(), tool = null, color = "#ffb81c", making = null, sel = -1, drag = null, down = null, redraw = () => {};
    // ---- between places on the screen and times and prices
    const idx = (t) => { // which candle, with a fraction; before and after the data it counts on in even steps
      const d = o.data(), n = d.length - 1;
      if (t <= d[0].t) return (t - d[0].t) / o.size;
      if (t >= d[n].t) return n + (t - d[n].t) / o.size;
      let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (d[m].t <= t) a = m; else b = m; }
      return a + (t - d[a].t) / (d[b].t - d[a].t);
    };
    const timeAt = (i) => { const d = o.data(), n = d.length - 1; if (i <= 0) return d[0].t + i * o.size; if (i >= n) return d[n].t + (i - n) * o.size; const a = Math.floor(i); return d[a].t + (i - a) * (d[a + 1].t - d[a].t); };
    const zero = () => ts.logicalToCoordinate(0), wide = () => ts.logicalToCoordinate(1) - zero();
    const px = ([t, p]) => [zero() + idx(t) * wide(), main.priceToCoordinate(p * o.scale())];
    const own = (x, y, free) => { const i = (x - zero()) / wide(); return [Math.round(timeAt(free ? i : Math.round(i))), main.coordinateToPrice(y) / o.scale()]; };
    const pane = () => [el.clientWidth - ch.priceScale("right").width(), el.clientHeight - ts.height()];

    /** A shape as straight pieces on the screen: used to draw it and to feel for it under a finger. */
    function pieces(s) {
      const q = s.p.map(px), [a, b = a] = q, [W, H] = pane();
      if (q.some(([x, y]) => x === null || y === null || Number.isNaN(x + y))) return [];
      const ring = (list) => list.map((p, i) => [...p, ...list[(i + 1) % list.length]]);
      switch (s.k) {
        case "line": return [[...a, ...b]];
        case "ray": { const [l, r] = a[0] <= b[0] ? [a, b] : [b, a], far = Math.max(W, r[0]); return [[...l, far, r[0] === l[0] ? r[1] : l[1] + ((r[1] - l[1]) * (far - l[0])) / (r[0] - l[0])]]; }
        case "level": return [[0, a[1], W, a[1]]];
        case "when": return [[a[0], 0, a[0], H]];
        case "arrow": { const g = Math.atan2(b[1] - a[1], b[0] - a[0]), tip = (d) => [...b, b[0] - 13 * Math.cos(g + d), b[1] - 13 * Math.sin(g + d)]; return [[...a, ...b], tip(0.5), tip(-0.5)]; }
        case "box": case "ruler": return ring([a, [b[0], a[1]], b, [a[0], b[1]]]);
        case "circle": return ring(Array.from({ length: 40 }, (_, i) => [(a[0] + b[0]) / 2 + (Math.abs(b[0] - a[0]) / 2) * Math.cos(i * Math.PI / 20), (a[1] + b[1]) / 2 + (Math.abs(b[1] - a[1]) / 2) * Math.sin(i * Math.PI / 20)]));
        case "fib": return FIB.map((f) => { const y = px([s.p[0][0], s.p[1][1] + (s.p[0][1] - s.p[1][1]) * f])[1]; return [Math.min(a[0], b[0]), y, Math.max(a[0], b[0]), y]; });
        case "pen": return q.slice(1).map((p, i) => [...q[i], ...p]);
        default: return [[a[0], a[1], a[0] + (s.w || 40), a[1]]]; // a note: the line it stands on
      }
    }
    function paint(ctx) {
      const [W, H] = pane();
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      ctx.font = "500 14px Mukta, sans-serif"; ctx.lineCap = ctx.lineJoin = "round";
      const words = (t, x, y, c) => { const w = ctx.measureText(t).width; x = Math.max(4, Math.min(x, W - w - 6)); ctx.fillStyle = "#0a222ccc"; ctx.fillRect(x - 3, y - 14, w + 6, 19); ctx.fillStyle = c; ctx.fillText(t, x, y); return w; };
      [...shapes, ...(making ? [making] : [])].forEach((s, n) => {
        const seg = pieces(s), a = px(s.p[0]), b = px(s.p[s.p.length - 1]);
        if (!seg.length) return;
        ctx.strokeStyle = s.c; ctx.lineWidth = n === sel ? 3 : 2;
        if (s.k !== "text") { ctx.beginPath(); let end = []; for (const [x, y, x2, y2] of seg) { if (x !== end[0] || y !== end[1]) ctx.moveTo(x, y); ctx.lineTo(x2, y2); end = [x2, y2]; } ctx.stroke(); }
        if (["box", "circle", "ruler"].includes(s.k)) { ctx.fillStyle = s.c + "22"; ctx.fill(); }
        if (s.k === "level") words(o.fmt(s.p[0][1]), 6, a[1] - 6, s.c);
        if (s.k === "fib") FIB.forEach((f, i) => words(`${(f * 100).toFixed(1).replace(".0", "")}%  ${o.fmt(s.p[1][1] + (s.p[0][1] - s.p[1][1]) * f)}`, seg[i][0] + 4, seg[i][1] - 4, s.c));
        if (s.k === "ruler") { const d = s.p[1][1] / s.p[0][1] - 1, k = Math.abs(Math.round(idx(s.p[1][0]) - idx(s.p[0][0]))); words(`${d < 0 ? "−" : "+"}${Math.abs(d * 100).toFixed(2)}%, ${k} ${k === 1 ? "candle" : "candles"}`, Math.min(a[0], b[0]) + 6, Math.min(a[1], b[1]) - 8 < 14 ? Math.max(a[1], b[1]) + 18 : Math.min(a[1], b[1]) - 8, s.c); }
        if (s.k === "text") s.w = words(s.x, a[0], a[1], s.c);
        if (n === sel || s === making) for (const p of s.k === "pen" ? [] : s.p) { const [x, y] = px(p); ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fillStyle = "#0a222c"; ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
      });
      ctx.restore();
    }
    const view = { zOrder: () => "top", renderer: () => ({ draw: (target) => target.useMediaCoordinateSpace(({ context }) => paint(context)) }) };
    main.attachPrimitive({ attached: (x) => { redraw = x.requestUpdate; }, updateAllViews() {}, paneViews: () => [view] });

    // ---- what the hand does
    const hold = (on) => { ch.applyOptions({ handleScroll: { mouseWheel: !on, pressedMouseMove: !on, horzTouchDrag: !on, vertTouchDrag: false }, handleScale: { mouseWheel: !on, pinch: !on, axisPressedMouseMove: !on } }); el.classList.toggle("drawing", on); };
    const tell = () => { hold(!!tool || sel >= 0); o.say(tool, making ? 1 : 0, shapes[sel]); redraw(); };
    const keep = (list) => { shapes = list; o.set(list); };
    const add = (s) => { making = null; tool = null; keep([...shapes, s]); sel = shapes.length - 1; tell(); };
    const pick = (t) => { tool = t; making = null; sel = -1; tell(); };
    const near = (x, y, s, reach) => pieces(s).some(([a, b, c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2, u = l ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)) : 0; return Math.hypot(x - a - u * (c - a), y - b - u * (d - b)) < reach; });
    /** One tap of a drawing tool. Returns true while the shape still needs its other end. */
    function place(p) {
      if (making) { making.p[1] = p; add(making); return false; }
      if (tool === "text") { const at = p, c = color; o.ask((x) => add({ k: "text", c, p: [at], x })); return false; }
      if (TOOLS[tool][2] === 1) { add({ k: tool, c: color, p: [p] }); return false; }
      making = { k: tool, c: color, p: tool === "pen" ? [p] : [p, p] };
      tell(); return true;
    }
    const at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener("pointerdown", (e) => {
      const [x, y] = at(e), [W, H] = pane();
      if (e.button || !e.isPrimary || x > W || y > H || !o.data().length) return;
      if (tool) { e.preventDefault(); const more = place(own(x, y, tool === "pen")); down = more ? [x, y] : null; try { el.setPointerCapture(e.pointerId); } catch { /* already lifted */ } return; }
      const reach = e.pointerType === "mouse" ? 8 : 18, was = sel, point = sel < 0 ? -1 : shapes[sel].p.findIndex((p) => { const [a, b] = px(p); return Math.hypot(a - x, b - y) < reach + 4; });
      let hit = point >= 0 && shapes[sel].k !== "pen" ? sel : -1;
      const grab = hit >= 0 ? point : -1;
      for (let i = shapes.length - 1; hit < 0 && i >= 0; i--) if (near(x, y, shapes[i], reach) || (shapes[i].k === "text" && x > px(shapes[i].p[0])[0] - 4 && x < px(shapes[i].p[0])[0] + (shapes[i].w || 40) + 4 && Math.abs(y - px(shapes[i].p[0])[1] + 5) < reach + 6)) hit = i;
      sel = hit;
      if (hit >= 0) { drag = { x, y, grab, from: shapes[hit].p.map(([t, p]) => [idx(t), p]), moved: false }; try { el.setPointerCapture(e.pointerId); } catch { /* already lifted */ } }
      if (hit >= 0 || was >= 0) tell();
    }, true);
    el.addEventListener("pointermove", (e) => {
      if (!making && !drag) return;
      const [x, y] = at(e);
      if (making) {
        if (making.k !== "pen") making.p[1] = own(x, y);
        else if (down && Math.hypot(x - down[0], y - down[1]) > 4 && making.p.length < 300) { making.p.push(own(x, y, true)); down = [x, y]; }
      } else {
        if (!drag.moved && Math.hypot(x - drag.x, y - drag.y) < 4) return;
        const di = Math.round((x - drag.x) / wide()), dp = (main.coordinateToPrice(y) - main.coordinateToPrice(drag.y)) / o.scale(), s = shapes[sel];
        if (!drag.moved) { drag.moved = true; drag.shape = { ...s }; shapes = shapes.map((q, i) => (i === sel ? drag.shape : q)); }
        drag.shape.p = drag.from.map(([i, p], n) => (drag.grab < 0 || drag.grab === n ? [Math.round(timeAt(i + di)), p + dp] : [Math.round(timeAt(i)), p]));
      }
      redraw();
    });
    const up = (e) => {
      const [x, y] = at(e);
      if (making?.k === "pen") { if (making.p.length > 2) add(making); else { making = null; tell(); } }
      else if (making && down && Math.hypot(x - down[0], y - down[1]) > 10) add(making); // drawn in one drag; a tap waits for the second one
      down = null;
      if (drag?.moved) keep(shapes);
      drag = null;
    };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", () => { down = drag = null; if (making?.k === "pen") making = null; tell(); });
    const drop = () => { if (sel >= 0) { keep(shapes.filter((_, i) => i !== sel)); sel = -1; tell(); } };
    return {
      pick, drop, tool: () => tool,
      paint: (c) => { color = c; if (sel >= 0) keep(shapes.map((s, i) => (i === sel ? { ...s, c } : s))); tell(); }, color: () => shapes[sel]?.c || color,
      reload: () => { shapes = o.get(); sel = -1; making = null; tell(); },
      /** Keyboard: Escape stops, Delete removes, Enter puts a point at candle i. */
      key: (k, i) => { if (k === "Escape") pick(null); else if (k === "Delete" || k === "Backspace") drop(); else if (k === "Enter" && tool && tool !== "pen") { const d = o.data()[i]; place([d.t, d.close / o.scale()]); } else return false; return true; },
    };
  }
  window.Draw = { TOOLS, COLORS, attach };
})();
