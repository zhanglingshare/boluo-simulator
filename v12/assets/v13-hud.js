/* v13-hud.js —— 页头遥测条（所有页面统一注入；只读展示，不改任何数据与交互） */
(function () {
  'use strict';
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn();
  }
  ready(function () {
    var head = document.querySelector('.page-head');
    if (!head || head.querySelector('.hud')) return;
    var meta = window.V12_META || {};
    var dv = meta.data_version || 'data.v12.20261229';
    var fp = meta.facts_sha16 || '074145ef9c7873bc';
    var hud = document.createElement('aside');
    hud.className = 'hud';
    hud.setAttribute('aria-hidden', 'true');
    hud.innerHTML =
      '<div class="cell"><span class="k">范围</span><span class="v">博罗 · 2032</span></div>' +
      '<div class="cell"><span class="k">基准年</span><span class="v"><em>2025</em></span></div>' +
      '<div class="cell"><span class="k">口径</span><span class="v">现价占比</span></div>' +
      '<div class="cell"><span class="k">更新</span><span class="v">2026-12-29</span></div>' +
      '<div class="cell wide"><span class="led"><i></i>四态 · 不打分 · 不排名</span>' +
      '<span class="eq"><i></i><i></i><i></i><i></i><i></i></span></div>';
    head.appendChild(hud);
  });
})();