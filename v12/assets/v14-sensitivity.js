/* v14-sensitivity.js —— 07 九宫格自动巡游：逐格点亮，读“景气 × 协同转化率”的 9 种结果 */
(function () {
  'use strict';
  var grid = document.getElementById('mx-scen');
  if (!grid) return;
  var cells = Array.prototype.slice.call(grid.querySelectorAll('.cell'));
  if (cells.length < 2) return;
  var panel = grid.closest ? grid.closest('.panel') : null;
  var h2 = panel ? panel.querySelector('h2') : null;
  if (!h2) return;

  var bar = document.createElement('div');
  bar.className = 'v14-playbar';
  bar.innerHTML = '<button class="btn ghost" id="v14-tour-btn" type="button" style="padding:5px 12px;font-size:12.5px">▶ 自动巡游 9 格</button>' +
    '<span class="small" style="color:var(--dim)">逐格点亮，看谁四态翻脸；点格子仍可带入 03 风洞</span>';
  h2.insertAdjacentElement('afterend', bar);
  var btn = document.getElementById('v14-tour-btn');
  var i = -1, timer = null;

  function clear() { cells.forEach(function (c) { c.classList.remove('touring'); }); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } clear(); btn.textContent = '▶ 自动巡游 9 格'; grid.classList.remove('v14-tour-on'); }
  btn.addEventListener('click', function () {
    if (timer) { stop(); return; }
    grid.classList.add('v14-tour-on');
    btn.textContent = '⏸ 停止巡游';
    i = -1;
    timer = setInterval(function () {
      clear();
      i = (i + 1) % cells.length;
      cells[i].classList.add('touring');
    }, 1300);
  });
})();
