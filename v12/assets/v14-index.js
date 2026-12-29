/* v14-index.js —— 01 试拧盘：只拨三产推动力，首屏数字 / 3D 塔 / 结构轨迹 / 判词 / KPI 实时联动 */
(function () {
  'use strict';
  var V12 = window.V12, M = window.V12Model;
  if (!V12 || !M) return;
  var $ = function (id) { return document.getElementById(id); };
  var verdict = $('verdict');
  var hero = $('hero-stage');
  if (!verdict || !hero) return;
  V12.mountChrome && null; // 顶栏已由页面脚本挂载

  var SEED = 20261229;
  var cur = { srv: 35 };
  var chart = null;
  var pending = false;

  /* ---------- 面板 ---------- */
  var sec = document.createElement('section');
  sec.className = 'panel v14-panel';
  sec.id = 'v14-try';
  sec.innerHTML =
    '<h2>试拧一下：只动三产推动力，看 2032 怎么变 <span class="tag">农业固定 20 点 · 工业自动让位</span></h2>' +
    '<div class="v14-ctrl">' +
      '<div class="v14-slider"><span class="v14-lab">三产推动力</span>' +
        '<input id="v14-srv" type="range" min="10" max="60" step="1" value="35" aria-label="三产推动力点数">' +
        '<b id="v14-srv-v" class="v14-val">35 点</b></div>' +
      '<div class="seg v14-presets" id="v14-presets">' +
        '<button type="button" data-srv="35" class="on">默认盘 20/45/35</button>' +
        '<button type="button" data-srv="20">工业优先 20/60/20</button>' +
        '<button type="button" data-srv="30">均衡 20/50/30</button>' +
        '<button type="button" data-srv="40">三产加力 20/40/40</button>' +
      '</div>' +
      '<span class="v14-badge" id="v14-badge">当前 = 默认盘</span>' +
    '</div>' +
    '<p class="hint">只做实时试算，不改默认盘、不打分；1:5:4 仍只作参照虚线，不计算达标概率。</p>';
  verdict.insertAdjacentElement('afterend', sec);

  var slider = $('v14-srv'), srvv = $('v14-srv-v'), badge = $('v14-badge'), presets = $('v14-presets');

  function setBadge() {
    var off = cur.srv !== 35;
    badge.textContent = off ? ('偏离默认盘：工业 ' + (80 - cur.srv) + ' · 三产 ' + cur.srv) : '当前 = 默认盘';
    badge.classList.toggle('off', off);
    Array.prototype.forEach.call(presets.children, function (b) {
      b.classList.toggle('on', Number(b.getAttribute('data-srv')) === cur.srv);
    });
  }

  function buildOption(m, mc) {
    var years = m.years.map(function (y) { return y.year; });
    var colors = ['#4ade80', '#60a5fa', '#fbbf24'];
    var names = ['一产', '二产', '三产'];
    var series = [], i;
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
          symbol: 'circle', symbolSize: 5, smooth: 0.25, z: 5, emphasis: { focus: 'series' }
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
    return {
      backgroundColor: 'transparent',
      color: colors,
      grid: { left: 44, right: 22, top: 30, bottom: 56 },
      legend: { bottom: 0, textStyle: { color: '#93a3b8', fontSize: 11 }, itemWidth: 14, itemHeight: 8, data: ['一产', '二产', '三产'] },
      tooltip: {
        trigger: 'axis', backgroundColor: '#0f1726', borderColor: '#28374f', textStyle: { color: '#e6edf7', fontSize: 12 },
        formatter: function (ps) {
          var yr = ps[0].axisValue, lines = [yr + ' 年（【模】）'];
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
    };
  }

  function headlineOf(c) {
    if (c.engine === '警惕') return '二产发动机快熄火了：三产占比再高也是空转，先救二产。';
    if (c.cost === '警惕') return '二产冲得快、三产配套欠账，已经踩刹车：先补配套再提速。';
    if (c.chain === '高兴') return '工业传导接上了三产，链条成色不错：保持分散，盯住投入代价。';
    if (c.base === '警惕') return '总盘子太紧，家底和饭碗都在缩：先保总量，再谈结构。';
    return '工业在长、三产传导还弱：眼下更该补配套，而不是硬拧结构。';
  }
  function overallOf(m) {
    if (m.criteria.some(function (x) { return x.state === '警惕'; })) return '警惕';
    if (m.criteria.some(function (x) { return x.state === '好奇'; })) return '好奇';
    return '高兴';
  }

  function render() {
    var alloc = { agri: 20, ind: 80 - cur.srv, srv: cur.srv };
    var m = M.simulate({ allocation: alloc, ext: '平', rho: 0.55, seed: SEED });
    var f = m.final, b = m.base.shares, sh = f.shares, c = {};
    m.criteria.forEach(function (x) { c[x.id] = x.state; });
    var ov = overallOf(m);

    /* 首屏：大数字 / 起点行 / 比例条 / 差值 / 3D 塔 */
    ['hb1', 'hb2', 'hb3'].forEach(function (id, k) { var el = $(id); if (el) el.textContent = sh[k].toFixed(1); });
    var base = $('hero-base');
    if (base) base.innerHTML = '2025 起点 <b>' + b.map(function (x) { return x.toFixed(1); }).join(' : ') + '</b>（现价占比） · 2032 年 GDP <b>' + Math.round(f.gdp) +
      '</b> 亿元 · GDP 年均 <b>' + (f.gdp_cagr * 100).toFixed(2) + '%</b>（不变价）';
    ['hrb1', 'hrb2', 'hrb3'].forEach(function (id, k) { var e = $(id); if (e) e.style.width = sh[k].toFixed(2) + '%'; });
    var deltas = $('hero-deltas');
    if (deltas) {
      var names = ['一产', '二产', '三产'];
      deltas.innerHTML = names.map(function (nm, k) {
        var d = sh[k] - b[k];
        var cls = Math.abs(d) < 0.05 ? 'flat' : (d > 0 ? 'up' : 'down');
        var sign = d > 0 ? '+' : (d < 0 ? '−' : '±');
        return '<span class="hero-delta ' + cls + '">' + nm + ' <b>' + sign + Math.abs(d).toFixed(1) + ' 个百分点</b><span style="color:#64799a">vs 2025</span></span>';
      }).join('') + '<span class="hero-delta flat">GDP <b>+' + ((f.gdp / 1005.45 - 1) * 100).toFixed(1) + '%</b><span style="color:#64799a">2025→2032 绝对值</span></span>';
    }
    var tw = $('tower-wrap');
    if (tw && window.LabViz && LabViz.towerSvg) {
      tw.innerHTML = LabViz.towerSvg(sh, [10, 50, 40]) + '<div class="tower-cap">等距 3D 结构塔 · 虚线 = 1:5:4 参照刻度（只作对照，不是目标）</div>';
    }

    /* KPI */
    $('kpi-struct').textContent = sh.map(function (x) { return x.toFixed(1); }).join(' : ');
    $('kpi-cagr').textContent = (f.gdp_cagr * 100).toFixed(2) + '%';
    $('kpi-cagr-s').textContent = '2032 GDP ' + Math.round(f.gdp) + ' 亿元（2025 为 1005.45）';
    $('kpi-m1').textContent = '×' + f.multiples[0].toFixed(2);
    $('kpi-ts').textContent = (m.trans_share * 100).toFixed(1) + '%';
    $('kpi-state').innerHTML = V12.chip(ov);

    /* 判词 + 核心差距 */
    $('headline').textContent = headlineOf(c);
    $('overall').innerHTML = '总体状态 ' + V12.chip(ov) + ' &nbsp;四把尺子：' +
      m.criteria.map(function (x) { return '<span style="white-space:nowrap">' + x.name + ' ' + V12.chip(x.state) + '</span>'; }).join(' ') +
      ' <span style="white-space:nowrap">就业与收入 ' + V12.chip('不知道') + '</span>';
    $('core-gap').textContent = (m.trans_share * 100).toFixed(1) + '%';
    $('core-gap-note').innerHTML = '三产年均增速 ' + V12.pct(f.avg_g[2]) + ' 里，只有 ' + V12.pct(m.decomp_avg.trans) +
      ' 个百分点来自工业扩张的滞后传导。判据参照线 25%。<br><span style="color:var(--faint)">不是“离 1:5:4 还差多少”——这里不量那个。</span>';

    /* 三张体检灯 */
    var lamps = [];
    var diff = (f.avg_g[2] - f.avg_g[1]) * 100;
    var dState = diff >= 2 ? '高兴' : (diff <= -3 ? '警惕' : '好奇');
    lamps.push({
      name: '增速差', state: dState,
      text: '三产年均 ' + V12.pct(f.avg_g[2]) + '，二产 ' + V12.pct(f.avg_g[1]) + '，差 ' + diff.toFixed(1) + ' 个百分点。' +
        (dState === '高兴' ? '三产在追。' : (dState === '警惕' ? '二产甩开三产太远，结构在往二产偏。' : '三产还没追上，二产也没甩开。'))
    });
    lamps.push({ name: '二产失速', state: c.engine, text: '2032 年二产增速 ' + V12.pct(f.last_g[1]) + '，绝对值为 2025 年的 ' + f.multiples[1].toFixed(2) + ' 倍。' });
    var m1State = f.multiples[0] < 1.0 ? '警惕' : (f.multiples[0] >= 1.2 ? '高兴' : '好奇');
    lamps.push({
      name: '一产缩水', state: m1State,
      text: '一产绝对值是 2025 年的 ' + f.multiples[0].toFixed(2) + ' 倍。' + (m1State === '高兴' ? '没缩水。' : (m1State === '警惕' ? '缩水了。' : '勉强持平。'))
    });
    $('lamps').innerHTML = lamps.map(function (l) {
      return '<div class="crit ' + V12.stateClass(l.state) + '"><div class="crit-head"><span class="crit-name">' + l.name + '</span>' + V12.chip(l.state) + '</div><div class="crit-text">' + l.text + '</div></div>';
    }).join('');

    /* 结构轨迹图 */
    var el = $('chart-share');
    if (!chart && window.echarts && echarts.getInstanceByDom) chart = echarts.getInstanceByDom(el);
    if (chart) {
      var mc = M.mcSimulate(m.inputs, 600, m.meta.seed);
      chart.setOption(buildOption(m, mc), true);
    }
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; render(); });
  }

  slider.addEventListener('input', function () {
    cur.srv = Math.max(10, Math.min(60, Math.round(Number(slider.value))));
    srvv.textContent = cur.srv + ' 点';
    setBadge();
    schedule();
  });
  presets.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button');
    if (!b) return;
    cur.srv = Number(b.getAttribute('data-srv'));
    slider.value = cur.srv;
    srvv.textContent = cur.srv + ' 点';
    setBadge();
    schedule();
  });

  setBadge();
  render();
})();