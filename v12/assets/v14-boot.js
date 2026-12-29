/* v14-boot.js —— 全站微动效：KPI 数字滚动（非首页；首页由试拧盘负责） */
(function () {
  'use strict';
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn();
  }
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var RAF = window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function (f) { return setTimeout(function () { f(Date.now()); }, 16); };

  function tween(el) {
    if (!el || el.dataset.v14counted) return;
    var raw = (el.textContent || '').trim();
    if (!/\d/.test(raw)) return;
    el.dataset.v14counted = '1';
    var re = /-?\d+(?:\.\d+)?/g, vals = [], decs = [], n = 0;
    raw.replace(re, function (m) { vals.push(parseFloat(m)); decs.push((m.split('.')[1] || '').length); n++; return m; });
    if (!n) return;
    var t0 = null, dur = 720, done = false;
    function finish() { if (done) return; done = true; el.textContent = raw; }
    function frame(ts) {
      if (done) return;
      if (t0 === null) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3), i = 0;
      el.textContent = raw.replace(re, function () {
        var v = vals[i] * e;
        return v.toFixed(decs[i++]);
      });
      if (k < 1) RAF(frame); else finish();
    }
    RAF(frame);
    setTimeout(finish, dur + 400);
  }

  ready(function () {
    if (RM) return;
    var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (page === 'index.html') return; // 首页由 v14-index.js 联动
    var els = Array.prototype.slice.call(document.querySelectorAll('.kpi .v'));
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) { els.forEach(tween); return; }
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { tween(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.25 });
    els.forEach(function (el) { io.observe(el); });
  });
})();