/* v14-evidence.js —— 05 血统表即时搜索（指标 / 来源 / 年份 / 编号） */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var tbl = $('tbl-lineage'), filter = $('lineage-filter');
  if (!tbl) return;
  var panel = tbl.closest ? tbl.closest('.panel') : null;
  var anchor = filter ? filter : tbl;
  var wrap = document.createElement('div');
  wrap.className = 'v14-search';
  wrap.innerHTML = '<input id="v14-q" type="search" autocomplete="off" placeholder="搜指标 / 来源 / 年份 / 编号，如 规上工业、公报、F028" aria-label="搜索血统表">' +
    '<span class="v14-hit" id="v14-hit"></span>';
  anchor.insertAdjacentElement('beforebegin', wrap);
  var q = $('v14-q'), hit = $('v14-hit');

  function apply() {
    var kw = (q.value || '').trim().toLowerCase();
    var rows = tbl.querySelectorAll('tbody tr'), shown = 0, total = rows.length;
    Array.prototype.forEach.call(rows, function (tr) {
      var ok = !kw || (tr.textContent || '').toLowerCase().indexOf(kw) >= 0;
      tr.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    hit.textContent = kw ? ('匹配 ' + shown + ' / ' + total + ' 条') : '';
  }
  q.addEventListener('input', apply);
  q.addEventListener('keydown', function (e) { if (e.key === 'Escape') { q.value = ''; apply(); } });
  if ('MutationObserver' in window) {
    new MutationObserver(apply).observe(tbl, { childList: true, subtree: true });
  } else if (filter) {
    filter.addEventListener('click', function () { setTimeout(apply, 0); });
  }
})();