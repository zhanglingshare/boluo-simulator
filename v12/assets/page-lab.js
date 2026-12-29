/* 06 模型室：反例折叠表 + 参数表 + 同种子复算/Python 对拍 + 回测区（静态）+ 方法边界（静态） */
(function () {
  'use strict';
  V12.mountChrome('lab');
  var M = V12Model, $ = function (id) { return document.getElementById(id); };

  /* ---- 反例：硬凑 1:5:4 需要什么增速（只用于折叠反面教材） ---- */
  function needFor154(g2pct) {
    var g2 = g2pct / 100;
    var k3 = Math.pow((40 * 549.01) / (50 * 349.00), 1 / 7);
    var k1 = Math.pow((10 * 549.01) / (50 * 107.44), 1 / 7);
    var g3 = (1 + g2) * k3 - 1, g1 = (1 + g2) * k1 - 1;
    var v1 = 107.44 * Math.pow(1 + g1, 7), v2 = 549.01 * Math.pow(1 + g2, 7), v3 = 349.00 * Math.pow(1 + g3, 7);
    var tot = v1 + v2 + v3;
    return { g1: g1, g3: g3, cagr: Math.pow(tot / 1005.45, 1 / 7) - 1, m1: v1 / 107.44 };
  }
  var g2s = [5.4, 6.9, 8.0, 9.0];
  $('tbl-154').innerHTML = '<thead><tr><th class="num">假设二产年均 g2</th><th class="num">要凑到 10:50:40，三产需 g3</th><th class="num">一产需 g1</th><th class="num">对应 GDP 年均</th><th class="num">一产绝对值倍数</th></tr></thead><tbody>' +
    g2s.map(function (g2) {
      var r = needFor154(g2);
      return '<tr><td class="num">' + g2.toFixed(1) + '%</td><td class="num color-amber">' + (r.g3 * 100).toFixed(2) + '%</td><td class="num">' + (r.g1 * 100).toFixed(2) + '%</td><td class="num">' + (r.cagr * 100).toFixed(2) + '%</td><td class="num">×' + r.m1.toFixed(3) + '</td></tr>';
    }).join('') + '</tbody>';

  /* ---- 参数表 ---- */
  var P = window.V12_PARAMS || { defaults: M.DEFAULTS };
  var D = P.defaults;
  var rows = [
    ['base_growth', '三业惯性增速 b1 / b2 / b3', (D.base_growth[0] * 100).toFixed(1) + '% / ' + (D.base_growth[1] * 100).toFixed(1) + '% / ' + (D.base_growth[2] * 100).toFixed(1) + '% 每年',
      '若 2026 年报显示任一业连续 2 年偏离 >3pp，须重估'],
    ['eta', '每 1 点推动力的直接增速提升 η1 / η2 / η3', (D.eta[0] * 100).toFixed(2) + ' / ' + (D.eta[1] * 100).toFixed(2) + ' / ' + (D.eta[2] * 100).toFixed(2) + ' 个百分点/点',
      '现在是最简线性；若同一方向连续追加投入 3 年产出不线性，须改递减'],
    ['spill_a1_to_ind', '农业推动力 → 二产（农产品加工）外溢', (D.spill_a1_to_ind * 100).toFixed(2) + ' pp/点（20 点农业 = 0.4pp）', '若农产品加工产值占二产 <2%，此溢出高估'],
    ['spill_a1_to_srv', '农业推动力 → 三产（冷链/电商/农文旅）外溢', (D.spill_a1_to_srv * 100).toFixed(2) + ' pp/点（20 点农业 = 0.6pp）', '农文旅/冷链占比无公开数，整条为 D 级'],
    ['trans_elasticity', '二产超额增速 → 三产的弹性 λ', String(D.trans_elasticity), '无县级时滞估计；若生产性服务业占比更低可能偏高'],
    ['trans_lags', '传导滞后 1 / 2 / 3 年权重 w', D.trans_lags.join(' / '), '纯设定，无县级数据可估'],
    ['rho_ref', '协同转化率基准（中档）', String(D.rho_ref) + '（低 0.35 / 中 0.55 / 高 0.75）', '刻度是人为的，只表示“投入变产出的效率”高低'],
    ['carry_ratio', '三产配套投入下限（占工业推动力）', (D.carry_ratio * 100).toFixed(0) + '%', '若有园区生活/物流配套与工业投资的公开配比，替换'],
    ['carry_drag', '每缺 1 点参与配套 → 二产拖累', (D.carry_drag * 100).toFixed(2) + ' pp/点，上限 ' + (D.carry_drag_cap * 100).toFixed(1) + 'pp/年，滞后 1 年', '2026 前三季工业投资 -44.7% 成因未核，若主因配套不足应调大'],
    ['ext', '外部景气乘数', '弱 ' + D.ext['弱'] + ' / 平 ' + D.ext['平'] + ' / 强 ' + D.ext['强'], '外部订单、外贸、地产外生乘数，D 级'],
    ['criteria_thresholds', '四态判据阈值（发动机 / 家底）', '发动机：警惕 g2<5.5% 或 倍数<1.40；高兴 g2≥7.5% 且 倍数≥1.60。家底：警惕 CAGR<5.5% 或 一产倍数<1.35；高兴 CAGR≥7.0% 且 一产倍数≥1.40', '相对判据，锚 2025 实绩 5.5% 与 b2=5%；换基年或 b2 须同步复核'],
    ['caps', '三业增速上限', (D.caps[0] * 100).toFixed(0) + '% / ' + (D.caps[1] * 100).toFixed(0) + '% / ' + (D.caps[2] * 100).toFixed(0) + '%', '资源/要素约束的粗略代理']
  ];
  $('tbl-params').innerHTML = '<thead><tr><th>参数</th><th>含义</th><th>默认值</th><th>级</th><th>失效条件 / 什么时候该改</th></tr></thead><tbody>' +
    rows.map(function (r) { return '<tr><td class="mono">' + r[0] + '</td><td>' + r[1] + '</td><td class="num" style="white-space:normal">' + r[2] + '</td><td><span class="tag d">D</span></td><td class="small">' + r[3] + '</td></tr>'; }).join('') +
    '</tbody>';

  /* ---- 同种子复算 + Python 快照对拍 ---- */
  $('btn-recompute').addEventListener('click', function () {
    var t0 = performance.now();
    var a = M.simulate(M.DEFAULT_INPUTS);
    var b = M.simulate(M.DEFAULT_INPUTS);
    var ha = M.fnv1a(M.canonicalJson(a)), hb = M.fnv1a(M.canonicalJson(b));
    var ms = (performance.now() - t0).toFixed(1);
    var py = window.V12_METRICS_DEFAULT && window.V12_METRICS_DEFAULT.final;
    var lines = [];
    lines.push('JS 复算 #1 哈希：' + ha);
    lines.push('JS 复算 #2 哈希：' + hb + '  → ' + (ha === hb ? '一致 ✓（同种子两次结果完全相同）' : '不一致 ✗'));
    lines.push('耗时：' + ms + ' ms（两次模拟）');
    if (py) {
      var maxd = 0;
      ['shares', 'multiples', 'avg_g'].forEach(function (k) {
        for (var i = 0; i < py[k].length; i++) maxd = Math.max(maxd, Math.abs(Number(a.final[k][i]) - Number(py[k][i])));
      });
      maxd = Math.max(maxd, Math.abs(a.final.gdp_cagr - py.gdp_cagr), Math.abs(a.final.gdp - py.gdp));
      lines.push('与 Python 生成的 metrics_default.json（v' + window.V12_METRICS_DEFAULT.meta.version + '）对拍：最大绝对差 = ' + maxd.toExponential(2) + ' → ' + (maxd < 1e-4 ? '一致 ✓' : '不一致 ✗'));
      lines.push('Python 快照：结构 ' + py.shares.map(function (x) { return x.toFixed(2); }).join(' : ') + ' · GDP 年均 ' + (py.gdp_cagr * 100).toFixed(2) + '%');
      lines.push('JS 实时：    结构 ' + a.final.shares.map(function (x) { return x.toFixed(2); }).join(' : ') + ' · GDP 年均 ' + (a.final.gdp_cagr * 100).toFixed(2) + '%');
      lines.push('数据版本：' + (window.V12_META ? window.V12_META.data_version : '—') + ' · 模型版本 v' + a.meta.version + ' · seed ' + a.meta.seed);
    }
    $('recompute-out').textContent = lines.join('\n');
    $('recompute-out').style.color = '#e6edf7';
    V12.toast('复算完成：' + (ha === hb ? '两次一致' : '不一致！'));
  });

  /* ---- 蒙特卡洛：设定不确定性分布（与 coord2032.mcSimulate 同款抖动规则、同 RNG 顺序） ---- */
  (function () {
    var D = M.DEFAULTS, rng = M.mulberry32(20261229);
    function normal() {
      var u = 0, v = 0;
      while (u === 0) u = rng();
      while (v === 0) v = rng();
      return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    }
    function quantile(sorted, p) {
      var idx = (sorted.length - 1) * p, lo = Math.floor(idx), hi = Math.ceil(idx);
      return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
    }
    var n = 1500, cagr = [], srv = [];
    for (var i = 0; i < n; i++) {
      var etaJit = Math.exp(normal() * 0.15);
      var bJit = [D.base_growth[0] + normal() * 0.006, D.base_growth[1] + normal() * 0.006, D.base_growth[2] + normal() * 0.006];
      var rhoJit = Math.min(0.9, Math.max(0.2, 0.55 + normal() * 0.06));
      var extJit = Math.min(1.3, Math.max(0.75, 1.0 + normal() * 0.04));
      var p = { eta: [D.eta[0] * etaJit, D.eta[1] * etaJit, D.eta[2] * etaJit], base_growth: bJit, ext: { '弱': extJit, '平': extJit, '强': extJit } };
      var r = M.simulate({ allocation: { agri: 20, ind: 45, srv: 35 }, ext: '平', rho: rhoJit, seed: 20261229 }, p);
      cagr.push(r.final.gdp_cagr * 100);
      srv.push(r.final.shares[2]);
    }
    var sc = cagr.slice().sort(function (a, b) { return a - b; });
    var ss = srv.slice().sort(function (a, b) { return a - b; });
    var c10 = quantile(sc, 0.10), c50 = quantile(sc, 0.50), c90 = quantile(sc, 0.90);
    var s10 = quantile(ss, 0.10), s50 = quantile(ss, 0.50), s90 = quantile(ss, 0.90);
    $('mc-cagr').textContent = c10.toFixed(2) + '% / ' + c50.toFixed(2) + '% / ' + c90.toFixed(2) + '%';
    $('mc-srv').textContent = s10.toFixed(1) + '% / ' + s50.toFixed(1) + '% / ' + s90.toFixed(1) + '%';
    $('mc-width').textContent = (c90 - c10).toFixed(2) + ' pp';

    var lo = sc[0], hi = sc[sc.length - 1], nb = 22, w = (hi - lo) / nb || 1;
    var bins = [];
    for (var b = 0; b < nb; b++) bins.push(0);
    sc.forEach(function (v) { var k = Math.max(0, Math.min(nb - 1, Math.floor((v - lo) / w))); bins[k]++; });
    var data = bins.map(function (c, idx) { return [Number((lo + (idx + 0.5) * w).toFixed(3)), c]; });

    var chart = V12.guardChart($('chart-mc'));
    if (!chart) return;
    chart.setOption({
      backgroundColor: 'transparent',
      grid: { left: 46, right: 20, top: 22, bottom: 40 },
      tooltip: {
        trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: '#0f1726', borderColor: '#28374f',
        textStyle: { color: '#e6edf7', fontSize: 12 },
        formatter: function (ps) { var p0 = ps[0]; return 'GDP 年均 ≈ ' + Number(p0.value[0]).toFixed(2) + '%<br>抽到 ' + p0.value[1] + ' 次（共 ' + n + ' 次）'; }
      },
      xAxis: {
        type: 'value', min: Math.floor(lo * 10) / 10, max: Math.ceil(hi * 10) / 10,
        name: 'GDP 年均（%）', nameLocation: 'middle', nameGap: 26, nameTextStyle: { color: '#93a3b8', fontSize: 11 },
        axisLabel: { color: '#93a3b8', fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.45)' } }
      },
      yAxis: {
        type: 'value', name: '次数', nameTextStyle: { color: '#93a3b8', fontSize: 11 },
        axisLabel: { color: '#93a3b8', fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.55)' } }
      },
      series: [{
        name: '抽样分布', type: 'bar', data: data, barWidth: '82%',
        itemStyle: { color: 'rgba(56,189,248,0.55)', borderColor: 'rgba(56,189,248,0.9)', borderWidth: 0.5 },
        markLine: {
          symbol: 'none', silent: true,
          lineStyle: { color: '#fbbf24', type: 'dashed', width: 1.2 },
          label: { color: '#fbbf24', fontSize: 10, position: 'insideEndTop' },
          data: [
            { xAxis: Number(c10.toFixed(2)), label: { formatter: 'P10 ' + c10.toFixed(2) + '%' } },
            { xAxis: Number(c50.toFixed(2)), label: { formatter: 'P50 ' + c50.toFixed(2) + '%' } },
            { xAxis: Number(c90.toFixed(2)), label: { formatter: 'P90 ' + c90.toFixed(2) + '%' } }
          ]
        }
      }]
    });
    chart.resize();
    window.addEventListener('resize', function () { chart.resize(); });
  })();
})();