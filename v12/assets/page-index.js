/* 01 结论页逻辑：一句话判断 + 四态 + 1 个核心差距数 + 三产份额轨迹带（对照 10/50/40 参照虚线）+ 三张体检灯 + 盲测窄条 */
(function () {
  'use strict';
  V12.mountChrome('index');
  var M = V12Model, P = V12.palette();
  var m = M.simulate();
  var f = m.final, c = {}, i;
  m.criteria.forEach(function (x) { c[x.id] = x.state; });

  function headline() {
    if (c.engine === '警惕') return '二产发动机快熄火了：三产占比再高也是空转，先救二产。';
    if (c.cost === '警惕') return '二产冲得快、三产配套欠账，已经踩刹车：先补配套再提速。';
    if (c.chain === '高兴') return '工业传导接上了三产，链条成色不错：保持分散，盯住投入代价。';
    if (c.base === '警惕') return '总盘子太紧，家底和饭碗都在缩：先保总量，再谈结构。';
    return '工业在长、三产传导还弱：眼下更该补配套，而不是硬拧结构。';
  }
  function overall() {
    var st = '高兴';
    if (m.criteria.some(function (x) { return x.state === '警惕'; })) st = '警惕';
    else if (m.criteria.some(function (x) { return x.state === '好奇'; })) st = '好奇';
    return st;
  }

  document.getElementById('headline').textContent = headline();
  var ov = overall();
  document.getElementById('overall').innerHTML = '总体状态 ' + V12.chip(ov) + ' &nbsp;四把尺子：' +
    m.criteria.map(function (x) { return '<span style="white-space:nowrap">' + x.name + ' ' + V12.chip(x.state) + '</span>'; }).join(' ') +
    ' <span style="white-space:nowrap">就业与收入 ' + V12.chip('不知道') + '</span>';

  /* ---- 顶部 KPI 简报带（v12.1）：五个数先给结论 ---- */
  document.getElementById('kpi-struct').textContent = f.shares.map(function (x) { return x.toFixed(1); }).join(' : ');
  document.getElementById('kpi-cagr').textContent = (f.gdp_cagr * 100).toFixed(2) + '%';
  document.getElementById('kpi-cagr-s').textContent = '2032 GDP ' + Math.round(f.gdp) + ' 亿元（2025 为 1005.45）';
  document.getElementById('kpi-m1').textContent = '×' + f.multiples[0].toFixed(2);
  document.getElementById('kpi-ts').textContent = (m.trans_share * 100).toFixed(1) + '%';
  document.getElementById('kpi-state').innerHTML = V12.chip(ov);

  document.getElementById('core-gap').textContent = (m.trans_share * 100).toFixed(1) + '%';
  document.getElementById('core-gap-note').innerHTML = '三产年均增速 ' + V12.pct(f.avg_g[2]) + ' 里，只有 ' + V12.pct(m.decomp_avg.trans) +
    ' 个百分点来自工业扩张的滞后传导。判据参照线 25%。<br><span style="color:var(--faint)">不是“离 1:5:4 还差多少”——这里不量那个。</span>';

  /* ---- 三张体检灯 ---- */
  var lamps = [];
  var diff = (f.avg_g[2] - f.avg_g[1]) * 100;
  var dState = diff >= 2 ? '高兴' : (diff <= -3 ? '警惕' : '好奇');
  lamps.push({
    name: '增速差', state: dState,
    text: '三产年均 ' + V12.pct(f.avg_g[2]) + '，二产 ' + V12.pct(f.avg_g[1]) + '，差 ' + diff.toFixed(1) + ' 个百分点。' + (dState === '高兴' ? '三产在追。' : (dState === '警惕' ? '二产甩开三产太远，结构在往二产偏。' : '三产还没追上，二产也没甩开。'))
  });
  lamps.push({
    name: '二产失速', state: c.engine,
    text: '2032 年二产增速 ' + V12.pct(f.last_g[1]) + '，绝对值为 2025 年的 ' + f.multiples[1].toFixed(2) + ' 倍。'
  });
  var m1State = f.multiples[0] < 1.0 ? '警惕' : (f.multiples[0] >= 1.2 ? '高兴' : '好奇');
  lamps.push({
    name: '一产缩水', state: m1State,
    text: '一产绝对值是 2025 年的 ' + f.multiples[0].toFixed(2) + ' 倍。' + (m1State === '高兴' ? '没缩水。' : (m1State === '警惕' ? '缩水了。' : '勉强持平。'))
  });
  document.getElementById('lamps').innerHTML = lamps.map(function (l) {
    return '<div class="crit ' + V12.stateClass(l.state) + '"><div class="crit-head"><span class="crit-name">' + l.name + '</span>' + V12.chip(l.state) + '</div><div class="crit-text">' + l.text + '</div></div>';
  }).join('');

  /* ---- 三产份额轨迹带 + 10/50/40 参照虚线 ---- */
  var chart = V12.guardChart(document.getElementById('chart-share'));
  if (chart) {
    var years = m.years.map(function (y) { return y.year; });
    var mc = M.mcSimulate(m.inputs, 1200, m.meta.seed);
    var colors = ['#4ade80', '#60a5fa', '#fbbf24'];
    var names = ['一产', '二产', '三产'];
    var series = [];
    for (i = 0; i < 3; i++) {
      (function (idx) {
        series.push({
          name: names[idx] + '·P10', type: 'line', stack: 'band' + idx, data: years.map(function (_, j) {
            return j === 0 ? m.base.shares[idx] : mc.shares[idx].p10;
          }), lineStyle: { opacity: 0 }, symbol: 'none', silent: true, tooltip: { show: false },
          areaStyle: { opacity: 0 }, z: 1, legendHoverLink: false
        });
        series.push({
          name: names[idx] + '·P10–P90', type: 'line', stack: 'band' + idx, data: years.map(function (_, j) {
            return j === 0 ? 0 : (mc.shares[idx].p90 - mc.shares[idx].p10);
          }), lineStyle: { opacity: 0 }, symbol: 'none', silent: true, tooltip: { show: false },
          areaStyle: { color: colors[idx], opacity: 0.10 }, z: 1, legendHoverLink: false
        });
      })(i);
    }
    for (i = 0; i < 3; i++) {
      (function (idx) {
        var s = {
          name: names[idx], type: 'line', data: m.years.map(function (y) { return y.shares[idx]; }),
          lineStyle: { width: 2.6, color: colors[idx] }, itemStyle: { color: colors[idx] },
          symbol: 'circle', symbolSize: 5, smooth: 0.25, z: 5,
          emphasis: { focus: 'series' }
        };
        if (idx === 0) {
          s.markLine = {
            silent: true, symbol: 'none',
            lineStyle: { color: '#8b9bb4', type: 'dashed', width: 1, opacity: 0.7 },
            label: { color: '#93a3b8', fontSize: 10, position: 'insideEndTop' },
            data: [
              { yAxis: 10, label: { formatter: '10 · 1:5:4 参照' } },
              { yAxis: 50, label: { formatter: '50 · 1:5:4 参照' } },
              { yAxis: 40, label: { formatter: '40 · 1:5:4 参照' } }
            ]
          };
        }
        series.push(s);
      })(i);
    }
    chart.setOption({
      backgroundColor: 'transparent',
      color: colors,
      grid: { left: 44, right: 22, top: 30, bottom: 56 },
      legend: { bottom: 0, textStyle: { color: '#93a3b8', fontSize: 11 }, itemWidth: 14, itemHeight: 8,
        data: ['一产', '二产', '三产'] },
      tooltip: {
        trigger: 'axis', backgroundColor: '#0f1726', borderColor: '#28374f', textStyle: { color: '#e6edf7', fontSize: 12 },
        formatter: function (ps) {
          var yr = ps[0].axisValue;
          var lines = [yr + ' 年（【模】）'];
          ps.forEach(function (p) {
            if (p.seriesName.indexOf('·') >= 0) return;
            lines.push(p.marker + p.seriesName + ' ' + Number(p.value).toFixed(2) + '%');
          });
          return lines.join('<br>');
        }
      },
      xAxis: { type: 'category', data: years, boundaryGap: false, axisLine: { lineStyle: { color: '#28374f' } }, axisLabel: { color: '#93a3b8', fontSize: 11 } },
      yAxis: { type: 'value', min: 0, max: 65, axisLabel: { color: '#93a3b8', fontSize: 11, formatter: '{value}%' }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.55)' } } },
      series: series
    });
    window.addEventListener('resize', function () { chart.resize(); });
  }

  /* ---- 盲测窄条 ---- */
  var sealed = null;
  try { sealed = JSON.parse(localStorage.getItem('v12_blind_2026') || 'null'); } catch (e) { sealed = null; }
  var bs = document.getElementById('blind-status');
  if (sealed && sealed.sealed) {
    bs.textContent = '已密封待揭晓（本地/课堂模式，未联网计票）';
    bs.className = 'color-amber';
  } else {
    bs.textContent = '未密封';
    bs.className = 'color-dim';
  }

  /* ---- 内网研判蒙版位 ---- */
  document.getElementById('snapshot-line').textContent = '快照 id：' + M.fnv1a(M.canonicalJson(m)) +
    ' · 绑定 data.v12.20261229 · 内网研判回填后显示在此；数字始终来自本地模型，不来自 AI 文字。';
  document.getElementById('internal-text').innerHTML =
    '内网研判待回填（蒙版位）。回填流程：① 运行 <span class="mono">yutai_ai.py draft</span> 生成任务信封 → ② 内网 AI 回复存 <span class="mono">reply.txt</span> → ③ <span class="mono">receive</span> 过三道代码硬闸 → ④ 通过后才把研判粘到此处。本页不自撰冒充内网。';
})();