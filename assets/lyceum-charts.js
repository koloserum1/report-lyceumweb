/**
 * Minimálne grafy: koláč, Likert, frekvencia – fialový gradient min → max (#e8e3f2 … #5f4d7a).
 */
(function () {
  "use strict";

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null && text !== "") n.textContent = text;
    return n;
  }

  /** Bod na kružnici, uhol od vrchu v stupňoch. */
  function pt(cx, cy, r, degFromTop) {
    var rad = (degFromTop * Math.PI) / 180;
    return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
  }

  function slicePath(cx, cy, r, d0, d1) {
    if (d1 - d0 < 0.01) return "";
    var p0 = pt(cx, cy, r, d0);
    var p1 = pt(cx, cy, r, d1);
    var sweep = d1 - d0;
    var large = sweep > 180 ? 1 : 0;
    return (
      "M " +
      cx +
      " " +
      cy +
      " L " +
      p0.x +
      " " +
      p0.y +
      " A " +
      r +
      " " +
      r +
      " 0 " +
      large +
      " 1 " +
      p1.x +
      " " +
      p1.y +
      " Z"
    );
  }

  /** Najslabšia a najsilnejšia fialová (gradient medzi nimi). */
  var PIE_BASE = "#e8e3f2";
  var PIE_MAX = "#5f4d7a";
  var NS = "http://www.w3.org/2000/svg";

  function purpleRamp(t) {
    if (t <= 0) t = 0;
    if (t >= 1) t = 1;
    var r0 = 0xe8,
      g0 = 0xe3,
      b0 = 0xf2;
    var r1 = 0x5f,
      g1 = 0x4d,
      b1 = 0x7a;
    var r = Math.round(r0 + (r1 - r0) * t);
    var g = Math.round(g0 + (g1 - g0) * t);
    var b = Math.round(b0 + (b1 - b0) * t);
    function hx(n) {
      var s = n.toString(16);
      return s.length < 2 ? "0" + s : s;
    }
    return "#" + hx(r) + hx(g) + hx(b);
  }

  function valueToRampT(v, minV, maxV) {
    if (maxV === minV) return 1;
    return (v - minV) / (maxV - minV);
  }

  function shortRocnik(label, index) {
    if (label && /^\d/.test(String(label))) {
      var m = String(label).match(/^(\d+)/);
      if (m) return m[1] + ". r.";
    }
    return String(index + 1) + ". r.";
  }

  /** Vycentrovaný text v diele: ročník + počet (bez %, bez pozadia). */
  function pieSliceLabel(svg, x, y, rocnikTxt, count, sliceIndex, tone) {
    var c1;
    var c2;
    if (tone === "max") {
      c1 = "#f2f0f7";
      c2 = "#ffffff";
    } else {
      c1 = "#3a3644";
      c2 = "#1f1c28";
    }
    var g = document.createElementNS(NS, "g");
    g.setAttribute("transform", "translate(" + x + "," + y + ")");
    var t1 = document.createElementNS(NS, "text");
    t1.setAttribute("x", "0");
    t1.setAttribute("y", "-2.8");
    t1.setAttribute("text-anchor", "middle");
    t1.setAttribute("dominant-baseline", "middle");
    t1.setAttribute("font-family", "Inter, system-ui, sans-serif");
    t1.setAttribute("font-size", "3.2");
    t1.setAttribute("font-weight", "600");
    t1.setAttribute("fill", c1);
    t1.textContent = rocnikTxt;
    g.appendChild(t1);
    var t2 = document.createElementNS(NS, "text");
    t2.setAttribute("x", "0");
    t2.setAttribute("y", "3.5");
    t2.setAttribute("text-anchor", "middle");
    t2.setAttribute("dominant-baseline", "middle");
    t2.setAttribute("font-family", "Inter, system-ui, sans-serif");
    t2.setAttribute("font-size", "4.5");
    t2.setAttribute("font-weight", "800");
    t2.setAttribute("fill", c2);
    t2.textContent = String(count);
    g.appendChild(t2);
    svg.appendChild(g);
  }

  function renderGradeTemplate(container, cfg) {
    var labels = cfg.labels || [];
    var values = cfg.values || [];
    var n = Math.min(labels.length, values.length);
    if (n === 0) {
      container.innerHTML = '<p class="lv-chart__err">Doplňte labels a values.</p>';
      return;
    }

    var total = 0;
    for (var t = 0; t < n; t++) total += values[t];
    if (total <= 0) {
      container.innerHTML = '<p class="lv-chart__err">Súčet hodnôt je 0.</p>';
      return;
    }

    var maxVal = -Infinity;
    var minVal = Infinity;
    for (var vi = 0; vi < n; vi++) {
      if (values[vi] > 0) {
        if (values[vi] > maxVal) maxVal = values[vi];
        if (values[vi] < minVal) minVal = values[vi];
      }
    }
    var highlightMax = maxVal > minVal;
    function sliceTone(v) {
      return valueToRampT(v, minVal, maxVal) > 0.52 ? "max" : "rest";
    }
    function sliceFill(v) {
      return purpleRamp(valueToRampT(v, minVal, maxVal));
    }

    function pieTakeawayLine() {
      if (!highlightMax) return null;
      var names = [];
      for (var ti = 0; ti < n; ti++) {
        if (values[ti] > 0 && values[ti] === maxVal) {
          names.push(String(labels[ti] || shortRocnik(labels[ti], ti)));
        }
      }
      if (names.length === 0) return null;
      var labelStr = names.length > 1 ? names.join(", ") : names[0];
      var p = el("p", "lv-chart__pie-takeaway");
      var mark = el("span", "lv-chart__pie-takeaway-mark");
      mark.setAttribute("aria-hidden", "true");
      mark.style.backgroundColor = PIE_MAX;
      p.appendChild(mark);
      p.appendChild(document.createTextNode(" Najviac odpovedí: "));
      var s = document.createElement("strong");
      s.textContent = labelStr;
      p.appendChild(s);
      p.appendChild(document.createTextNode(" (" + maxVal + ")"));
      return p;
    }

    var root = el("div", "lv-chart lv-chart--compact lv-chart--pie-only");

    var cx = 50;
    var cy = 50;
    var r = 40;

    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("class", "lv-chart__pie-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", esc(cfg.title || "Rozloženie podľa ročníka"));

    var cum = 0;
    var slices = [];
    for (var i = 0; i < n; i++) {
      var v = values[i];
      if (v <= 0) continue;
      var a0 = (cum / total) * 360;
      cum += v;
      var a1 = (cum / total) * 360;
      slices.push({ v: v, a0: a0, a1: a1, i: i });
    }

    for (var s = 0; s < slices.length; s++) {
      var sl = slices[s];
      if (sl.v >= total) {
        var circ = document.createElementNS(NS, "circle");
        circ.setAttribute("cx", String(cx));
        circ.setAttribute("cy", String(cy));
        circ.setAttribute("r", String(r));
        circ.setAttribute("fill", sliceFill(sl.v));
        circ.setAttribute("stroke", "#fff");
        circ.setAttribute("stroke-width", "1");
        svg.appendChild(circ);
        pieSliceLabel(
          svg,
          cx,
          cy,
          String(labels[sl.i] || shortRocnik(labels[sl.i], sl.i)),
          sl.v,
          sl.i,
          sliceTone(sl.v)
        );
        break;
      }
      var d = slicePath(cx, cy, r, sl.a0, sl.a1);
      if (!d) continue;
      var path = document.createElementNS(NS, "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", sliceFill(sl.v));
      path.setAttribute("stroke", "#fff");
      path.setAttribute("stroke-width", "1");
      svg.appendChild(path);
    }

    if (slices.length !== 1 || slices[0].v < total) {
      for (var k = 0; k < slices.length; k++) {
        var sk = slices[k];
        if (sk.v >= total) continue;
        var mid = (sk.a0 + sk.a1) / 2;
        var labelR = r * 0.55;
        var pos = pt(cx, cy, labelR, mid);
        pieSliceLabel(
          svg,
          pos.x,
          pos.y,
          String(labels[sk.i] || shortRocnik(labels[sk.i], sk.i)),
          sk.v,
          sk.i,
          sliceTone(sk.v)
        );
      }
    }

    var wrap = el("div", "lv-chart__pie-wrap lv-chart__pie-wrap--large");
    wrap.appendChild(svg);
    root.appendChild(wrap);

    var takeaway = pieTakeawayLine();
    if (takeaway) root.appendChild(takeaway);

    if (cfg.meta) root.appendChild(el("p", "lv-chart__foot", cfg.meta));

    container.innerHTML = "";
    container.appendChild(root);
  }

  function renderLikertDualTemplate(container, cfg) {
    var charts = cfg.charts || [];
    if (charts.length < 1) {
      container.innerHTML = '<p class="lv-chart__err">Chýbajú charts.</p>';
      return;
    }

    var root = el("div", "lv-chart lv-chart--compact");
    if (cfg.title) root.appendChild(el("p", "lv-chart__t lv-chart__t--q", cfg.title));

    var two = el("div", "lv-chart__two");
    var likertTakeawayPanels = [];

    for (var p = 0; p < charts.length; p++) {
      var block = charts[p];
      var labels = block.labels || [];
      var values = block.values || [];
      var nn = Math.min(labels.length, values.length);
      var blk = el("div", "lv-chart__blk");
      blk.appendChild(el("p", "lv-chart__sub", block.panelTitle || ""));

      var maxVal = 0;
      var minVal = Infinity;
      for (var j = 0; j < nn; j++) {
        if (values[j] > maxVal) maxVal = values[j];
        if (values[j] < minVal) minVal = values[j];
      }
      var scaleMax = block.yMax && block.yMax >= maxVal ? block.yMax : maxVal;
      if (scaleMax <= 0) scaleMax = 1;
      var highlightMax = maxVal > minVal;

      var maxLabelParts = [];
      for (var mj = 0; mj < nn; mj++) {
        if (highlightMax && values[mj] === maxVal) maxLabelParts.push(String(labels[mj]));
      }
      likertTakeawayPanels.push({
        title: String(block.panelTitle || "").trim(),
        highlightMax: highlightMax,
        maxLabel: maxLabelParts.join(", "),
        maxVal: maxVal
      });

      var rows = el("div", "lv-chart__bars");
      for (var r = 0; r < nn; r++) {
        var row = el("div", "lv-chart__row");
        row.appendChild(el("span", "lv-chart__k", labels[r]));
        var track = el("div", "lv-chart__track");
        var fill = el("span", "lv-chart__fill");
        fill.style.width = Math.min(100, (values[r] / scaleMax) * 100) + "%";
        fill.style.backgroundColor = purpleRamp(valueToRampT(values[r], minVal, maxVal));
        track.appendChild(fill);
        row.appendChild(track);
        row.appendChild(el("span", "lv-chart__v", String(values[r])));
        rows.appendChild(row);
      }
      blk.appendChild(rows);
      two.appendChild(blk);
    }

    root.appendChild(two);

    var hasLikertTakeaway = false;
    for (var ti = 0; ti < likertTakeawayPanels.length; ti++) {
      if (likertTakeawayPanels[ti].highlightMax) hasLikertTakeaway = true;
    }
    if (hasLikertTakeaway && !cfg.skipTakeaway) {
      var takeP = el("p", "lv-chart__pie-takeaway lv-chart__takeaway--likert");
      var takeMark = el("span", "lv-chart__pie-takeaway-mark");
      takeMark.setAttribute("aria-hidden", "true");
      takeMark.style.backgroundColor = PIE_MAX;
      takeP.appendChild(takeMark);
      takeP.appendChild(document.createTextNode(" Najviac odpovedí: "));
      var firstT = true;
      for (var tk = 0; tk < likertTakeawayPanels.length; tk++) {
        var pan = likertTakeawayPanels[tk];
        if (!pan.highlightMax) continue;
        if (!firstT) takeP.appendChild(document.createTextNode(" · "));
        firstT = false;
        var st = document.createElement("strong");
        st.textContent = pan.title || "Panel";
        takeP.appendChild(st);
        takeP.appendChild(
          document.createTextNode(" bod " + pan.maxLabel + " (" + pan.maxVal + ")")
        );
      }
      root.appendChild(takeP);
    }

    container.innerHTML = "";
    container.appendChild(root);
  }

  /**
   * Frekvencia – horizontálne pruhy (fialový gradient podľa hodnoty).
   */
  function renderFrequencyTemplate(container, cfg) {
    var labels = cfg.labels || [];
    var values = cfg.values || [];
    var n = Math.min(labels.length, values.length);
    if (n === 0) {
      container.innerHTML = '<p class="lv-chart__err">Doplňte labels a values.</p>';
      return;
    }

    var maxVal = 0;
    var minVal = Infinity;
    for (var i = 0; i < n; i++) {
      if (values[i] > maxVal) maxVal = values[i];
      if (values[i] < minVal) minVal = values[i];
    }
    var scaleMax = cfg.yMax && cfg.yMax >= maxVal ? cfg.yMax : maxVal;
    if (scaleMax <= 0) scaleMax = 1;
    var highlightMax = maxVal > minVal;

    var root = el("div", "lv-chart lv-chart--compact lv-chart--freq");
    var blk = el("div", "lv-chart__blk lv-chart__blk--freq");
    if (cfg.panelTitle) {
      blk.appendChild(el("p", "lv-chart__sub", cfg.panelTitle));
    }

    var rows = el("div", "lv-chart__bars");
    for (var r = 0; r < n; r++) {
      var row = el("div", "lv-chart__row lv-chart__row--cat");
      row.appendChild(el("span", "lv-chart__k lv-chart__k--cat", labels[r]));
      var track = el("div", "lv-chart__track");
      var fill = el("span", "lv-chart__fill");
      fill.style.width = Math.min(100, (values[r] / scaleMax) * 100) + "%";
      fill.style.backgroundColor = purpleRamp(valueToRampT(values[r], minVal, maxVal));
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el("span", "lv-chart__v", String(values[r])));
      rows.appendChild(row);
    }
    blk.appendChild(rows);
    root.appendChild(blk);

    if (!cfg.skipTakeaway && highlightMax) {
      var maxCats = [];
      for (var ri = 0; ri < n; ri++) {
        if (values[ri] === maxVal) maxCats.push(String(labels[ri]));
      }
      var freqTake = el("p", "lv-chart__pie-takeaway lv-chart__takeaway--likert");
      var freqMark = el("span", "lv-chart__pie-takeaway-mark");
      freqMark.setAttribute("aria-hidden", "true");
      freqMark.style.backgroundColor = PIE_MAX;
      freqTake.appendChild(freqMark);
      freqTake.appendChild(document.createTextNode(" Najviac odpovedí: "));
      var freqStrong = document.createElement("strong");
      freqStrong.textContent = maxCats.join(", ");
      freqTake.appendChild(freqStrong);
      freqTake.appendChild(document.createTextNode(" (" + maxVal + ")"));
      root.appendChild(freqTake);
    }

    container.innerHTML = "";
    container.appendChild(root);
  }

  /** Voliteľný SVG stĺpec – rovnaký fialový gradient (alebo cfg.barColor pre jednu farbu). */
  function buildBarChartSVG(cfg) {
    var labels = cfg.labels || [];
    var values = cfg.values || [];
    var n = Math.min(labels.length, values.length);
    if (n === 0) {
      return '<p style="margin:0;font-size:8.5pt;color:#6e6e73;">Doplňte dáta.</p>';
    }

    var maxVal = Math.max.apply(null, values.slice(0, n));
    var minVal = Math.min.apply(null, values.slice(0, n));
    var yTickStep = cfg.yTickStep;
    if (!yTickStep || yTickStep <= 0) {
      yTickStep = maxVal <= 10 ? 1 : maxVal <= 20 ? 2 : maxVal <= 50 ? 5 : 10;
    }
    var yMax = cfg.yMax;
    if (!yMax || yMax < maxVal) {
      yMax = Math.ceil(maxVal / yTickStep) * yTickStep;
      if (yMax === 0) yMax = yTickStep;
    }

    var chartBg = cfg.chartBg || "#fafafa";
    var gridStroke = "#e5e5e5";
    var axisStroke = "#d4d4d4";
    var title = cfg.title || "";

    var W = 480;
    var H = 132;
    var padL = 30;
    var padR = 10;
    var padT = title ? 22 : 14;
    var padB = 30;
    var plotL = padL;
    var plotR = W - padR;
    var plotT = padT;
    var plotB = H - padB;
    var plotW = plotR - plotL;
    var plotH = plotB - plotT;

    var ticks = [];
    for (var tt = 0; tt <= yMax + 1e-9; tt += yTickStep) {
      ticks.push(Math.round(tt * 100) / 100);
    }

    var gap = Math.max(5, plotW * 0.04 / n);
    var barW = (plotW - gap * (n + 1)) / n;
    if (barW < 6) barW = 6;
    var labelY = plotB + 10;

    var parts = [];
    parts.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '" class="lv-bar-svg" role="img">');
    parts.push('<rect width="100%" height="100%" fill="' + chartBg + '"/>');
    if (title) {
      parts.push(
        '<text x="' +
          W / 2 +
          '" y="16" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" font-weight="600" fill="#171717">' +
          esc(title) +
          "</text>"
      );
    }

    ticks.forEach(function (tick) {
      var yy = plotB - (tick / yMax) * plotH;
      parts.push(
        '<line x1="' +
          plotL +
          '" y1="' +
          yy +
          '" x2="' +
          plotR +
          '" y2="' +
          yy +
          '" stroke="' +
          gridStroke +
          '" stroke-dasharray="2 3"/>'
      );
      parts.push(
        '<text x="' +
          (plotL - 4) +
          '" y="' +
          (yy + 3) +
          '" text-anchor="end" font-size="8" fill="#525252" font-family="Inter, system-ui, sans-serif">' +
          esc(String(tick)) +
          "</text>"
      );
    });

    for (var ii = 0; ii < n; ii++) {
      var x0 = plotL + gap + ii * (barW + gap);
      var hh = (values[ii] / yMax) * plotH;
      var y0 = plotB - hh;
      var rampT = valueToRampT(values[ii], minVal, maxVal);
      var barColor = cfg.barColor ? cfg.barColor : purpleRamp(rampT);
      parts.push(
        '<rect x="' +
          x0 +
          '" y="' +
          y0 +
          '" width="' +
          barW +
          '" height="' +
          Math.max(hh, 0) +
          '" fill="' +
          barColor +
          '" rx="1"/>'
      );
      parts.push(
        '<text x="' +
          (x0 + barW / 2) +
          '" y="' +
          labelY +
          '" text-anchor="middle" font-size="8" fill="#404040" font-family="Inter, system-ui, sans-serif" transform="rotate(-24 ' +
          (x0 + barW / 2) +
          " " +
          labelY +
          ')">' +
          esc(labels[ii]) +
          "</text>"
      );
    }

    parts.push(
      '<line x1="' + plotL + '" y1="' + plotB + '" x2="' + plotR + '" y2="' + plotB + '" stroke="' + axisStroke + '" stroke-width="1"/>'
    );
    parts.push("</svg>");
    return parts.join("");
  }

  function renderBarChart(container, cfg) {
    container.innerHTML = buildBarChartSVG(cfg);
  }

  /**
   * Dvojfarebný horizontálny graf: pozitívna vs. negatívna odozva (kompaktný výskumný layout).
   */
  function renderFeedbackDualTemplate(container, cfg) {
    var rows = cfg.rows || [];
    if (rows.length < 1) {
      container.innerHTML = '<p class="lv-chart__err">Chýbajú rows.</p>';
      return;
    }

    var posColor = cfg.positiveColor || "#5a6478";
    var negColor = cfg.negativeColor || "#b59aa3";
    var posLeg = cfg.positiveLegend || "Pozitívna odozva";
    var negLeg = cfg.negativeLegend || "Negatívna odozva";
    var barLengthFactor = typeof cfg.barLengthFactor === "number" ? cfg.barLengthFactor : 0.7;

    var maxScale = 0;
    for (var m = 0; m < rows.length; m++) {
      var rw = rows[m];
      var pv0 = Number(rw.positive != null ? rw.positive : rw.pos);
      var nv0 = Number(rw.negative != null ? rw.negative : rw.neg);
      if (pv0 > maxScale) maxScale = pv0;
      if (nv0 > maxScale) maxScale = nv0;
    }
    if (maxScale <= 0) maxScale = 100;

    var root = el("div", "lv-chart lv-chart--compact lv-chart--feedback");

    var head = el("div", "lv-chart__feedback-head");
    var legend = el("div", "lv-chart__feedback-legend");
    var legPos = el("span", "lv-chart__feedback-legend-item lv-chart__feedback-legend-item--pos");
    legPos.style.setProperty("--fb-pos", posColor);
    legPos.appendChild(document.createTextNode(posLeg));
    var legNeg = el("span", "lv-chart__feedback-legend-item lv-chart__feedback-legend-item--neg");
    legNeg.style.setProperty("--fb-neg", negColor);
    legNeg.appendChild(document.createTextNode(negLeg));
    legend.appendChild(legPos);
    legend.appendChild(legNeg);
    head.appendChild(legend);
    root.appendChild(head);

    function barWidth(val) {
      return Math.min(100, (val / maxScale) * 100 * barLengthFactor);
    }

    function seg(val, isPos) {
      var wrap = el("div", "lv-chart__feedback-track-wrap");
      var track = el("div", "lv-chart__track lv-chart__track--feedback");
      var fill = el("span", "lv-chart__fill lv-chart__fill--feedback-" + (isPos ? "pos" : "neg"));
      fill.style.width = barWidth(val) + "%";
      fill.style.backgroundColor = isPos ? posColor : negColor;
      track.appendChild(fill);
      wrap.appendChild(track);
      var num = el("span", "lv-chart__feedback-val-inline", String(val));
      wrap.appendChild(num);
      return wrap;
    }

    var wrap = el("div", "lv-chart__feedback-rows");
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      var pv = Number(row.positive != null ? row.positive : row.pos);
      var nv = Number(row.negative != null ? row.negative : row.neg);
      var shortLabel = String(row.label != null ? row.label : row.theme || "").trim();

      var rowEl = el("div", "lv-chart__feedback-row");
      rowEl.appendChild(el("div", "lv-chart__feedback-label", shortLabel));

      var pair = el("div", "lv-chart__feedback-bar-pair");
      var colP = el("div", "lv-chart__feedback-seg");
      colP.appendChild(seg(pv, true));
      var colN = el("div", "lv-chart__feedback-seg");
      colN.appendChild(seg(nv, false));
      pair.appendChild(colP);
      pair.appendChild(colN);
      rowEl.appendChild(pair);
      wrap.appendChild(rowEl);
    }
    root.appendChild(wrap);

    var pairNotes = cfg.pairNotes || [];
    if (pairNotes.length > 0) {
      var ul = el("ul", "lv-chart__feedback-notes");
      for (var pn = 0; pn < pairNotes.length; pn++) {
        ul.appendChild(el("li", null, String(pairNotes[pn])));
      }
      root.appendChild(ul);
    }

    if (cfg.meta) root.appendChild(el("p", "lv-chart__foot lv-chart__foot--feedback", cfg.meta));

    container.innerHTML = "";
    container.appendChild(root);
  }

  /**
   * Prezentácia: bubliny (veľkosť ~ %), bez osí a legendy.
   */
  function renderBubbleProblemsTemplate(container, cfg) {
    var items = cfg.items || [];
    if (items.length < 1) {
      container.innerHTML = '<p class="lv-chart__err">Chýbajú items.</p>';
      return;
    }

    var maxP = 0;
    for (var mi = 0; mi < items.length; mi++) {
      var pp = Number(items[mi].percent);
      if (pp > maxP) maxP = pp;
    }
    if (maxP <= 0) maxP = 100;

    function radiusFor(p) {
      var rMin = 19;
      var rMax = 40;
      return rMin + (Math.sqrt(p) / Math.sqrt(maxP)) * (rMax - rMin);
    }

    var palette = {
      Prehľadnosť: "#c5d0e8",
      "Tri piliere": "#d0c8e4",
      Vizuál: "#e0d0c8",
      Obsah: "#c8dcc8",
      "Dojem školy": "#d8d0dc"
    };

    var placementsByLabel = {
      Prehľadnosť: { cx: 118, cy: 108 },
      "Tri piliere": { cx: 268, cy: 98 },
      Vizuál: { cx: 82, cy: 208 },
      Obsah: { cx: 278, cy: 198 },
      "Dojem školy": { cx: 188, cy: 218 }
    };

    var sorted = items.slice().sort(function (a, b) {
      return Number(b.percent) - Number(a.percent);
    });

    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 420 260");
    svg.setAttribute("class", "lv-bubble-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", esc(cfg.title || "Najväčšie problémy starého webu"));

    for (var si = 0; si < sorted.length; si++) {
      var it = sorted[si];
      var lab = String(it.label || "");
      var pct = Number(it.percent);
      var r = radiusFor(pct);
      var place = placementsByLabel[lab] || { cx: 200, cy: 125 };
      var cx = place.cx;
      var cy = place.cy;
      var fill = palette[lab] || "#d8d4e4";

      var g = document.createElementNS(NS, "g");
      g.setAttribute("class", "lv-bubble-group");

      var circ = document.createElementNS(NS, "circle");
      circ.setAttribute("cx", String(cx));
      circ.setAttribute("cy", String(cy));
      circ.setAttribute("r", String(r));
      circ.setAttribute("fill", fill);
      circ.setAttribute("stroke", "rgba(0,0,0,0.06)");
      circ.setAttribute("stroke-width", "1");
      g.appendChild(circ);

      var t1 = document.createElementNS(NS, "text");
      t1.setAttribute("x", String(cx));
      t1.setAttribute("y", String(cy - r * 0.05));
      t1.setAttribute("text-anchor", "middle");
      t1.setAttribute("dominant-baseline", "middle");
      t1.setAttribute("font-family", "Inter, system-ui, sans-serif");
      t1.setAttribute("font-size", "11");
      t1.setAttribute("font-weight", "600");
      t1.setAttribute("fill", "#2a2a2e");
      t1.textContent = lab;

      var t2 = document.createElementNS(NS, "text");
      t2.setAttribute("x", String(cx));
      t2.setAttribute("y", String(cy + r * 0.22));
      t2.setAttribute("text-anchor", "middle");
      t2.setAttribute("dominant-baseline", "middle");
      t2.setAttribute("font-family", "Inter, system-ui, sans-serif");
      t2.setAttribute("font-size", String(Math.max(18, Math.min(26, r * 0.55))));
      t2.setAttribute("font-weight", "800");
      t2.setAttribute("fill", "#1a1a1f");
      t2.setAttribute("letter-spacing", "-0.03em");
      t2.textContent = String(pct) + "%";

      g.appendChild(t1);
      g.appendChild(t2);
      svg.appendChild(g);
    }

    var root = el("div", "lv-chart lv-chart--bubble");
    root.appendChild(svg);

    container.innerHTML = "";
    container.appendChild(root);
  }

  function initFromScripts() {
    var scripts = document.querySelectorAll('script[type="application/json"][id^="chart-data-"]');
    for (var i = 0; i < scripts.length; i++) {
      var s = scripts[i];
      var chartId = s.id.replace(/^chart-data-/, "chart-");
      var el = document.getElementById(chartId);
      if (!el) continue;
      try {
        var cfg = JSON.parse(s.textContent.trim());
        if (cfg.type === "grade") {
          renderGradeTemplate(el, cfg);
        } else if (cfg.type === "likertDual") {
          renderLikertDualTemplate(el, cfg);
        } else if (cfg.type === "dualBar") {
          renderLikertDualTemplate(el, {
            title: cfg.title,
            scaleHint: cfg.scaleHint,
            charts: cfg.charts
          });
        } else if (cfg.type === "frequency") {
          renderFrequencyTemplate(el, cfg);
        } else if (cfg.type === "feedbackDual") {
          renderFeedbackDualTemplate(el, cfg);
        } else if (cfg.type === "bubbleProblems") {
          renderBubbleProblemsTemplate(el, cfg);
        } else {
          renderBarChart(el, cfg);
        }
      } catch (err) {
        el.innerHTML =
          '<p style="margin:0;font-size:8.5pt;color:#b00020;">Chyba v JSON: ' + esc(String(err.message)) + "</p>";
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFromScripts);
  } else {
    initFromScripts();
  }

  window.LyceumCharts = {
    renderGradeTemplate: renderGradeTemplate,
    renderLikertDualTemplate: renderLikertDualTemplate,
    renderFrequencyTemplate: renderFrequencyTemplate,
    renderFeedbackDualTemplate: renderFeedbackDualTemplate,
    renderBubbleProblemsTemplate: renderBubbleProblemsTemplate,
    renderBarChart: renderBarChart
  };
})();
