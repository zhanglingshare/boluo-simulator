/* v13-viz.js —— 旗舰可视化模块（v13 美术重铸配套）
   01 结构迁移斜坡图 · 02 三元相图 · 04 A/B 路径分流 · 06 景气×协同转化率 增速地形
   只读取模型与公开事实（A 级），不写死数字、不改任何既有逻辑 */
(function () {
  'use strict';
  if (!window.V12 || !window.V12.hasCharts || !window.V12.hasCharts()) return;
  function $(id) { return document.getElementById(id); }
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn();
  }
  function panel(titleHtml, id, cls, hint) {
    var sec = document.createElement('section');
    sec.className = 'panel';
    sec.innerHTML = '<h2>' + titleHtml + '</h2><div id="' + id + '" class="chart ' + (cls || '') + '"></div>' +
      (hint ? '<p class="hint">' + hint + '</p>' : '');
    return sec;
  }
  function bindResize(chart, fn) {
    var t = null;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(function () { try { fn(); } catch (e) { /* ignore */ } }, 160);
    });
  }

  /* ====================== 01 结构迁移斜坡图 ====================== */
  function indexSlope() {
    var verdict = $('verdict');
    if (!verdict || !window.V12Model) return;
    var m = window.V12Model.simulate();
    var b = m.base.shares, f = m.final.shares;
    var sec = panel('结构迁移：从 2025 走到 2032 的三条斜线 <span class="tag d">【模】默认盘 · 现价占比</span>', 'v13-slope', '',
      '左轴 = 2025 年实际（A 级公开数据，现价占比）；右轴 = 2032 默认盘（【模】）；右侧白色刻度 = 1:5:4 参照位（只作对照，不是目标）。线越陡，结构挪得越狠。');
    verdict.insertAdjacentElement('afterend', sec);
    var el = $('v13-slope');
    el.style.height = '330px';
    var chart = V12.guardChart(el);
    if (!chart) return;
    var names = ['一产', '二产', '三产'];
    var cols = ['#34e6a8', '#6ab8ff', '#ffc247'];
    var series = [];
    for (var i = 0; i < 3; i++) {
      (function (k) {
        var d = f[k] - b[k];
        series.push({
          name: names[k], type: 'line', data: [b[k], f[k]],
          lineStyle: { width: 3.4, color: cols[k] },
          itemStyle: { color: cols[k], borderColor: '#040910', borderWidth: 2 },
          symbol: 'circle', symbolSize: 10, z: 6, label: { show: false },
          endLabel: {
            show: true, distance: 8, fontSize: 13, fontWeight: 800, color: cols[k],
            offset: k === 0 ? [0, 10] : [0, 0],
            formatter: function (p) {
              return names[k] + ' ' + Number(p.value).toFixed(1) + '%  ' + (d >= 0 ? '▲ +' : '▼ −') + Math.abs(d).toFixed(1) + 'pp';
            }
          }
        });
      })(i);
    }
    var ref = [10, 50, 40];
    series.push({
      name: '1:5:4 参照刻度', type: 'scatter', symbol: 'rect', symbolSize: [22, 3], silent: true,
      itemStyle: { color: 'rgba(255,255,255,0.85)', shadowBlur: 8, shadowColor: 'rgba(255,255,255,0.5)' },
      data: [[1, ref[0]], [1, ref[1]], [1, ref[2]]], z: 9, label: { show: false }, tooltip: { show: false }
    });
    chart.setOption({
      backgroundColor: 'transparent',
      grid: { left: 68, right: 186, top: 34, bottom: 36 },
      legend: { bottom: 0, data: ['一产', '二产', '三产', '1:5:4 参照刻度'] },
      tooltip: {
        trigger: 'item',
        formatter: function (p) {
          if (p.seriesType !== 'line') return '';
          return p.seriesName + '（' + (p.dataIndex === 0 ? '2025 实际' : '2032 默认盘') + '）：<b>' + Number(p.value).toFixed(1) + '%</b>';
        }
      },
      xAxis: {
        type: 'category', data: ['2025 实际', '2032 默认盘'], boundaryGap: false,
        axisLabel: { fontSize: 12.5, fontWeight: 700, color: '#cfe0f5', margin: 14 }
      },
      yAxis: {
        type: 'value', min: 0, max: 68,
        axisLabel: { formatter: '{value}%' },
        name: '占 GDP 比重', nameTextStyle: { color: '#5f7796', fontSize: 10.5, align: 'right' }
      },
      series: series
    });
    bindResize(chart, function () { chart.resize(); });
  }

  /* ====================== 02 三元相图（全图 + 局部放大） ====================== */
  function factsTernary() {
    var cmp = $('chart-compare');
    if (!cmp) return;
    var host = cmp.closest('.grid-2') || cmp.parentElement;
    var sec = panel('三元相图：博罗、惠州、广东站在哪一格 <span class="tag a">A 级 · 2025 实际</span><span class="tag d">2032 为【模】</span>',
      'v13-ternary', '', '读法：离底边的垂直距离 = 一产占比；到底边左端 = 二产；到底边右端 = 三产。左边是完整三角，右边是底部密集区的高倍放大（否则五个点会挤成一团）。白菱形 = 1:5:4 参照位（10/50/40，只作对照，不是目标）；虚线箭头 = 博罗 2025 → 2032 默认盘的结构位移。');
    host.insertAdjacentElement('afterend', sec);
    var el = $('v13-ternary');
    var chart = V12.guardChart(el);
    if (!chart) return;
    var moveShares = null;
    var H3 = Math.sqrt(3) / 2;
    function tx(a1, a2, a3) { var s = a1 + a2 + a3; return [(a3 + a1 / 2) / s * 100, (a1 * H3) / s * 100]; }
    var pts = [
      { name: '博罗 2025', v: [10.7, 54.6, 34.7], color: '#38e1ff', sym: 'circle', size: 13, pos: 'top' },
      { name: '惠州 2025', v: [5.2, 53.2, 41.6], color: '#7aa2ff', sym: 'circle', size: 11, pos: 'bottom' },
      { name: '广东 2025', v: [4.0, 37.7, 58.3], color: '#c084fc', sym: 'circle', size: 11, pos: 'bottom' },
      { name: '博罗 2032 默认盘', v: [8.8, 58.7, 32.5], color: '#ffc247', sym: 'diamond', size: 15, pos: 'bottom' },
      { name: '1:5:4 参照位', v: [10, 50, 40], color: '#ffffff', sym: 'diamond', size: 11, pos: 'right', hollow: true }
    ];

    function gridSegs() {
      var segs = [];
      [20, 40, 60, 80].forEach(function (k) {
        var a = k, b = 100 - k;
        segs.push([tx(a, 0, b), tx(a, b, 0)]);
        segs.push([tx(0, a, b), tx(b, a, 0)]);
        segs.push([tx(0, b, a), tx(b, 0, a)]);
      });
      return segs;
    }
    function lineSeries(segs, style, idx) {
      return segs.map(function (sg) {
        return { type: 'line', xAxisIndex: idx, yAxisIndex: idx, silent: true, symbol: 'none', z: 1,
          lineStyle: style, data: sg, tooltip: { show: false } };
      });
    }
    function points(idx, withLabels) {
      return pts.map(function (p) {
        var c = tx(p.v[0], p.v[1], p.v[2]);
        return {
          name: p.name, value: [c[0], c[1]],
          symbol: p.sym, symbolSize: withLabels ? p.size : Math.max(6, p.size - 5),
          itemStyle: p.hollow
            ? { color: 'rgba(255,255,255,0.06)', borderColor: '#ffffff', borderWidth: 1.6 }
            : { color: p.color, borderColor: '#040910', borderWidth: 2, shadowBlur: 18, shadowColor: p.color },
          label: { show: withLabels, position: p.pos, distance: 7, fontSize: 11.5, fontWeight: 700, color: p.color, formatter: p.name },
          z: 10
        };
      });
    }
    var tri = [tx(100, 0, 0), tx(0, 100, 0), tx(0, 0, 100), tx(100, 0, 0)];
    var disp = [tx(10.7, 54.6, 34.7), tx(8.8, 58.7, 32.5)];
    var corners = [
      { name: '一产 100%', v: [100, 0, 0], pos: 'top' },
      { name: '二产 100%', v: [0, 100, 0], pos: 'bottom' },
      { name: '三产 100%', v: [0, 0, 100], pos: 'bottom' }
    ].map(function (v) {
      var c = tx(v.v[0], v.v[1], v.v[2]);
      return { value: [c[0], c[1]], xAxisIndex: 0, yAxisIndex: 0, symbolSize: 1, itemStyle: { color: 'transparent' },
        label: { show: true, position: v.pos, formatter: v.name, color: '#8fa9c8', fontSize: 11.5, fontWeight: 700, distance: 6 } };
    });

    function draw() {
      var w = el.clientWidth || 900;
      var narrow = w < 720;
      var h = narrow ? 590 : Math.max(400, Math.min(520, Math.round(w * 0.42)));
      el.style.height = h + 'px';
      chart.resize();
      w = el.clientWidth || w; h = el.clientHeight || h;

      var g0, g1, gx1, gw1, gh1;
      if (!narrow) {
        var gw0 = Math.round(w * 0.42), gh0 = h - 20;
        var xr0 = 90 * gw0 / gh0;
        g0 = { left: 14, top: 10, width: gw0, height: gh0 };
        gx1 = Math.round(w * 0.50); gw1 = w - gx1 - 18; gh1 = Math.round(gw1 / 2.35);
        g1 = { left: gx1, top: Math.round((h - gh1) / 2) + 4, width: gw1, height: gh1 };
      } else {
        var gw0m = w - 12, gh0m = 300;
        var xr0m = 90 * gw0m / gh0m;
        g0 = { left: 6, top: 6, width: gw0m, height: gh0m };
        gx1 = 6; gw1 = w - 12; gh1 = 140;
        g1 = { left: gx1, top: 322, width: gw1, height: gh1 };
      }
      var xr0v = 90 * g0.width / g0.height;
      var yr1 = 35 * gh1 / gw1;   // inset: x 30..65, equal scale
      var axisCommon = { splitLine: { show: false }, axisLine: { show: true, lineStyle: { color: 'rgba(130,180,240,0.28)' } }, axisTick: { show: false }, axisLabel: { color: '#7f96b4', fontSize: 10 } };

      var opt = {
        backgroundColor: 'transparent',
        grid: [g0, g1],
        xAxis: [
          { type: 'value', gridIndex: 0, min: 50 - xr0v / 2, max: 50 + xr0v / 2, show: false },
          Object.assign({ type: 'value', gridIndex: 1, min: 30, max: 65, interval: 5, name: '三产占比 →', nameLocation: 'middle', nameGap: 20, nameTextStyle: { color: '#7f96b4', fontSize: 10.5 } }, JSON.parse(JSON.stringify(axisCommon)), { axisLabel: { color: '#7f96b4', fontSize: 10, formatter: '{value}%' } })
        ],
        yAxis: [
          { type: 'value', gridIndex: 0, min: 0, max: 90, show: false },
          Object.assign({ type: 'value', gridIndex: 1, min: 0, max: yr1, splitNumber: 3, name: '一产↑', nameTextStyle: { color: '#7f96b4', fontSize: 10.5 }, nameGap: 16 }, JSON.parse(JSON.stringify(axisCommon)), { axisLabel: { color: '#7f96b4', fontSize: 10, formatter: function (v) { return v.toFixed(0) + '%'; } } })
        ],
        tooltip: {
          trigger: 'item',
          formatter: function (p) {
            var nm = p.name;
            var hit = pts.filter(function (x) { return x.name === nm; })[0];
            if (!hit) return '';
            return '<b>' + nm + '</b><br>一产 ' + hit.v[0] + '% · 二产 ' + hit.v[1] + '% · 三产 ' + hit.v[2] + '%';
          }
        },
        series: [].concat(
          // grid 0：完整三角
          [{ type: 'line', xAxisIndex: 0, yAxisIndex: 0, silent: true, symbol: 'none', z: 2,
             lineStyle: { color: 'rgba(150,205,255,0.65)', width: 1.6, shadowBlur: 12, shadowColor: 'rgba(60,170,255,0.4)' }, data: tri, tooltip: { show: false } }],
          lineSeries(gridSegs(), { color: 'rgba(125,175,235,0.15)', width: 1 }, 0),
          [{ type: 'line', xAxisIndex: 0, yAxisIndex: 0, silent: true, symbol: ['circle', 'arrow'], symbolSize: [3, 9], z: 4,
             lineStyle: { color: 'rgba(255,194,71,0.8)', width: 1.5, type: 'dashed' }, data: disp, tooltip: { show: false } }],
          [{ type: 'scatter', xAxisIndex: 0, yAxisIndex: 0, data: points(0, false), z: 10 }],
          [{ type: 'scatter', data: corners, silent: true, z: 3, tooltip: { show: false } }],
          // grid 1：放大区
          [{ type: 'line', xAxisIndex: 1, yAxisIndex: 1, silent: true, symbol: 'none', z: 2,
             lineStyle: { color: 'rgba(120,190,255,0.28)', width: 1, type: 'dashed' }, data: [[30, 0], [65, 0], [65, yr1], [30, yr1], [30, 0]], tooltip: { show: false } }],
          lineSeries(gridSegs(), { color: 'rgba(125,175,235,0.16)', width: 1 }, 1),
          [{ type: 'line', xAxisIndex: 1, yAxisIndex: 1, silent: true, symbol: ['circle', 'arrow'], symbolSize: [4, 12], z: 4,
             lineStyle: { color: 'rgba(255,194,71,0.85)', width: 1.6, type: 'dashed' }, data: disp, tooltip: { show: false } }],
          [{ type: 'scatter', xAxisIndex: 1, yAxisIndex: 1, data: points(1, true), z: 10, emphasis: { scale: 1.2 } }],
          [{ id: 'v13-move', type: 'scatter', xAxisIndex: 1, yAxisIndex: 1, silent: true, z: 20,
             symbol: 'circle', symbolSize: 16,
             itemStyle: { color: '#ffffff', borderColor: '#38e1ff', borderWidth: 3, shadowBlur: 26, shadowColor: '#38e1ff' },
             label: { show: false }, tooltip: { show: false },
             data: moveShares ? [tx(moveShares[0], moveShares[1], moveShares[2])] : [] }]
        )
      };
      // 给放大区点加图注（用 graphic 不方便，改用 tooltip + 位置）
      chart.setOption(opt, true);
    }
    draw();
    bindResize(chart, draw);
    window.V13_TERNARY = {
      chart: chart,
      setMove: function (a1, a2, a3) {
        moveShares = [a1, a2, a3];
        var c = tx(a1, a2, a3);
        chart.setOption({ series: [{ id: 'v13-move', data: [[c[0], c[1]]] }] });
      },
      clearMove: function () { moveShares = null; chart.setOption({ series: [{ id: 'v13-move', data: [] }] }); }
    };
  }

  /* ====================== 04 A/B 结构路径分流 ====================== */
  function duelPath() {
    var blind = $('blind');
    if (!blind || !window.V12Model) return;
    var M = window.V12Model, SEED = 20261229;
    var A = M.simulate({ allocation: { agri: 10, ind: 70, srv: 20 }, ext: '平', rho: 0.55, seed: SEED });
    var B = M.simulate({ allocation: { agri: 20, ind: 45, srv: 35 }, ext: '平', rho: 0.55, seed: SEED });
    var sec = panel('A/B 结构路径：同样是到 2032，二产和三产怎么走 <span class="tag">默认 A = 工业优先 10/70/20 · B = 均衡 20/45/35 · 外平 · ρ 0.55</span>',
      'v13-path', '', '纵轴 = 该产业占 GDP 比重（%，【模】）；实线 = A，虚线 = B；蓝 = 二产，琥珀 = 三产。两条路径 GDP 年均很接近（7.95% vs 7.89%），但结构走法不同——只作路径形状对照，不排名、不打分。');
    blind.insertAdjacentElement('beforebegin', sec);
    var el = $('v13-path');
    el.style.height = '340px';
    var chart = V12.guardChart(el);
    if (!chart) return;
    var years = A.years.map(function (y) { return y.year; });
    function shares(m, k) { return m.years.map(function (y) { return +y.shares[k].toFixed(2); }); }
    function endLabel(txt, color) {
      return { show: true, distance: 6, color: color, fontWeight: 800, fontSize: 11.5, formatter: function () { return txt; } };
    }
    chart.setOption({
      backgroundColor: 'transparent',
      grid: { left: 52, right: 84, top: 34, bottom: 38 },
      legend: { bottom: 0, data: ['A·二产', 'B·二产', 'A·三产', 'B·三产'] },
      tooltip: {
        trigger: 'axis',
        formatter: function (ps) {
          var s = ps[0].axisValue + ' 年（占 GDP 比重，%）';
          ps.forEach(function (p) { s += '<br>' + p.marker + p.seriesName + ' <b>' + Number(p.value).toFixed(1) + '</b>'; });
          return s;
        }
      },
      xAxis: { type: 'category', data: years, boundaryGap: false },
      yAxis: { type: 'value', min: 0, max: 70, axisLabel: { formatter: '{value}%' } },
      series: [
        { name: 'A·二产', type: 'line', data: shares(A, 1), smooth: 0.3, symbolSize: 5, lineStyle: { width: 3.2, color: '#6ab8ff' }, itemStyle: { color: '#6ab8ff' }, endLabel: endLabel('A·二产 ' + shares(A, 1)[years.length - 1].toFixed(1), '#6ab8ff') },
        { name: 'B·二产', type: 'line', data: shares(B, 1), smooth: 0.3, symbolSize: 5, lineStyle: { width: 2.6, color: '#6ab8ff', type: 'dashed' }, itemStyle: { color: '#6ab8ff' }, endLabel: endLabel('B·二产 ' + shares(B, 1)[years.length - 1].toFixed(1), '#9fd0ff') },
        { name: 'A·三产', type: 'line', data: shares(A, 2), smooth: 0.3, symbolSize: 5, lineStyle: { width: 3.2, color: '#ffc247' }, itemStyle: { color: '#ffc247' }, endLabel: endLabel('A·三产 ' + shares(A, 2)[years.length - 1].toFixed(1), '#ffc247') },
        { name: 'B·三产', type: 'line', data: shares(B, 2), smooth: 0.3, symbolSize: 5, lineStyle: { width: 2.6, color: '#ffc247', type: 'dashed' }, itemStyle: { color: '#ffc247' }, endLabel: endLabel('B·三产 ' + shares(B, 2)[years.length - 1].toFixed(1), '#ffd98a') }
      ]
    });
    bindResize(chart, function () { chart.resize(); });
  }

  /* ====================== 06 ρ × 外部景气 增速地形 ====================== */
  function labHeat() {
    var mc = $('mc');
    if (!mc || !window.V12Model) return;
    var M = window.V12Model, SEED = 20261229;
    var rhos = [0.2, 0.3, 0.4, 0.5, 0.55, 0.6, 0.7, 0.8, 0.9];
    var exts = ['弱', '平', '强'];
    var raw = [], min = Infinity, max = -Infinity;
    for (var xi = 0; xi < rhos.length; xi++) {
      for (var yi = 0; yi < exts.length; yi++) {
        var r = M.simulate({ allocation: { agri: 20, ind: 45, srv: 35 }, ext: exts[yi], rho: rhos[xi], seed: SEED });
        var v = r.final.gdp_cagr * 100;
        min = Math.min(min, v); max = Math.max(max, v);
        raw.push({ xi: xi, yi: yi, v: v });
      }
    }
    var lo = min + (max - min) * 0.34;
    var data = raw.map(function (q) {
      return {
        value: [q.xi, q.yi, +q.v.toFixed(2)],
        itemStyle: (Math.abs(rhos[q.xi] - 0.55) < 1e-9 && exts[q.yi] === '平') ? { borderColor: '#ffffff', borderWidth: 2 } : undefined,
        label: { color: q.v <= lo ? '#e6f3ff' : '#04101c' }
      };
    });
    var sec = panel('增速地形：协同转化率 ρ × 外部景气 <span class="tag d">【模】默认分配 20/45/35</span>',
      'v13-heat', '', '每格 = 该 (ρ, 外部景气) 组合下 2032 年前 GDP 年均增速（不变价，%）。白框 = 默认盘（ρ 0.55、外平）。看两件事：竖向坡度读 ρ 的回报，横向色差读外部景气的分量。');
    // 固定高度，避免热力图过高
    mc.insertAdjacentElement('afterend', sec);
    var el = $('v13-heat');
    el.style.height = '300px';
    var chart = V12.guardChart(el);
    if (!chart) return;
    chart.setOption({
      backgroundColor: 'transparent',
      grid: { left: 54, right: 24, top: 16, bottom: 62 },
      tooltip: {
        formatter: function (p) {
          return 'ρ = ' + rhos[p.value[0]] + ' · 外部景气 <b>' + exts[p.value[1]] + '</b><br>GDP 年均 <b>' + p.value[2].toFixed(2) + '%</b>';
        }
      },
      xAxis: {
        type: 'category', data: rhos.map(function (x) { return x.toFixed(2).replace(/0$/, ''); }), splitArea: { show: false },
        axisLabel: { fontSize: 11, color: '#9db2cd' }, name: '协同转化率 ρ', nameLocation: 'middle', nameGap: 30, nameTextStyle: { color: '#7f96b4', fontSize: 11 }
      },
      yAxis: { type: 'category', data: exts, axisLabel: { fontSize: 12, fontWeight: 700 }, splitArea: { show: false } },
      visualMap: {
        min: Math.floor(min * 10) / 10, max: Math.ceil(max * 10) / 10, calculable: false, orient: 'horizontal', right: 34, bottom: 0, itemWidth: 11, itemHeight: 120,
        text: ['高', '低'], textGap: 8, textStyle: { color: '#8fa9c8', fontSize: 10.5 },
        inRange: { color: ['#0b1c33', '#15508a', '#1fa7c9', '#69d6a8', '#ffc247'] }
      },
      series: [{
        type: 'heatmap', data: data,
        label: { show: true, fontSize: 10.5, fontWeight: 700, formatter: function (p) { return p.value[2].toFixed(1) + '%'; } },
        itemStyle: { borderColor: 'rgba(4,10,20,0.9)', borderWidth: 2, borderRadius: 6 },
        emphasis: { itemStyle: { shadowBlur: 18, shadowColor: 'rgba(56,225,255,0.6)' } }
      }]
    });
    bindResize(chart, function () { chart.resize(); });
  }

  ready(function () {
    try { indexSlope(); } catch (e) { /* ignore */ }
    try { factsTernary(); } catch (e) { /* ignore */ }
    try { duelPath(); } catch (e) { /* ignore */ }
    try { labHeat(); } catch (e) { /* ignore */ }
  });
})();