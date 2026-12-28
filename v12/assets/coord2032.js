/* coord2032.js —— 博罗 2032 三次产业协同正推模型（JS 版，与 v12/model/coord2032.py 逐位对拍，容差 1e-9）
 * 规则：1:5:4 只是参照虚线；模型不吃目标函数、不做约束、不反解“怎么凑到”。
 * 全部参数为 D 级【模型设定】。代码是唯一算数来源。
 */
(function (root) {
  'use strict';

  var MODEL_NAME = 'coord2032';
  var MODEL_VERSION = '1.0.0';
  var BASE_YEAR = 2025;
  var BASE_V0 = [107.44, 549.01, 349.00];
  var BASE_TOTAL = 1005.45;
  var YEARS = 7;
  var REFERENCE_LINE = [10.0, 50.0, 40.0];

  var DEFAULTS = {
    base_growth: [0.040, 0.050, 0.025],
    eta: [0.0005, 0.0008, 0.0008],
    spill_a1_to_ind: 0.0002,
    spill_a1_to_srv: 0.0003,
    trans_elasticity: 0.35,
    trans_lags: [0.30, 0.35, 0.35],
    rho_ref: 0.55,
    carry_ratio: 0.60,
    carry_drag: 0.0005,
    carry_drag_cap: 0.02,
    ext: { '弱': 0.85, '平': 1.0, '强': 1.12 },
    caps: [0.08, 0.15, 0.20]
  };

  var DEFAULT_INPUTS = {
    allocation: { agri: 20.0, ind: 45.0, srv: 35.0 },
    ext: '平',
    rho: 0.55,
    seed: 20261229
  };

  function round(x, nd) {
    var p = Math.pow(10, nd);
    return Math.round((x + 1e-12) * p) / p;
  }

  function cagrNewton(r, n, iters) {
    n = n || YEARS; iters = iters || 30;
    var x = 1 + (r - 1) / n;
    for (var it = 0; it < iters; it++) {
      var p = 1;
      for (var i = 0; i < n; i++) p *= x;
      var dp = 1;
      for (var j = 0; j < n - 1; j++) dp *= x;
      dp *= n;
      x = x - (p - r) / dp;
    }
    return x - 1;
  }

  function validateAlloc(a) {
    var a1 = +(a && a.agri || 0), a2 = +(a && a.ind || 0), a3 = +(a && a.srv || 0);
    if (a1 < 0 || a2 < 0 || a3 < 0) throw new Error('allocation must be non-negative');
    if (Math.abs(a1 + a2 + a3 - 100) > 1e-6) throw new Error('allocation must sum to 100, got ' + (a1 + a2 + a3));
    return { agri: a1, ind: a2, srv: a3 };
  }

  function simulateRaw(inputs, params) {
    var p = Object.assign({}, DEFAULTS, params || {});
    var inp = Object.assign({}, DEFAULT_INPUTS, inputs || {});
    var alloc = validateAlloc(inp.allocation);
    var a1 = alloc.agri, a2 = alloc.ind, a3 = alloc.srv;
    var extLabel = inp.ext;
    if (!(extLabel in p.ext)) extLabel = '平';
    var ext = p.ext[extLabel];
    var rho = inp.rho;
    if (rho < 0) rho = 0;
    var rhoScale = rho / p.rho_ref;

    var b1 = p.base_growth[0], b2 = p.base_growth[1], b3 = p.base_growth[2];
    var eta1 = p.eta[0], eta2 = p.eta[1], eta3 = p.eta[2];
    var s12 = p.spill_a1_to_ind * a1 * rhoScale;
    var s13 = p.spill_a1_to_srv * a1 * rhoScale;
    var e1 = eta1 * a1, e2 = eta2 * a2, e3 = eta3 * a3;
    var lam = p.trans_elasticity;
    var lags = p.trans_lags;
    var shortage = Math.max(0, p.carry_ratio * a2 - a3);
    var drag = Math.min(p.carry_drag_cap, p.carry_drag * shortage);
    var cap1 = p.caps[0], cap2 = p.caps[1], cap3 = p.caps[2];

    var v = BASE_V0.slice();
    var total0 = BASE_TOTAL;
    var rawYears = [{ year: BASE_YEAR, v: v.slice(), shares: [100 * v[0] / total0, 100 * v[1] / total0, 100 * v[2] / total0], gdp: total0, g: [null, null, null], gdp_growth: null, drag: 0, transmission: 0 }];
    var excess = [];
    var decompSum = { inertia: 0, self: 0, spill: 0, trans: 0, ext: 0 };
    var gSum = [0, 0, 0];
    var dragMax = 0;
    var transSum = 0;

    for (var t = 1; t <= YEARS; t++) {
      var transRaw = 0;
      for (var k = 1; k <= 3; k++) {
        if (t - k >= 1) transRaw += lags[k - 1] * excess[t - k - 1];
      }
      var trans = lam * rhoScale * transRaw;
      var dragT = t >= 2 ? drag : 0;

      var g1 = b1 + e1;
      var g2 = ext * (b2 + e2 + s12 - dragT);
      var g3 = ext * (b3 + e3 + s13) + trans;
      var rawG = [g1, g2, g3];
      var caps = [cap1, cap2, cap3];
      var g = [];
      var comp = [];
      for (var i = 0; i < 3; i++) {
        var baseI, selfI, spillI, trI;
        if (i === 0) { baseI = b1 * ext; selfI = e1 * ext; spillI = 0; trI = 0; }
        else if (i === 1) { baseI = (b2 - dragT) * ext; selfI = e2 * ext; spillI = s12 * ext; trI = 0; }
        else { baseI = b3 * ext; selfI = e3 * ext; spillI = s13 * ext; trI = trans; }
        var gi = rawG[i];
        if (gi > caps[i] && gi > 0) {
          var sc = caps[i] / gi;
          baseI *= sc; selfI *= sc; spillI *= sc; trI *= sc;
          gi = caps[i];
        }
        g.push(gi);
        var c = { inertia: baseI, self: selfI, spill: spillI, trans: trI };
        c.ext = gi - (baseI + selfI + spillI + trI);
        comp.push(c);
      }
      for (var j = 0; j < 3; j++) { v[j] = v[j] * (1 + g[j]); gSum[j] += g[j]; }
      var total = v[0] + v[1] + v[2];
      var shares = [100 * v[0] / total, 100 * v[1] / total, 100 * v[2] / total];
      var prevTotal = rawYears[rawYears.length - 1].gdp;
      rawYears.push({ year: BASE_YEAR + t, v: v.slice(), shares: shares, gdp: total, g: g.slice(), gdp_growth: total / prevTotal - 1, drag: dragT, transmission: trans, decomp: comp[2] });
      excess.push(Math.max(0, g[1] - b2));
      dragMax = Math.max(dragMax, dragT);
      transSum += trans;
      for (var q = 0; q < 5; q++) {
        var key = ['inertia', 'self', 'spill', 'trans', 'ext'][q];
        decompSum[key] += comp[2][key];
      }
    }
    var final = rawYears[rawYears.length - 1];
    var multiples = [final.v[0] / BASE_V0[0], final.v[1] / BASE_V0[1], final.v[2] / BASE_V0[2]];
    var gdpCagr = cagrNewton(final.gdp / total0);
    var avgG = [gSum[0] / YEARS, gSum[1] / YEARS, gSum[2] / YEARS];
    var avgDecomp = { inertia: decompSum.inertia / YEARS, self: decompSum.self / YEARS, spill: decompSum.spill / YEARS, trans: decompSum.trans / YEARS, ext: decompSum.ext / YEARS };
    var transShare = avgG[2] > 1e-9 ? avgDecomp.trans / avgG[2] : 0;
    return {
      inputs: { allocation: alloc, ext: extLabel, rho: rho, seed: inp.seed },
      rawYears: rawYears, final: final, multiples: multiples, gdpCagr: gdpCagr,
      avgG: avgG, avgDecomp: avgDecomp, transShare: transShare, dragMax: dragMax, transSum: transSum
    };
  }

  function criteriaOf(inp, raw) {
    var a1 = inp.allocation.agri, a2 = inp.allocation.ind, a3 = inp.allocation.srv;
    var final = raw.final, m = raw.multiples, gdpCagr = raw.gdpCagr;
    var g2Last = final.g[1], g3Last = final.g[2];
    var c1, c2, c3, c4;
    if (g2Last < 0.03 || m[1] < 1.15) {
      c1 = ['警惕', '二产发动机接近熄火：2032 年二产增速 ' + (g2Last * 100).toFixed(1) + '%，绝对值仅为 2025 年的 ' + m[1].toFixed(2) + ' 倍。此时三产占比哪怕上升，也属“被动升占比”。'];
    } else if (g2Last >= 0.06 && m[1] >= 1.30) {
      c1 = ['高兴', '二产还在健康扩张：2032 年增速 ' + (g2Last * 100).toFixed(1) + '%，绝对值是 2025 年的 ' + m[1].toFixed(2) + ' 倍。'];
    } else {
      c1 = ['好奇', '二产增速不算低也不算强：2032 年 ' + (g2Last * 100).toFixed(1) + '%，绝对值是 2025 年的 ' + m[1].toFixed(2) + ' 倍。要看这股劲是市场给的还是投入堆的。'];
    }
    if (m[0] < 1.0) {
      c2 = ['警惕', '一产绝对值缩水到 2025 年的 ' + m[0].toFixed(2) + ' 倍——占比怎么变都谈不上好。'];
    } else if (gdpCagr >= 0.06 && m[0] >= 1.20) {
      c2 = ['高兴', '总盘子年均 ' + (gdpCagr * 100).toFixed(2) + '%，一产绝对值是 2025 年的 ' + m[0].toFixed(2) + ' 倍：蛋糕在变大，农业也没塌。'];
    } else if (gdpCagr < 0.04) {
      c2 = ['警惕', '总盘子年均只有 ' + (gdpCagr * 100).toFixed(2) + '%，家底和饭碗都紧。'];
    } else {
      c2 = ['好奇', '总盘子年均 ' + (gdpCagr * 100).toFixed(2) + '%，一产绝对值是 2025 年的 ' + m[0].toFixed(2) + ' 倍——不算差，也没多宽裕。'];
    }
    var ts = raw.transShare;
    if (ts >= 0.25) {
      c3 = ['高兴', '三产年均增速里有 ' + (ts * 100).toFixed(0) + '% 来自工业扩张的滞后传导——三产是从实体经济里长出来的。'];
    } else if (a3 >= 60 && ts < 0.15) {
      c3 = ['警惕', '三产增长主要靠直接投入堆起来（工业传导只占 ' + (ts * 100).toFixed(0) + '%）；投入退坡后未必站得住。'];
    } else {
      c3 = ['好奇', '三产增长中工业传导约占 ' + (ts * 100).toFixed(0) + '%，其余来自自身投入与惯性。传导量还小，要看后续几年接不接得上。'];
    }
    if (raw.dragMax > 0.005) {
      c4 = ['警惕', '工业冲得太快、三产配套欠账，反过来给二产踩了刹车：最大拖累 ' + (raw.dragMax * 100).toFixed(1) + ' 个百分点/年。应先补配套再提速。'];
    } else if (Math.max(a1, a2, a3) >= 80) {
      c4 = ['警惕', '单一方向押上八成的推动力，结构风险高度集中。'];
    } else {
      c4 = ['高兴', '三方向投入分散、无单一要素撞顶，配套承载约束没有触发。'];
    }
    return [
      { id: 'engine', name: '发动机', state: c1[0], text: c1[1] },
      { id: 'base', name: '家底与饭碗', state: c2[0], text: c2[1] },
      { id: 'chain', name: '链条成色', state: c3[0], text: c3[1] },
      { id: 'cost', name: '投入代价', state: c4[0], text: c4[1] }
    ];
  }

  function simulate(inputs, params, includeRaw) {
    var raw = simulateRaw(inputs, params);
    var inp = raw.inputs;
    var years = raw.rawYears.map(function (y) {
      return {
        year: y.year,
        v: y.v.map(function (x) { return round(x, 4); }),
        shares: y.shares.map(function (x) { return round(x, 4); }),
        gdp: round(y.gdp, 4),
        g: y.g === null ? [null, null, null] : [y.g[0] === null ? null : round(y.g[0], 8), round(y.g[1], 8), round(y.g[2], 8)],
        gdp_growth: y.gdp_growth === null ? null : round(y.gdp_growth, 8),
        decomp: y.decomp ? { inertia: round(y.decomp.inertia, 8), self: round(y.decomp.self, 8), spill: round(y.decomp.spill, 8), trans: round(y.decomp.trans, 8), ext: round(y.decomp.ext, 8) } : null,
        drag: round(y.drag, 8),
        transmission: round(y.transmission, 8)
      };
    });
    var final = raw.final;
    var out = {
      meta: { model: MODEL_NAME, version: MODEL_VERSION, data_version: 'data.v12.20261229', seed: inp.seed },
      inputs: { allocation: inp.allocation, ext: inp.ext, rho: inp.rho },
      base: {
        year: BASE_YEAR,
        v: BASE_V0.slice(),
        shares: [100 * BASE_V0[0] / BASE_TOTAL, 100 * BASE_V0[1] / BASE_TOTAL, 100 * BASE_V0[2] / BASE_TOTAL].map(function (x) { return round(x, 4); }),
        gdp: BASE_TOTAL
      },
      reference_line: { shares: REFERENCE_LINE.slice(), label: '1:5:4 = 10:50:40' },
      years: years,
      final: {
        year: BASE_YEAR + YEARS,
        v: final.v.map(function (x) { return round(x, 4); }),
        shares: final.shares.map(function (x) { return round(x, 4); }),
        multiples: raw.multiples.map(function (x) { return round(x, 4); }),
        gdp: round(final.gdp, 4),
        gdp_cagr: round(raw.gdpCagr, 8),
        avg_g: raw.avgG.map(function (x) { return round(x, 8); }),
        last_g: final.g.map(function (x) { return round(x, 8); })
      },
      decomp_avg: {
        inertia: round(raw.avgDecomp.inertia, 8), self: round(raw.avgDecomp.self, 8),
        spill: round(raw.avgDecomp.spill, 8), trans: round(raw.avgDecomp.trans, 8), ext: round(raw.avgDecomp.ext, 8)
      },
      trans_share: round(raw.transShare, 6),
      criteria: criteriaOf(inp, raw),
      criteria_gap: { id: 'jobs', name: '就业与收入', state: '不知道', text: '县级三次产业就业人数与工资暂无同口径公开数据（null）。不编造、不判断——这是合法输出。' },
      flags: { drag_max: round(raw.dragMax, 6), trans_share: round(raw.transShare, 6) }
    };
    if (includeRaw) {
      out.raw = {
        v: final.v.slice(), shares: final.shares.slice(), g: final.g.slice(), gdp: final.gdp,
        gdp_cagr: raw.gdpCagr, multiples: raw.multiples.slice(), avg_g: raw.avgG.slice(),
        decomp_avg: { inertia: raw.avgDecomp.inertia, self: raw.avgDecomp.self, spill: raw.avgDecomp.spill, trans: raw.avgDecomp.trans, ext: raw.avgDecomp.ext }
      };
    }
    return out;
  }

  /* ---------- 固定种子蒙特卡洛（仅浏览器/Node 通用，自行实现 PRNG，保证同种子一致） ---------- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function normal(rng) {
    var u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  }
  function pct(sorted, p) {
    if (!sorted.length) return null;
    var idx = (sorted.length - 1) * p;
    var lo = Math.floor(idx), hi = Math.ceil(idx);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  }

  /**
   * 不确定性传播：对 D 级设定参数做小幅抖动（全部为模型设定，不是统计置信区间）。
   * - 投入效率 eta 整体乘 exp(N(0,0.15))
   * - 惯性增速 base 加 N(0,0.006)
   * - 协同转化率 rho 加 N(0,0.06) 夹在 [0.2,0.9]
   * - 外部景气乘数加 N(0,0.04), 夹在 [0.75,1.3]
   */
  function mcSimulate(inputs, n, seed) {
    n = n || 2000;
    seed = seed || 20261229;
    var inp = Object.assign({}, DEFAULT_INPUTS, inputs || {});
    var rng = mulberry32(seed);
    var shares = [[], [], []], cagr = [], gdp = [], m1 = [];
    for (var i = 0; i < n; i++) {
      var etaJit = Math.exp(normal(rng) * 0.15);
      var bJit = [DEFAULTS.base_growth[0] + normal(rng) * 0.006, DEFAULTS.base_growth[1] + normal(rng) * 0.006, DEFAULTS.base_growth[2] + normal(rng) * 0.006];
      var rhoJit = Math.min(0.9, Math.max(0.2, inp.rho + normal(rng) * 0.06));
      var extJit = Math.min(1.3, Math.max(0.75, DEFAULTS.ext[inp.ext] + normal(rng) * 0.04));
      var p = { eta: [DEFAULTS.eta[0] * etaJit, DEFAULTS.eta[1] * etaJit, DEFAULTS.eta[2] * etaJit], base_growth: bJit, ext: { '弱': extJit, '平': extJit, '强': extJit } };
      var r = simulateRaw({ allocation: inp.allocation, ext: inp.ext, rho: rhoJit, seed: seed }, p);
      shares[0].push(r.final.shares[0]); shares[1].push(r.final.shares[1]); shares[2].push(r.final.shares[2]);
      cagr.push(r.gdpCagr); gdp.push(r.final.gdp); m1.push(r.multiples[0]);
    }
    function band(arr) { var s = arr.slice().sort(function (a, b) { return a - b; }); return { p10: pct(s, 0.10), p50: pct(s, 0.50), p90: pct(s, 0.90) }; }
    return {
      n: n, seed: seed,
      shares: [band(shares[0]), band(shares[1]), band(shares[2])],
      gdp_cagr: band(cagr), gdp: band(gdp), m1: band(m1)
    };
  }

  function fnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }
  function canonicalJson(obj) { return JSON.stringify(sortDeep(obj)); }
  function sortDeep(o) {
    if (Array.isArray(o)) return o.map(sortDeep);
    if (o && typeof o === 'object') {
      var r = {};
      Object.keys(o).sort().forEach(function (k) { r[k] = sortDeep(o[k]); });
      return r;
    }
    return o;
  }

  var api = {
    MODEL_NAME: MODEL_NAME, MODEL_VERSION: MODEL_VERSION, BASE_V0: BASE_V0, REFERENCE_LINE: REFERENCE_LINE,
    DEFAULTS: DEFAULTS, DEFAULT_INPUTS: DEFAULT_INPUTS,
    validateAlloc: validateAlloc, simulate: simulate, simulateRaw: simulateRaw,
    mcSimulate: mcSimulate, mulberry32: mulberry32, fnv1a: fnv1a, canonicalJson: canonicalJson
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.V12Model = api;
})(typeof window !== 'undefined' ? window : globalThis);