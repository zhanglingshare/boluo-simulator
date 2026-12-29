/* v12.js —— 公共脚本：顶栏、密码门（zl888888，SHA-256 校验 + FNV 兜底）、蒙版、提示条、错误收集、状态编解码 */
(function () {
  'use strict';

  var ERRORS = (window.__V12_ERRORS = window.__V12_ERRORS || []);
  window.addEventListener('error', function (e) {
    ERRORS.push({ msg: String(e.message || e.error || 'error'), src: String(e.filename || ''), line: e.lineno || 0 });
    var box = document.getElementById('js-errors');
    if (box) box.textContent = JSON.stringify(ERRORS);
  });
  window.addEventListener('unhandledrejection', function (e) {
    ERRORS.push({ msg: 'unhandledrejection: ' + String(e.reason), src: '', line: 0 });
  });

  var PW_SHA = '53b041daec408324d69ffa5390857ca5b46fbae2f73dee5d6756c8ebbc0cf816';
  var PW_FNV = 'fef484db';

  var NAV = [
    { id: 'index', href: 'index.html', label: '01 结论' },
    { id: 'facts', href: 'facts.html', label: '02 事实' },
    { id: 'tunnel', href: 'tunnel.html', label: '03 风洞' },
    { id: 'duel', href: 'duel.html', label: '04 对撞' },
    { id: 'evidence', href: 'evidence.html', label: '05 证据' },
    { id: 'lab', href: 'lab.html', label: '06 模型室' },
    { id: 'sensitivity', href: 'sensitivity.html', label: '07 敏感度' }
  ];

  function hex(buf) {
    var a = new Uint8Array(buf), s = '';
    for (var i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2);
    return s;
  }
  function fnv1a(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  }
  function checkPw(input) {
    if (!input) return Promise.resolve(false);
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      try {
        return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input))
          .then(function (buf) { return hex(buf) === PW_SHA; })
          .catch(function () { return fnv1a(input) === PW_FNV; });
      } catch (e) { /* fallthrough */ }
    }
    return Promise.resolve(fnv1a(input) === PW_FNV);
  }

  function isUnlocked() {
    try { return sessionStorage.getItem('v12_unlock') === '1' || localStorage.getItem('v12_unlock') === '1'; }
    catch (e) { return false; }
  }
  function applyGate() {
    var on = isUnlocked();
    if (on) document.body.classList.remove('locked'); else document.body.classList.add('locked');
    var b = document.getElementById('gate-btn');
    if (b) { b.textContent = on ? '已解锁 · 点此锁定' : '🔒 密码门'; b.classList.toggle('unlocked', on); }
  }
  function unlock(input) {
    return checkPw(input).then(function (ok) {
      if (ok) {
        try { sessionStorage.setItem('v12_unlock', '1'); localStorage.setItem('v12_unlock', '1'); } catch (e) { /* ignore */ }
        applyGate();
      }
      return ok;
    });
  }
  function lock() {
    try { sessionStorage.removeItem('v12_unlock'); localStorage.removeItem('v12_unlock'); } catch (e) { /* ignore */ }
    applyGate();
  }

  function toast(msg) {
    var t = document.getElementById('v12-toast');
    if (!t) { t = document.createElement('div'); t.id = 'v12-toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t.__h);
    t.__h = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  function stateClass(s) {
    return ({ '高兴': 'happy', '警惕': 'warn', '好奇': 'curious', '不知道': 'unknown' })[s] || 'unknown';
  }
  function chip(s, extra) {
    return '<span class="chip ' + stateClass(s) + '">' + (extra || s) + '</span>';
  }

  function pct(x, d) { return (x * 100).toFixed(d === undefined ? 1 : d) + '%'; }
  function fixed(x, d) { return Number(x).toFixed(d === undefined ? 1 : d); }

  function mountChrome(pageId) {
    // 顶栏
    var bar = document.createElement('div');
    bar.className = 'topbar';
    bar.innerHTML = '<div class="brand"><b>博罗 2032 协同账本</b><span>v12 · 三次产业协同决策模拟器</span></div>' +
      '<nav class="nav">' + NAV.map(function (n) {
        return '<a href="' + n.href + '" class="' + (n.id === pageId ? 'on' : '') + '">' + n.label + '</a>';
      }).join('') + '</nav>' +
      '<button class="gate-btn" id="gate-btn" type="button">🔒 密码门</button>';
    document.body.insertBefore(bar, document.body.firstChild);
    // 模态
    var modal = document.createElement('div');
    modal.className = 'modal';
    modal.id = 'gate-modal';
    modal.innerHTML = '<div class="box"><h3>输入访问密码</h3>' +
      '<div class="small">密码门只防误看，不构成安全边界；真正机密内容不得进公开仓库或公开页面。</div>' +
      '<input type="password" id="gate-input" autocomplete="off" placeholder="密码">' +
      '<div class="err" id="gate-err"></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
      '<button class="btn ghost" id="gate-cancel" type="button">取消</button>' +
      '<button class="btn" id="gate-ok" type="button">解锁</button></div></div>';
    document.body.appendChild(modal);
    // 免责声明
    var disc = document.createElement('div');
    disc.className = 'disclaimer';
    disc.id = 'v12-disclaimer';
    disc.innerHTML = '<b>声明：</b>模拟不是预测，只给条件与区间；全部模型参数为 D 级【模型设定】；数据分 A/B/C/D 级并逐条给出来源与发布日；缺失一律 null。' +
      '<br><b>密码门：</b>只防误看，不冒充安全；看不到 = 未解锁（点右上角），不是不存在。' +
      '<br><b>1:5:4：</b>只是 2032 年的结构愿望，只作参照虚线，不入目标函数、不作约束、不算达标概率。' +
      ' <span id="v12-meta-line" class="mono"></span>';
    var wrap = document.querySelector('.wrap');
    if (wrap) wrap.appendChild(disc);
    // 底部诊断
    var pre = document.createElement('pre');
    pre.id = 'js-errors';
    pre.hidden = true;
    pre.style.display = 'none';
    document.body.appendChild(pre);

    // 事件
    document.getElementById('gate-btn').addEventListener('click', function () {
      if (isUnlocked()) { lock(); toast('已重新锁定（蒙版恢复）'); return; }
      openGateModal();
    });
    document.getElementById('gate-cancel').addEventListener('click', closeGateModal);
    document.getElementById('gate-ok').addEventListener('click', submitGate);
    document.getElementById('gate-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') submitGate(); });
    document.addEventListener('click', function (e) {
      var blk = e.target.closest && e.target.closest('.gated-block');
      if (blk && !isUnlocked()) openGateModal();
    });
    var ml = document.getElementById('v12-meta-line');
    if (ml && window.V12_META) ml.textContent = '数据版本 ' + window.V12_META.data_version + ' · 模型版本 ' + window.V12_META.model_version + ' · 账本指纹 ' + window.V12_META.facts_sha16;
    applyGate();
  }
  function openGateModal() {
    var m = document.getElementById('gate-modal');
    if (!m) return;
    m.classList.add('show');
    var i = document.getElementById('gate-input');
    if (i) { i.value = ''; i.focus(); }
    var e = document.getElementById('gate-err'); if (e) e.textContent = '';
  }
  function closeGateModal() {
    var m = document.getElementById('gate-modal'); if (m) m.classList.remove('show');
  }
  function submitGate() {
    var input = document.getElementById('gate-input').value;
    unlock(input).then(function (ok) {
      if (ok) { closeGateModal(); toast('已解锁：内部研判区可见（请勿外传）'); }
      else { document.getElementById('gate-err').textContent = '密码不对，再试一次。'; }
    });
  }

  /* ---- 状态在 URL hash 中的编解码：a=20,45,35&e=平&r=0.55&s=20261229 ---- */
  function encodeState(st) {
    var a = st.allocation;
    return 'a=' + [a.agri, a.ind, a.srv].join(',') + '&e=' + encodeURIComponent(st.ext) + '&r=' + st.rho + '&s=' + st.seed;
  }
  function decodeState(hash) {
    var out = { allocation: { agri: 20, ind: 45, srv: 35 }, ext: '平', rho: 0.55, seed: 20261229 };
    try {
      var q = String(hash || '').replace(/^#/, '');
      q.split('&').forEach(function (kv) {
        var p = kv.split('=');
        if (p.length < 2) return;
        var k = p[0], v = decodeURIComponent(p[1]);
        if (k === 'a') {
          var arr = v.split(',').map(Number);
          if (arr.length === 3 && arr.every(function (x) { return isFinite(x) && x >= 0; }) && Math.abs(arr[0] + arr[1] + arr[2] - 100) < 1e-6)
            out.allocation = { agri: arr[0], ind: arr[1], srv: arr[2] };
        } else if (k === 'e' && (v === '弱' || v === '平' || v === '强')) out.ext = v;
        else if (k === 'r') { var r = Number(v); if (isFinite(r) && r >= 0 && r <= 1) out.rho = r; }
        else if (k === 's') { var s = Number(v); if (isFinite(s)) out.seed = s >>> 0; }
      });
    } catch (e) { /* ignore */ }
    return out;
  }

  function hasCharts() { return typeof window.echarts !== 'undefined'; }
  function guardChart(el) {
    if (!el) return null;
    if (!hasCharts()) {
      var fb = document.createElement('div');
      fb.className = 'chart-fallback';
      fb.style.display = 'block';
      fb.textContent = '图表引擎未加载（vendor/echarts.min.js）。本块为可视化占位，数字仍可在下方表格核对。';
      el.appendChild(fb);
      return null;
    }
    return window.echarts.init(el, null, { renderer: 'canvas' });
  }
  function palette() {
    return {
      txt: '#e6edf7', dim: '#93a3b8', faint: '#64748b', line: '#1e2a3d',
      cyan: '#38bdf8', blue: '#60a5fa', amber: '#fbbf24', red: '#f87171', green: '#34d399', violet: '#a78bfa'
    };
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  // 溢出诊断（写入隐藏节点 #overflow-diag，不影响 #js-errors）：记录 iw/sw，视口 < 700 时列出撑宽元素
  window.addEventListener('load', function () {
    setTimeout(function () {
      try {
        var sw = document.documentElement.scrollWidth, iw = window.innerWidth;
        var bad = [];
        if (sw > iw + 2) {
          var all = document.querySelectorAll('body *');
          for (var i = 0; i < all.length && bad.length < 14; i++) {
            var el = all[i], r = el.getBoundingClientRect();
            if (r.right > iw + 1 && r.width > 24) bad.push(el.tagName + '.' + String(el.className).split(' ')[0] + '#' + el.id + ' w=' + Math.round(r.width) + ' right=' + Math.round(r.right));
          }
        }
        var d = document.getElementById('overflow-diag');
        if (!d) { d = document.createElement('pre'); d.id = 'overflow-diag'; d.hidden = true; d.style.display = 'none'; document.body.appendChild(d); }
        d.textContent = JSON.stringify({ iw: iw, sw: sw, overflow: sw > iw + 2, bad: bad });
      } catch (e) { /* ignore */ }
    }, 700);
  });

  window.V12 = {
    ERRORS: ERRORS, NAV: NAV, mountChrome: mountChrome, isUnlocked: isUnlocked, unlock: unlock, lock: lock,
    applyGate: applyGate, checkPw: checkPw, toast: toast, chip: chip, stateClass: stateClass,
    pct: pct, fixed: fixed, encodeState: encodeState, decodeState: decodeState,
    guardChart: guardChart, hasCharts: hasCharts, palette: palette, esc: esc, fnv1a: fnv1a
  };
})();