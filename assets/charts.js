/* 차트 그리는 코드. 외부 라이브러리 없이 SVG를 직접 만든다.
   - lineChart(host, cfg): 선 그래프
   - columnChart(host, cfg): 세로 막대 (묶음 또는 누적, 음수 가능)
   색은 CSS 변수(--s1, --s2, ...)로 받는다. 툴팁은 textContent 로만 채운다. */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const svgText = (p, s, a) => { const e = svgEl("text", a, p); e.textContent = s; return e; };
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const num = n => n.toLocaleString("en-US");
  const kfmt = n => n === 0 ? "0" : (Math.abs(n) >= 1000 ? (n / 1000).toLocaleString("en-US") + "K" : String(n));
  const signed = n => (n > 0 ? "+" : n < 0 ? "−" : "") + num(Math.abs(n));
  const pct1 = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(1) + "%";
  const cssv = v => `var(${v})`;

  /* ---------- tooltip ---------- */
  let tip = null;
  function showTip(title, rows, cx, cy) {
    if (!tip) tip = document.getElementById("tip");
    tip.replaceChildren(h("div", "tt", title));
    rows.forEach(r => {
      const d = h("div", "tr"), k = h("span", "tk"), key = document.createElement("i");
      key.style.background = r.color || "transparent";
      k.append(key, document.createTextNode(r.name));
      d.append(k, h("b", null, r.value));
      tip.appendChild(d);
    });
    tip.style.display = "block";
    const w = tip.offsetWidth, ht = tip.offsetHeight;
    let x = cx + 14, y = cy + 14;
    if (x + w > innerWidth - 8) x = cx - w - 14;
    if (x < 8) x = 8;
    if (y + ht > innerHeight - 8) y = cy - ht - 14;
    if (y < 8) y = 8;
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  const hideTip = () => { if (tip) tip.style.display = "none"; };

  /* ---------- hover and keyboard over x positions ---------- */
  function attachXHover(svg, n, xOf, plot, onIndex, onLeave) {
    const hit = svgEl("rect", {x: plot.x, y: plot.y, width: plot.w, height: plot.h, fill: "transparent"}, svg);
    let cur = -1;
    const nearest = mx => { let b = 0; for (let i = 1; i < n; i++) if (Math.abs(xOf(i) - mx) < Math.abs(xOf(b) - mx)) b = i; return b; };
    const move = ev => { const r = svg.getBoundingClientRect(); cur = nearest(ev.clientX - r.left); onIndex(cur, ev.clientX, ev.clientY); };
    hit.addEventListener("pointermove", move);
    hit.addEventListener("pointerdown", move);
    hit.addEventListener("pointerleave", () => { cur = -1; onLeave(); });
    svg.addEventListener("keydown", ev => {
      if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
      ev.preventDefault();
      cur = cur < 0 ? (ev.key === "ArrowLeft" ? n - 1 : 0) : Math.max(0, Math.min(n - 1, cur + (ev.key === "ArrowLeft" ? -1 : 1)));
      const r = svg.getBoundingClientRect();
      onIndex(cur, r.left + xOf(cur), r.top + plot.y + 20);
    });
    svg.addEventListener("blur", () => { cur = -1; onLeave(); });
  }

  /* x 축 이름. ticks 가 있으면 그 위치에만 쓰고, 없으면 폭에 맞춰 솎아 낸다(가장 최근 값은 항상 표시). */
  function xLabels(svg, labels, xOf, y, avail, each, ticks) {
    if (ticks) { ticks.forEach(t => svgText(svg, t.label, {x: xOf(t.i), y, "text-anchor": "middle", class: "tick"})); return; }
    const n = labels.length, step = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(avail / (each || 48)))));
    for (let i = 0; i < n; i++) {
      if ((n - 1 - i) % step !== 0) continue;
      svgText(svg, labels[i], {x: xOf(i), y, "text-anchor": "middle", class: "tick"});
    }
  }

  /* ---------- line chart ----------
     cfg: {x, xLong, xTicks, series:[{name,color,values,projFrom}], yMin, yMax, yStep, yFmt, endFmt, tipFmt, endWidth, left, height, aria}
     projFrom: 실제 값의 마지막 위치. 그 뒤는 예정치로 보고 점선과 빈 점으로 그린다. height 는 숫자나 함수. */
  const heightOf = (c, W) => typeof c.height === "function" ? c.height(W) : (c.height || 290);
  function lineChart(host, c) {
    host.replaceChildren();
    const W = Math.max(280, host.clientWidth), H = heightOf(c, W);
    const yf = c.yFmt || num, ef = c.endFmt || num;
    const M = {l: c.left || 46, r: (c.endWidth || 54) + 12, t: 14, b: 30};
    const iw = W - M.l - M.r, ih = H - M.t - M.b, n = c.x.length;
    const svg = svgEl("svg", {width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", tabindex: 0, "aria-label": c.aria}, host);
    const X = i => M.l + (n === 1 ? iw / 2 : 10 + i * (iw - 20) / (n - 1));
    const Y = v => M.t + (c.yMax - v) / (c.yMax - c.yMin) * ih;
    for (let v = c.yMin; v <= c.yMax + 1e-9; v += c.yStep) {
      svgEl("line", {x1: M.l, x2: M.l + iw, y1: Y(v), y2: Y(v), stroke: cssv(v === c.yMin ? "--axis" : "--grid"), "stroke-width": 1}, svg);
      svgText(svg, yf(v), {x: M.l - 8, y: Y(v) + 4, "text-anchor": "end", class: "tick"});
    }
    xLabels(svg, c.x, X, H - 9, iw, c.xEach, c.xTicks);
    const cross = svgEl("line", {y1: M.t, y2: M.t + ih, stroke: cssv("--axis"), "stroke-width": 1, visibility: "hidden"}, svg);
    const lastActual = s => s.projFrom == null ? n - 1 : s.projFrom;
    c.series.forEach(s => {
      const seg = (from, to, dashed) => {
        let d = "", pen = false;
        for (let i = from; i <= to; i++) {
          const v = s.values[i];
          if (v == null) { pen = false; continue; }
          d += (pen ? "L" : "M") + X(i).toFixed(1) + "," + Y(v).toFixed(1) + " "; pen = true;
        }
        if (!d) return;
        const a = {d, fill: "none", stroke: cssv(s.color), "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": dashed ? "butt" : "round"};
        if (dashed) a["stroke-dasharray"] = "6 5";
        svgEl("path", a, svg);
      };
      seg(0, lastActual(s), false);
      if (lastActual(s) < n - 1) seg(lastActual(s), n - 1, true);
    });
    const ends = [];
    c.series.forEach(s => {
      let last = -1;
      s.values.forEach((v, i) => { if (v != null) last = i; });
      s.values.forEach((v, i) => {
        if (v == null) return;
        if (n > 14 && i !== last) return;   // 점이 많으면 마지막 점에만 표시
        if (i > lastActual(s)) svgEl("circle", {cx: X(i), cy: Y(v), r: 4, fill: cssv("--surface-1"), stroke: cssv(s.color), "stroke-width": 2}, svg);
        else svgEl("circle", {cx: X(i), cy: Y(v), r: 4, fill: cssv(s.color), stroke: cssv("--surface-1"), "stroke-width": 2}, svg);
      });
      if (last >= 0) ends.push({x: X(last), y: Y(s.values[last]), ly: Y(s.values[last]), t: ef(s.values[last])});
    });
    // 끝 값 이름표: 서로 15px 이상 떨어지게 벌리고, 움직인 이름표는 가는 선으로 잇는다
    ends.sort((a, b) => a.y - b.y);
    for (let k = 1; k < ends.length; k++) if (ends[k].ly < ends[k - 1].ly + 15) ends[k].ly = ends[k - 1].ly + 15;
    const over = ends.length ? ends[ends.length - 1].ly - (M.t + ih) : 0;
    if (over > 0) ends.forEach(e => { e.ly -= over; });
    ends.forEach(e => {
      const lx = M.l + iw + 10;
      if (Math.abs(e.ly - e.y) > 3 || e.x < M.l + iw - 12) svgEl("path", {d: `M${e.x + 6},${e.y} L${lx - 3},${e.ly}`, fill: "none", stroke: cssv("--axis"), "stroke-width": 1}, svg);
      svgText(svg, e.t, {x: lx, y: e.ly + 4, class: "val"});
    });
    attachXHover(svg, n, X, {x: M.l, y: M.t, w: iw, h: ih}, (i, cx, cy) => {
      cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i)); cross.setAttribute("visibility", "visible");
      showTip((c.xLong || c.x)[i], c.series.map(s => ({name: s.name, color: cssv(s.color), value: s.values[i] == null ? "–" : (c.tipFmt || ef)(s.values[i])})), cx, cy);
    }, () => { cross.setAttribute("visibility", "hidden"); hideTip(); });
  }

  /* ---------- column chart ----------
     cfg: {x, xLong, stacked, series:[{name,color,values,nullLabel}], yMin, yMax, yStep, yFmt, valFmt, totalFmt, totalLabel, nullLabel, left, height, aria} */
  function barPath(x, w, yBase, yEnd, round) {
    const up = yEnd < yBase, top = Math.min(yBase, yEnd), bot = Math.max(yBase, yEnd), r = round ? Math.min(4, bot - top, w / 2) : 0;
    if (bot - top <= 0) return "";
    return up
      ? `M${x},${bot} L${x},${top + r} Q${x},${top} ${x + r},${top} L${x + w - r},${top} Q${x + w},${top} ${x + w},${top + r} L${x + w},${bot} Z`
      : `M${x},${top} L${x + w},${top} L${x + w},${bot - r} Q${x + w},${bot} ${x + w - r},${bot} L${x + r},${bot} Q${x},${bot} ${x},${bot - r} Z`;
  }
  function columnChart(host, c) {
    host.replaceChildren();
    const W = Math.max(280, host.clientWidth), H = heightOf(c, W);
    const yf = c.yFmt || num, vf = c.valFmt || num;
    const M = {l: c.left || 46, r: 6, t: 22, b: 30};
    const iw = W - M.l - M.r, ih = H - M.t - M.b, n = c.x.length, band = iw / n;
    const k = c.stacked ? 1 : c.series.length, gap = k >= 3 ? 6 : 2;   // 묶음이 3개 이상이면 값 이름표가 옆 막대에 닿지 않게 간격을 넓힌다
    const bw = Math.max(6, Math.min(24, Math.floor((band * 0.7 - gap * (k - 1)) / k)));
    const svg = svgEl("svg", {width: W, height: H, viewBox: `0 0 ${W} ${H}`, role: "img", tabindex: 0, "aria-label": c.aria}, host);
    const Y = v => M.t + (c.yMax - v) / (c.yMax - c.yMin) * ih;
    const CX = i => M.l + band * i + band / 2;
    const hi = svgEl("rect", {y: M.t, width: band, height: ih, fill: cssv("--hover"), visibility: "hidden"}, svg);
    for (let v = c.yMin; v <= c.yMax + 1e-9; v += c.yStep) {
      svgEl("line", {x1: M.l, x2: M.l + iw, y1: Y(v), y2: Y(v), stroke: cssv(Math.abs(v) < 1e-9 ? "--axis" : "--grid"), "stroke-width": 1}, svg);
      svgText(svg, yf(v), {x: M.l - 8, y: Y(v) + 4, "text-anchor": "end", class: "tick"});
    }
    xLabels(svg, c.x, CX, H - 9, iw, c.xEach);
    const nullOf = s => s.nullLabel || c.nullLabel || "–";
    const fits = t => t.length * 6.8 <= (c.stacked ? band - 4 : bw + gap + 6) || (c.stacked ? false : band / k >= t.length * 6.8);
    c.x.forEach((_, i) => {
      const x0 = CX(i) - (k * bw + (k - 1) * gap) / 2;
      if (c.stacked) {
        let acc = 0;
        const live = c.series.filter(s => s.values[i] > 0);
        live.forEach((s, j) => {
          const v = s.values[i], topMost = j === live.length - 1;
          svgEl("path", {d: barPath(x0, bw, Y(acc) - (j ? gap : 0), Y(acc + v), topMost), fill: cssv(s.color)}, svg);
          acc += v;
        });
        const t = (c.totalFmt || vf)(acc);
        if (acc > 0 && fits(t)) svgText(svg, t, {x: CX(i), y: Y(acc) - 6, "text-anchor": "middle", class: "val"});
      } else {
        c.series.forEach((s, j) => {
          const v = s.values[i], x = x0 + j * (bw + gap);
          if (v == null) {
            if (band / k >= 30) svgText(svg, nullOf(s), {x: x + bw / 2, y: Y(0) + (c.yMin < 0 ? 15 : -6), "text-anchor": "middle", class: "anno"});
            return;
          }
          if (v === 0) return;
          svgEl("path", {d: barPath(x, bw, Y(0), Y(v), true), fill: cssv(s.color)}, svg);
          const t = vf(v);
          if (fits(t)) svgText(svg, t, {x: x + bw / 2, y: v > 0 ? Y(v) - 6 : Y(v) + 15, "text-anchor": "middle", class: "val"});
        });
      }
    });
    attachXHover(svg, n, CX, {x: M.l, y: M.t, w: iw, h: ih}, (i, cx, cy) => {
      hi.setAttribute("x", M.l + band * i); hi.setAttribute("visibility", "visible");
      const rows = c.series.map(s => ({name: s.name, color: cssv(s.color), value: s.values[i] == null ? nullOf(s) : vf(s.values[i])}));
      if (c.stacked) rows.push({name: c.totalLabel || "Total", value: (c.totalFmt || vf)(c.series.reduce((a, s) => a + (s.values[i] || 0), 0))});
      showTip((c.xLong || c.x)[i], rows, cx, cy);
    }, () => { hi.setAttribute("visibility", "hidden"); hideTip(); });
  }

  window.Charts = {lineChart, columnChart, h, num, kfmt, signed, pct1, cssv, showTip, hideTip};
})();
