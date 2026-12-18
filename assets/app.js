/* 페이지 조립. assets/data.js (window.THD) 의 표를 읽어 index.html 의 [data-hero], [data-fig] 자리에 그림과 표를 넣는다.
   숫자는 모두 data/*.csv 에서 온다. 화면에 보이는 문장은 i18n/*.json (→ assets/i18n.js) 에 언어별로 있고,
   이 파일은 t("키", {변수}) 로 꺼내 쓴다. 언어는 index.html 머리의 짧은 스크립트가 정한다(window.THD_LANG). */
(function () {
  "use strict";
  const {lineChart, columnChart, h, num, kfmt, signed, pct1, cssv, showTip, hideTip} = window.Charts;
  const T = window.THD.tables;

  /* ---------- 언어 ---------- */
  const LANG = window.I18N[window.THD_LANG] ? window.THD_LANG : "ko";
  const DICT = window.I18N[LANG];
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => { if (v && v[k] != null) return v[k]; console.warn("번역 변수 없음:", k); return m; });
  const t = (key, v) => {
    const s = DICT[key];
    if (s == null) { console.warn("번역 없음:", key); return key; }
    return Array.isArray(s) ? s.map(x => fill(x, v)) : fill(s, v);
  };
  const LAB = "label_" + LANG, NOTE = "note_" + LANG;
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const mon = m => (LANG === "en" ? MON[m - 1] : m);

  /* ---------- 작은 도구 ---------- */
  const SRC = {};
  T.sources.forEach(s => { SRC[s.id] = s; });
  const usd = n => "$" + num(n);
  const pct = (n, d) => n.toFixed(d == null ? 1 : d) + "%";
  const spct = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n) + "%";
  const chg = (now, before) => (now - before) / before * 100;
  const absPct = (now, before, d) => Math.abs(chg(now, before)).toFixed(d || 0);
  const r1 = v => Math.round(v * 10) / 10;
  const round100 = n => Math.round(n / 100) * 100;
  const ym = s => t("c.ym", {y: s.slice(0, 4), m: mon(Number(s.slice(5, 7)))});
  const ymd = s => t("c.ymd", {y: s.slice(0, 4), m: mon(Number(s.slice(5, 7))), d: Number(s.slice(8, 10))});
  const fallL = y => t("c.fall", {y});
  const ppl = n => t("c.people", {n: num(n)});
  const bigUsd = n => LANG === "ko" ? (n >= 1e8 ? Math.floor(n / 1e8) + "억 " : "") + (n % 1e8 ? num(n % 1e8 / 1e4) + "만 " : "") + "달러"
    : LANG === "zh" ? (n / 1e8) + "亿美元" : "$" + (n / 1e6) + " million";
  const slot = id => document.querySelector(`[data-fig="${id}"]`);
  const link = (text, url) => { const a = h("a", null, text); a.href = url; a.rel = "noopener"; return a; };
  const srcLinks = ids => {
    const sp = h("span");
    String(ids).split("|").forEach((id, i) => { if (i) sp.appendChild(document.createTextNode(" ")); sp.appendChild(link(t("c.original") + (i ? i + 1 : ""), SRC[id].url)); });
    return sp;
  };

  function srcLine(ids, note, short) {   // short: {출처 id: 짧은 이름} (첫 화면의 작은 카드용)
    const p = h("p", "src", t("c.source"));
    ids.forEach((id, i) => {
      if (!SRC[id]) { console.warn("출처 id 없음:", id); return; }
      if (i) p.appendChild(document.createTextNode(" · "));
      p.appendChild(link((short && short[id]) || SRC[id][LAB], SRC[id].url));
    });
    if (note) p.appendChild(document.createTextNode(" " + note));
    return p;
  }

  /* ---------- 그림 카드: 제목, 범례, 차트, 표로 보기, 한 줄 해석, 출처 ---------- */
  const FIGS = [];
  function tableView(cfg) {
    const det = h("details", "tv");
    det.appendChild(h("summary", null, t("c.table")));
    const sc = h("div", "scroll"), tb = h("table"), hr = h("tr");
    hr.appendChild(h("th", null, cfg.xHead || t("c.fallHead")));
    cfg.series.forEach(s => hr.appendChild(h("th", null, s.name)));
    if (cfg.stacked) hr.appendChild(h("th", null, t("c.total")));
    tb.appendChild(hr);
    const tf = cfg.tableFmt || cfg.valFmt || cfg.endFmt || num;
    (cfg.xLong || cfg.x).forEach((lab, i) => {
      const tr = h("tr");
      tr.appendChild(h("td", null, lab));
      cfg.series.forEach(s => tr.appendChild(h("td", null, s.values[i] == null ? (s.nullLabel || cfg.nullLabel || "–") : tf(s.values[i]))));
      if (cfg.stacked) tr.appendChild(h("td", null, tf(cfg.series.reduce((a, s) => a + (s.values[i] || 0), 0))));
      tb.appendChild(tr);
    });
    sc.appendChild(tb); det.appendChild(sc);
    return det;
  }
  function legend(series, kind) {
    const lg = h("div", "legend");
    series.forEach(s => { const sp = h("span"), sw = h("i", kind); sw.style.background = cssv(s.color); sp.append(sw, document.createTextNode(s.name)); lg.appendChild(sp); });
    return lg;
  }

  /* 첫 화면용 작은 그림 카드: 이름, 최근 숫자 한 줄, 추세 그래프, 표와 출처 */
  function hero(id, f) {
    const at = document.querySelector(`[data-hero="${id}"]`);
    if (!at) { console.warn("자리 없음:", id); return; }
    const card = h("figure", "card");
    const nl = h("div", "hn");
    nl.append(h("span", "big", f.big), h("span", "dl", f.delta));
    card.append(h("h3", null, f.title), nl);
    if (f.cfg.series.length > 1) card.appendChild(legend(f.cfg.series, "line"));
    if (f.dashNote) {   // 점선(예정치)이 무엇인지 알려 주는 한 줄
      const lg = h("div", "legend"), sp = h("span"), sw = h("i", "dash");
      sw.style.borderTopColor = cssv(f.cfg.series[0].color);
      sp.append(sw, document.createTextNode(f.dashNote)); lg.appendChild(sp); card.appendChild(lg);
    }
    const host = h("div", "chart"), foot = h("div", "hf");
    foot.appendChild(tableView(f.cfg));
    if (f.src) foot.appendChild(srcLine(f.src, f.srcNote, f.srcShort));
    card.append(host, foot);
    at.appendChild(card);
    FIGS.push({host, f});
  }

  function figure(id, f) {
    const at = slot(id);
    if (!at) { console.warn("자리 없음:", id); return; }
    const card = h("figure", "card");
    card.append(h("h3", null, f.title), h("p", "sub", f.sub));
    if (f.cfg.series.length > 1) card.appendChild(legend(f.cfg.series, f.kind === "line" ? "line" : "bar"));
    const host = h("div", "chart");
    card.appendChild(host);
    card.appendChild(tableView(f.cfg));
    (f.takes || (f.take ? [f.take] : [])).forEach(x => card.appendChild(h("p", "take", x)));
    if (f.src) card.appendChild(srcLine(f.src, f.srcNote));
    at.appendChild(card);
    FIGS.push({host, f});
  }
  const renderAll = () => FIGS.forEach(({host, f}) => (f.kind === "line" ? lineChart : columnChart)(host, f.cfg));

  /* ---------- 표 카드 ---------- */
  function tableCard(id, c) {
    const at = slot(id);
    if (!at) { console.warn("자리 없음:", id); return; }
    const card = h("div", "card");
    card.appendChild(h("h3", null, c.title));
    if (c.sub) card.appendChild(h("p", "sub", c.sub));
    const sc = h("div", "scroll"), tb = h("table", c.wide ? "wide" : null), hr = h("tr"), left = c.left || [0], nw = c.nowrap || [];
    const cls = i => [left.includes(i) ? "l" : "", nw.includes(i) ? "nw" : ""].join(" ").trim() || null;
    c.head.forEach((x, i) => hr.appendChild(h("th", cls(i), x)));
    tb.appendChild(hr);
    c.rows.forEach(r => {
      const tr = h("tr");
      r.forEach((v, i) => {
        const td = h("td", cls(i));
        if (v instanceof Node) td.appendChild(v); else td.textContent = v == null ? "–" : v;
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    sc.appendChild(tb); card.appendChild(sc);
    (c.takes || (c.take ? [c.take] : [])).forEach(x => card.appendChild(h("p", "take", x)));
    if (c.src) card.appendChild(srcLine(c.src, c.srcNote));
    at.appendChild(card);
  }

  /* ---------- 비율 막대 카드: 전체를 몇 조각으로 나눈 가로 막대 하나와, 그 아래 범례를 겸한 표 ---------- */
  function shareCard(id, c) {
    const at = slot(id);
    if (!at) { console.warn("자리 없음:", id); return; }
    const card = h("figure", "card");
    card.append(h("h3", null, c.title), h("p", "sub", c.sub));
    const bar = h("div", "share");
    bar.setAttribute("role", "img"); bar.setAttribute("aria-label", c.aria);
    const tb = h("table", "key"), hr = h("tr");
    c.head.forEach(x => hr.appendChild(h("th", null, x)));
    tb.appendChild(hr);
    c.parts.forEach(p => {
      const seg = h("span");
      seg.style.flex = p.value + " 1 0"; seg.style.background = cssv(p.color);
      const show = ev => showTip(c.tipTitle, [{name: p.name, color: cssv(p.color), value: p.text + " · " + p.share}], ev.clientX, ev.clientY);
      seg.addEventListener("pointermove", show); seg.addEventListener("pointerdown", show); seg.addEventListener("pointerleave", hideTip);
      bar.appendChild(seg);
      const tr = h("tr"), td = h("td"), sw = h("i", "bar");
      sw.style.background = cssv(p.color);
      td.append(sw, document.createTextNode(p.name));
      tr.append(td, h("td", "nw", p.text), h("td", "nw", p.share));
      tb.appendChild(tr);
    });
    card.append(bar, tb);
    c.takes.forEach(x => card.appendChild(h("p", "take", x)));
    card.appendChild(srcLine(c.src));
    at.appendChild(card);
  }

  /* ---------- 데이터 꺼내기 ---------- */
  const E = T.asu_enrollment, last = E.length - 1;
  const FALL = E.map(r => r.fall), FALLL = FALL.map(fallL);
  const col = k => E.map(r => r[k]);
  const tempe = E.map(r => r.tempe_undergrad + r.tempe_grad);
  const intl = E.map(r => r.intl_undergrad + r.intl_grad);
  const ABOR = ["abor27", "abor26", "abor25", "abor24", "abor23"];
  const mi = (area, period, metric) => T.market_indicators.find(r => r.area === area && r.period === period && r.metric === metric);
  const P = T.student_housing_projects;
  const bedsBy = (owner, fall) => {
    const rows = P.filter(r => r.owner === owner && r.opening_fall === fall);
    return rows.length ? rows.reduce((a, r) => a + r.beds, 0) : null;
  };
  const AL = T.apartment_list_tempe, alNow = AL[AL.length - 1], alYear = AL[AL.length - 13];
  const Z = T.zillow_zori_tempe, zNow = Z[Z.length - 1], zYear = Z[Z.length - 13];
  const vPeak = AL.reduce((a, r) => (r.vacancy_pct > a.vacancy_pct ? r : a), AL[0]);
  /* 학생 아파트 공실률 = 100 − 계약률(pre-leasing), 매년 8월.
     2026년은 그해 9월 보고서 값, 2025년은 그 보고서의 1년 전 대비 변화폭으로 계산한 값, 2024년은 2025년 9월 보고서의 값과 변화폭으로 계산한 값 */
  const preA = mi("ASU", "2026-08", "preleasing"), preU = mi("US", "2026-08", "preleasing");
  const preA25 = mi("ASU", "2025-08", "preleasing"), preU25 = mi("US", "2025-08", "preleasing");
  const vac = v => r1(100 - v);
  const svA = [vac(preA25.value - preA25.change), vac(preA.value - preA.change), vac(preA.value)];
  const svU = [vac(preU25.value - preU25.change), vac(preU.value - preU.change), vac(preU.value)];
  const AUG = [ym("2024-08"), ym("2025-08"), ym("2026-08")], svN = svA.length - 1;

  /* ---------- 첫 화면: 추세 그래프 여섯 개 ---------- */
  const heroH = () => (innerWidth < 640 ? 150 : 180);
  const HC = {left: 40, endWidth: 50, height: heroH};
  const janOf = (rows, long) => { const a = []; rows.forEach((r, i) => { if (r.month.slice(5) === "01") a.push({i, label: long ? r.month.slice(0, 4) : "'" + r.month.slice(2, 4)}); }); return a; };

  hero("demand", {
    kind: "line",
    title: t("h.demand.title"),
    big: ppl(tempe[last]),
    delta: t("h.yoyPeople", {d: signed(tempe[last] - tempe[last - 1]), p: pct1(chg(tempe[last], tempe[last - 1]))}),
    cfg: Object.assign({x: FALL, xLong: FALLL, yMin: 50000, yMax: 60000, yStep: 5000, yFmt: kfmt, aria: t("h.demand.aria"),
      series: [{name: t("h.demand.series"), color: "--s2", values: tempe}]}, HC),
    src: ["abor27"], srcShort: {abor27: t("s.abor")}
  });

  /* 침대 수 추세: 가을 2024와 가을 2025는 Yardi Matrix 집계(2024년 1월, 2025년 8월의 완공 침대. 2024년 1월에는 공사 중인 침대가 0개였다).
     가을 2026부터는 2025년 8월 집계에 그 뒤 입주했거나 입주할 단지의 침대 수를 차례로 더한다. */
  const stock24 = mi("ASU", "2024-01", "beds_existing").value, stockBase = mi("ASU", "2025-08", "beds_existing").value;
  const SY = ["2025", "2026", "2027", "2028"], stock = [stockBase];
  SY.slice(1).forEach(y => stock.push(stock[stock.length - 1] + (bedsBy("private", y) || 0)));
  const SX = ["2024"].concat(SY), SV = [stock24].concat(stock), iNow = SX.indexOf("2026");
  hero("supply", {
    kind: "line",
    title: t("h.supply.title"),
    big: t("c.bedsN", {n: num(stock[1])}),
    delta: t("h.supply.delta", {d: signed(stock[1] - stock[0]), p: signed(stock[3] - stock[1])}),
    dashNote: t("h.supply.dash"),
    cfg: Object.assign({x: SX, xLong: SX.map((y, i) => (i > iNow ? t("c.fallPlanned", {y}) : i < iNow ? t("h.supply.x0", {y}) : fallL(y))), xEach: 40,
      yMin: 10000, yMax: 18000, yStep: 4000, yFmt: kfmt, aria: t("h.supply.aria"),
      series: [{name: t("h.supply.series"), color: "--s1", values: SV, projFrom: iNow}]}, HC),
    src: ["yardi_2024_02", "bdc_2025_09"], srcShort: {yardi_2024_02: "Yardi Matrix 2024", bdc_2025_09: "2025"}, srcNote: t("h.supply.srcNote")
  });

  hero("svac", {
    kind: "line",
    title: t("h.svac.title"),
    big: pct(svA[svN]),
    delta: t("h.svac.delta", {a: pct(svA[svN - 1]), u: pct(svU[svN])}),
    cfg: Object.assign({x: AUG, xHead: t("c.when"), yMin: 0, yMax: 15, yStep: 5, yFmt: v => v + "%", endFmt: v => pct(v), aria: t("h.svac.aria"),
      series: [
        {name: t("h.svac.asu"), color: "--s1", values: svA},
        {name: t("h.svac.us"), color: "--s2", values: svU}]}, HC),
    src: ["credaily_2026_09"], srcShort: {credaily_2026_09: t("s.yardiVia")}, srcNote: t("h.svac.srcNote")
  });

  hero("intl", {
    kind: "line",
    title: t("h.intl.title"),
    big: ppl(intl[last]),
    delta: t("h.yoyPeople", {d: signed(intl[last] - intl[last - 1]), p: pct1(chg(intl[last], intl[last - 1]))}),
    cfg: Object.assign({x: FALL, xLong: FALLL, yMin: 8000, yMax: 14000, yStep: 3000, yFmt: kfmt, aria: t("h.intl.aria"),
      series: [{name: t("h.intl.series"), color: "--s2", values: intl}]}, HC),
    src: ["abor27"], srcShort: {abor27: t("s.abor")}
  });

  hero("vacancy", {
    kind: "line",
    title: t("h.vac.title"),
    big: pct(alNow.vacancy_pct),
    delta: t("h.vac.delta", {a: pct(alYear.vacancy_pct), m: ym(AL[0].month), b: pct(AL[0].vacancy_pct)}),
    cfg: Object.assign({x: AL.map(r => r.month), xLong: AL.map(r => ym(r.month)), xTicks: janOf(AL), xHead: t("c.month"), yMin: 0, yMax: 10, yStep: 5, yFmt: v => v + "%", endFmt: v => pct(v), aria: t("h.vac.aria"),
      series: [{name: t("h.vac.series"), color: "--s1", values: AL.map(r => r.vacancy_pct)}]}, HC),
    src: ["apartmentlist"], srcShort: {apartmentlist: t("s.al")}
  });

  hero("rent", {
    kind: "line",
    title: t("h.rent.title"),
    big: usd(alNow.median_rent),
    delta: t("h.rent.delta", {a: pct1(chg(alNow.median_rent, alYear.median_rent)), z: pct1(chg(zNow.tempe_city, zYear.tempe_city))}),
    cfg: Object.assign({x: AL.map(r => r.month), xLong: AL.map(r => ym(r.month)), xTicks: janOf(AL), xHead: t("c.month"), yMin: 1200, yMax: 1800, yStep: 300, yFmt: usd, endFmt: usd, aria: t("h.rent.aria"),
      series: [
        {name: t("h.rent.zillow"), color: "--s1", values: AL.map(r => { const z = Z.find(q => q.month === r.month); return z ? z.tempe_city : null; })},
        {name: t("h.rent.al"), color: "--s2", values: AL.map(r => r.median_rent)}]}, HC, {left: 48}),
    src: ["zillow_zori", "apartmentlist"], srcShort: {zillow_zori: t("s.zillow"), apartmentlist: t("s.al")}
  });

  /* ---------- 1. 수요: 학생 수 (ABOR) ---------- */
  figure("tempe-enrollment", {
    kind: "column",
    title: t("dem.tempe.title", {d4: num(tempe[0] - tempe[last]), d1: num(tempe[last - 1] - tempe[last])}),
    sub: t("dem.tempe.sub"),
    cfg: {x: FALL, xLong: FALLL, stacked: true, totalLabel: t("c.total"), yMin: 0, yMax: 60000, yStep: 20000, yFmt: kfmt, aria: t("dem.tempe.aria"),
      series: [{name: t("dem.tempe.ug"), color: "--s1", values: col("tempe_undergrad")}, {name: t("dem.tempe.grad"), color: "--s2", values: col("tempe_grad")}]},
    take: t("dem.tempe.take", {g0: num(E[0].tempe_grad), g1: num(E[last].tempe_grad), gp: absPct(E[last].tempe_grad, E[0].tempe_grad), up: absPct(E[last].tempe_undergrad, E[0].tempe_undergrad)}),
    src: ABOR, srcNote: t("dem.tempe.srcNote")
  });
  figure("online-campus", {
    kind: "line",
    title: t("dem.online.title"),
    sub: t("dem.online.sub"),
    cfg: {x: FALL, xLong: FALLL, yMin: 60000, yMax: 90000, yStep: 10000, yFmt: kfmt, aria: t("dem.online.aria"),
      series: [{name: t("dem.online.online"), color: "--s1", values: col("online_total")}, {name: t("dem.online.campus"), color: "--s2", values: col("campus_total")}]},
    take: t("dem.online.take", {f: fallL(FALL[last]), n: num(E[last].asu_total)}),
    src: ["abor27"], srcNote: "(Exhibit ASU.FE.3, FE.5)"
  });
  figure("residency", {
    kind: "line",
    title: t("dem.res.title"),
    sub: t("dem.res.sub"),
    cfg: {x: FALL, xLong: FALLL, yMin: 20000, yMax: 50000, yStep: 10000, yFmt: kfmt, aria: t("dem.res.aria"),
      series: [{name: t("dem.res.az"), color: "--s1", values: col("campus_resident")}, {name: t("dem.res.non"), color: "--s2", values: col("campus_nonresident")}]},
    take: t("dem.res.take", {p: absPct(E[last].campus_nonresident, E[0].campus_nonresident)}),
    src: ["abor27"], srcNote: "(Exhibit ASU.FE.16, FE.17)"
  });
  figure("intl", {
    kind: "line",
    title: t("dem.intl.title"),
    sub: t("dem.intl.sub"),
    cfg: {x: FALL, xLong: FALLL, yMin: 4000, yMax: 8000, yStep: 1000, aria: t("dem.intl.aria"),
      series: [{name: t("dem.intl.grad"), color: "--s1", values: col("intl_grad")}, {name: t("dem.intl.ug"), color: "--s2", values: col("intl_undergrad")}]},
    take: t("dem.intl.take", {f0: fallL(FALL[last - 2]), a: num(E[last - 2].intl_grad), f1: fallL(FALL[last]), b: num(E[last].intl_grad), p: absPct(E[last].intl_grad, E[last - 2].intl_grad)}),
    src: ["abor27"], srcNote: "(Exhibit ASU.FE.22, FE.23)"
  });
  const FT = T.asu_first_time_residency, ft0 = FT[0], ft1 = FT[FT.length - 1];
  tableCard("first-time", {
    title: t("dem.ft.title"),
    sub: t("dem.ft.sub"),
    head: t("dem.ft.head"),
    rows: FT.map(r => [fallL(r.fall), num(r.arizona), num(r.other_us), num(r.foreign), num(r.first_time_total)]),
    take: t("dem.ft.take", {a: num(ft0.foreign), b: num(ft1.foreign), p: absPct(ft1.foreign, ft0.foreign), c: num(ft0.other_us), d: num(ft1.other_us), q: absPct(ft1.other_us, ft0.other_us), e: num(FT[1].other_us)}),
    src: ABOR, srcNote: "(Exhibit ASU.FE.18, FE.19)"
  });

  /* ---------- 2. 앞으로의 수요를 미리 보여주는 숫자 ---------- */
  const IS = T.intl_students;
  const snap = k => IS.find(r => r.period === "2026 fall snapshot" && r.metric === k).change_pct;
  const iie = k => IS.find(r => r.area === "US" && r.period === "2025/26" && r.metric === k);
  figure("iie-snapshot", {
    kind: "column",
    title: t("lead.iie.title", {a: Math.abs(snap("intl_total")), b: Math.abs(snap("intl_new"))}),
    sub: t("lead.iie.sub"),
    cfg: {x: t("lead.iie.x"), xLong: t("lead.iie.xLong"), xHead: t("lead.iie.xHead"),
      yMin: -20, yMax: 0, yStep: 5, yFmt: spct, valFmt: spct, aria: t("lead.iie.aria"),
      series: [{name: t("lead.iie.series"), color: "--s1", values: ["intl_total", "intl_new", "intl_graduate", "intl_undergraduate", "opt"].map(snap)}]},
    takes: [
      t("lead.iie.take1", {a: num(iie("intl_total").value), ap: spct(iie("intl_total").change_pct), b: num(iie("intl_new").value), bp: spct(iie("intl_new").change_pct), c: num(iie("intl_graduate").value), cp: spct(iie("intl_graduate").change_pct)}),
      t("lead.iie.take2", {p: absPct(E[last].intl_grad, E[last - 1].intl_grad), u: spct(snap("intl_graduate"))})
    ],
    src: ["iie_2026"]
  });
  const f1 = (area, period) => IS.find(r => r.metric === "f1_issued" && r.area === area && r.period === period);
  const az = IS.find(r => r.area === "Arizona" && r.metric === "intl_total"), asuOD = IS.find(r => r.area === "ASU" && r.metric === "intl_total");
  tableCard("f1-visas", {
    title: t("lead.f1.title", {p: Math.abs(f1("US", "2025-05..09").change_pct)}),
    sub: t("lead.f1.sub"),
    head: t("lead.f1.head"), left: [0, 2],
    rows: [
      [t("lead.f1.year", {y: 2023}), num(f1("US", "2023").value), t("lead.f1.peak")],
      [t("lead.f1.year", {y: 2025}), num(f1("US", "2025").value), t("lead.f1.downFrom", {y: 2024, p: Math.abs(f1("US", "2025").change_pct)})],
      [t("lead.f1.summer", {y: 2024}), num(f1("US", "2024-05..09").value), ""],
      [t("lead.f1.summer", {y: 2025}), num(f1("US", "2025-05..09").value), t("lead.f1.downYoY", {p: Math.abs(f1("US", "2025-05..09").change_pct)})],
      [t("lead.f1.india", {y: 2023}), num(f1("India", "2023").value), ""],
      [t("lead.f1.india", {y: 2025}), num(f1("India", "2025").value), t("lead.f1.down75")],
    ],
    takes: [t("lead.f1.take1"), t("lead.f1.take2", {a: num(az.value), b: num(asuOD.value)})],
    src: ["applyboard_2026_09", "opendoors_az_2026"]
  });
  const VW = T.visa_wait_times;
  tableCard("visa-wait", {
    title: t("lead.visa.title"),
    sub: t("lead.visa.sub", {d: ymd(VW[0].as_of)}),
    head: t("lead.visa.head"), left: [0, 1],
    rows: VW.map(r => [r.post, t("country." + r.country), t(r.at_most ? "c.monthsMax" : "c.months", {n: r.wait_months})]),
    take: t("lead.visa.take"),
    src: ["visa_wait_2026_11"], srcNote: t("lead.visa.srcNote")
  });
  const WG = T.wiche_hs_graduates.filter(r => Number(r.class_of) >= 2022), wBase = WG.find(r => r.class_of === "2025");
  const wIdx = k => WG.map(r => Math.round(r[k] / wBase[k] * 1000) / 10);
  const w34 = WG.find(r => r.class_of === "2034"), w41 = WG[WG.length - 1];
  figure("wiche", {
    kind: "line",
    title: t("lead.wiche.title"),
    sub: t("lead.wiche.sub"),
    cfg: {x: WG.map(r => r.class_of), xLong: WG.map(r => t("lead.wiche.xLong", {y: r.class_of})), xHead: t("lead.wiche.xHead"), xEach: 44,
      yMin: 70, yMax: 110, yStep: 10, endFmt: v => v.toFixed(1), endWidth: 40, aria: t("lead.wiche.aria"),
      series: [{name: t("lead.wiche.az"), color: "--s1", values: wIdx("arizona")}, {name: t("lead.wiche.ca"), color: "--s2", values: wIdx("california")}, {name: t("lead.wiche.us"), color: "--s3", values: wIdx("us")}]},
    take: t("lead.wiche.take", {a: pct1(chg(w34.arizona, wBase.arizona)), c: pct1(chg(w34.california, wBase.california)), y: w41.class_of, u: pct1(chg(w41.us, wBase.us)), an: num(wBase.arizona), cn: num(wBase.california)}),
    src: ["wiche_2024"]
  });

  /* ---------- 3. 공급: 새 침대 ---------- */
  const SF = SY;   // 가을 2025 ~ 2028. 가을 2025의 민간 침대는 Yardi 집계 두 시점(2024년 1월, 2025년 8월)의 차이
  const privBeds = SF.map(f => (f === "2025" ? stockBase - stock24 : bedsBy("private", f)));
  const asuBeds = SF.map(f => bedsBy("asu", f) || 0);
  const stuChg = SF.map(f => { const i = FALL.indexOf(f); return i > 0 ? tempe[i] - tempe[i - 1] : null; });
  const i26 = SF.indexOf("2026"), unconf = P.filter(r => r.status === "unconfirmed" && r.opening_fall === "2026");
  figure("supply-demand", {
    kind: "column",
    title: t("sup.sd.title", {b: num(privBeds[i26]), s: num(Math.abs(stuChg[i26]))}),
    sub: t("sup.sd.sub"),
    cfg: {x: SF, xLong: SF.map(fallL), yMin: -5000, yMax: 3000, yStep: 1000, yFmt: signed, valFmt: signed, left: 52, height: 330, aria: t("sup.sd.aria"),
      series: [
        {name: t("sup.sd.priv"), color: "--s1", values: privBeds},
        {name: t("sup.sd.asu"), color: "--s2", values: asuBeds},
        {name: t("sup.sd.stu"), color: "--s3", values: stuChg, nullLabel: t("sup.sd.pending")}]},
    takes: [t("sup.sd.take1")].concat(unconf.length === 1 ? [t("sup.sd.take2", {b: num(privBeds[i26]), m: num(unconf[0].beds)})] : [],
      [t("sup.sd.take3", {a: num(stock24), b: num(stockBase), d: num(stockBase - stock24)})]),
    src: ["abor27", "abor26", "abor25", "yardi_2024_02", "bdc_2025_09"], srcNote: t("sup.sd.srcNote")
  });
  tableCard("projects", {
    title: t("sup.proj.title"),
    sub: t("sup.proj.sub"),
    head: t("sup.proj.head"), left: [0, 1, 3, 4, 5, 6], nowrap: [1, 2, 3, 4, 6], wide: true,
    rows: P.map(r => [r.name, r.owner === "asu" ? "ASU" : t("sup.proj.private"), signed(r.beds).replace("+", ""), r.opening_fall ? fallL(r.opening_fall) : t("c.tbd"), t("status." + r.status), r[NOTE], srcLinks(r.source)])
  });

  /* ---------- 4. 시장 결과: 학생 아파트 공실률과 렌트 ---------- */
  const jA = mi("ASU", "2026-07", "preleasing"), jU = mi("US", "2026-07", "preleasing"), a25 = mi("ASU", "2025-08", "preleasing"), occ = mi("US", "2026-09", "occupancy");
  figure("svac", {
    kind: "line",
    title: t("mkt.svac.title", {a: pct(svA[svN - 1]), b: pct(svA[svN])}),
    sub: t("mkt.svac.sub"),
    cfg: {x: AUG, xHead: t("c.when"), yMin: 0, yMax: 15, yStep: 5, yFmt: v => v + "%", endFmt: v => pct(v), endWidth: 48, height: 260, aria: t("mkt.svac.aria"),
      series: [
        {name: t("h.svac.asu"), color: "--s1", values: svA},
        {name: t("mkt.svac.us"), color: "--s2", values: svU}]},
    takes: [
      t("mkt.svac.take0", {v24: pct(svA[svN - 2]), r: Math.round(Math.abs(mi("ASU", "2025-06", "rent_yoy").value)), v25: pct(svA[svN - 1]),
        drop: num(tempe[last - 1] - tempe[last]), added: num(round100(stock[1] - stock[0])), v26: pct(svA[svN])}),
      t("mkt.svac.take1", {a: pct(vac(jA.value)), d: Math.abs(jA.change), u: pct(vac(jU.value))}),
      t("mkt.svac.take2", {p: pct(a25.value), v: pct(vac(a25.value)), c: pct(svA[svN - 1])}),
      t("mkt.svac.take3", {o: pct(occ.value), v: pct(vac(occ.value))})
    ],
    src: ["credaily_2026_09", "yardi_2026_08", "bdc_2025_09", "yardi_2026_12"]
  });
  const rent24 = mi("ASU", "2024-01", "rent_per_bed"), rent25 = mi("ASU", "2025-08", "rent_per_bed"), rentJun = mi("ASU", "2025-06", "rent_yoy");
  const lo = mi("ASU", "2026-27 leasing season", "rent_yoy_range_high"), hi = mi("ASU", "2026-27 leasing season", "rent_yoy_range_low");
  tableCard("asu-rent", {
    title: t("mkt.rent.title"),
    sub: t("mkt.rent.sub"),
    head: t("mkt.rent.head"), left: [0, 1, 2],
    rows: [
      [ym("2024-01"), t("mkt.rent.avg"), t("mkt.rent.avgVal", {r: usd(rent24.value), p: pct1(rent24.change)})],
      [ym("2025-06"), t("mkt.rent.yoy"), pct1(rentJun.value)],
      [ym("2025-08"), t("mkt.rent.avg"), t("mkt.rent.avgVal", {r: usd(rent25.value), p: pct1(rent25.change)})],
      [t("mkt.rent.season"), t("mkt.rent.yoy"), t("mkt.rent.seasonVal", {a: Math.abs(lo.value), b: Math.abs(hi.value).toFixed(1)})],
    ],
    take: t("mkt.rent.take"),
    src: ["yardi_2024_02", "mfe_2025_08", "bdc_2025_09", "bdc_2026_11"]
  });

  /* ---------- 4-2. 매매와 대출 ---------- */
  const musd = n => (n == null ? t("c.undisclosed") : "$" + (n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 1) + "M");
  const size = r => [r.beds ? t("deal.beds", {n: num(r.beds)}) : "", r.units ? t("deal.units", {n: num(r.units)}) : ""].filter(Boolean).join(" · ") || "–";
  const TX = (T.transactions || []).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  const cLoans = TX.filter(r => r.type === "construction loan" && r.beds), parkPlace = TX.find(r => r.property === "Park Place Tempe"), revelry = TX.find(r => r.property === "Revelry");
  if (TX.length) tableCard("deals", {
    title: t("deal.title"),
    sub: t("deal.sub"),
    head: t("deal.head"), left: [0, 1, 2, 4, 5, 6], nowrap: [0, 2, 3, 4, 6], wide: true,
    rows: TX.map(r => [ym(r.date), r.property, t("type." + r.type), musd(r.amount_usd), size(r), r[NOTE], srcLinks(r.source)]),
    takes: [t("deal.take1", {n: cLoans.length, beds: num(cLoans.reduce((a, r) => a + r.beds, 0))}), t("deal.take2", {pp: bigUsd(parkPlace.amount_usd)})]
  });

  /* ---------- 5. Tempe 시 전체 아파트 ---------- */
  /* 학생이 사는 곳 어림: 기숙사 입주 학생 수(ASU 발표), 학생 전용 아파트 침대 수 × 계약률(Yardi), 나머지 */
  const i25 = FALL.indexOf("2025"), total25 = tempe[i25];
  const dorm = mi("ASU Tempe campus", "2025-fall", "on_campus_residents").value;
  const stuApt = round100(stockBase * mi("ASU", "2025-08", "preleasing").value / 100), elseN = total25 - dorm - stuApt;
  const shDorm = Math.round(dorm / total25 * 100), shStu = Math.round(stuApt / total25 * 100);
  const about = n => t("conv.where.val", {n: num(round100(n))});
  shareCard("where", {
    title: t("conv.where.title"),
    sub: t("conv.where.sub", {n: num(total25)}),
    aria: t("conv.where.aria"), tipTitle: fallL("2025"), head: t("conv.where.head"),
    parts: [
      {name: t("conv.where.dorm"), color: "--s2", value: dorm, text: about(dorm), share: shDorm + "%"},
      {name: t("conv.where.stu"), color: "--s1", value: stuApt, text: about(stuApt), share: shStu + "%"},
      {name: t("conv.where.else"), color: "--s3", value: elseN, text: about(elseN), share: (100 - shDorm - shStu) + "%"}],
    takes: [t("conv.where.take1", {dorm: num(dorm), beds: num(stockBase), pl: pct(mi("ASU", "2025-08", "preleasing").value)}), t("conv.where.take2")],
    src: ["abor26", "asu_movein_2025", "bdc_2025_09"]
  });
  const PL = T.tempe_apartment_pipeline, plSum = (st, stu) => PL.filter(r => r.status === st && !!r.student_project === stu).reduce((a, r) => a + r.units, 0);
  tableCard("pipeline", {
    title: t("conv.pipe.title", {uc: num(plSum("under construction", false)), lu: num(plSum("lease-up", false))}),
    sub: t("conv.pipe.sub"),
    head: t("conv.pipe.head"), left: [0, 2, 3, 4], nowrap: [1, 2, 3],
    rows: PL.map(r => [r.name, num(r.units), t("status." + r.status), r.completion ? ym(r.completion) : "–", r.student_project ? (r.student_project === r.name ? t("conv.pipe.studentSame") : t("conv.pipe.student", {name: r.student_project})) : ""]),
    take: t("conv.pipe.take", {stuNames: PL.filter(r => r.student_project).map(r => r.student_project + " " + t("deal.units", {n: num(r.units)})).join(t("c.listSep")),
      rev: num(PL.find(r => r.name === "Revelry").units), loan: bigUsd(revelry.amount_usd)}),
    src: ["mmg_2026q3", "co_revelry"]
  });
  const zPeak = Z.reduce((a, r) => (r.tempe_city > a.tempe_city ? r : a), Z[0]), z3 = Z[Z.length - 37];
  figure("zori", {
    kind: "line",
    title: t("conv.zori.title", {m: ym(zPeak.month), p: absPct(zNow.tempe_city, zPeak.tempe_city, 1)}),
    sub: t("conv.zori.sub"),
    cfg: {x: Z.map(r => r.month), xLong: Z.map(r => ym(r.month)), xTicks: janOf(Z, true), xHead: t("c.month"), yMin: 1500, yMax: 1750, yStep: 50, yFmt: usd, endFmt: usd, left: 52, endWidth: 50, aria: t("conv.zori.aria"),
      series: [{name: t("conv.zori.city"), color: "--s1", values: Z.map(r => r.tempe_city)}, {name: t("conv.zori.zip"), color: "--s2", values: Z.map(r => r.zip_85281)}]},
    take: t("conv.zori.take", {m: ym(zNow.month), a: usd(zNow.tempe_city), b: usd(zYear.tempe_city), p1: pct1(chg(zNow.tempe_city, zYear.tempe_city)), c: usd(z3.tempe_city), p3: pct1(chg(zNow.tempe_city, z3.tempe_city))}),
    src: ["zillow_zori"]
  });
  figure("vacancy", {
    kind: "line",
    title: vPeak === alNow ? t("conv.vac.titleNow", {a: pct(alNow.vacancy_pct)}) : t("conv.vac.titlePeak", {m: ym(vPeak.month), p: pct(vPeak.vacancy_pct), a: pct(alNow.vacancy_pct)}),
    sub: t("conv.vac.sub"),
    cfg: {x: AL.map(r => r.month), xLong: AL.map(r => ym(r.month)), xTicks: janOf(AL, true), xHead: t("c.month"), yMin: 0, yMax: 10, yStep: 2, yFmt: v => v + "%", endFmt: v => pct(v), endWidth: 40, left: 40, height: 260, aria: t("conv.vac.aria"),
      series: [{name: t("conv.vac.series"), color: "--s1", values: AL.map(r => r.vacancy_pct)}]},
    take: t("conv.vac.take", {m: ym(AL[0].month), a: pct(AL[0].vacancy_pct)}),
    src: ["apartmentlist"]
  });
  const nov = AL.filter(r => r.month.slice(5) === alNow.month.slice(5));
  let streak = 0;
  for (let i = nov.length - 1; i > 0 && nov[i].median_rent < nov[i - 1].median_rent; i--) streak++;
  tableCard("al-table", {
    title: streak >= 2 ? t("conv.al.title", {n: streak}) : t("conv.al.titleFlat"),
    sub: t("conv.al.sub", {m: t("c.monthOf", {m: mon(Number(alNow.month.slice(5)))})}),
    head: t("conv.al.head"),
    rows: nov.map(r => [ym(r.month), usd(r.median_rent), pct(r.vacancy_pct), t("c.days", {n: r.days_on_market}), r.concession_pct == null ? "–" : pct(r.concession_pct)]),
    take: t("conv.al.take", {z: pct1(chg(zNow.tempe_city, zYear.tempe_city)), a: pct1(chg(alNow.median_rent, alYear.median_rent))}),
    src: ["apartmentlist", "zillow_zori"]
  });

  /* ---------- index.html 의 글자 채우기: data-i18n="키" (한 덩어리), data-i18n-list="키" (목록) ----------
     문장 속 {변수}는 아래 V 에서 채운다. 사전의 문장은 이 저장소에서 쓴 것이라 <b> 같은 태그를 그대로 넣는다. */
  const ucRows = P.filter(r => r.owner === "private" && r.status === "under construction"), ucPriv = ucRows.reduce((a, r) => a + r.beds, 0);
  const leo = P.find(r => r.name === "The Leo").beds;
  const V = {
    date: ymd(window.THD.built),
    tempeDrop: num(tempe[last - 1] - tempe[last]), tempeDropPct: absPct(tempe[last], tempe[last - 1], 1),
    nonresDrop: num(E[last - 1].campus_nonresident - E[last].campus_nonresident),
    bedsAdded: num(round100(stock[1] - stock[0])), bedsPipe: num(round100(stock[3] - stock[1])),
    svac24: pct(svA[svN - 2]), svac0: pct(svA[svN - 1]), svac1: pct(svA[svN]), svacUS: pct(svU[svN]),
    vPeakM: ym(vPeak.month), vPeakV: pct(vPeak.vacancy_pct), vNowM: ym(alNow.month), vNowV: pct(alNow.vacancy_pct),
    yuc: num(mi("ASU", "2026-08", "beds_under_construction").value), ucPriv: num(ucPriv), ucNames: ucRows.map(r => r.name).join(t("c.listSep")), leo: num(leo), ucSum: num(ucPriv + leo),
    delivered: num(mi("ASU", "2021-2025", "beds_delivered_since_2021").value), b21: num(bedsBy("private", "2021")), stock0: num(stockBase), stock24: num(stock24), dorm: num(dorm),
    intlAbor: num(intl[last]), intlOD: num(asuOD.value)
  };
  document.title = t("page.title");
  const md = document.querySelector('meta[name="description"]');
  if (md) md.content = t("page.desc");
  document.querySelectorAll("[data-i18n]").forEach(el => { el.innerHTML = t(el.dataset.i18n, V); });
  document.querySelectorAll("[data-i18n-list]").forEach(el => { el.innerHTML = t(el.dataset.i18nList, V).map(x => "<li>" + x + "</li>").join(""); });
  document.querySelectorAll("[data-i18n-aria]").forEach(el => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
  if (!TX.length) document.querySelectorAll("#deals, nav.toc a[href='#deals']").forEach(el => el.remove());

  /* 언어 바꾸기: ?lang=ko|en|zh 로 다시 연다. 보고 있던 위치(#...)는 유지한다 */
  document.querySelectorAll(".langs a").forEach(a => {
    if (a.dataset.lang === LANG) a.setAttribute("aria-current", "true");
    a.addEventListener("click", () => { a.href = "?lang=" + a.dataset.lang + location.hash; });
  });

  /* ---------- index.html 에 적힌 카드의 출처 줄 채우기: <p class="src" data-src="id1 id2"> ---------- */
  document.querySelectorAll("p[data-src]").forEach(p => {
    p.replaceWith(srcLine(p.dataset.src.split(/\s+/).filter(Boolean)));
  });

  /* ---------- 출처 목록 ---------- */
  const sl = document.getElementById("srclist");
  T.sources.forEach(s => {
    const li = h("li");
    li.append(link(s[LAB], s.url), document.createTextNode(" — " + s.publisher + ", " + s.title + (s.published ? " (" + s.published + ")" : "")));
    sl.appendChild(li);
  });

  /* ---------- 그리기, 창 폭이 바뀌면 다시 그리기 ---------- */
  renderAll();
  let lastW = innerWidth, rz;
  addEventListener("resize", () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rz); rz = setTimeout(renderAll, 120); });
  window.THD_OK = true;   // 끝까지 그렸다는 표시. index.html 맨 아래 스크립트가 확인한다
})();
