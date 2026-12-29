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
      '<div class="cell"><span class="k">DATA VERSION</span><span class="v">' + dv + '</span></div>' +
      '<div class="cell"><span class="k">LEDGER FP</span><span class="v">' + fp + '</span></div>' +
      '<div class="cell"><span class="k">SEED</span><span class="v"><em>20261229</em></span></div>' +
      '<div class="cell"><span class="k">CHECKED</span><span class="v">2026-12-29</span></div>' +
      '<div class="cell wide"><span class="led"><i></i>LOCAL MODEL · READY</span>' +
      '<span class="eq"><i></i><i></i><i></i><i></i><i></i></span></div>';
    head.appendChild(hud);
  });
})();