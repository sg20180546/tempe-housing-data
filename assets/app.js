/* 페이지 조립. assets/data.js (window.THD) 의 표를 읽어 index.html 의 [data-fig] 자리에 그림과 표를 넣는다.
   숫자는 모두 data/*.csv 에서 온다. 본문 설명 문장은 index.html 과 이 파일에 직접 적혀 있다. */
(function () {
  "use strict";
  const {lineChart, columnChart, h, num, kfmt, signed, pct1, cssv} = window.Charts;
  const T = window.THD.tables;

  /* ---------- 작은 도구 ---------- */
  const SRC = {};
  T.sources.forEach(s => { SRC[s.id] = s; });
  const usd = n => "$" + num(n);
  const pct = (n, d) => n.toFixed(d == null ? 1 : d) + "%";
  const spct = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n) + "%";
  const chg = (now, before) => (now - before) / before * 100;
  const ym = m => m.slice(0, 4) + "년 " + Number(m.slice(5, 7)) + "월";
  const slot = id => document.querySelector(`[data-fig="${id}"]`);
  const link = (text, url) => { const a = h("a", null, text); a.href = url; a.rel = "noopener"; return a; };

  function srcLine(ids, note) {
    const p = h("p", "src", "출처: ");
    ids.forEach((id, i) => {
      if (!SRC[id]) { console.warn("출처 id 없음:", id); return; }
      if (i) p.appendChild(document.createTextNode(" · "));
      p.appendChild(link(SRC[id].label_ko, SRC[id].url));
    });
    if (note) p.appendChild(document.createTextNode(" " + note));
    return p;
  }

  /* ---------- 그림 카드: 제목, 범례, 차트, 표로 보기, 한 줄 해석, 출처 ---------- */
  const FIGS = [];
  function figure(id, f) {
    const at = slot(id);
    if (!at) { console.warn("자리 없음:", id); return; }
    const card = h("figure", "card");
    card.append(h("h3", null, f.title), h("p", "sub", f.sub));
    if (f.cfg.series.length > 1) {
      const lg = h("div", "legend");
      f.cfg.series.forEach(s => {
        const sp = h("span"), sw = h("i", f.kind === "line" ? "line" : "bar");
        sw.style.background = cssv(s.color);
        sp.append(sw, document.createTextNode(s.name));
        lg.appendChild(sp);
      });
      card.appendChild(lg);
    }
    const host = h("div", "chart");
    card.appendChild(host);
    const det = h("details", "tv");
    det.appendChild(h("summary", null, "표로 보기"));
    const sc = h("div", "scroll"), tb = h("table"), hr = h("tr");
    hr.appendChild(h("th", null, f.cfg.xHead || "가을 학기"));
    f.cfg.series.forEach(s => hr.appendChild(h("th", null, s.name)));
    if (f.cfg.stacked) hr.appendChild(h("th", null, "합계"));
    tb.appendChild(hr);
    const tf = f.cfg.tableFmt || f.cfg.valFmt || f.cfg.endFmt || num;
    (f.cfg.xLong || f.cfg.x).forEach((lab, i) => {
      const tr = h("tr");
      tr.appendChild(h("td", null, lab));
      f.cfg.series.forEach(s => tr.appendChild(h("td", null, s.values[i] == null ? (s.nullLabel || f.cfg.nullLabel || "–") : tf(s.values[i]))));
      if (f.cfg.stacked) tr.appendChild(h("td", null, tf(f.cfg.series.reduce((a, s) => a + (s.values[i] || 0), 0))));
      tb.appendChild(tr);
    });
    sc.appendChild(tb); det.appendChild(sc); card.appendChild(det);
    (f.takes || (f.take ? [f.take] : [])).forEach(t => card.appendChild(h("p", "take", t)));
    if (f.src) card.appendChild(srcLine(f.src, f.srcNote));
    at.appendChild(card);
    FIGS.push({host, f});
  }
  const renderAll = () => FIGS.forEach(({host, f}) => (f.kind === "line" ? lineChart : columnChart)(host, f.cfg));

  /* ---------- 표 카드 ---------- */
  function tableCard(id, t) {
    const at = slot(id);
    if (!at) { console.warn("자리 없음:", id); return; }
    const card = h("div", "card");
    card.appendChild(h("h3", null, t.title));
    if (t.sub) card.appendChild(h("p", "sub", t.sub));
    const sc = h("div", "scroll"), tb = h("table", t.wide ? "wide" : null), hr = h("tr"), left = t.left || [0], nw = t.nowrap || [];
    const cls = i => [left.includes(i) ? "l" : "", nw.includes(i) ? "nw" : ""].join(" ").trim() || null;
    t.head.forEach((x, i) => hr.appendChild(h("th", cls(i), x)));
    tb.appendChild(hr);
    t.rows.forEach(r => {
      const tr = h("tr");
      r.forEach((c, i) => {
        const td = h("td", cls(i));
        if (c instanceof Node) td.appendChild(c); else td.textContent = c == null ? "–" : c;
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    sc.appendChild(tb); card.appendChild(sc);
    (t.takes || (t.take ? [t.take] : [])).forEach(x => card.appendChild(h("p", "take", x)));
    if (t.src) card.appendChild(srcLine(t.src, t.srcNote));
    at.appendChild(card);
  }

  /* ---------- 데이터 꺼내기 ---------- */
  const E = T.asu_enrollment, last = E.length - 1;
  const FALL = E.map(r => r.fall), FALLL = FALL.map(y => "가을 " + y);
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
  const preA = mi("ASU", "2026-08", "preleasing"), preU = mi("US", "2026-08", "preleasing");

  /* ---------- 요약 타일 ---------- */
  const tiles = [
    {k: "Tempe 캠퍼스 등록 학생 (가을 " + FALL[last] + ")", v: num(tempe[last]) + "명",
      d: "1년 전보다 " + pct1(chg(tempe[last], tempe[last - 1])) + " (" + signed(tempe[last] - tempe[last - 1]) + "명)"},
    {k: "ASU 유학생 (가을 " + FALL[last] + ", ABOR 기준)", v: num(intl[last]) + "명",
      d: "1년 전보다 " + pct1(chg(intl[last], intl[last - 1]))},
    {k: "새 민간 학생 아파트 침대 (가을 2026)", v: signed(bedsBy("private", "2026")) + "개",
      d: "3개 단지. 그중 1곳(485개)은 개장을 확인하지 못함"},
    {k: "ASU 주변 선임대율 (2026년 8월)", v: pct(preA.value),
      d: "1년 전보다 " + (preA.change < 0 ? "−" : "+") + Math.abs(preA.change) + "%p · 전국 평균 " + pct(preU.value)},
    {k: "Tempe 아파트 공실률 (" + ym(alNow.month) + ")", v: pct(alNow.vacancy_pct),
      d: "1년 전 " + pct(alYear.vacancy_pct) + " (Apartment List)"},
    {k: "Tempe 중위 렌트 (" + ym(alNow.month) + ")", v: usd(alNow.median_rent),
      d: "1년 전보다 " + pct1(chg(alNow.median_rent, alYear.median_rent)) + " (Apartment List). Zillow 지수는 " + usd(zNow.tempe_city) + ", " + pct1(chg(zNow.tempe_city, zYear.tempe_city))},
  ];
  const tilesHost = document.getElementById("tiles");
  tiles.forEach(t => { const d = h("div", "tile"); d.append(h("div", "k", t.k), h("div", "v", t.v), h("div", "d", t.d)); tilesHost.appendChild(d); });

  /* ---------- 1. 수요: 학생 수 (ABOR) ---------- */
  figure("tempe-enrollment", {
    kind: "column",
    title: "Tempe 캠퍼스 학생은 4년 동안 " + num(tempe[0] - tempe[last]) + "명 줄었고, 그중 " + num(tempe[last - 1] - tempe[last]) + "명이 최근 1년에 줄었습니다",
    sub: "Tempe 캠퍼스 등록 인원, 가을 학기 21일차 기준 (명)",
    cfg: {x: FALL, xLong: FALLL, stacked: true, yMin: 0, yMax: 60000, yStep: 20000, yFmt: kfmt, aria: "Tempe 캠퍼스 등록 인원 추이",
      series: [{name: "학부", color: "--s1", values: col("tempe_undergrad")}, {name: "대학원", color: "--s2", values: col("tempe_grad")}]},
    take: "대학원생은 " + num(E[0].tempe_grad) + "명에서 " + num(E[last].tempe_grad) + "명으로 " + Math.abs(chg(E[last].tempe_grad, E[0].tempe_grad)).toFixed(0) + "% 줄었습니다. 학부생은 " + Math.abs(chg(E[last].tempe_undergrad, E[0].tempe_undergrad)).toFixed(0) + "% 줄었습니다.",
    src: ABOR, srcNote: "(각 보고서의 Geographic Site 표)"
  });
  figure("online-campus", {
    kind: "line",
    title: "ASU 전체 학생 수가 늘어난 것은 온라인 과정 때문입니다",
    sub: "ASU 전체 등록 인원을 온라인과 캠퍼스로 나눈 것, 학부 + 대학원 (명)",
    cfg: {x: FALL, xLong: FALLL, yMin: 60000, yMax: 90000, yStep: 10000, yFmt: kfmt, aria: "온라인과 캠퍼스 학생 수 추이",
      series: [{name: "온라인", color: "--s1", values: col("online_total")}, {name: "캠퍼스 (전 캠퍼스 합계)", color: "--s2", values: col("campus_total")}]},
    take: "가을 2025부터 온라인 학생이 캠퍼스 학생보다 많습니다. 온라인 학생은 Tempe에 집을 구하지 않습니다. ASU 전체 학생 수(가을 " + FALL[last] + ", " + num(E[last].asu_total) + "명)만 보면 주거 수요를 잘못 읽게 됩니다.",
    src: ["abor27"], srcNote: "(Exhibit ASU.FE.3, FE.5)"
  });
  figure("residency", {
    kind: "line",
    title: "줄어든 것은 애리조나 밖에서 온 학생입니다",
    sub: "캠퍼스 학생을 등록금 기준 거주 구분으로 나눈 것, 학부 + 대학원 (명)",
    cfg: {x: FALL, xLong: FALLL, yMin: 20000, yMax: 50000, yStep: 10000, yFmt: kfmt, aria: "캠퍼스 학생의 거주 구분별 추이",
      series: [{name: "애리조나 거주", color: "--s1", values: col("campus_resident")}, {name: "비거주 (타주 + 유학생)", color: "--s2", values: col("campus_nonresident")}]},
    take: "비거주 학생은 4년 동안 " + Math.abs(chg(E[last].campus_nonresident, E[0].campus_nonresident)).toFixed(0) + "% 줄었습니다. 집에서 통학할 수 없어서 학교 근처에 방을 구하는 사람이 주로 이 학생들입니다.",
    src: ["abor27"], srcNote: "(Exhibit ASU.FE.16, FE.17)"
  });
  figure("intl", {
    kind: "line",
    title: "유학생은 대학원에서 먼저, 더 크게 줄었습니다",
    sub: "ASU 유학생(ABOR의 Non-Resident Alien), 온라인 포함 (명)",
    cfg: {x: FALL, xLong: FALLL, yMin: 4000, yMax: 8000, yStep: 1000, aria: "학부와 대학원 유학생 수 추이",
      series: [{name: "대학원 유학생", color: "--s1", values: col("intl_grad")}, {name: "학부 유학생", color: "--s2", values: col("intl_undergrad")}]},
    take: "대학원 유학생은 가을 2024의 " + num(E[last - 2].intl_grad) + "명에서 가을 2026에 " + num(E[last].intl_grad) + "명으로 2년 만에 " + Math.abs(chg(E[last].intl_grad, E[last - 2].intl_grad)).toFixed(0) + "% 줄었습니다.",
    src: ["abor27"], srcNote: "(Exhibit ASU.FE.22, FE.23)"
  });
  const FT = T.asu_first_time_residency, ft0 = FT[0], ft1 = FT[FT.length - 1];
  tableCard("first-time", {
    title: "신입 학부생 중 타주 학생 수는 그대로이고, 외국에서 온 신입생이 줄었습니다",
    sub: "ASU 신입 학부생(first-time undergraduate)의 출신 지역 (명)",
    head: ["가을 학기", "애리조나", "미국 다른 주", "외국", "신입 학부생 전체"],
    rows: FT.map(r => ["가을 " + r.fall, num(r.arizona), num(r.other_us), num(r.foreign), num(r.first_time_total)]),
    take: "외국에서 온 신입 학부생은 " + num(ft0.foreign) + "명에서 " + num(ft1.foreign) + "명으로 " + Math.abs(chg(ft1.foreign, ft0.foreign)).toFixed(0) + "% 줄었습니다. 미국 다른 주에서 온 신입생은 " + num(ft0.other_us) + "명에서 " + num(ft1.other_us) + "명으로 거의 같습니다. 온라인 과정 신입생이 포함된 숫자이고, 출신 주가 확인되지 않은 학생은 빠져 있어서 세 칸을 더해도 전체와 맞지 않습니다.",
    src: ["abor27", "abor26", "abor25"], srcNote: "(Exhibit ASU.FE.18)"
  });

  /* ---------- 2. 앞으로의 수요를 미리 보여주는 숫자 ---------- */
  const IS = T.intl_students;
  const snap = k => IS.find(r => r.period === "2026 fall snapshot" && r.metric === k).change_pct;
  const iie = k => IS.find(r => r.area === "US" && r.period === "2025/26" && r.metric === k);
  figure("iie-snapshot", {
    kind: "column",
    title: "가을 2026 미국 전체 유학생은 " + Math.abs(snap("intl_total")) + "% 줄었고, 신규 유학생은 " + Math.abs(snap("intl_new")) + "% 줄었습니다",
    sub: "IIE 가을 2026 속보 조사, 1년 전 대비 변화율 (800개 이상 대학 응답)",
    cfg: {x: ["전체", "신규", "대학원", "학부", "OPT"], xLong: ["유학생 전체", "신규 유학생", "대학원 유학생", "학부 유학생", "OPT (졸업 후 취업 연수)"], xHead: "구분",
      yMin: -20, yMax: 0, yStep: 5, yFmt: spct, valFmt: spct, aria: "가을 2026 미국 유학생 수 변화율",
      series: [{name: "1년 전 대비 변화율", color: "--s1", values: ["intl_total", "intl_new", "intl_graduate", "intl_undergraduate", "opt"].map(snap)}]},
    takes: [
      "확정 통계인 2025/26학년도에는 미국 전체 유학생이 " + num(iie("intl_total").value) + "명(" + spct(iie("intl_total").change_pct) + "), 신규 유학생이 " + num(iie("intl_new").value) + "명(" + spct(iie("intl_new").change_pct) + "), 대학원 유학생이 " + num(iie("intl_graduate").value) + "명(" + spct(iie("intl_graduate").change_pct) + ")이었습니다.",
      "ASU 대학원 유학생은 가을 2026에 " + Math.abs(chg(E[last].intl_grad, E[last - 1].intl_grad)).toFixed(0) + "% 줄어, 전국 대학원 유학생(" + spct(snap("intl_graduate")) + ")보다 감소 폭이 큽니다. 집계 기준이 달라 대략적인 비교입니다."
    ],
    src: ["iie_2026"]
  });
  const f1 = (area, period) => IS.find(r => r.metric === "f1_issued" && r.area === area && r.period === period);
  const az = IS.find(r => r.area === "Arizona" && r.metric === "intl_total"), asuOD = IS.find(r => r.area === "ASU" && r.metric === "intl_total");
  tableCard("f1-visas", {
    title: "F-1 학생 비자 발급은 2025년 여름에 " + Math.abs(f1("US", "2025-05..09").change_pct) + "% 줄었습니다",
    sub: "미국 국무부 월별 비자 발급 통계를 ApplyBoard가 분석한 값 (건, 대략적인 수치)",
    head: ["기간", "F-1 발급", "비고"], left: [0, 2],
    rows: [
      ["2023년 연간", num(f1("US", "2023").value), "최근 최고치"],
      ["2025년 연간", num(f1("US", "2025").value), "2024년보다 33% 감소"],
      ["2024년 5~9월", num(f1("US", "2024-05..09").value), ""],
      ["2025년 5~9월", num(f1("US", "2025-05..09").value), "1년 전보다 36% 감소"],
      ["인도 국적, 2023년 연간", num(f1("India", "2023").value), ""],
      ["인도 국적, 2025년 연간", num(f1("India", "2025").value), "2023년보다 75% 넘게 감소"],
    ],
    takes: [
      "학생 비자는 입학 직전인 5~9월에 가장 많이 발급됩니다. 이 기간의 발급이 줄면 그해 가을 신규 유학생이 줄어듭니다. 이 분석에는 2026년 수치가 없습니다.",
      "애리조나 주 유학생은 " + num(az.value) + "명이고 그중 " + num(asuOD.value) + "명이 ASU 소속입니다(2025/26학년도, 졸업 후 OPT 포함). 애리조나 유학생의 50%가 인도, 13%가 중국 출신이어서 인도 쪽 발급 감소의 영향을 크게 받습니다."
    ],
    src: ["applyboard_2026_09", "opendoors_az_2026"]
  });
  const VW = T.visa_wait_times, KO = {India: "인도", China: "중국", "South Korea": "한국"};
  tableCard("visa-wait", {
    title: "학생 비자 인터뷰 대기 기간",
    sub: "미국 대사관·영사관별 F·M·J 비자 인터뷰 예약 대기, " + VW[0].as_of + " 기준",
    head: ["공관", "국가", "대기 기간"], left: [0, 1],
    rows: VW.map(r => [r.post, KO[r.country] || r.country, r.note_ko || (r.wait_months + "개월")]),
    take: "대기가 길면 합격하고도 학기 시작 전에 비자를 받지 못하는 학생이 생깁니다. 대기 기간은 매주 바뀝니다.",
    src: ["visa_wait_2026_11"], srcNote: "(원자료: 미국 국무부 Global Visa Wait Times)"
  });
  const WG = T.wiche_hs_graduates.filter(r => Number(r.class_of) >= 2023), wBase = WG.find(r => r.class_of === "2025");
  const wIdx = k => WG.map(r => Math.round(r[k] / wBase[k] * 1000) / 10);
  const w34 = WG.find(r => r.class_of === "2034"), w41 = WG[WG.length - 1];
  figure("wiche", {
    kind: "line",
    title: "미국 고등학교 졸업생 수는 2025년이 정점이고, 캘리포니아는 계속 줄어듭니다",
    sub: "고등학교 졸업생 수 전망(공립 + 사립), 2025년 졸업생 = 100으로 맞춘 지수. 2024년부터는 전망치",
    cfg: {x: WG.map(r => r.class_of), xLong: WG.map(r => r.class_of + "년 졸업"), xHead: "졸업 연도", xEach: 44,
      yMin: 70, yMax: 110, yStep: 10, endFmt: v => v.toFixed(1), endWidth: 40, aria: "고등학교 졸업생 수 전망 지수",
      series: [{name: "애리조나", color: "--s1", values: wIdx("arizona")}, {name: "캘리포니아", color: "--s2", values: wIdx("california")}, {name: "미국 전체", color: "--s3", values: wIdx("us")}]},
    take: "2025년 대비 2034년 졸업생 수는 애리조나 " + pct1(chg(w34.arizona, wBase.arizona)) + ", 캘리포니아 " + pct1(chg(w34.california, wBase.california)) + "로 전망됩니다. " + w41.class_of + "년에는 미국 전체가 " + pct1(chg(w41.us, wBase.us)) + "입니다. 실제 인원은 2025년 기준 애리조나 " + num(wBase.arizona) + "명, 캘리포니아 " + num(wBase.california) + "명입니다.",
    src: ["wiche_2024"]
  });

  /* ---------- 3. 공급: 새 침대 ---------- */
  const SF = ["2025", "2026", "2027", "2028"];
  const privBeds = SF.map(f => bedsBy("private", f));
  const asuBeds = SF.map(f => bedsBy("asu", f) || 0);
  const stuChg = SF.map(f => { const i = FALL.indexOf(f); return i > 0 ? tempe[i] - tempe[i - 1] : null; });
  figure("supply-demand", {
    kind: "column",
    title: "가을 2026에 민간 침대는 " + num(privBeds[1]) + "개 늘었고, Tempe 캠퍼스 학생은 " + num(Math.abs(stuChg[1])) + "명 줄었습니다",
    sub: "가을 학기마다 새로 생긴 침대 수와, Tempe 캠퍼스 학생 수의 1년 전 대비 증감 (침대 1개에 학생 1명)",
    cfg: {x: SF, xLong: SF.map(y => "가을 " + y), yMin: -5000, yMax: 3000, yStep: 1000, yFmt: signed, valFmt: signed, left: 52, height: 330, aria: "가을 학기별 새 침대 수와 Tempe 학생 증감",
      series: [
        {name: "민간 학생 아파트 새 침대", color: "--s1", values: privBeds, nullLabel: "미확인"},
        {name: "ASU 기숙사 침대 증감", color: "--s2", values: asuBeds},
        {name: "Tempe 캠퍼스 학생 증감", color: "--s3", values: stuChg, nullLabel: "미발표"}]},
    takes: [
      "ASU는 2026년에 약 800명이 살던 기숙사 3개 동을 철거했습니다. 같은 자리에 짓는 새 기숙사의 첫 800개 침대는 가을 2028에 열릴 예정입니다. 그때까지 캠퍼스 안 침대는 약 800개 적습니다.",
      "가을 2026 민간 침대 " + num(privBeds[1]) + "개에는 개장을 확인하지 못한 단지 1곳(485개)이 들어 있습니다. 가을 2025에 문을 연 민간 단지는 확인하지 못했습니다. 없었다는 뜻은 아닙니다."
    ],
    src: ["abor27", "abor26", "abor25"], srcNote: "· 침대 수의 출처는 아래 단지 표에 있습니다."
  });
  const ST = {open: "입주 중", demolished: "철거", unconfirmed: "개장 미확인", "under construction": "공사 중", "construction reported": "착공 보도", approved: "승인"};
  tableCard("projects", {
    title: "ASU Tempe 캠퍼스 주변 학생 주거 단지: 최근 입주와 예정 물량",
    sub: "침대 수는 개발사 발표나 보도 기준입니다. 2023~2025년에 문을 연 민간 단지는 아직 조사하지 못했습니다.",
    head: ["단지", "구분", "침대", "입주", "상태", "비고", "출처"], left: [0, 1, 3, 4, 5, 6], nowrap: [1, 2, 3, 4, 6], wide: true,
    rows: P.map(r => {
      const links = h("span");
      String(r.source).split("|").forEach((id, i) => { if (i) links.appendChild(document.createTextNode(" ")); links.appendChild(link(i ? "원문" + (i + 1) : "원문", SRC[id].url)); });
      return [r.name, r.owner === "asu" ? "ASU" : "민간", signed(r.beds).replace("+", ""), r.opening_fall ? "가을 " + r.opening_fall : "미정", ST[r.status] || r.status, r.note_ko, links];
    })
  });

  /* ---------- 4. 시장 결과: 학생 아파트 ---------- */
  const r1 = v => Math.round(v * 10) / 10;
  const jA = mi("ASU", "2026-07", "preleasing"), jU = mi("US", "2026-07", "preleasing"), a25 = mi("ASU", "2025-08", "preleasing");
  figure("preleasing", {
    kind: "line",
    title: "ASU 주변 선임대율은 1년 사이에 전국 평균보다 높은 수준에서 낮은 수준으로 내려왔습니다",
    sub: "8월 기준 선임대율 (%). 2025년 값은 2026년 보고서에 실린 1년 전 대비 변화폭으로 계산한 값",
    cfg: {x: ["2025년 8월", "2026년 8월"], xHead: "시점", yMin: 84, yMax: 96, yStep: 4, yFmt: v => v + "%", endFmt: v => pct(v), endWidth: 48, height: 260, aria: "ASU와 전국의 8월 선임대율",
      series: [
        {name: "ASU 주변", color: "--s1", values: [r1(preA.value - preA.change), preA.value]},
        {name: "전국 평균 (Yardi 200개 대학)", color: "--s2", values: [r1(preU.value - preU.change), preU.value]}]},
    takes: [
      "2026년 7월에는 ASU 주변이 " + pct(jA.value) + "(1년 전보다 −" + Math.abs(jA.change) + "%p), 전국 평균이 " + pct(jU.value) + "였습니다.",
      "2025년 9월 기사에는 ASU의 2025년 8월 선임대율이 " + pct(a25.value) + "로 실렸습니다. 위 그래프의 계산값(" + pct(r1(preA.value - preA.change)) + ")과 다른 것은 Yardi가 이후 수치를 고쳤거나 집계 대상을 바꿨기 때문으로 보입니다."
    ],
    src: ["credaily_2026_09", "yardi_2026_08", "bdc_2025_09"]
  });
  const rent25 = mi("ASU", "2025-08", "rent_per_bed"), rentJun = mi("ASU", "2025-06", "rent_yoy");
  const lo = mi("ASU", "2026-27 leasing season", "rent_yoy_range_high"), hi = mi("ASU", "2026-27 leasing season", "rent_yoy_range_low");
  tableCard("asu-rent", {
    title: "ASU 주변 학생 아파트 렌트는 2년 연속 내렸습니다",
    sub: "Yardi Matrix 집계, 침대 1개당 월 렌트",
    head: ["시점", "지표", "값"], left: [0, 1, 2],
    rows: [
      ["2025년 6월", "렌트, 1년 전 대비", pct1(rentJun.value)],
      ["2025년 8월", "평균 렌트", usd(rent25.value) + " (1년 전 대비 " + pct1(rent25.change) + ")"],
      ["2026-27 임대 시즌", "렌트, 1년 전 대비", "전국에서 렌트가 가장 많이 내린 대학 시장 4곳 중 하나. 4곳의 하락 폭은 " + Math.abs(lo.value) + "~" + Math.abs(hi.value).toFixed(1) + "%"],
    ],
    take: "2026-27 시즌의 ASU 단독 수치는 원문에서 확인하지 못해 범위로 적었습니다. 함께 언급된 대학은 NC State, Central Florida, Arkansas입니다.",
    src: ["mfe_2025_08", "bdc_2025_09", "bdc_2026_11"]
  });

  /* ---------- 5. 일반 임대 시장 ---------- */
  const jan = [];
  Z.forEach((r, i) => { if (r.month.slice(5) === "01") jan.push({i, label: r.month.slice(0, 4)}); });
  const zPeak = Z.reduce((a, r) => (r.tempe_city > a.tempe_city ? r : a), Z[0]), z3 = Z[Z.length - 37];
  figure("zori", {
    kind: "line",
    title: "Tempe 렌트 지수는 " + ym(zPeak.month) + " 정점보다 " + Math.abs(chg(zNow.tempe_city, zPeak.tempe_city)).toFixed(1) + "% 낮습니다",
    sub: "Zillow 관측 렌트 지수(ZORI), 월별 (달러). 새로 나온 매물의 호가를 바탕으로 한 추정치",
    cfg: {x: Z.map(r => r.month), xLong: Z.map(r => ym(r.month)), xTicks: jan, xHead: "월", yMin: 1500, yMax: 1750, yStep: 50, yFmt: usd, endFmt: usd, left: 52, endWidth: 50, aria: "Tempe 렌트 지수 월별 추이",
      series: [{name: "Tempe 시 전체", color: "--s1", values: Z.map(r => r.tempe_city)}, {name: "ZIP 85281 (ASU 캠퍼스 주변)", color: "--s2", values: Z.map(r => r.zip_85281)}]},
    take: ym(zNow.month) + " Tempe 시 지수는 " + usd(zNow.tempe_city) + "로 1년 전(" + usd(zYear.tempe_city) + ")보다 " + pct1(chg(zNow.tempe_city, zYear.tempe_city)) + ", 3년 전(" + usd(z3.tempe_city) + ")보다 " + pct1(chg(zNow.tempe_city, z3.tempe_city)) + "입니다. 매년 여름에 오르고 겨울에 내립니다.",
    src: ["zillow_zori"]
  });
  const vPeak = AL.reduce((a, r) => (r.vacancy_pct > a.vacancy_pct ? r : a), AL[0]);
  const janA = [];
  AL.forEach((r, i) => { if (r.month.slice(5) === "01") janA.push({i, label: r.month.slice(0, 4)}); });
  figure("vacancy", {
    kind: "line",
    title: vPeak === alNow ? "Tempe 아파트 공실률은 " + pct(alNow.vacancy_pct) + "로 2022년 이후 가장 높습니다"
      : "Tempe 아파트 공실률은 " + ym(vPeak.month) + "에 " + pct(vPeak.vacancy_pct) + "까지 올랐다가 " + pct(alNow.vacancy_pct) + "로 내려왔습니다",
    sub: "Apartment List 공실 지수, 월별 (%)",
    cfg: {x: AL.map(r => r.month), xLong: AL.map(r => ym(r.month)), xTicks: janA, xHead: "월", yMin: 0, yMax: 10, yStep: 2, yFmt: v => v + "%", endFmt: v => pct(v), endWidth: 40, left: 40, height: 260, aria: "Tempe 아파트 공실률 월별 추이",
      series: [{name: "Tempe 공실률", color: "--s1", values: AL.map(r => r.vacancy_pct)}]},
    take: "공실률이 높을수록 세입자가 고를 수 있는 방이 많습니다. " + ym(AL[0].month) + "에는 " + pct(AL[0].vacancy_pct) + "였습니다.",
    src: ["apartmentlist"]
  });
  const nov = AL.filter(r => r.month.slice(5) === alNow.month.slice(5));
  tableCard("al-table", {
    title: "Apartment List 기준 Tempe 중위 렌트는 " + (nov.length - 1) + "년 연속 내렸습니다",
    sub: "매년 " + Number(alNow.month.slice(5)) + "월 기준. 할인 제공 매물 비율은 2025년부터 집계",
    head: ["시점", "중위 렌트", "공실률", "매물 게시 기간", "할인 제공 매물"],
    rows: nov.map(r => [ym(r.month), usd(r.median_rent), pct(r.vacancy_pct), r.days_on_market + "일", r.concession_pct == null ? "–" : pct(r.concession_pct)]),
    take: "Zillow와 Apartment List는 집계 방식이 달라 금액이 다르고, 최근 1년의 방향도 다릅니다(Zillow " + pct1(chg(zNow.tempe_city, zYear.tempe_city)) + ", Apartment List " + pct1(chg(alNow.median_rent, alYear.median_rent)) + "). 두 지수 모두 2022년보다는 낮습니다. 할인 제공 매물은 무료 월세나 기프트카드 같은 혜택을 내건 매물의 비율입니다.",
    src: ["apartmentlist", "zillow_zori"]
  });

  /* ---------- index.html 에 적힌 카드의 출처 줄 채우기: <p class="src" data-src="id1 id2"> ---------- */
  document.querySelectorAll("p[data-src]").forEach(p => {
    p.replaceWith(srcLine(p.dataset.src.split(/\s+/).filter(Boolean), p.dataset.note));
  });

  /* ---------- 출처 목록 ---------- */
  const sl = document.getElementById("srclist");
  T.sources.forEach(s => {
    const li = h("li");
    li.append(link(s.label_ko, s.url), document.createTextNode(" — " + s.publisher + ", " + s.title + (s.published ? " (" + s.published + ")" : "")));
    sl.appendChild(li);
  });

  /* ---------- 그리기, 창 폭이 바뀌면 다시 그리기 ---------- */
  renderAll();
  let lastW = innerWidth, rz;
  addEventListener("resize", () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rz); rz = setTimeout(renderAll, 120); });
})();
