/* 04 对撞页逻辑：A/B 两套 100 点盘 + 三把尺子（+ 不知道）+ 外×ρ 3×3 翻转扫描 + 本地盲测 + 链接对比 */
(function () {
  'use strict';
  V12.mountChrome('duel');
  var M = V12Model;
  var $ = function (id) { return document.getElementById(id); };
  var SEED = 20261229;

  var PRESETS = {
    ind: { agri: 10, ind: 70, srv: 20, name: '工业优先' },
    srv: { agri: 15, ind: 30, srv: 55, name: '三产补短板' },
    bal: { agri: 20, ind: 45, srv: 35, name: '均衡协同' }
  };
  function cloneAlloc(a) { return { agri: a.agri, ind: a.ind, srv: a.srv }; }
  var slotA = { alloc: cloneAlloc(PRESETS.ind), ext: '平', rho: 0.55, preset: 'ind' };
  var slotB = { alloc: cloneAlloc(PRESETS.bal), ext: '平', rho: 0.55, preset: 'bal' };
  var ruler = 'gdp';
  var ch = V12.guardChart($('chart-duel'));

  /* ---------- hash ---------- */
  function parseHash() {
    var q = String(location.hash || '').replace(/^#/, '');
    if (!q) return;
    q.split('&').forEach(function (kv) {
      var p = kv.split('='); if (p.length < 2) return;
      var k = p[0], v = decodeURIComponent(p[1]);
      if (k === 'A' || k === 'B') {
        var arr = v.split(',').map(Number);
        if (arr.length === 3 && arr.every(isFinite) && Math.abs(arr[0] + arr[1] + arr[2] - 100) < 1e-6) {
          var s = k === 'A' ? slotA : slotB;
          s.alloc = { agri: arr[0], ind: arr[1], srv: arr[2] }; s.preset = matchPreset(s.alloc);
        }
      } else if (k === 'eA' && ['弱', '平', '强'].indexOf(v) >= 0) slotA.ext = v;
      else if (k === 'eB' && ['弱', '平', '强'].indexOf(v) >= 0) slotB.ext = v;
      else if (k === 'rA' && isFinite(Number(v))) slotA.rho = Number(v);
      else if (k === 'rB' && isFinite(Number(v))) slotB.rho = Number(v);
      else if (k === 'r' && ['gdp', 'm1', 'ts', 'jobs'].indexOf(v) >= 0) ruler = v;
    });
  }
  function matchPreset(a) {
    for (var k in PRESETS) { var p = PRESETS[k]; if (p.agri === a.agri && p.ind === a.ind && p.srv === a.srv) return k; }
    return null;
  }
  function writeHash() {
    var h = 'A=' + [slotA.alloc.agri, slotA.alloc.ind, slotA.alloc.srv].join(',') + '&eA=' + encodeURIComponent(slotA.ext) + '&rA=' + slotA.rho +
      '&B=' + [slotB.alloc.agri, slotB.alloc.ind, slotB.alloc.srv].join(',') + '&eB=' + encodeURIComponent(slotB.ext) + '&rB=' + slotB.rho + '&r=' + ruler;
    try { history.replaceState(null, '', '#' + h); } catch (e) { location.hash = h; }
  }

  /* ---------- 控件 ---------- */
  function markSeg(id, attr, val) {
    Array.prototype.forEach.call($(id).children, function (b) {
      var bv = b.getAttribute(attr);
      b.classList.toggle('on', bv === String(val) || Number(bv) === Number(val));
    });
  }
  function bindSlot(tag, slot) {
    $('a-presets').addEventListener('click', function (e) { if (tag !== 'a') return; var b = e.target.closest('button'); if (!b) return; setPreset(slot, b.getAttribute('data-p')); });
    $('b-presets').addEventListener('click', function (e) { if (tag !== 'b') return; var b = e.target.closest('button'); if (!b) return; setPreset(slot, b.getAttribute('data-p')); });
    $(tag + '-ext').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; slot.ext = b.getAttribute('data-v'); render(); });
    $(tag + '-rho').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; slot.rho = Number(b.getAttribute('data-v')); render(); });
  }
  function setPreset(slot, key) {
    var p = PRESETS[key]; if (!p) return;
    slot.alloc = cloneAlloc(p); slot.preset = key; render();
  }
  bindSlot('a', slotA); bindSlot('b', slotB);
  $('ruler').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    ruler = b.getAttribute('data-r'); render();
  });

  var COL = ['#38bdf8', '#fbbf24'];

  function overallOf(m) {
    if (m.criteria.some(function (c) { return c.state === '警惕'; })) return '警惕';
    if (m.criteria.some(function (c) { return c.state === '好奇'; })) return '好奇';
    return '高兴';
  }
  function simOf(slot) { return M.simulate({ allocation: slot.alloc, ext: slot.ext, rho: slot.rho, seed: SEED }); }

  function slotHtml(tag, slot, m) {
    $(tag + '-name').textContent = slot.preset ? '· ' + PRESETS[slot.preset].name : '· 自定义';
    $(tag + '-alloc').innerHTML = '农业 <b>' + slot.alloc.agri + '</b> / 工业 <b>' + slot.alloc.ind + '</b> / 三产 <b>' + slot.alloc.srv + '</b>（合计 100） · 外部景气 <b>' + slot.ext + '</b> · ρ <b>' + slot.rho + '</b>';
    $(tag + '-state').innerHTML = '<div style="margin-bottom:6px">' + V12.chip(overallOf(m)) + ' <span class="small">2032 结构 ' +
      m.final.shares.map(function (x) { return x.toFixed(1); }).join(' : ') + ' · GDP 年均 ' + (m.final.gdp_cagr * 100).toFixed(2) + '%</span></div>' +
      '<div class="small" style="display:flex;gap:8px;flex-wrap:wrap">' + m.criteria.map(function (c) { return '<span style="white-space:nowrap">' + c.name + ' ' + V12.chip(c.state) + '</span>'; }).join('') + '</div>';
    markSeg(tag + '-presets', 'data-p', PRESETS[slot.preset] ? slot.preset : '__none');
    markSeg(tag + '-ext', 'data-v', slot.ext);
    markSeg(tag + '-rho', 'data-v', slot.rho);
  }

  function render() {
    writeHash();
    var mA = simOf(slotA), mB = simOf(slotB);
    slotHtml('a', slotA, mA); slotHtml('b', slotB, mB);
    markSeg('ruler', 'data-r', ruler);

    // 尺子
    var useJobs = ruler === 'jobs';
    $('duel-chart-wrap').style.display = useJobs ? 'none' : 'block';
    $('jobs-gap').style.display = useJobs ? 'block' : 'none';
    if (!useJobs && ch) {
      var vals, fmt, unit, title;
      if (ruler === 'gdp') { vals = [mA.final.gdp_cagr * 100, mB.final.gdp_cagr * 100]; fmt = function (v) { return v.toFixed(2) + '%'; }; unit = '%'; title = 'GDP 年均增速（%）'; }
      else if (ruler === 'm1') { vals = [mA.final.multiples[0], mB.final.multiples[0]]; fmt = function (v) { return '×' + v.toFixed(2); }; unit = '×'; title = '一产绝对值倍数（2032÷2025）'; }
      else { vals = [mA.trans_share * 100, mB.trans_share * 100]; fmt = function (v) { return v.toFixed(1) + '%'; }; unit = '%'; title = '三产增长里工业传导的份额（%）'; }
      ch.setOption({
        backgroundColor: 'transparent',
        grid: { left: 58, right: 24, top: 34, bottom: 30 },
        tooltip: { trigger: 'axis', valueFormatter: function (v) { return fmt(Number(v)); } },
        xAxis: { type: 'category', data: ['A 盘 · ' + (slotA.preset ? PRESETS[slotA.preset].name : '自定义'), 'B 盘 · ' + (slotB.preset ? PRESETS[slotB.preset].name : '自定义')], axisLabel: { color: '#e6edf7', fontSize: 12 }, axisLine: { lineStyle: { color: '#28374f' } } },
        yAxis: { type: 'value', min: 0, axisLabel: { color: '#93a3b8', fontSize: 11, formatter: '{value}' + unit }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.5)' } } },
        series: [{
          type: 'bar', barWidth: 56, data: vals.map(function (v, i) { return { value: v, itemStyle: { color: COL[i], borderRadius: [6, 6, 0, 0] } }; }),
          label: { show: true, position: 'top', color: '#e6edf7', fontWeight: 700, formatter: function (p) { return fmt(Number(p.value)); } }
        }],
        title: { text: title, left: 8, top: 0, textStyle: { color: '#93a3b8', fontSize: 12, fontWeight: 400 } }
      }, true);
    }

    // 对比表
    function row(name, a, b) { return '<tr><td>' + name + '</td><td class="num">' + a + '</td><td class="num">' + b + '</td></tr>'; }
    var crit = function (m) { return m.criteria.map(function (c) { return c.name + ' ' + V12.chip(c.state); }).join(' '); };
    $('tbl-duel').innerHTML = '<thead><tr><th>指标（【模】）</th><th class="num">A 盘</th><th class="num">B 盘</th></tr></thead><tbody>' +
      row('2032 结构（%）', mA.final.shares.map(function (x) { return x.toFixed(1); }).join(' : '), mB.final.shares.map(function (x) { return x.toFixed(1); }).join(' : ')) +
      row('GDP 年均增速', (mA.final.gdp_cagr * 100).toFixed(2) + '%', (mB.final.gdp_cagr * 100).toFixed(2) + '%') +
      row('2032 年 GDP（亿元）', Math.round(mA.final.gdp), Math.round(mB.final.gdp)) +
      row('一产绝对值倍数', '×' + mA.final.multiples[0].toFixed(2), '×' + mB.final.multiples[0].toFixed(2)) +
      row('二产绝对值倍数', '×' + mA.final.multiples[1].toFixed(2), '×' + mB.final.multiples[1].toFixed(2)) +
      row('三产绝对值倍数', '×' + mA.final.multiples[2].toFixed(2), '×' + mB.final.multiples[2].toFixed(2)) +
      row('三产传导份额', (mA.trans_share * 100).toFixed(1) + '%', (mB.trans_share * 100).toFixed(1) + '%') +
      row('配套拖累最大（pp/年）', (mA.flags.drag_max * 100).toFixed(1), (mB.flags.drag_max * 100).toFixed(1)) +
      '<tr><td>四判据四态</td><td style="text-align:left">' + crit(mA) + '</td><td style="text-align:left">' + crit(mB) + '</td></tr>' +
      '<tr><td>就业与收入</td><td style="text-align:left">' + V12.chip('不知道') + '</td><td style="text-align:left">' + V12.chip('不知道') + '</td></tr>' +
      '</tbody>';

    // 3×3 翻转扫描（A 盘）
    var exts = [{ k: '弱', rho: 0.35, label: '低 ρ（0.35）' }, { k: '平', rho: 0.55, label: '中 ρ（0.55）' }, { k: '强', rho: 0.75, label: '高 ρ（0.75）' }];
    var exts2 = ['弱', '平', '强'];
    var states = {};
    var html = '<thead><tr><th>外部景气 ＼ ρ</th><th>低（0.35）</th><th>中（0.55）</th><th>高（0.75）</th></tr></thead><tbody>';
    exts2.forEach(function (e) {
      html += '<tr><td><b>' + e + '</b></td>';
      exts.forEach(function (r) {
        var mr = M.simulate({ allocation: slotA.alloc, ext: e, rho: r.rho, seed: SEED });
        var ov = overallOf(mr);
        states[ov] = (states[ov] || 0) + 1;
        html += '<td style="text-align:left">' + V12.chip(ov) + '<div class="small" style="margin-top:2px">' +
          mr.final.shares.map(function (x) { return x.toFixed(1); }).join(' : ') + '</div></td>';
      });
      html += '</tr>';
    });
    html += '</tbody>';
    $('tbl-scan').innerHTML = html;
    var keys = Object.keys(states);
    $('scan-note').textContent = keys.length > 1
      ? '结论会翻转：9 种外生组合里出现 ' + keys.map(function (k) { return k + '×' + states[k]; }).join('、') + '。→ 同一套盘，外部条件一变，判断就变；所以不能只听一句话，要看条件。'
      : '结论不翻转：9 种外生组合下总体四态都是「' + keys[0] + '」。→ 这套盘在此模型下对景气与协同效率不敏感。';

    // 盲测
    var sealed = null;
    try { sealed = JSON.parse(localStorage.getItem('v12_blind_2026') || 'null'); } catch (e) { sealed = null; }
    var bs = $('blind-state');
    if (sealed && sealed.sealed) {
      bs.innerHTML = '<span class="chip warn" style="border-color:rgba(251,191,36,.6);color:var(--amber)">已密封</span> 你的判断已密封（' + V12.esc(sealed.choice) +
        '） · 密封时间 ' + new Date(sealed.at).toLocaleString('zh-CN') + ' · 本地/课堂模式，未联网计票 <button class="btn ghost" type="button" id="blind-clear" style="margin-left:6px;padding:3px 10px">清除重封</button>';
      $('blind-clear').addEventListener('click', function () { localStorage.removeItem('v12_blind_2026'); render(); V12.toast('已清除，可重新密封'); });
    } else {
      bs.textContent = '当前：未密封。点上面“能 / 不能”密封；密封前不显示任何汇总。';
    }
  }

  Array.prototype.forEach.call($('blind-btns').children, function (b) {
    b.addEventListener('click', function () {
      var choice = b.getAttribute('data-c');
      try {
        localStorage.setItem('v12_blind_2026', JSON.stringify({ choice: choice, at: Date.now(), sealed: true, seed: SEED, q: '2026年规上工业增加值能否≥9%' }));
        V12.toast('已密封（本地）');
      } catch (e) { V12.toast('本地存储不可用，未能密封'); }
      render();
    });
  });

  $('btn-link-duel').addEventListener('click', function () {
    writeHash();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(location.href).then(function () { V12.toast('对比链接已复制'); }, function () { V12.toast('请手动复制地址栏'); });
    } else V12.toast('请手动复制地址栏');
  });

  window.addEventListener('resize', function () { if (ch) ch.resize(); });

  parseHash();
  render();
  if ((location.hash || '').indexOf('blind') >= 0) { try { $('blind').scrollIntoView(); } catch (e) { /* ignore */ } }
})();