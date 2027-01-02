/* 博罗产业风洞 · V13 概念壳 · 共享交互（离线可用，无外部依赖） */
(function () {
  'use strict';
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 声音面板三 tab：数据写在按钮 data-q / data-n 上，换页只换文案 ---- */
  document.querySelectorAll('[data-voice-tabs]').forEach(function (box) {
    var btns = box.querySelectorAll('button[data-q]');
    var qEl = box.closest('.voice') && box.closest('.voice').querySelector('.quote p');
    var nEl = box.closest('.voice') && box.closest('.voice').querySelector('.quote span');
    if (!qEl || !nEl) return;
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        qEl.style.opacity = 0; nEl.style.opacity = 0;
        setTimeout(function () {
          qEl.textContent = b.dataset.q;
          nEl.textContent = b.dataset.n;
          qEl.style.opacity = 1; nEl.style.opacity = 1;
        }, 140);
      });
    });
  });

  /* ---- 滚动显影 ---- */
  var revs = document.querySelectorAll('.reveal');
  if (reduced || !('IntersectionObserver' in window)) {
    revs.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revs.forEach(function (el) { io.observe(el); });
  }

  /* ---- 首页风粒：代码绘制，不用静态背景图 ---- */
  var cv = document.getElementById('wind');
  if (cv && !reduced) {
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, parts = [], N = 0;
    var size = function () {
      var r = cv.parentElement.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.width = r.width * dpr; H = cv.height = r.height * dpr;
      cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px';
      N = Math.min(90, Math.floor(r.width / 16));
      parts = [];
      for (var i = 0; i < N; i++) {
        parts.push({
          x: Math.random() * W, y: Math.random() * H,
          s: (0.3 + Math.random() * 0.9) * dpr,
          v: (0.25 + Math.random() * 0.6) * dpr,
          c: Math.random() < 0.78 ? '88,196,255' : '255,150,80',
          a: 0.15 + Math.random() * 0.45
        });
      }
    };
    var frame = function () {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        p.x += p.v; if (p.x > W + 4) { p.x = -4; p.y = Math.random() * H; }
        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + p.c + ',' + p.a + ')';
        ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(frame);
    };
    size(); frame();
    window.addEventListener('resize', size);
  }
})();
