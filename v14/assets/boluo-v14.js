/* 博罗产业风洞 · V14「东江夜航」· 轻量氛围层（无外部依赖，可离线） */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1) 滚动显影错峰：同一容器内的 .reveal 依次点亮 */
  document.querySelectorAll('.reveal').forEach(function (el) {
    var sibs = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function (c) {
      return c.classList && c.classList.contains('reveal');
    }) : [];
    var i = sibs.indexOf(el);
    if (i > 0) el.style.transitionDelay = Math.min(i * 70, 420) + 'ms';
  });

  /* 2) 内页 Hero 背景视差：只改 --py，动效在 CSS 里 */
  var ph = document.querySelector('.page-hero');
  if (ph && !reduced) {
    var ticking = false;
    var apply = function () {
      ticking = false;
      var r = ph.getBoundingClientRect();
      var p = Math.max(-1, Math.min(1, (r.top + r.height * 0.35) / r.height));
      ph.style.setProperty('--py', (p * -22).toFixed(1) + 'px');
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; requestAnimationFrame(apply); }
    };
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }

  /* 3) 首屏入场：给 body 打标记，CSS 外不额外加载资源 */
  requestAnimationFrame(function () { document.documentElement.classList.add('v14-ready'); });
})();
