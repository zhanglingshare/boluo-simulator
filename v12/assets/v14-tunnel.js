/* v14-tunnel.js —— 03 风洞快捷情景：一键把 100 点分配拨到常见组合（滑杆仍可继续细调） */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var sa = $('sl-agri'), si = $('sl-ind'), ss = $('sl-srv');
  if (!sa || !si || !ss) return;
  var panel = sa.closest ? sa.closest('.panel') : null;
  var h2 = panel ? panel.querySelector('h2') : null;
  if (!h2) return;

  var PRESETS = [
    { nm: '默认盘 20/45/35', v: [20, 45, 35] },
    { nm: '工业优先 10/70/20', v: [10, 70, 20] },
    { nm: '三产加力 15/35/50', v: [15, 35, 50] },
    { nm: '农业底盘 40/40/20', v: [40, 40, 20] }
  ];
  var bar = document.createElement('div');
  bar.className = 'v14-ctrl';
  bar.id = 'v14-tunnel-presets';
  bar.innerHTML = '<span class="v14-lab" style="font-size:12px;color:var(--dim);white-space:nowrap">快捷情景</span>' +
    '<div class="seg v14-presets">' + PRESETS.map(function (p, i) {
      return '<button type="button" data-i="' + i + '"' + (i === 0 ? ' class="on"' : '') + '>' + p.nm + '</button>';
    }).join('') + '</div>';
  h2.insertAdjacentElement('afterend', bar);

  function fire(el, val) {
    el.value = val;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button');
    if (!b) return;
    var v = PRESETS[Number(b.getAttribute('data-i'))].v;
    // 依次设三根滑杆：先农业、再工业、最后三产 → 比例缩放后最终精确落在目标组合
    fire(sa, v[0]); fire(si, v[1]); fire(ss, v[2]);
    Array.prototype.forEach.call(bar.querySelectorAll('button'), function (x) { x.classList.toggle('on', x === b); });
  });
  // 用户手动拖滑杆时取消快捷高亮
  [sa, si, ss].forEach(function (el) {
    el.addEventListener('input', function () {
      Array.prototype.forEach.call(bar.querySelectorAll('button'), function (x) { x.classList.remove('on'); });
    });
  });
})();