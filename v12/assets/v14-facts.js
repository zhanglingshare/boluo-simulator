/* v14-facts.js —— 02 三元相图迁移播放器：2025 → 2032 逐年移动光点，读结构变化 */
(function () {
  'use strict';
  var V12 = window.V12, M = window.V12Model;
  if (!V12 || !M) return;
  var $ = function (id) { return document.getElementById(id); };
  function boot() {
  var host = $('v13-ternary');
  if (!host || !window.V13_TERNARY) { setTimeout(boot, 120); return; }

  var m = M.simulate();
  var seq = [{ y: m.base.year, s: m.base.shares }];
  m.years.forEach(function (yr) { seq.push({ y: yr.year, s: yr.shares }); });

  var bar = document.createElement('div');
  bar.className = 'v14-playbar';
  bar.innerHTML =
    '<button class="btn" id="v14-play" type="button">▶ 播放 2025 → 2032 迁移</button>' +
    '<input id="v14-year" type="range" min="0" max="' + (seq.length - 1) + '" step="1" value="0" aria-label="年份" style="flex:1 1 160px;accent-color:#38e1ff">' +
    '<span class="v14-year-badge" id="v14-year-badge">2025 实际</span>' +
    '<span class="v14-move-read" id="v14-move-read"></span>';
  host.insertAdjacentElement('afterend', bar);

  var playBtn = $('v14-play'), yearIn = $('v14-year'), badgeY = $('v14-year-badge'), read = $('v14-move-read');
  var idx = 0, timer = null;
  var PLAY_TXT = '▶ 播放 2025 → 2032 迁移', PAUSE_TXT = '⏸ 暂停';

  function paint(i) {
    idx = Math.max(0, Math.min(seq.length - 1, i));
    var d = seq[idx], s = d.s;
    window.V13_TERNARY.setMove(s[0], s[1], s[2]);
    yearIn.value = idx;
    badgeY.textContent = d.y === 2025 ? '2025 实际' : d.y + ' 年（【模】）';
    read.textContent = '一产 ' + s[0].toFixed(1) + ' · 二产 ' + s[1].toFixed(1) + ' · 三产 ' + s[2].toFixed(1);
  }
  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    playBtn.textContent = PLAY_TXT;
  }
  function play() {
    if (idx >= seq.length - 1) paint(0);
    playBtn.textContent = PAUSE_TXT;
    timer = setInterval(function () {
      if (idx >= seq.length - 1) { stop(); return; }
      paint(idx + 1);
    }, 620);
  }

  playBtn.addEventListener('click', function () { if (timer) stop(); else play(); });
  yearIn.addEventListener('input', function () { stop(); paint(Number(yearIn.value)); });

  paint(seq.length - 1); // 默认停在 2032，白点落在 2032 默认盘上（可由滑块回看）
  stop();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();