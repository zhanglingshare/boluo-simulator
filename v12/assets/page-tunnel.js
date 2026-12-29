/* 03 风洞页逻辑：100 点分配盘 + 外部景气 + ρ → 正推模型实时算 → 份额轨迹带 / 绝对值倍数 / 三产增长来源分解 / 四判据四态灯
 * 可复现：参数+种子进 URL hash；同种子两次结果一致（哈希比对）。
 */
(function () {
  'use strict';
  V12.mountChrome('tunnel');
  var M = V12Model, P = V12.palette();
  var $ = function (id) { return document.getElementById(id); };

  var KEYS = ['agri', 'ind', 'srv'];
  var sl = { agri: $('sl-agri'), ind: $('sl-ind'), srv: $('sl-srv') };
  var barEl = { agri: $('bar-agri'), ind: $('bar-ind'), srv: $('bar-srv') };
  var valEl = { agri: $('v-agri'), ind: $('v-ind'), srv: $('v-srv') };

  var state = V12.decodeState(location.hash);
  // 解析 hash 里的专家直锁 b=4,5,2.5
  var bOverride = null;
  (function () {
    var mH = /(?:^#|&)b=([\d.,\-]+)/.exec(location.hash || '');
    if (mH) {
      var arr = mH[1].split(',').map(Number);
      if (arr.length === 3 && arr.every(isFinite)) bOverride = arr;
    }
  })();
  if (bOverride) {
    $('b1').value = bOverride[0]; $('b2').value = bOverride[1]; $('b3').value = bOverride[2];
    $('b-on').checked = true;
  }

  /* ---------- 控件初始化 ---------- */
  function syncSliders() {
    KEYS.forEach(function (k) {
      sl[k].value = state.allocation[k];
      valEl[k].textContent = state.allocation[k];
      barEl[k].style.width = state.allocation[k] + '%';
    });
    $('alloc-total').textContent = (state.allocation.agri + state.allocation.ind + state.allocation.srv).toFixed(0);
  }
  function markSeg(id, val) {
    Array.prototype.forEach.call($(id).children, function (b) {
      b.classList.toggle('on', Number(b.getAttribute('data-v')) === Number(val) || b.getAttribute('data-v') === val);
    });
  }
  function setAllocation(changed) {
    var v = Math.max(0, Math.min(100, Math.round(Number(sl[changed].value))));
    var others = KEYS.filter(function (k) { return k !== changed; });
    var o1 = state.allocation[others[0]], o2 = state.allocation[others[1]];
    var rem = 100 - v, s = o1 + o2, a1, a2;
    if (s <= 0) { a1 = Math.round(rem / 2); a2 = rem - a1; }
    else {
      a1 = Math.round(rem * o1 / s); a2 = rem - a1;
      if (a2 < 0 || a1 < 0) { a1 = Math.max(0, Math.min(rem, a1)); a2 = rem - a1; }
    }
    state.allocation = {}; state.allocation[changed] = v; state.allocation[others[0]] = a1; state.allocation[others[1]] = a2;
    syncSliders();
    schedule();
  }
  KEYS.forEach(function (k) { sl[k].addEventListener('input', function () { setAllocation(k); }); });

  $('seg-ext').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    state.ext = b.getAttribute('data-v'); markSeg('seg-ext', state.ext); schedule();
  });
  $('seg-rho').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    state.rho = Number(b.getAttribute('data-v')); markSeg('seg-rho', state.rho); schedule();
  });
  ['b1', 'b2', 'b3'].forEach(function (id) { $(id).addEventListener('input', function () { schedule(); }); });
  $('b-on').addEventListener('change', function () { schedule(); });

  function currentParams() {
    if (!$('b-on').checked) return undefined;
    return { base_growth: [Number($('b1').value) / 100, Number($('b2').value) / 100, Number($('b3').value) / 100] };
  }
  function currentInputs() {
    return { allocation: state.allocation, ext: state.ext, rho: state.rho, seed: state.seed };
  }
  function encodeHash() {
    var h = V12.encodeState(state);
    if ($('b-on').checked) h += '&b=' + [$('b1').value, $('b2').value, $('b3').value].join(',');
    return h;
  }
  function writeHash() {
    try { history.replaceState(null, '', '#' + encodeHash()); } catch (e) { location.hash = encodeHash(); }
  }

  /* ---------- 图表句柄 ---------- */
  var chShare = V12.guardChart($('chart-share-t'));
  var chMult = V12.guardChart($('chart-mult'));
  var chDecomp = V12.guardChart($('chart-decomp'));
  var chCrit = V12.guardChart($('chart-scan-crit'));
  var COL = ['#4ade80', '#60a5fa', '#fbbf24'];
  var NM = ['一产', '二产', '三产'];

  function drawShare(m, mc) {
    if (!chShare) return;
    var years = m.years.map(function (y) { return y.year; });
    var series = [];
    for (var i = 0; i < 3; i++) {
      (function (idx) {
        series.push({ name: NM[idx] + '·P10', type: 'line', stack: 'band' + idx,
          data: years.map(function (_, j) { return j === 0 ? m.base.shares[idx] : mc.shares[idx].p10; }),
          lineStyle: { opacity: 0 }, symbol: 'none', silent: true, tooltip: { show: false }, areaStyle: { opacity: 0 }, z: 1 });
        series.push({ name: NM[idx] + '·P10–P90', type: 'line', stack: 'band' + idx,
          data: years.map(function (_, j) { return j === 0 ? 0 : Math.max(0, mc.shares[idx].p90 - mc.shares[idx].p10); }),
          lineStyle: { opacity: 0 }, symbol: 'none', silent: true, tooltip: { show: false }, areaStyle: { color: COL[idx], opacity: 0.11 }, z: 1 });
      })(i);
    }
    for (var k = 0; k < 3; k++) {
      (function (idx) {
        var s = { name: NM[idx], type: 'line', data: m.years.map(function (y) { return y.shares[idx]; }),
          lineStyle: { width: 2.8, color: COL[idx] }, itemStyle: { color: COL[idx] }, symbol: 'circle', symbolSize: 5, smooth: 0.25, z: 5 };
        if (idx === 0) {
          s.markLine = { silent: true, symbol: 'none', lineStyle: { color: '#9aa8bd', type: 'dashed', width: 1, opacity: 0.75 },
            label: { color: '#93a3b8', fontSize: 10, position: 'insideEndTop' },
            data: [{ yAxis: 10, label: { formatter: '10 · 1:5:4 参照' } }, { yAxis: 50, label: { formatter: '50 · 1:5:4 参照' } }, { yAxis: 40, label: { formatter: '40 · 1:5:4 参照' } }] };
        }
        series.push(s);
      })(k);
    }
    chShare.setOption({
      backgroundColor: 'transparent', color: COL,
      grid: { left: 46, right: 24, top: 26, bottom: 54 },
      legend: { bottom: 0, textStyle: { color: '#93a3b8', fontSize: 11 }, data: NM },
      tooltip: { trigger: 'axis', backgroundColor: '#0f1726', borderColor: '#28374f', textStyle: { color: '#e6edf7', fontSize: 12 },
        formatter: function (ps) {
          var out = [ps[0].axisValue + ' 年（【模】）'];
          ps.forEach(function (p) { if (p.seriesName.indexOf('·') >= 0) return; out.push(p.marker + p.seriesName + ' ' + Number(p.value).toFixed(2) + '%'); });
          return out.join('<br>');
        } },
      xAxis: { type: 'category', data: years, boundaryGap: false, axisLine: { lineStyle: { color: '#28374f' } }, axisLabel: { color: '#93a3b8', fontSize: 11 } },
      yAxis: { type: 'value', min: 0, max: 65, axisLabel: { color: '#93a3b8', fontSize: 11, formatter: '{value}%' }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.55)' } } },
      series: series
    }, true);
  }

  function drawMult(m) {
    if (!chMult) return;
    chMult.setOption({
      backgroundColor: 'transparent',
      grid: { left: 46, right: 18, top: 30, bottom: 28 },
      tooltip: { trigger: 'axis', valueFormatter: function (v) { return '×' + Number(v).toFixed(2); } },
      xAxis: { type: 'category', data: NM, axisLabel: { color: '#e6edf7', fontSize: 12 }, axisLine: { lineStyle: { color: '#28374f' } } },
      yAxis: { type: 'value', min: 0, axisLabel: { color: '#93a3b8', fontSize: 11, formatter: '{value}×' }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.5)' } } },
      series: [{
        type: 'bar', barWidth: 44, data: m.final.multiples.map(function (v, i) { return { value: v, itemStyle: { color: COL[i], borderRadius: [5, 5, 0, 0] } }; }),
        label: { show: true, position: 'top', color: '#e6edf7', fontWeight: 700, formatter: function (p) { return '×' + Number(p.value).toFixed(2); } },
        markLine: { silent: true, symbol: 'none', lineStyle: { color: '#f87171', type: 'dashed' }, label: { color: '#f87171', fontSize: 11, formatter: '1.0× = 没长也没缩' }, data: [{ yAxis: 1 }] }
      }]
    }, true);
  }

  function drawDecomp(m) {
    if (!chDecomp) return;
    var ys = m.years.slice(1);
    var parts = [
      { key: 'inertia', name: '自然惯性', color: '#64748b' },
      { key: 'self', name: '自身投入', color: '#fbbf24' },
      { key: 'spill', name: '农业外溢', color: '#4ade80' },
      { key: 'trans', name: '工业滞后传导', color: '#38bdf8' },
      { key: 'ext', name: '景气放大', color: '#a78bfa' }
    ];
    chDecomp.setOption({
      backgroundColor: 'transparent',
      grid: { left: 46, right: 16, top: 30, bottom: 58 },
      legend: { bottom: 0, textStyle: { color: '#93a3b8', fontSize: 10.5 }, itemWidth: 12, itemHeight: 8 },
      tooltip: { trigger: 'axis', backgroundColor: '#0f1726', borderColor: '#28374f', textStyle: { color: '#e6edf7', fontSize: 12 },
        valueFormatter: function (v) { return Number(v).toFixed(2) + ' 个百分点'; } },
      xAxis: { type: 'category', data: ys.map(function (y) { return y.year; }), axisLabel: { color: '#93a3b8', fontSize: 11 }, axisLine: { lineStyle: { color: '#28374f' } } },
      yAxis: { type: 'value', axisLabel: { color: '#93a3b8', fontSize: 11, formatter: '{value}pp' }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.5)' } } },
      series: parts.map(function (p) {
        return {
          name: p.name, type: 'bar', stack: 'g3', barWidth: '46%',
          itemStyle: { color: p.color },
          data: ys.map(function (y) { return y.decomp ? y.decomp[p.key] * 100 : 0; })
        };
      })
    }, true);
  }

  /* ---------- 结果卡 PNG（canvas 代码绘制，不用 AI 生图） ---------- */
  function drawResultCard(m) {
    var W = 1200, H = 630, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    var bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0b1322'); bg.addColorStop(0.55, '#0a101c'); bg.addColorStop(1, '#101a2e');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(56,189,248,0.12)'; g.beginPath(); g.arc(W - 120, 40, 240, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#38bdf8'; g.font = '600 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText('博罗 2032 三次产业协同账本 · 结果卡', 56, 66);
    g.fillStyle = '#e6edf7'; g.font = '800 40px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText('2032 结构 ' + m.final.shares.map(function (x) { return x.toFixed(1); }).join(' : '), 56, 136);
    g.fillStyle = '#93a3b8'; g.font = '400 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText('2025 起点 10.7 : 54.6 : 34.7（A 级快报） · 虚线 1:5:4 只是参照愿望，不是目标', 56, 174);
    // 三个大数
    var box = [
      { t: 'GDP 年均', v: (m.final.gdp_cagr * 100).toFixed(2) + '%', s: '2032 年 ' + Math.round(m.final.gdp) + ' 亿元', c: '#fbbf24' },
      { t: '绝对值倍数', v: '×' + m.final.multiples.map(function (x) { return x.toFixed(2); }).join(' / '), s: '一产 / 二产 / 三产（2032÷2025）', c: '#38bdf8' },
      { t: '三产增长里工业传导', v: Math.round(m.trans_share * 100) + '%', s: '判据参照线 25%', c: '#34d399' }
    ];
    box.forEach(function (b, i) {
      var x = 56 + i * 366;
      g.fillStyle = 'rgba(15,23,38,0.92)'; g.strokeStyle = '#28374f'; g.lineWidth = 1;
      g.beginPath(); g.roundRect(x, 214, 344, 168, 16); g.fill(); g.stroke();
      g.fillStyle = '#93a3b8'; g.font = '400 18px "PingFang SC", "Microsoft YaHei", sans-serif'; g.fillText(b.t, x + 24, 252);
      g.fillStyle = b.c; g.font = '800 40px "PingFang SC", "Microsoft YaHei", sans-serif'; g.fillText(b.v, x + 24, 314);
      g.fillStyle = '#93a3b8'; g.font = '400 16px "PingFang SC", "Microsoft YaHei", sans-serif'; g.fillText(b.s, x + 24, 354);
    });
    // 四态
    var stCol = { '高兴': '#34d399', '警惕': '#f87171', '好奇': '#38bdf8', '不知道': '#94a3b8' };
    m.criteria.concat([m.criteria_gap]).forEach(function (c, i) {
      var x = 56 + i * 222;
      g.fillStyle = stCol[c.state] || '#94a3b8';
      g.beginPath(); g.roundRect(x, 410, 212, 46, 23); g.fill();
      g.fillStyle = '#06121e'; g.font = '700 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      g.fillText(c.name + ' · ' + c.state, x + 16, 440);
    });
    g.fillStyle = '#e6edf7'; g.font = '600 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText('投入盘：农业 ' + m.inputs.allocation.agri + ' / 工业 ' + m.inputs.allocation.ind + ' / 三产 ' + m.inputs.allocation.srv +
      ' · 外部景气 ' + m.inputs.ext + ' · ρ=' + m.inputs.rho, 56, 500);
    g.fillStyle = '#64748b'; g.font = '400 15px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText('【模】模拟不是预测：参数全为 D 级模型设定；seed ' + m.meta.seed + ' · 快照 ' + M.fnv1a(M.canonicalJson(m)) + ' · ' + m.meta.data_version, 56, 540);
    g.fillText('四态不打分、不排名；同种子两次复算一致。  v12 · boluo-simulator', 56, 570);
    return cv;
  }
  function downloadCanvas(cv, name) {
    try {
      cv.toBlob(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }, 'image/png');
      V12.toast('结果卡已生成：' + name);
    } catch (e) { V12.toast('结果卡生成失败：' + e.message); }
  }

  /* ---------- 主渲染 ---------- */

  function drawCritScan(m, inputs, params) {
    if (!chCrit) return;
    var a = inputs.allocation;
    var baseRem = a.agri + a.ind;
    var xs = [], cagr = [], g2 = [];
    for (var s3 = 0; s3 <= 100; s3 += 5) {
      var rem = 100 - s3;
      var a1 = baseRem > 0 ? rem * a.agri / baseRem : rem / 2;
      var a2 = rem - a1;
      var r = M.simulate(Object.assign({}, inputs, { allocation: { agri: a1, ind: a2, srv: s3 } }), params);
      xs.push(s3);
      cagr.push(+(r.final.gdp_cagr * 100).toFixed(3));
      g2.push(+(r.final.last_g[1] * 100).toFixed(3));
    }
    // 重新组装为 [x, y]
    var dCagr = xs.map(function (x, i) { return [x, cagr[i]]; });
    var dG2 = xs.map(function (x, i) { return [x, g2[i]]; });
    var curSrv = a.srv;

    function crossBelow(arr, thr) {
      for (var i = 1; i < xs.length; i++) {
        if (arr[i] < thr && arr[i - 1] >= thr) return xs[i];
      }
      if (arr[0] < thr) return xs[0];
      return null;
    }
    var peakI = 0;
    for (var k = 1; k < cagr.length; k++) if (cagr[k] > cagr[peakI]) peakI = k;

    chCrit.setOption({
      backgroundColor: 'transparent',
      grid: { left: 50, right: 26, top: 34, bottom: 34 },
      legend: { top: 0, right: 0, itemWidth: 14, itemHeight: 8, textStyle: { color: '#93a3b8', fontSize: 11 }, data: ['GDP 年均', '二产末年增速'] },
      tooltip: {
        trigger: 'axis', backgroundColor: '#0f1726', borderColor: '#28374f', textStyle: { color: '#e6edf7', fontSize: 12 },
        formatter: function (ps) {
          var out = ['三产点数 ' + ps[0].axisValue + '（其余两业按比例分）'];
          ps.forEach(function (p) { out.push(p.marker + p.seriesName + ' ' + Number(p.value[1]).toFixed(2) + '%'); });
          return out.join('<br>');
        }
      },
      xAxis: {
        type: 'value', min: 0, max: 100, interval: 10,
        name: '三产推动力点数', nameLocation: 'middle', nameGap: 26, nameTextStyle: { color: '#93a3b8', fontSize: 11 },
        axisLabel: { color: '#93a3b8', fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.45)' } }
      },
      yAxis: {
        type: 'value', name: '%', nameTextStyle: { color: '#93a3b8', fontSize: 11 },
        axisLabel: { color: '#93a3b8', fontSize: 11, formatter: '{value}%' },
        splitLine: { lineStyle: { color: 'rgba(40,55,79,0.55)' } }, scale: true
      },
      series: [
        {
          name: 'GDP 年均', type: 'line', data: dCagr, smooth: 0.2, symbol: 'circle', symbolSize: 4,
          lineStyle: { color: '#38bdf8', width: 2.4 }, itemStyle: { color: '#38bdf8' }, z: 5,
          markLine: {
            silent: true, symbol: 'none',
            lineStyle: { type: 'dashed', width: 1, color: '#f87171' },
            label: { color: '#f87171', fontSize: 10, position: 'insideEndTop' },
            data: [{ yAxis: 5.5, label: { formatter: '家底警惕 5.5%' } }, { yAxis: 7.0, label: { formatter: '家底高兴 7.0%' } },
              { xAxis: curSrv, lineStyle: { color: '#e2e8f0', type: 'solid', width: 1.2, opacity: 0.8 }, label: { color: '#e2e8f0', fontSize: 11, formatter: '当前 三产 ' + curSrv, position: 'insideEndTop' } }]
          }
        },
        {
          name: '二产末年增速', type: 'line', data: dG2, smooth: 0.2, symbol: 'circle', symbolSize: 4,
          lineStyle: { color: '#60a5fa', width: 2.4 }, itemStyle: { color: '#60a5fa' }, z: 4,
          markLine: {
            silent: true, symbol: 'none',
            lineStyle: { type: 'dashed', width: 1, color: '#fbbf24' },
            label: { color: '#fbbf24', fontSize: 10, position: 'insideEndTop' },
            data: [{ yAxis: 5.5, label: { formatter: '发动机警惕 5.5%' } }, { yAxis: 7.5, label: { formatter: '发动机高兴 7.5%' } }]
          }
        }
      ]
    }, true);

    var g2w = crossBelow(g2, 5.5);
    var capw = crossBelow(cagr, 5.5);
    var note = '<b>当前盘（三产 ' + curSrv + ' 点）：</b>GDP 年均 ' + (m.final.gdp_cagr * 100).toFixed(2) + '%，二产末年增速 ' + (m.final.last_g[1] * 100).toFixed(2) + '%。';
    note += ' 在这条扫描线上，GDP 年均最高点在<b>三产 ' + xs[peakI] + ' 点（' + cagr[peakI].toFixed(2) + '%）</b>，再往三产挪就开始往下走。';
    if (g2w !== null) note += ' 三产超过 <b>' + (g2w - 5) + '→' + g2w + ' 点</b>之间，二产末年增速跌破 5.5%，发动机转警惕。';
    if (capw !== null) note += ' 三产约 <b>' + (capw - 5) + '→' + capw + ' 点</b>以上，GDP 年均跌破 5.5%，家底转警惕。';
    note += '<span style="color:var(--faint)">（扫描只改三产点数、其余按比例分，外/ρ/参数都用当前档；不是“凑 1:5:4”。）</span>';
    $('crit-scan-note').innerHTML = note;
  }

  var lastRendered = null;
  var internalSnap = null; // 预留：内网研判回填时存 {snap, text}
  function render() {
    var inputs = currentInputs(), params = currentParams();
    var m = M.simulate(inputs, params);
    var m2 = M.simulate(inputs, params);
    var same = M.canonicalJson(m) === M.canonicalJson(m2);
    var snap = M.fnv1a(M.canonicalJson(m));
    lastRendered = m;
    writeHash();

    $('st-struct').textContent = m.final.shares.map(function (x) { return x.toFixed(1); }).join(' : ');
    $('st-struct-sub').textContent = '起点 2025：' + m.base.shares.map(function (x) { return x.toFixed(1); }).join(' : ');
    $('st-cagr').textContent = (m.final.gdp_cagr * 100).toFixed(2) + '%';
    $('st-gdp').textContent = '2032 年 GDP ' + m.final.gdp.toFixed(0) + ' 亿元（2025 年 1005.45 亿元）';
    $('st-mult').textContent = '一产 ×' + m.final.multiples[0].toFixed(2) + ' · 二产 ×' + m.final.multiples[1].toFixed(2) + ' · 三产 ×' + m.final.multiples[2].toFixed(2);
    $('st-mult-sub').textContent = '2025 一产 107.44 / 二产 549.01 / 三产 349.00 亿元';
    $('st-ts').textContent = Math.round(m.trans_share * 100) + '%';
    $('st-drag').textContent = (m.flags.drag_max * 100).toFixed(1) + ' pp';
    $('st-drag-sub').textContent = m.flags.drag_max > 0.005 ? '三产配套欠账在拖二产的腿（第 2 年起）' : '没有触发配套承载约束';

    var ov = '高兴';
    if (m.criteria.some(function (c) { return c.state === '警惕'; })) ov = '警惕';
    else if (m.criteria.some(function (c) { return c.state === '好奇'; })) ov = '好奇';
    $('st-state').innerHTML = V12.chip(ov);
    $('st-state-sub').textContent = m.criteria.filter(function (c) { return c.state === '警惕'; }).map(function (c) { return c.name; }).join('、') ||
      (ov === '好奇' ? '有尺子还没看透' : '四把尺子都健康');

    $('crit-list').innerHTML = m.criteria.concat([m.criteria_gap]).map(function (c) {
      return '<div class="crit ' + V12.stateClass(c.state) + '"><div class="crit-head"><span class="crit-name">' + c.name + '</span>' + V12.chip(c.state) + '</div><div class="crit-text">' + V12.esc(c.text) + '</div></div>';
    }).join('');

    var mc = M.mcSimulate(inputs, 500, m.meta.seed);
    var mcNoParam = params ? m : m; // 蒙特卡洛只用 D 级默认参数，不叠加专家直锁
    drawShare(m, mc);
    drawMult(m);
    drawDecomp(m);
    drawCritScan(m, inputs, params);

    if (window.LabViz && LabViz.onTunnel) { try { LabViz.onTunnel({ alloc: state.allocation, m: m }); } catch (e) { /* ignore */ } }
    $('det-line').textContent = (same ? '✓ 同种子两次复算一致' : '✗ 复算不一致（请报告）') + ' · 快照 id ' + snap + ' · seed ' + m.meta.seed +
      ' · 参数+种子已写进地址栏 #（复制链接即可复现）';
    $('seed-label').textContent = String(m.meta.seed);

    // 内网研判快照绑定
    var flag = $('snap-flag'), txt = $('internal-03-text');
    if (internalSnap && internalSnap.snap === snap) {
      flag.innerHTML = '<span class="tag m">快照一致</span> 当前快照 ' + snap;
      txt.textContent = internalSnap.text;
    } else if (internalSnap && internalSnap.snap !== snap) {
      flag.innerHTML = '<span class="tag d">参数已变</span> 以下为旧快照研判（' + internalSnap.snap + '），已失效；当前快照 ' + snap;
      txt.textContent = internalSnap.text;
    } else {
      flag.innerHTML = '<span class="tag">待回填</span> 当前快照 ' + snap + ' · 绑定 data.v12.20261229';
      txt.textContent = '内网研判待回填（蒙版位）。回填后才显示，且必须与本快照 id 一致；不一致会提示“参数已变，已失效”。';
    }
  }

  var pending = null;
  function schedule() {
    if (pending) return;
    pending = setTimeout(function () { pending = null; try { render(); } catch (e) { V12.ERRORS.push({ msg: 'render: ' + e.message }); } }, 40);
  }

  /* ---------- 按钮 ---------- */
  $('btn-link').addEventListener('click', function () {
    writeHash();
    var url = location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { V12.toast('可复现链接已复制（参数+种子都在里面）'); },
        function () { V12.toast('复制被浏览器拒绝，请手动复制地址栏'); });
    } else { V12.toast('请手动复制地址栏（已写入参数与种子）'); }
  });
  $('btn-card').addEventListener('click', function () {
    if (!lastRendered) return;
    downloadCanvas(drawResultCard(lastRendered), 'boluo-2032-card.png');
  });
  $('btn-present').addEventListener('click', function () {
    document.body.classList.toggle('present');
    var on = document.body.classList.contains('present');
    this.textContent = on ? '退出投屏' : '投屏模式';
    setTimeout(function () { [chShare, chMult, chDecomp, chCrit].forEach(function (c) { if (c) c.resize(); }); }, 60);
  });
  $('btn-reset').addEventListener('click', function () {
    state = { allocation: { agri: 20, ind: 45, srv: 35 }, ext: '平', rho: 0.55, seed: 20261229 };
    $('b-on').checked = false;
    syncSliders(); markSeg('seg-ext', '平'); markSeg('seg-rho', 0.55); render();
    V12.toast('已回到默认盘（20 / 45 / 35 · 外平 · ρ中）');
  });

  window.addEventListener('resize', function () { [chShare, chMult, chDecomp, chCrit].forEach(function (c) { if (c) c.resize(); }); });

  syncSliders(); markSeg('seg-ext', state.ext); markSeg('seg-rho', state.rho);
  render();
})();