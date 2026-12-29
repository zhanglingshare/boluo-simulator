/* v14-lab.js —— 06 参数试验台：拨 b2 / η2 / λ，2032 结果与路径实时重算 */
(function () {
  'use strict';
  var V12 = window.V12, M = window.V12Model;
  if (!V12 || !M) return;
  var $ = function (id) { return document.getElementById(id); };
  var tbl = $('tbl-params');
  if (!tbl) return;
  var anchor = tbl.closest ? tbl.closest('section') : null;
  var D = M.DEFAULTS;
  var SEED = 20261229;
  var def = M.simulate({ ext: '平', rho: 0.55, seed: SEED });

  var sec = document.createElement('section');
  sec.className = 'panel v14-panel';
  sec.id = 'v14-param-lab';
  sec.innerHTML =
    '<h2>参数试验台：拨三个参数，看 2032 怎么变 <span class="tag">实时重算 · 不改默认参数 · D 级设定</span></h2>' +
    '<div class="v14-ctrl">' +
      '<div class="v14-slider"><span class="v14-lab">二产惯性 b2</span>' +
        '<input id="v14-b2" type="range" min="3" max="7" step="0.1" value="' + (D.base_growth[1] * 100).toFixed(1) + '" aria-label="二产惯性增速">' +
        '<b class="v14-val" id="v14-b2-v">' + (D.base_growth[1] * 100).toFixed(1) + '%</b></div>' +
      '<div class="v14-slider"><span class="v14-lab">工业效率 η2</span>' +
        '<input id="v14-eta" type="range" min="0.04" max="0.12" step="0.005" value="' + (D.eta[1] * 100).toFixed(3) + '" aria-label="工业推动力效率">' +
        '<b class="v14-val" id="v14-eta-v">' + (D.eta[1] * 100).toFixed(2) + ' pp/点</b></div>' +
      '<div class="v14-slider"><span class="v14-lab">传导弹性 λ</span>' +
        '<input id="v14-lam" type="range" min="0" max="0.6" step="0.01" value="' + D.trans_elasticity + '" aria-label="传导弹性">' +
        '<b class="v14-val" id="v14-lam-v">' + Number(D.trans_elasticity).toFixed(2) + '</b></div>' +
      '<button class="btn ghost" id="v14-reset" type="button" style="padding:5px 12px;font-size:12.5px">回到默认参数</button>' +
    '</div>' +
    '<div class="v14-res" id="v14-lab-res"></div>' +
    '<div class="row" style="margin-top:8px;align-items:flex-start">' +
      '<div id="v14-lab-chart" class="chart" style="flex:1 1 480px;height:250px"></div>' +
      '<div class="small" style="flex:1 1 200px;color:var(--dim)">折线 = GDP 指数（2025 = 100）：<b style="color:#93a3b8">灰虚线</b> 是默认盘，<b style="color:#38e1ff">青实线</b> 是你拨出来的设定。只做情景对照，不打分。</div>' +
    '</div>';
  if (anchor) anchor.insertAdjacentElement('afterend', sec);

  var b2 = $('v14-b2'), eta = $('v14-eta'), lam = $('v14-lam');
  var res = $('v14-lab-res'), chart = null, pending = false;

  function params() {
    return Object.assign({}, D, {
      base_growth: [D.base_growth[0], Number(b2.value) / 100, D.base_growth[2]],
      eta: [D.eta[0], Number(eta.value) / 100, D.eta[2]],
      trans_elasticity: Number(lam.value)
    });
  }
  function cell(k, v, cls) { return '<div class="cellbox"><div class="k">' + k + '</div><div class="v' + (cls ? ' ' + cls : '') + '">' + v + '</div></div>'; }

  function render() {
    $('v14-b2-v').textContent = Number(b2.value).toFixed(1) + '%';
    $('v14-eta-v').textContent = Number(eta.value).toFixed(2) + ' pp/点';
    $('v14-lam-v').textContent = Number(lam.value).toFixed(2);

    var m = M.simulate({ ext: '平', rho: 0.55, seed: SEED }, params());
    var f = m.final, d = def.final;
    var dCagr = (f.gdp_cagr - d.gdp_cagr) * 100;
    var dS2 = f.shares[1] - d.shares[1];

    res.innerHTML =
      cell('2032 结构（%）', f.shares.map(function (x) { return x.toFixed(1); }).join(' : ')) +
      cell('GDP 年均', (f.gdp_cagr * 100).toFixed(2) + '%', dCagr > 0.005 ? 'up' : (dCagr < -0.005 ? 'dn' : '')) +
      cell('vs 默认盘 年均', (dCagr >= 0 ? '+' : '−') + Math.abs(dCagr).toFixed(2) + ' pp', dCagr > 0.005 ? 'up' : (dCagr < -0.005 ? 'dn' : '')) +
      cell('二产占比 vs 默认', (dS2 >= 0 ? '+' : '−') + Math.abs(dS2).toFixed(1) + ' pp', dS2 > 0.05 ? 'up' : (dS2 < -0.05 ? 'dn' : '')) +
      cell('传导份额', (m.trans_share * 100).toFixed(1) + '%') +
      cell('四把尺子', m.criteria.map(function (c) { return c.name.replace('与饭碗', '') + ' ' + c.state; }).join(' · '), '');

    var el = $('v14-lab-chart');
    if (!chart && V12.guardChart) chart = V12.guardChart(el);
    if (chart) {
      var years = m.years.map(function (y) { return y.year; });
      var baseDef = def.base.gdp, baseCur = m.base.gdp;
      chart.setOption({
        backgroundColor: 'transparent',
        grid: { left: 44, right: 20, top: 26, bottom: 28 },
        legend: { top: 0, right: 0, textStyle: { color: '#93a3b8', fontSize: 11 }, data: ['默认盘', '当前设定'] },
        tooltip: { trigger: 'axis', backgroundColor: '#0f1726', borderColor: '#28374f', textStyle: { color: '#e6edf7', fontSize: 12 },
          valueFormatter: function (v) { return Number(v).toFixed(1); } },
        xAxis: { type: 'category', data: years, boundaryGap: false, axisLine: { lineStyle: { color: '#28374f' } }, axisLabel: { color: '#93a3b8', fontSize: 11 } },
        yAxis: { type: 'value', scale: true, axisLabel: { color: '#93a3b8', fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.55)' } } },
        series: [
          { name: '默认盘', type: 'line', smooth: 0.25, symbol: 'none', z: 2,
            lineStyle: { width: 2, type: 'dashed', color: '#7d8ea8' }, itemStyle: { color: '#7d8ea8' },
            data: def.years.map(function (y) { return (y.gdp / baseDef * 100); }) },
          { name: '当前设定', type: 'line', smooth: 0.25, symbol: 'circle', symbolSize: 5, z: 4,
            lineStyle: { width: 2.8, color: '#38e1ff' }, itemStyle: { color: '#38e1ff' },
            areaStyle: { color: 'rgba(56,225,255,0.10)' },
            data: m.years.map(function (y) { return (y.gdp / baseCur * 100); }) }
        ]
      }, true);
    }
  }
  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; render(); });
  }
  [b2, eta, lam].forEach(function (el) { el.addEventListener('input', schedule); });
  $('v14-reset').addEventListener('click', function () {
    b2.value = (D.base_growth[1] * 100).toFixed(1);
    eta.value = (D.eta[1] * 100).toFixed(3);
    lam.value = D.trans_elasticity;
    schedule();
  });
  render();
})();