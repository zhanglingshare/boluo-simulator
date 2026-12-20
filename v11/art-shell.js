/* 博罗产业风洞模拟器 V11 · 东江县域风洞实验场 共享皮肤引导 */
(function () {
  var doc = document, root = doc.documentElement;
  root.setAttribute('data-art', 'v11');
  var base = (location.pathname.split('/').pop() || 'index.html').replace(/\.html?$/i, '') || 'index';
  root.setAttribute('data-page', base.toLowerCase());
  var meta = doc.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', '#071421');

  /* 东江县域风洞实验场为深色实验场皮肤：关闭远端浅色覆盖层，保留原始深色底与共享皮肤 */
  var links = doc.querySelectorAll('link[rel="stylesheet"]');
  for (var li = 0; li < links.length; li++) {
    var href = links[li].getAttribute('href') || '';
    if (/light-(v11|baseplan|capability)\.css/i.test(href)) {
      links[li].disabled = true;
      links[li].setAttribute('media', 'not all');
    }
  }

  var RULES = [
    [/博罗决策风洞模拟器/g, '博罗产业风洞模拟器'],
    [/博罗决策风洞/g, '博罗产业风洞'],
    [/决策风洞模拟器/g, '产业风洞模拟器'],
    [/决策风洞/g, '产业风洞'],
    [/Decision\s*Wind[\s-]*Tunnel/gi, function (m) { return m === m.toUpperCase() ? 'INDUSTRY WIND-TUNNEL' : 'Industry Wind-Tunnel'; }]
  ];
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, TEXTAREA: 1 };
  function fix(str) {
    if (!str) return str;
    var out = str;
    for (var i = 0; i < RULES.length; i++) out = out.replace(RULES[i][0], RULES[i][1]);
    return out;
  }
  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      var v = node.nodeValue;
      if (v && /决策风洞|Decision\s*Wind/i.test(v)) {
        var nv = fix(v);
        if (nv !== v) node.nodeValue = nv;
      }
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.tagName;
    if (SKIP[tag] || tag === 'LINK' || tag === 'META') return;
    if (node.attributes) {
      var ATTRS = ['aria-label', 'title', 'placeholder', 'alt'];
      for (var a = 0; a < ATTRS.length; a++) {
        var at = node.getAttribute(ATTRS[a]);
        if (at && /决策风洞|Decision\s*Wind/i.test(at)) node.setAttribute(ATTRS[a], fix(at));
      }
    }
    if (tag === 'IFRAME' || tag === 'CANVAS' || tag === 'SVG') return;
    for (var c = node.firstChild; c; c = c.nextSibling) walk(c);
  }
  function run() {
    doc.title = fix(doc.title);
    walk(doc.body || doc);
    var md = doc.querySelector('meta[name="description"]');
    if (md) { var ct = md.getAttribute('content'); if (ct) md.setAttribute('content', fix(ct)); }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', run, { once: true });
  else run();

  /* 页面脚本会动态写入标题、导航与卡片，继续同步正式名称 */
  var scheduled = false;
  var pending = [];
  var obs = new MutationObserver(function (muts) {
    for (var i = 0; i < muts.length; i++) pending.push(muts[i]);
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      var list = pending; pending = [];
      doc.title = fix(doc.title);
      for (var j = 0; j < list.length; j++) {
        var m = list[j];
        if (m.type === 'characterData') walk(m.target);
        else if (m.type === 'attributes') walk(m.target);
        else if (m.type === 'childList') {
          for (var k = 0; k < m.addedNodes.length; k++) walk(m.addedNodes[k]);
        }
      }
    });
  });
  obs.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'title', 'placeholder', 'alt'] });
})();
