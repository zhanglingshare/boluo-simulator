/* ==========================================================================
   lab-viz.js —— 博罗 2032 协同账本 v13 视觉层脚本
   1) 环境粒子 / 滚动进度 / 入场动效 / 数字跳动
   2) ECharts lab 主题（统一暗色玻璃质感）
   3) 01 首屏舞台（巨型数字 + 霓虹三色带 + 等距 3D 结构塔）
   4) 03 100 点流场（canvas 粒子随分配实时流向三产）
   5) 04 对撞擂台（A/B 巨数 + 结构带）
   6) 05 来源星座网络（45 条证据 → 9 个出处的 SVG 网络）
   7) 06 模型链路示意图（纯装饰，不改公式）
   ========================================================================== */
(function () {
  'use strict';
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var RAF = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  function $(id) { return document.getElementById(id); }
  function hexA(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  var LabViz = window.LabViz = window.LabViz || {};

  /* ====================== 1. 环境层 ====================== */
  function initStars() {
    if (RM) return;
    var c = document.createElement('canvas');
    c.id = 'fx-stars'; c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    var ctx = c.getContext('2d'); if (!ctx) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = 0, H = 0;
    var cols = ['#5cd8ff', '#a78bfa', '#ffc247', '#7fe0ff'];
    var stars = [];
    for (var i = 0; i < 66; i++) {
      stars.push({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.4, vx: (Math.random() - 0.5) * 0.00006, vy: -0.00004 - Math.random() * 0.00009, ph: Math.random() * 6.28, sp: 0.0005 + Math.random() * 0.0012, c: cols[i % cols.length], a: 0.18 + Math.random() * 0.42 });
    }
    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      c.width = Math.max(1, Math.floor(W * dpr)); c.height = Math.max(1, Math.floor(H * dpr));
      c.style.width = W + 'px'; c.style.height = H + 'px';
    }
    resize();
    window.addEventListener('resize', resize);
    function frame(ts) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        s.x += s.vx; s.y += s.vy;
        if (s.y < -0.02) { s.y = 1.02; s.x = Math.random(); }
        if (s.x < -0.02) s.x = 1.02; else if (s.x > 1.02) s.x = -0.02;
        var tw = 0.55 + 0.45 * Math.sin((ts || 0) * s.sp + s.ph);
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.r, 0, 6.2832);
        ctx.fillStyle = hexA(s.c, s.a * tw);
        ctx.fill();
      }
      RAF(frame);
    }
    RAF(frame);
  }

  function initScrollProgress() {
    var bar = document.createElement('div');
    bar.id = 'scroll-prog'; bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    function upd() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var k = h > 0 ? Math.max(0, Math.min(1, window.scrollY / h)) : 0;
      bar.style.width = (k * 100).toFixed(2) + '%';
    }
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  }

  function initReveal() {
    if (RM) return;
    var sel = '.page-head, .panel, .kpi-band, .hero-stage, .duel-stage';
    var els = Array.prototype.slice.call(document.querySelectorAll(sel));
    if (!els.length) return;
    document.documentElement.classList.add('fx');
    els.forEach(function (el) { el.classList.add('rv'); });
    if (!('IntersectionObserver' in window)) { els.forEach(function (el) { el.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.03 });
    els.forEach(function (el) { io.observe(el); });
    // 首屏立即入场（错开 40ms 触发过渡）
    RAF(function () {
      els.forEach(function (el, i) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.9) el.classList.add('in');
      });
    });
  }

  function tweenText(el, raw, dur, delay) {
    if (RM || !el) return;
    var re = /-?\d+(?:\.\d+)?/g, vals = [], decs = [], count = 0;
    raw.replace(re, function (m) { vals.push(parseFloat(m)); decs.push((m.split('.')[1] || '').length); count++; return m; });
    if (!count) return;
    var durMs = dur || 900;
    function run() {
      var t0 = null;
      function frame(ts) {
        if (t0 === null) t0 = ts;
        var k = Math.min(1, (ts - t0) / durMs), e = 1 - Math.pow(1 - k, 3), i = 0;
        el.textContent = raw.replace(re, function () {
          var v = vals[i] * e;
          return v.toFixed(decs[i++]);
        });
        if (k < 1) RAF(frame); else el.textContent = raw;
      }
      RAF(frame);
    }
    if (delay) setTimeout(run, delay); else run();
  }

  function initNumberPop() {
    var ids = ['kpi-struct', 'kpi-cagr', 'kpi-m1', 'kpi-ts', 'core-gap'];
    var found = false;
    ids.forEach(function (id, i) {
      var el = $(id);
      if (!el) return;
      var raw = el.textContent;
      if (!/\d/.test(raw)) return;
      found = true;
      el.textContent = raw;
      tweenText(el, raw, 700, 60 + i * 50);
    });
    return found;
  }

  /* ====================== 2. ECharts lab 主题 ====================== */
  function initEchartsTheme() {
    if (!window.echarts || !window.V12 || window.V12.__labTheme) return;
    window.V12.__labTheme = true;
    try {
      window.echarts.registerTheme('lab', {
        color: ['#3fd0ff', '#ffc247', '#3ee6a8', '#a78bfa', '#ff6b7a', '#60a5fa'],
        backgroundColor: 'transparent',
        textStyle: { color: '#cbd8ea' },
        legend: { textStyle: { color: '#93a3b8' } },
        tooltip: {
          backgroundColor: 'rgba(9,16,29,0.96)', borderColor: 'rgba(110,160,220,0.45)', borderWidth: 1,
          textStyle: { color: '#e6edf7' },
          extraCssText: 'box-shadow:0 16px 40px -16px #000;border-radius:10px;'
        },
        categoryAxis: {
          axisLine: { lineStyle: { color: 'rgba(110,150,200,0.35)' } }, axisTick: { show: false },
          axisLabel: { color: '#8ea4c0' }, splitLine: { lineStyle: { color: 'rgba(80,110,155,0.16)' } }
        },
        valueAxis: {
          axisLine: { show: false }, axisTick: { show: false },
          axisLabel: { color: '#8ea4c0' }, splitLine: { lineStyle: { color: 'rgba(80,110,155,0.16)' } }
        }
      });
    } catch (e) { /* ignore */ }
    var orig = window.V12.guardChart;
    window.V12.guardChart = function (el) {
      if (!el) return null;
      if (typeof window.echarts === 'undefined') return orig ? orig(el) : null;
      try {
        return window.echarts.init(el, 'lab', { renderer: 'canvas' });
      } catch (e) { return orig ? orig(el) : null; }
    };
  }

  /* ====================== 3. 01 首屏舞台 ====================== */
  function towerSvg(shares, ref) {
    var W = 520, H = 356, baseY = 300, maxH = 212, maxVal = 60;
    var xs = [112, 256, 400], w = 74, dx = 18, dy = 10;
    var pal = [
      { a: '#0b6b4a', b: '#3ee6a8', top: '#9ff5d4', side: '#075c3e', txt: '#5ff0c0', glow: 'rgba(62,230,168,.55)', name: '一产' },
      { a: '#1a3f9e', b: '#5fb4ff', top: '#a8d4ff', side: '#142f78', txt: '#7cc6ff', glow: 'rgba(96,165,250,.55)', name: '二产' },
      { a: '#a05a07', b: '#ffc247', top: '#ffe2a0', side: '#7a4406', txt: '#ffd166', glow: 'rgba(255,194,71,.50)', name: '三产' }
    ];
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="2032 三次产业结构等距塔">';
    s += '<defs>';
    for (var i = 0; i < 3; i++) {
      s += '<linearGradient id="tgf' + i + '" x1="0" y1="1" x2="0" y2="0">' +
        '<stop offset="0" stop-color="' + pal[i].a + '"/><stop offset="1" stop-color="' + pal[i].b + '"/></linearGradient>';
    }
    s += '<radialGradient id="tgfloor" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0" stop-color="rgba(90,170,255,0.22)"/><stop offset="1" stop-color="rgba(90,170,255,0)"/></radialGradient>';
    s += '</defs>';
    s += '<ellipse cx="256" cy="' + (baseY + 14) + '" rx="236" ry="26" fill="url(#tgfloor)"/>';
    s += '<line x1="18" y1="' + (baseY + 1) + '" x2="502" y2="' + (baseY + 1) + '" stroke="rgba(120,170,230,0.32)" stroke-width="1"/>';
    for (var j = 0; j < 3; j++) {
      var h = Math.max(8, shares[j] / maxVal * maxH);
      var top = baseY - h, x0 = xs[j] - w / 2;
      var cxm = xs[j] + dx / 2;
      s += '<g style="filter:drop-shadow(0 0 16px ' + pal[j].glow + ')">';
      s += '<rect x="' + x0 + '" y="' + top + '" width="' + w + '" height="' + h + '" fill="url(#tgf' + j + ')"/>';
      s += '<polygon points="' + x0 + ',' + top + ' ' + (x0 + dx) + ',' + (top - dy) + ' ' + (x0 + w + dx) + ',' + (top - dy) + ' ' + (x0 + w) + ',' + top + '" fill="' + pal[j].top + '"/>';
      s += '<polygon points="' + (x0 + w) + ',' + top + ' ' + (x0 + w + dx) + ',' + (top - dy) + ' ' + (x0 + w + dx) + ',' + (baseY - dy) + ' ' + (x0 + w) + ',' + baseY + '" fill="' + pal[j].side + '"/>';
      s += '</g>';
      // 1:5:4 参照虚线
      var ry = baseY - ref[j] / maxVal * maxH;
      s += '<line x1="' + (x0 - 16) + '" y1="' + ry + '" x2="' + (x0 + w + dx + 16) + '" y2="' + ry + '" stroke="rgba(190,215,245,0.62)" stroke-width="1" stroke-dasharray="4 4"/>';
      if (j === 2) {
        s += '<text x="' + (x0 - 22) + '" y="' + (ry + 3.5) + '" text-anchor="end" font-size="10" fill="#8fa6c4">1:5:4 → ' + ref[j] + '</text>';
      } else {
        s += '<text x="' + (x0 + w + dx + 22) + '" y="' + (ry + 3.5) + '" font-size="10" fill="#8fa6c4">1:5:4 → ' + ref[j] + '</text>';
      }
      // 数值
      s += '<text x="' + (cxm + 42) + '" y="' + (top - dy - 12) + '" text-anchor="middle" font-size="30" font-weight="800" fill="' + pal[j].txt + '">' + shares[j].toFixed(1) + '</text>';
      // 名称
      s += '<text x="' + cxm + '" y="' + (baseY + 30) + '" text-anchor="middle" font-size="13" font-weight="700" fill="#cbd8ea">' + pal[j].name + '</text>';
    }
    s += '</svg>';
    return s;
  }

  function initIndexHero() {
    var host = $('hero-stage');
    if (!host || !window.V12Model) return;
    var m = window.V12Model.simulate();
    var f = m.final, b = m.base.shares, sh = f.shares;
    var ids = ['hb1', 'hb2', 'hb3'];
    for (var i = 0; i < 3; i++) {
      var el = $(ids[i]);
      if (el) { el.textContent = sh[i].toFixed(1); tweenText(el, sh[i].toFixed(1), 700, 60 + i * 60); }
    }
    var base = $('hero-base');
    if (base) base.innerHTML = '2025 起点 <b>' + b.map(function (x) { return x.toFixed(1); }).join(' : ') + '</b>（现价占比） · 2032 年 GDP <b>' + Math.round(f.gdp) +
      '</b> 亿元 · GDP 年均 <b>' + (f.gdp_cagr * 100).toFixed(2) + '%</b>（不变价）';
    var rb = ['hrb1', 'hrb2', 'hrb3'];
    RAF(function () {
      for (var k = 0; k < 3; k++) { var e = $(rb[k]); if (e) e.style.width = sh[k].toFixed(2) + '%'; }
    });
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
    if (tw) {
      tw.innerHTML = towerSvg(sh, [10, 50, 40]) + '<div class="tower-cap">等距 3D 结构塔 · 虚线 = 1:5:4 参照刻度（只作对照，不是目标）</div>';
    }
  }

  /* ====================== 4. 03 100 点流场 ====================== */
  var arena = { cv: null, ctx: null, W: 0, H: 0, dpr: 1, parts: [], alloc: { agri: 20, ind: 45, srv: 35 }, shares: [8.8, 58.7, 32.5], started: false };
  var A_COL = { agri: '#3ee6a8', ind: '#6ab8ff', srv: '#ffc247' };
  var A_POS = { agri: 0.18, ind: 0.5, srv: 0.82 };
  var A_NAME = { agri: '一产', ind: '二产', srv: '三产' };

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function arenaResize() {
    if (!arena.cv) return;
    var r = arena.cv.getBoundingClientRect();
    if (r.width < 10) return;
    arena.dpr = Math.min(2, window.devicePixelRatio || 1);
    arena.W = r.width; arena.H = r.height;
    arena.cv.width = Math.round(r.width * arena.dpr);
    arena.cv.height = Math.round(r.height * arena.dpr);
  }

  function initTunnelArena() {
    var cv = $('flow-arena');
    if (!cv) return;
    arena.cv = cv; arena.ctx = cv.getContext('2d');
    if (!arena.ctx) return;
    for (var i = 0; i < 100; i++) {
      arena.parts.push({ g: 'ind', x: Math.random() * 600, y: Math.random() * 160, rx: Math.random(), ry: Math.random(), sp: 0.8 + Math.random() * 1.4, ph: Math.random() * 6.28, r: 1.9 + Math.random() * 1.2 });
    }
    arenaResize();
    window.addEventListener('resize', arenaResize);
    assignArena(arena.alloc);
    snapArena();
    arena.started = true;
    RAF(arenaFrame);
  }

  function assignArena(alloc) {
    if (!arena.parts.length) return;
    var n = { agri: Math.max(0, Math.round(alloc.agri || 0)), ind: Math.max(0, Math.round(alloc.ind || 0)), srv: Math.max(0, Math.round(alloc.srv || 0)) };
    var seq = [];
    var total = n.agri + n.ind + n.srv;
    while (total < 100) { n.ind++; total++; }
    while (total > 100) { if (n.srv > 0) { n.srv--; total--; } else if (n.ind > 0) { n.ind--; total--; } else { n.agri--; total--; } }
    for (var a = 0; a < n.agri; a++) seq.push('agri');
    for (var b = 0; b < n.ind; b++) seq.push('ind');
    for (var c = 0; c < n.srv; c++) seq.push('srv');
    for (var i = 0; i < 100; i++) arena.parts[i].g = seq[i] || 'ind';
  }

  function arenaTarget(p, W, H) {
    var baseY = H - 34, maxH = H - 62;
    var share = { agri: arena.shares[0], ind: arena.shares[1], srv: arena.shares[2] };
    var barW = Math.min(120, W * 0.2);
    var sh = Math.max(1.5, share[p.g] || 0);
    var h = sh / 60 * maxH;
    var span = Math.min(h + 34, baseY - 26);
    return {
      x: W * A_POS[p.g] + (p.rx - 0.5) * barW * 0.94,
      y: baseY - 8 - p.ry * span
    };
  }
  function snapArena() {
    if (!arena.W) return;
    for (var i = 0; i < arena.parts.length; i++) {
      var p = arena.parts[i], t = arenaTarget(p, arena.W, arena.H);
      p.x = t.x; p.y = t.y;
    }
  }

  function arenaFrame(ts) {
    var ctx = arena.ctx, W = arena.W, H = arena.H;
    if (!ctx || W < 10) { RAF(arenaFrame); return; }
    ctx.setTransform(arena.dpr, 0, 0, arena.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var baseY = H - 34, maxH = H - 62;
    var share = { agri: arena.shares[0], ind: arena.shares[1], srv: arena.shares[2] };
    var pts = arena.alloc;
    var barW = Math.min(120, W * 0.2);
    var keys = ['agri', 'ind', 'srv'];
    for (var k = 0; k < 3; k++) {
      var key = keys[k], col = A_COL[key], cx = W * A_POS[key];
      var sh = Math.max(1.5, share[key] || 0);
      var h = sh / 60 * maxH;
      var g = ctx.createLinearGradient(0, baseY - h, 0, baseY);
      g.addColorStop(0, hexA(col, 0.30)); g.addColorStop(1, hexA(col, 0.02));
      ctx.fillStyle = g;
      roundRect(ctx, cx - barW / 2, baseY - h, barW, h, 10); ctx.fill();
      ctx.strokeStyle = hexA(col, 0.45); ctx.lineWidth = 1;
      roundRect(ctx, cx - barW / 2, baseY - h, barW, h, 10); ctx.stroke();
      ctx.fillStyle = hexA(col, 0.9);
      ctx.fillRect(cx - barW / 2 + 8, baseY - h - 1, barW - 16, 2);
      ctx.textAlign = 'center';
      ctx.font = '600 11.5px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillStyle = '#93a9c5';
      ctx.fillText(A_NAME[key] + ' ' + sh.toFixed(1) + '%', cx, baseY + 15);
      ctx.font = '800 11.5px -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillStyle = hexA(col, 0.95);
      ctx.fillText((pts[key] || 0) + ' 点', cx, baseY + 30);
    }
    var t = ts || 0;
    for (var i = 0; i < arena.parts.length; i++) {
      var p = arena.parts[i], c2 = A_COL[p.g];
      var tg = arenaTarget(p, W, H);
      p.x += (tg.x - p.x) * 0.06;
      p.y += (tg.y - p.y) * 0.06;
      var wob = Math.sin(t * 0.0016 * p.sp + p.ph) * 1.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y + wob, p.r, 0, 6.2832);
      ctx.fillStyle = hexA(c2, 0.92);
      ctx.shadowColor = c2; ctx.shadowBlur = 7;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    RAF(arenaFrame);
  }

  /** page-tunnel 在每次 render() 末尾调用：传入 {alloc, m} */
  LabViz.onTunnel = function (d) {
    if (!d) return;
    if (d.alloc) arena.alloc = { agri: d.alloc.agri, ind: d.alloc.ind, srv: d.alloc.srv };
    if (d.m && d.m.final && d.m.final.shares) arena.shares = d.m.final.shares;
    assignArena(arena.alloc);
  };

  /* ====================== 5. 04 对撞擂台 ====================== */
  LabViz.onDuel = function (mA, mB, nameA, nameB) {
    function setSide(tag, m, nm) {
      var cagr = $('ds-' + tag + '-cagr'); if (cagr) cagr.textContent = (m.final.gdp_cagr * 100).toFixed(2) + '%';
      var name = $('ds-' + tag + '-name'); if (name) name.textContent = nm || '自定义';
      var sub = $('ds-' + tag + '-sub');
      if (sub) {
        var ov = '高兴';
        if (m.criteria.some(function (c) { return c.state === '警惕'; })) ov = '警惕';
        else if (m.criteria.some(function (c) { return c.state === '好奇'; })) ov = '好奇';
        sub.innerHTML = '2032 结构 <b style="color:#dbe9fb">' + m.final.shares.map(function (x) { return x.toFixed(1); }).join(' : ') + '</b> · 总体 ' + window.V12.chip(ov) +
          '<br>二产末年增速 ' + (m.final.last_g[1] * 100).toFixed(2) + '% · 传导份额 ' + (m.trans_share * 100).toFixed(1) + '%';
      }
      var rib = $('ds-' + tag + '-rib');
      if (rib) {
        rib.innerHTML = '<i class="rg" style="width:' + m.final.shares[0].toFixed(2) + '%"></i>' +
          '<i class="rb" style="width:' + m.final.shares[1].toFixed(2) + '%"></i>' +
          '<i class="ra" style="width:' + m.final.shares[2].toFixed(2) + '%"></i>';
      }
    }
    try {
      setSide('a', mA, nameA);
      setSide('b', mB, nameB);
    } catch (e) { /* ignore */ }
  };

  /* ====================== 6. 05 来源星座网络 ====================== */
  function srcShortName(n) {
    if (n.indexOf('统计公报') >= 0) return n.indexOf('惠州') >= 0 ? '惠州 2025 公报' : (n.indexOf('广东') >= 0 ? '广东 2025 公报' : '博罗 2025 公报');
    if (n.indexOf('政府工作报告') >= 0) return '2026 政府工作报告';
    if (n.indexOf('1-12月') >= 0) return '2025 1-12 月简析';
    if (n.indexOf('前三季度') >= 0) return '2026 前三季简析';
    if (n.indexOf('1-10月') >= 0) return '2026 1-10 月简析';
    if (n.indexOf('月报') >= 0) return '2026 10 月月报';
    if (n.indexOf('惠州日报') >= 0) return '惠州日报转载';
    return n.slice(0, 12);
  }

  function initSourceNet() {
    var host = $('source-net');
    var F = window.V12_FACTS;
    if (!host || !F) return;
    var cnt = {};
    F.records.forEach(function (r) { cnt[r.url] = (cnt[r.url] || 0) + 1; });
    var rows = F.sources.map(function (s) {
      return { name: srcShortName(s.name || ''), date: s.publish_date || '', n: cnt[s.url] || 0, full: s.name || '' };
    }).sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });
    var sum = rows.reduce(function (a, r) { return a + r.n; }, 0);
    var W = 1000, H = 468, cx = 500, cy = 236, rx = 334, ry = 152;
    var dmin = rows[0] ? rows[0].date : '', dmax = rows[rows.length - 1] ? rows[rows.length - 1].date : '';
    var t0 = dmin ? Date.parse(dmin) : 0, t1 = dmax ? Date.parse(dmax) : 1;
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="证据来源星座网络">';
    s += '<defs><radialGradient id="sn-core" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0" stop-color="rgba(63,208,255,0.42)"/><stop offset="0.55" stop-color="rgba(63,208,255,0.10)"/><stop offset="1" stop-color="rgba(63,208,255,0)"/></radialGradient>' +
      '<radialGradient id="sn-hub" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#2b5c8f"/><stop offset="1" stop-color="#08131f"/></radialGradient></defs>';
    s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (rx + 90) + '" ry="' + (ry + 70) + '" fill="url(#sn-core)" opacity="0.55"/>';
    var i, ang, x, y;
    // links
    for (i = 0; i < rows.length; i++) {
      ang = -Math.PI / 2 + i * (Math.PI * 2 / rows.length);
      x = cx + Math.cos(ang) * rx; y = cy + Math.sin(ang) * ry;
      var mx = (cx + x) / 2 + Math.cos(ang) * 26, my = (cy + y) / 2 + Math.sin(ang) * 26;
      s += '<path class="sn-link" d="M' + cx + ',' + cy + ' Q' + mx.toFixed(1) + ',' + my.toFixed(1) + ' ' + x.toFixed(1) + ',' + y.toFixed(1) + '" style="stroke-width:' + (0.7 + rows[i].n * 0.16).toFixed(2) + '"/>';
    }
    // outer ring guide
    s += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="none" stroke="rgba(110,160,220,0.14)" stroke-dasharray="2 7"/>';
    // hub
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="58" fill="url(#sn-hub)" stroke="rgba(120,210,255,0.55)" stroke-width="1.4" style="filter:drop-shadow(0 0 22px rgba(63,208,255,0.55))"/>';
    s += '<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" font-size="34" font-weight="900" fill="#ffffff">' + sum + '</text>';
    s += '<text x="' + cx + '" y="' + (cy + 15) + '" text-anchor="middle" font-size="11" fill="#9ec3e6">条 A 级证据</text>';
    s += '<text x="' + cx + '" y="' + (cy + 30) + '" text-anchor="middle" font-size="9.5" fill="#6d86a5">9 个公开出处</text>';
    // nodes
    for (i = 0; i < rows.length; i++) {
      var r = rows[i];
      ang = -Math.PI / 2 + i * (Math.PI * 2 / rows.length);
      x = cx + Math.cos(ang) * rx; y = cy + Math.sin(ang) * ry;
      var nr = 9 + Math.sqrt(r.n) * 4.2;
      var t = (t1 > t0 && r.date) ? Math.max(0, Math.min(1, (Date.parse(r.date) - t0) / (t1 - t0))) : 0.5;
      var col = t > 0.72 ? '#7fe6ff' : (t > 0.4 ? '#6ab8ff' : '#8d9fc0');
      s += '<g class="sn-node">';
      s += '<title>' + window.V12.esc ? window.V12.esc(r.full + ' · 发布 ' + r.date + ' · 支撑 ' + r.n + ' 条') : (r.full + ' ' + r.n) + '</title>';
      // orbiting evidence dots
      var dots = Math.min(r.n, 13);
      for (var k = 0; k < dots; k++) {
        var a2 = ang + (-0.62 + (dots === 1 ? 0.31 : k / (dots - 1) * 1.24));
        var dist = nr + 12;
        var dxp = x + Math.cos(a2) * dist, dyp = y + Math.sin(a2) * dist;
        s += '<circle class="sn-dot" cx="' + dxp.toFixed(1) + '" cy="' + dyp.toFixed(1) + '" r="2.2" opacity="' + (0.35 + 0.65 * t).toFixed(2) + '" style="fill:' + col + '"/>';
      }
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + nr.toFixed(1) + '" fill="rgba(9,18,32,0.92)" stroke="' + col + '" stroke-width="1.6" style="filter:drop-shadow(0 0 12px ' + hexA(col, 0.5) + ')"/>';
      s += '<text x="' + x.toFixed(1) + '" y="' + (y + 4.5).toFixed(1) + '" text-anchor="middle" font-size="12.5" font-weight="800" fill="#eaf4ff">' + r.n + '</text>';
      // label
      var lx = cx + Math.cos(ang) * (rx + 20), ly = cy + Math.sin(ang) * (ry + 42);
      var anchor = Math.cos(ang) > 0.25 ? 'start' : (Math.cos(ang) < -0.25 ? 'end' : 'middle');
      if (Math.abs(Math.cos(ang)) <= 0.25) { lx = x; ly = y + (Math.sin(ang) < 0 ? -nr - 30 : nr + 40); }
      s += '<text class="sn-label" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor + '">' + r.name + '</text>';
      s += '<text class="sn-sub" x="' + lx.toFixed(1) + '" y="' + (ly + 13).toFixed(1) + '" text-anchor="' + anchor + '">' + r.date + ' · ' + r.n + ' 条</text>';
      s += '</g>';
    }
    s += '</svg>';
    host.innerHTML = s;
  }

  /* ====================== 7. 06 模型链路示意图 ====================== */
  function initModelMap() {
    if (!$('model-map')) return;
    var s = '<svg viewBox="0 0 880 168" role="img" aria-label="模型链路示意">';
    s += '<defs><marker id="mmArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">' +
      '<path d="M0,0 L10,5 L0,10 z" fill="rgba(150,200,250,0.85)"/></marker>' +
      '<linearGradient id="mmgC" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="rgba(63,208,255,0.16)"/><stop offset="1" stop-color="rgba(63,208,255,0.04)"/></linearGradient></defs>';
    function box(x, y, w, h, t1, t2, stroke) {
      return '<rect class="mm-box" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" style="stroke:' + (stroke || 'rgba(110,160,220,0.35)') + '"/>' +
        '<text class="mm-t" x="' + (x + w / 2) + '" y="' + (y + (t2 ? h / 2 - 2 : h / 2 + 4)) + '" text-anchor="middle">' + t1 + '</text>' +
        (t2 ? '<text class="mm-s" x="' + (x + w / 2) + '" y="' + (y + h / 2 + 14) + '" text-anchor="middle">' + t2 + '</text>' : '');
    }
    s += box(16, 54, 128, 60, '投入 100 点', 'a1 / a2 / a3 合计 100', 'rgba(63,208,255,0.5)');
    s += box(214, 14, 178, 52, '一产 g1 = b1 + η1·a1', '惯性 + 农业推动力', 'rgba(62,230,168,0.5)');
    s += box(214, 100, 178, 52, '二产 g2 × ext − drag', '景气 × 推动力 − 配套拖累', 'rgba(96,165,250,0.55)');
    s += box(452, 54, 190, 60, '三产 g3', '惯性 + η3·a3 + 滞后传导 λ·(ρ/ρ0)', 'rgba(255,194,71,0.55)');
    s += box(700, 22, 164, 50, '2032 结构 s_i(T)', '按增速加权 → 三产占比', 'rgba(167,139,250,0.5)');
    s += box(700, 102, 164, 50, '四把尺子 · 四态', '高兴 / 警惕 / 好奇 / 不知道', 'rgba(230,237,247,0.42)');
    // links
    s += '<path class="mm-link green" d="M144,70 C176,70 182,40 214,40" marker-end="url(#mmArrow)"/>';
    s += '<path class="mm-link" d="M144,98 C176,98 182,126 214,126" marker-end="url(#mmArrow)"/>';
    s += '<path class="mm-link" d="M144,86 C300,120 330,84 452,84" marker-end="url(#mmArrow)"/>';
    s += '<path class="mm-link warm" d="M392,126 C430,126 424,96 452,88" marker-end="url(#mmArrow)"/>';
    s += '<path class="mm-link" d="M392,40 C450,40 430,70 452,74" marker-end="url(#mmArrow)"/>';
    s += '<path class="mm-link" d="M642,78 C664,78 676,52 700,48" marker-end="url(#mmArrow)"/>';
    s += '<path class="mm-link" d="M642,92 C664,92 676,120 700,124" marker-end="url(#mmArrow)"/>';
    s += '<text x="160" y="52" font-size="10" fill="#7e94b1">a1</text>';
    s += '<text x="160" y="128" font-size="10" fill="#7e94b1">a2</text>';
    s += '<text x="300" y="114" font-size="10" fill="#7e94b1">a3</text>';
    s += '<text x="414" y="102" font-size="10" fill="#e1b85a">滞后 λ·ρ</text>';
    s += '</svg>';
    $('model-map').innerHTML = s;
  }

  LabViz.towerSvg = towerSvg;

  /* ====================== 引导 ====================== */
  initStars();
  initScrollProgress();
  initEchartsTheme();
  initReveal();

  function boot() {
    try { initNumberPop(); } catch (e) { /* ignore */ }
    try { initIndexHero(); } catch (e) { if (window.V12) window.V12.ERRORS.push({ msg: 'hero: ' + e.message, src: 'lab-viz', line: 0 }); }
    try { initTunnelArena(); } catch (e) { /* ignore */ }
    try { initSourceNet(); } catch (e) { /* ignore */ }
    try { initModelMap(); } catch (e) { /* ignore */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();