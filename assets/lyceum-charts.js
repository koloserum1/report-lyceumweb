/**
 * Minimálne grafy: koláč (sivá škála), Likert (jedna farba pruhov).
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

  /** Jedna škála sivej – len odtiene, žiadna dúha. */
  var PIE_GRAY = ["#e5e5e5", "#d4d4d4", "#a3a3a3", "#737373"];
  var NS = "http://www.w3.org/2000/svg";

  function shortRocnik(label, index) {
    if (label && /^\d/.test(String(label))) {
      var m = String(label).match(/^(\d+)/);
      if (m) return m[1] + ". r.";
    }
    return String(index + 1) + ". r.";
  }

  /** Vycentrovaný text v diele: ročník + počet (bez %, bez pozadia). */
  function pieSliceLabel(svg, x, y, rocnikTxt, count, sliceIndex) {
    var darkSlice = sliceIndex % PIE_GRAY.length === PIE_GRAY.length - 1;
    var c1 = darkSlice ? "#f0f0f0" : "#262626";
    var c2 = darkSlice ? "#ffffff" : "#141414";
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
        circ.setAttribute("fill", PIE_GRAY[sl.i % PIE_GRAY.length]);
        circ.setAttribute("stroke", "#fff");
        circ.setAttribute("stroke-width", "1");
        svg.appendChild(circ);
        pieSliceLabel(svg, cx, cy, String(labels[sl.i] || shortRocnik(labels[sl.i], sl.i)), sl.v, sl.i);
        break;
      }
      var d = slicePath(cx, cy, r, sl.a0, sl.a1);
      if (!d) continue;
      var path = document.createElementNS(NS, "path");
      path.setAttribute("d", d);
      path.setAttribute("fill", PIE_GRAY[sl.i % PIE_GRAY.length]);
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
        pieSliceLabel(svg, pos.x, pos.y, String(labels[sk.i] || shortRocnik(labels[sk.i], sk.i)), sk.v, sk.i);
      }
    }

    var wrap = el("div", "lv-chart__pie-wrap lv-chart__pie-wrap--large");
    wrap.appendChild(svg);
    root.appendChild(wrap);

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

    for (var p = 0; p < charts.length; p++) {
      var block = charts[p];
      var labels = block.labels || [];
      var values = block.values || [];
      var nn = Math.min(labels.length, values.length);
      var blk = el("div", "lv-chart__blk");
      blk.appendChild(el("p", "lv-chart__sub", block.panelTitle || ""));

      var maxVal = 0;
      for (var j = 0; j < nn; j++) {
        if (values[j] > maxVal) maxVal = values[j];
      }
      var scaleMax = block.yMax && block.yMax >= maxVal ? block.yMax : maxVal;
      if (scaleMax <= 0) scaleMax = 1;

      var rows = el("div", "lv-chart__bars");
      for (var r = 0; r < nn; r++) {
        var row = el("div", "lv-chart__row");
        row.appendChild(el("span", "lv-chart__k", labels[r]));
        var track = el("div", "lv-chart__track");
        var fill = el("span", "lv-chart__fill");
        fill.style.width = Math.min(100, (values[r] / scaleMax) * 100) + "%";
        track.appendChild(fill);
        row.appendChild(track);
        row.appendChild(el("span", "lv-chart__v", String(values[r])));
        rows.appendChild(row);
      }
      blk.appendChild(rows);
      two.appendChild(blk);
    }

    root.appendChild(two);
    container.innerHTML = "";
    container.appendChild(root);
  }

  /**
   * Jedna sada horizontálnych pruhov (rovnaká vizuálna reč ako Likert vyššie):
   * kategória | track + fill | číslo.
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
    for (var i = 0; i < n; i++) {
      if (values[i] > maxVal) maxVal = values[i];
    }
    var scaleMax = cfg.yMax && cfg.yMax >= maxVal ? cfg.yMax : maxVal;
    if (scaleMax <= 0) scaleMax = 1;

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
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el("span", "lv-chart__v", String(values[r])));
      rows.appendChild(row);
    }
    blk.appendChild(rows);
    root.appendChild(blk);

    container.innerHTML = "";
    container.appendChild(root);
  }

  /** Voliteľný klasický SVG stĺpec – neutrálne šedá škála ako pri ostatných grafoch. */
  function buildBarChartSVG(cfg) {
    var labels = cfg.labels || [];
    var values = cfg.values || [];
    var n = Math.min(labels.length, values.length);
    if (n === 0) {
      return '<p style="margin:0;font-size:8.5pt;color:#6e6e73;">Doplňte dáta.</p>';
    }

    var maxVal = Math.max.apply(null, values.slice(0, n));
    var yTickStep = cfg.yTickStep;
    if (!yTickStep || yTickStep <= 0) {
      yTickStep = maxVal <= 10 ? 1 : maxVal <= 20 ? 2 : maxVal <= 50 ? 5 : 10;
    }
    var yMax = cfg.yMax;
    if (!yMax || yMax < maxVal) {
      yMax = Math.ceil(maxVal / yTickStep) * yTickStep;
      if (yMax === 0) yMax = yTickStep;
    }

    var barColor = cfg.barColor || "#404040";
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
    renderBarChart: renderBarChart
  };
})();
