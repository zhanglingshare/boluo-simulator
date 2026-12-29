/* 07 敏感度实验室：参数龙卷风（单参数低/高扰动） + 分配有效前沿（2079 组） + 景气×转化率九宫格 + 边际回报表 + 自动读法
 * 铁律：1:5:4 只作参照虚线，不入目标函数、不作约束、不算达标概率；全部参数为 D 级设定；不打综合分。
 */
(function () {
  'use strict';
  V12.mountChrome('sensitivity');
  var M = V12Model, P = V12.palette();
  var $ = function (id) { return document.getElementById(id); };

  var BASE_IN = { allocation: { agri: 20, ind: 45, srv: 35 }, ext: '平', rho: 0.55, seed: 20261229 };
  var exts = ['弱', '平', '强'];
  var rhos = [0.35, 0.55, 0.75];
  var base = M.simulate(BASE_IN);

  function pp(d, dec) { return (d >= 0 ? '+' : '') + d.toFixed(dec === undefined ? 2 : dec) + 'pp'; }
  function overall(m) {
    if (m.criteria.some(function (x) { return x.state === '警惕'; })) return '警惕';
    if (m.criteria.some(function (x) { return x.state === '好奇'; })) return '好奇';
    return '高兴';
  }

  /* ---------- KPI 带 ---------- */
  $('k-struct').textContent = base.final.shares.map(function (x) { return x.toFixed(1); }).join(' : ');
  $('k-cagr').textContent = (base.final.gdp_cagr * 100).toFixed(2) + '%';
  $('k-gdp-sub').textContent = '2032 GDP ' + Math.round(base.final.gdp) + ' 亿元';
  $('k-ts').textContent = (base.trans_share * 100).toFixed(1) + '%';

  /* ---------- 01 龙卷风 ---------- */
  var D = M.DEFAULTS;
  function arr(a, i, v) { var b = a.slice(); b[i] = v; return b; }
  var specs = [
    { name: 'b2 二产惯性', lowT: '4.4%', highT: '5.6%',
      low: { params: { base_growth: arr(D.base_growth, 1, 0.044) } }, high: { params: { base_growth: arr(D.base_growth, 1, 0.056) } } },
    { name: 'b3 三产惯性', lowT: '1.9%', highT: '3.1%',
      low: { params: { base_growth: arr(D.base_growth, 2, 0.019) } }, high: { params: { base_growth: arr(D.base_growth, 2, 0.031) } } },
    { name: 'b1 一产惯性', lowT: '3.4%', highT: '4.6%',
      low: { params: { base_growth: arr(D.base_growth, 0, 0.034) } }, high: { params: { base_growth: arr(D.base_growth, 0, 0.046) } } },
    { name: 'η2 工业效率', lowT: '×0.7', highT: '×1.3',
      low: { params: { eta: arr(D.eta, 1, D.eta[1] * 0.7) } }, high: { params: { eta: arr(D.eta, 1, D.eta[1] * 1.3) } } },
    { name: 'η3 三产效率', lowT: '×0.7', highT: '×1.3',
      low: { params: { eta: arr(D.eta, 2, D.eta[2] * 0.7) } }, high: { params: { eta: arr(D.eta, 2, D.eta[2] * 1.3) } } },
    { name: 'η1 一产效率', lowT: '×0.7', highT: '×1.3',
      low: { params: { eta: arr(D.eta, 0, D.eta[0] * 0.7) } }, high: { params: { eta: arr(D.eta, 0, D.eta[0] * 1.3) } } },
    { name: 'σ 农业→二产外溢', lowT: '×0.5', highT: '×1.5',
      low: { params: { spill_a1_to_ind: D.spill_a1_to_ind * 0.5 } }, high: { params: { spill_a1_to_ind: D.spill_a1_to_ind * 1.5 } } },
    { name: 'σ 农业→三产外溢', lowT: '×0.5', highT: '×1.5',
      low: { params: { spill_a1_to_srv: D.spill_a1_to_srv * 0.5 } }, high: { params: { spill_a1_to_srv: D.spill_a1_to_srv * 1.5 } } },
    { name: 'λ 传导弹性', lowT: '0.20', highT: '0.50',
      low: { params: { trans_elasticity: 0.20 } }, high: { params: { trans_elasticity: 0.50 } } },
    { name: 'ρ 协同转化率', lowT: '0.35', highT: '0.75',
      low: { inputs: { rho: 0.35 } }, high: { inputs: { rho: 0.75 } } },
    { name: '配套下限 carry_ratio', lowT: '40%', highT: '80%',
      low: { params: { carry_ratio: 0.40 } }, high: { params: { carry_ratio: 0.80 } } },
    { name: '配套拖累 carry_drag', lowT: '×0.5', highT: '×1.8',
      low: { params: { carry_drag: D.carry_drag * 0.5 } }, high: { params: { carry_drag: D.carry_drag * 1.8 } } },
    { name: '外部景气 ext', lowT: '弱 0.85', highT: '强 1.12',
      low: { inputs: { ext: '弱' } }, high: { inputs: { ext: '强' } } }
  ];
  $('k-nparam').textContent = specs.length + ' 根';

  function metricOf(m, key) {
    if (key === 'cagr') return m.final.gdp_cagr * 100;
    if (key === 'srv') return m.final.shares[2];
    return m.trans_share * 100;
  }
  var METRIC_LABEL = { cagr: 'GDP 年均', srv: '三产占比', trans: '传导份额' };

  var rowsAll = specs.map(function (s) {
    var lo = M.simulate(Object.assign({}, BASE_IN, (s.low && s.low.inputs) || {}), (s.low && s.low.params) || {});
    var hi = M.simulate(Object.assign({}, BASE_IN, (s.high && s.high.inputs) || {}), (s.high && s.high.params) || {});
    return { s: s, lo: lo, hi: hi };
  });

  var tornadoChart = V12.guardChart($('chart-tornado'));
  var currentMetric = 'cagr';

  function drawTornado(key) {
    currentMetric = key;
    var b0 = metricOf(base, key);
    var rows = rowsAll.map(function (r) {
      var loV = metricOf(r.lo, key), hiV = metricOf(r.hi, key);
      return { name: r.s.name, lo: loV, hi: hiV, loT: r.s.lowT, hiT: r.s.highT, dLo: loV - b0, dHi: hiV - b0, span: Math.abs(hiV - loV) };
    }).sort(function (a, b) { return a.span - b.span; }); // 升序 → ECharts 自下而上，最大在最上
    $('tornado-note').textContent = '基准：' + b0.toFixed(2) + '%，单位：百分点（pp）；共 ' + rows.length + ' 根参数';
    var labels = rows.map(function (r) { return r.name; });
    var lows = rows.map(function (r) { return r.lo; });
    var highs = rows.map(function (r) { return r.hi; });
    if (tornadoChart) {
      tornadoChart.setOption({
        backgroundColor: 'transparent',
        grid: { left: 150, right: 64, top: 16, bottom: 36 },
        tooltip: {
          trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: '#0f1726', borderColor: '#28374f',
          textStyle: { color: '#e6edf7', fontSize: 12 },
          formatter: function (ps) {
            var idx = ps[0].dataIndex, r = rows[idx];
            return '<b>' + r.name + '</b><br>低端（' + r.loT + '）：' + r.lo.toFixed(2) + '%（' + pp(r.dLo) + '）<br>' +
              '高端（' + r.hiT + '）：' + r.hi.toFixed(2) + '%（' + pp(r.dHi) + '）<br>' +
              '跨度：' + r.span.toFixed(2) + 'pp';
          }
        },
        xAxis: {
          type: 'value', name: '相对默认盘（pp）', nameTextStyle: { color: '#64748b', fontSize: 11 },
          axisLabel: { color: '#93a3b8', fontSize: 11, formatter: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1); } },
          splitLine: { lineStyle: { color: 'rgba(40,55,79,0.55)' } }
        },
        yAxis: {
          type: 'category', data: labels,
          axisLine: { lineStyle: { color: '#28374f' } },
          axisLabel: { color: '#cbd5e1', fontSize: 11.5 }
        },
        series: [
          {
            name: '低端扰动', type: 'bar', stack: 't', barWidth: '62%',
            data: rows.map(function (r) { return +(r.dLo).toFixed(3); }),
            itemStyle: { color: 'rgba(96,165,250,0.85)' },
            label: { show: true, position: 'left', color: '#93c5fd', fontSize: 10.5, formatter: function (p) { return pp(p.value, 1); } }
          },
          {
            name: '高端扰动', type: 'bar', stack: 't',
            data: rows.map(function (r) { return +(r.dHi).toFixed(3); }),
            itemStyle: { color: 'rgba(251,191,36,0.85)' },
            label: { show: true, position: 'right', color: '#fcd34d', fontSize: 10.5, formatter: function (p) { return pp(p.value, 1); } }
          }
        ]
      });
      tornadoChart.resize();
    }
    var top = rows.slice().sort(function (a, b) { return b.span - a.span; }).slice(0, 3);
    $('tornado-top3').innerHTML = '<b>最值钱的三根（' + METRIC_LABEL[key] + '）</b>：' + top.map(function (r, i) {
      return (i + 1) + '）<b>' + r.name + '</b>：' + r.lo.toFixed(2) + '% → ' + r.hi.toFixed(2) + '%（跨 ' + r.span.toFixed(2) + 'pp）';
    }).join('；') + '。<span style="color:var(--faint)">先核这几根的证据，别的先放。</span>';
    return rows;
  }
  var trows = drawTornado('cagr');
  $('seg-metric').addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button');
    if (!b) return;
    Array.prototype.forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); });
    drawTornado(b.getAttribute('data-v'));
  });

  /* ---------- 02 分配有效前沿（231 组 × 9 情景） ---------- */
  var grid = [];
  for (var a1 = 0; a1 <= 100; a1 += 5) {
    for (var a2 = 0; a2 <= 100 - a1; a2 += 5) {
      var a3 = 100 - a1 - a2;
      var cx = 0, cy = 0, ct = 0, n = 0;
      for (var ei = 0; ei < 3; ei++) for (var ri = 0; ri < 3; ri++) {
        var r = M.simulate({ allocation: { agri: a1, ind: a2, srv: a3 }, ext: exts[ei], rho: rhos[ri], seed: 20261229 });
        cx += r.final.shares[2]; cy += r.final.gdp_cagr * 100; ct += r.trans_share * 100; n++;
      }
      grid.push({ a: [a1, a2, a3], x: cx / n, y: cy / n, t: ct / n });
    }
  }
  $('k-grid').textContent = grid.length * 9;

  // 前沿：同一三产占比（0.5 步长）取最高年均
  var buckets = {};
  grid.forEach(function (g) {
    var k = (Math.round(g.x * 2) / 2).toFixed(1);
    if (!buckets[k] || g.y > buckets[k].y) buckets[k] = { x: Number(k), y: g.y };
  });
  var front = Object.keys(buckets).map(function (k) { return buckets[k]; }).sort(function (a, b) { return a.x - b.x; });

  function pick(a) {
    var hit = null;
    grid.forEach(function (g) { if (g.a[0] === a[0] && g.a[1] === a[1] && g.a[2] === a[2]) hit = g; });
    return hit;
  }
  var marks = [
    { name: '默认 20/45/35', a: [20, 45, 35], color: '#34d399', pos: 'top' },
    { name: '工业优先 10/70/20', a: [10, 70, 20], color: '#60a5fa', pos: 'right' },
    { name: '三产补短 15/30/55', a: [15, 30, 55], color: '#fbbf24' }
  ].map(function (m) { return { name: m.name, color: m.color, g: pick(m.a), a: m.a, pos: m.pos }; });

  var frontChart = V12.guardChart($('chart-frontier'));
  if (frontChart) {
    var tvals = grid.map(function (g) { return g.t; });
    var tmin = Math.min.apply(null, tvals), tmax = Math.max.apply(null, tvals);
    var scatter = grid.map(function (g) {
      return { value: [Number(g.x.toFixed(2)), Number(g.y.toFixed(3)), Number(g.t.toFixed(2))], name: g.a.join('/') };
    });
    var markSeries = marks.map(function (m) {
      return {
        name: m.name, type: 'scatter', symbolSize: 13, z: 12,
        itemStyle: { color: m.color, borderColor: '#04121d', borderWidth: 2 },
        label: { show: true, position: m.pos || 'top', color: m.color, fontSize: 11, fontWeight: 700,
          formatter: m.name + ' ' + m.g.y.toFixed(2) + '%' },
        data: [[Number(m.g.x.toFixed(2)), Number(m.g.y.toFixed(3)), Number(m.g.t.toFixed(2))]],
        labelLayout: { moveOverlap: 'shiftY' },
        tooltip: { formatter: function () { return '<b>' + m.name + '</b><br>三产占比 ' + m.g.x.toFixed(1) + '% · 年均 ' + m.g.y.toFixed(2) + '% · 传导 ' + m.g.t.toFixed(1) + '%'; } }
      };
    });
    frontChart.setOption({
      backgroundColor: 'transparent',
      grid: { left: 54, right: 66, top: 30, bottom: 46 },
      legend: { show: false },
      visualMap: {
        min: Math.floor(tmin), max: Math.ceil(tmax), dimension: 2, orient: 'vertical', right: 6, top: 'middle', calculable: false,
        text: ['传导高', '传导低'], textStyle: { color: '#93a3b8', fontSize: 11 }, itemHeight: 110,
        inRange: { color: ['#38bdf8', '#a78bfa', '#fbbf24'] }
      },
      tooltip: {
        backgroundColor: '#0f1726', borderColor: '#28374f', textStyle: { color: '#e6edf7', fontSize: 12 },
        formatter: function (p) {
          if (!p.value || p.value.length < 3) return '';
          if (p.seriesName !== '分配组合') return p.seriesName + '<br>三产占比 ' + p.value[0] + '% · 年均 ' + p.value[1] + '% · 传导 ' + p.value[2] + '%';
          return '<b>分配 ' + p.name + '</b><br>2032 三产占比 ' + p.value[0] + '%<br>GDP 年均 ' + p.value[1] + '%<br>传导份额 ' + p.value[2] + '%';
        }
      },
      xAxis: {
        type: 'value', name: '2032 三产占比（%）', nameLocation: 'middle', nameGap: 28, nameTextStyle: { color: '#93a3b8', fontSize: 11 },
        axisLabel: { color: '#93a3b8', fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.45)' } }
      },
      yAxis: {
        type: 'value', name: 'GDP 年均（%）', nameTextStyle: { color: '#93a3b8', fontSize: 11 },
        axisLabel: { color: '#93a3b8', fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.55)' } },
        scale: true
      },
      series: [
        {
          name: '分配组合', type: 'scatter', symbolSize: 6,
          data: scatter, itemStyle: { opacity: 0.55 }, emphasis: { itemStyle: { opacity: 1 } }, z: 2
        },
        {
          name: '前沿（同三产占比下的最高年均）', type: 'line', data: front.map(function (p) { return [p.x, p.y]; }),
          lineStyle: { color: '#e2e8f0', width: 2, opacity: 0.85 }, itemStyle: { color: '#e2e8f0' },
          symbol: 'none', smooth: 0.15, z: 6,
          markLine: {
            silent: true, symbol: 'none',
            lineStyle: { color: '#8b9bb4', type: 'dashed', width: 1, opacity: 0.8 },
            label: { color: '#93a3b8', fontSize: 10, formatter: '1:5:4 参照 · 三产 40%' },
            data: [{ xAxis: 40 }]
          }
        }
      ].concat(markSeries)
    });
    frontChart.resize();
    window.addEventListener('resize', function () { frontChart.resize(); });
  }

  function foldFrontAt(x) {
    var best = null;
    front.forEach(function (p) { if (!best || Math.abs(p.x - x) < Math.abs(best.x - x)) best = p; });
    return best;
  }
  var d0 = pick([20, 45, 35]);
  var f0 = foldFrontAt(d0.x);
  var fMin = front.reduce(function (a, b) { return a.y < b.y ? a : b; });
  var fMax = front.reduce(function (a, b) { return a.y > b.y ? a : b; });
  var f30 = foldFrontAt(30), f40 = foldFrontAt(40);
  var gap = f0.y - d0.y;
  $('frontier-note').innerHTML = '前沿在切三产占比 30% → 40% 这一段：年均 ' +
    (f30 ? f30.y.toFixed(2) : '—') + '% → ' + (f40 ? f40.y.toFixed(2) : '—') + '%（代价 ' +
    (f30 && f40 ? (f30.y - f40.y).toFixed(2) : '—') + 'pp）——<b>“多要 10 点三产”在网格里就是拿增长换结构</b>。' +
    '默认盘（20/45/35）在 9 情景下平均 ' + d0.y.toFixed(2) + '%，同一三产占比附近前沿最高 ' + f0.y.toFixed(2) + '%，差 ' + gap.toFixed(2) +
    'pp：<b>这 ' + gap.toFixed(2) + 'pp 才是“改分配”在平均情景下能拿到的上限</b>，不比换外部景气（看龙卷风）大。' +
    '网格最低年均 ' + fMin.y.toFixed(2) + '%（三产 ' + fMin.x.toFixed(1) + '%），最高 ' + fMax.y.toFixed(2) + '%（三产 ' + fMax.x.toFixed(1) + '%）。';

  /* ---------- 03 九宫格 ---------- */
  var cells = [];
  exts.forEach(function (e) {
    rhos.forEach(function (r) {
      var m = M.simulate(Object.assign({}, BASE_IN, { ext: e, rho: r }));
      cells.push({ ext: e, rho: r, m: m, cagr: m.final.gdp_cagr * 100, st: overall(m) });
    });
  });
  var cmin = Math.min.apply(null, cells.map(function (c) { return c.cagr; }));
  var cmax = Math.max.apply(null, cells.map(function (c) { return c.cagr; }));
  var html = '<div class="hd"></div>' + rhos.map(function (r) {
    return '<div class="hd">ρ ' + r.toFixed(2) + (r === 0.55 ? '（中）' : r === 0.35 ? '（低）' : '（高）') + '</div>';
  }).join('');
  exts.forEach(function (e) {
    html += '<div class="hd">景气 · ' + e + '</div>';
    rhos.forEach(function (r) {
      var c = cells.filter(function (x) { return x.ext === e && x.rho === r; })[0];
      var t = (c.cagr - cmin) / Math.max(1e-9, cmax - cmin);
      var tint = t >= 0.5 ? 'rgba(52,211,153,' + (0.05 + (t - 0.5) * 0.5).toFixed(2) + ')' : 'rgba(248,113,113,' + (0.05 + (0.5 - t) * 0.5).toFixed(2) + ')';
      html += '<a class="cell" style="background:' + tint + '" href="tunnel.html#' + V12.encodeState({ allocation: { agri: 20, ind: 45, srv: 35 }, ext: e, rho: r, seed: 20261229 }) + '" title="带入 03 风洞">' +
        '<b>' + c.m.final.shares.map(function (x) { return x.toFixed(1); }).join('·') + '</b>' +
        '<span class="ss">年均 ' + c.cagr.toFixed(2) + '% · 传导 ' + (c.m.trans_share * 100).toFixed(1) + '%</span>' +
        '<span class="st">' + V12.chip(c.st) + '</span></a>';
    });
  });
  $('mx-scen').innerHTML = html;

  /* ---------- 04 边际回报表 ---------- */
  var moves = [
    { name: '工业 −10 → 三产 +10', a: [20, 35, 45] },
    { name: '农业 −10 → 三产 +10', a: [10, 45, 45] },
    { name: '工业 −10 → 农业 +10', a: [30, 35, 35] },
    { name: '三产 −10 → 工业 +10', a: [20, 55, 25] },
    { name: '农业 −10 → 工业 +10', a: [10, 55, 35] },
    { name: '三产 −10 → 农业 +10', a: [30, 45, 25] }
  ];
  var rowsM = moves.map(function (mv) {
    var m = M.simulate(Object.assign({}, BASE_IN, { allocation: { agri: mv.a[0], ind: mv.a[1], srv: mv.a[2] } }));
    return {
      name: mv.name, m: m,
      dCagr: (m.final.gdp_cagr - base.final.gdp_cagr) * 100,
      dSrv: m.final.shares[2] - base.final.shares[2],
      dTs: (m.trans_share - base.trans_share) * 100,
      st: overall(m), stBase: overall(base)
    };
  });
  function col(v) { return v > 0.001 ? 'color-green' : (v < -0.001 ? 'color-red' : 'color-dim'); }
  $('tbl-marginal').innerHTML = '<thead><tr><th>调整（推动力点）</th><th class="num">2032 结构</th><th class="num">Δ 年均</th><th class="num">Δ 三产占比</th><th class="num">Δ 传导</th><th>总体</th></tr></thead><tbody>' +
    rowsM.map(function (r) {
      return '<tr><td>' + r.name + '</td><td class="num">' + r.m.final.shares.map(function (x) { return x.toFixed(1); }).join(' : ') + '</td>' +
        '<td class="num ' + col(r.dCagr) + '">' + pp(r.dCagr) + '</td>' +
        '<td class="num ' + col(r.dSrv) + '">' + pp(r.dSrv) + '</td>' +
        '<td class="num ' + col(r.dTs) + '">' + pp(r.dTs) + '</td>' +
        '<td>' + V12.chip(r.st) + '</td></tr>';
    }).join('') + '</tbody>';

  /* ---------- 05 自动读法 ---------- */
  var topC = trows.slice().sort(function (a, b) { return b.span - a.span; });
  var t1 = topC[0], t2 = topC[1];
  var bestMove = rowsM.slice().sort(function (a, b) { return b.dCagr - a.dCagr; })[0];
  var bestSrv = rowsM.slice().sort(function (a, b) { return b.dSrv - a.dSrv; })[0];
  $('rules').innerHTML =
    '<li><b>先校准 ' + t1.name + '，再谈分配。</b>同一根参数低→高端，GDP 年均能差 ' + t1.span.toFixed(2) + 'pp（' + t2.name + ' 也有 ' + t2.span.toFixed(2) + 'pp）；而把 10 点推动力挪来挪去，最多也就 ' + Math.abs(bestMove.dCagr).toFixed(2) + 'pp。<b>不确定性的第一来源是设定，不是旋钮。</b></li>' +
    '<li><b>结构没有免费午餐。</b>有效前沿上三产占比 30%→40%，年均从 ' + (f30 ? f30.y.toFixed(2) : '—') + '% 降到 ' + (f40 ? f40.y.toFixed(2) : '—') + '%；要三产占比就得出增长，要增长就让二产占大头——1:5:4 的 40% 只是参照虚线，不在前沿的免费区里。</li>' +
    '<li><b>默认盘的问题不是“不够激进”，是“离前沿还差 ' + gap.toFixed(2) + 'pp”。</b>想抬三产占比，' + bestSrv.name + ' 能把三产占比抬 ' + pp(bestSrv.dSrv) + '（年均 ' + pp(bestSrv.dCagr) + '）；想当年均最高，试 ' + bestMove.name + '（年均 ' + pp(bestMove.dCagr) + '，三产占比 ' + pp(bestMove.dSrv) + '）。两者不可同时拿。</li>';

  /* ---------- 快照与蒙版位 ---------- */
  var snap = M.fnv1a(M.canonicalJson({ base: base.final, grid: grid.length, param: specs.length }));
  $('sens-snapshot').textContent = '快照 id：' + snap + ' · 绑定 data.v12.20261229 · seed 20261229 · 本页不联网、不算达标概率。';
  $('internal-07-text').textContent = '内网复核待回填（蒙版位）。建议复核顺序：① 龙卷风 Top1–2 参数的公开证据；② 前沿在 30%–40% 三产段是否稳健；③ 九宫格里四态翻转的格子。';
})();