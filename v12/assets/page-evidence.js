/* 05 证据页逻辑：版本指纹 + 数据血统表（可筛选）+ 缺口 null 清单 + 两本公开账 + 导出 JSON/CSV + 产线五硬指标 */
(function () {
  'use strict';
  V12.mountChrome('evidence');
  var F = window.V12_FACTS, META = window.V12_META, LEDGER = window.V12_LEDGER;
  var $ = function (id) { return document.getElementById(id); };
  var CHECKED_AT = '2026-12-29';

  /* 版本指纹 */
  $('meta-kv').innerHTML = [
    ['数据版本', META.data_version], ['模型版本', META.model_version + '（coord2032）'],
    ['账本指纹 facts_sha16', META.facts_sha16], ['facts.json SHA-256', META.facts_file_sha256],
    ['metrics_default.json SHA-256', META.metrics_file_sha256], ['默认参数指纹 params_sha', META.params_sha],
    ['生成时间', META.generated_at], ['核验日', CHECKED_AT]
  ].map(function (kv) { return '<div class="kv"><b>' + kv[0] + '</b><span class="mono" style="word-break:break-all">' + V12.esc(kv[1]) + '</span></div>'; }).join('');

  /* 血统表 */
  var all = F.records.map(function (r) { return Object.assign({ group: '年度数' }, r); })
    .concat((F.targets || []).map(function (r) { return Object.assign({ group: '参照' }, r); }));
  var groups = ['全部', '2025公报', '2026政府工作报告', '2026前三季度', '参照'];
  $('lineage-filter').innerHTML = groups.map(function (g, i) { return '<button type="button" data-g="' + g + '"' + (i === 0 ? ' class="on"' : '') + '>' + g + '</button>'; }).join('');

  function groupOf(r) {
    if (r.group === '参照') return '参照';
    if (r.id === 'T001') return '参照';
    if (r.url.indexOf('post_5801531') >= 0 || r.url.indexOf('post_5719003') >= 0) return '2025公报';
    if (r.url.indexOf('post_5717382') >= 0 || r.url.indexOf('post_5712218') >= 0) return '2026政府工作报告';
    if (r.url.indexOf('post_5883865') >= 0) return '2026前三季度';
    return '年度数';
  }
  function drawTable(g) {
    var rows = all.filter(function (r) { return g === '全部' || groupOf(r) === g; });
    $('lineage-count').textContent = '（' + rows.length + ' / ' + all.length + ' 条）';
    $('tbl-lineage').innerHTML = '<thead><tr><th>编号</th><th>指标</th><th class="num">值 / 单位</th><th>期别</th><th>发布日</th><th>口径</th><th>状态</th><th>分级</th><th>原文</th><th>核验日</th></tr></thead><tbody>' +
      rows.map(function (r) {
        var src = r.url ? '<a href="' + r.url + '" target="_blank" rel="noopener">原文</a>' : '<span class="small">无（设定项）</span>';
        return '<tr><td class="mono">' + r.id + '</td><td>' + V12.esc(r.indicator) + '</td><td class="num">' + V12.esc(String(r.value)) + ' <span class="small">' + V12.esc(r.unit) + '</span></td>' +
          '<td>' + V12.esc(r.period) + '</td><td>' + V12.esc(r.publish_date || '—') + '</td><td>' + V12.esc(r.basis) + '</td><td>' + V12.esc(r.status) + '</td>' +
          '<td><span class="tag ' + String(r.grade).toLowerCase() + '">' + r.grade + '</span></td><td>' + src + '</td><td>' + CHECKED_AT + '</td></tr>' +
          '<tr><td></td><td colspan="9" class="quote">引文：' + V12.esc(r.quote) + (r.note ? ' ／ 备注：' + V12.esc(r.note) : '') + '</td></tr>';
      }).join('') + '</tbody>';
  }
  $('lineage-filter').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    Array.prototype.forEach.call($('lineage-filter').children, function (x) { x.classList.toggle('on', x === b); });
    drawTable(b.getAttribute('data-g'));
  });
  drawTable('全部');

  /* 缺口清单 */
  $('missing-list').innerHTML = F.missing.map(function (m) {
    return '<div class="kv"><b class="mono">' + m.id + '</b><span><b>' + V12.esc(m.item) + '</b> <span class="chip unknown">null</span><br><span class="small" style="color:var(--dim)">' + V12.esc(m.reason) + '</span></span></div>';
  }).join('');

  /* 盲测公开账 */
  var sealed = null;
  try { sealed = JSON.parse(localStorage.getItem('v12_blind_2026') || 'null'); } catch (e) { sealed = null; }
  if (sealed && sealed.sealed) {
    $('blind-acc-state').innerHTML = '<span class="chip warn" style="border-color:rgba(251,191,36,.6);color:var(--amber)">已密封</span>';
    $('blind-acc').innerHTML = '本地已密封 1 条（' + V12.esc(sealed.choice) + '，' + new Date(sealed.at).toLocaleString('zh-CN') + '）。<br>密封指纹：<span class="mono">' +
      V12.fnv1a(sealed.choice + '|' + sealed.at + '|20261229') + '</span> · 本地/课堂模式，未联网计票；揭晓前不公布汇总。';
  } else {
    $('blind-acc-state').innerHTML = '<span class="chip unknown">未密封</span>';
    $('blind-acc').innerHTML = '尚未密封。去 <a href="duel.html#blind">04 对撞页</a> 提交你的判断；2026 年报公布后揭晓。';
  }

  /* 导出 */
  function download(name, text, mime) {
    var blob = new Blob([text], { type: mime });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  $('btn-json').addEventListener('click', function () {
    var pack = { exported_at: new Date().toISOString(), meta: META, facts: F };
    download('boluo-v12-evidence.json', JSON.stringify(pack, null, 2), 'application/json');
    V12.toast('已导出 boluo-v12-evidence.json');
  });
  $('btn-csv').addEventListener('click', function () {
    function esc(v) { return '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"'; }
    var head = ['id', 'indicator', 'value', 'unit', 'period', 'publish_date', 'basis', 'status', 'grade', 'url', 'quote', 'note', 'checked_at'];
    var lines = [head.join(',')];
    all.forEach(function (r) {
      lines.push([r.id, r.indicator, r.value, r.unit, r.period, r.publish_date, r.basis, r.status, r.grade, r.url, r.quote, r.note, CHECKED_AT].map(esc).join(','));
    });
    download('boluo-v12-facts.csv', '\ufeff' + lines.join('\r\n'), 'text/csv');
    V12.toast('已导出 boluo-v12-facts.csv（' + all.length + ' 行）');
  });

  /* 产线五硬指标 */
  var lm = LEDGER.metrics || {};
  var names = [['evidence_coverage', '证据覆盖率'], ['number_consistency', '数字一致率'], ['unconfirmed_items', '未确认项数量'], ['review_intercept_rate', '复核拦截率'], ['human_edit_rate', '人工改动率']];
  $('tbl-ledger').innerHTML = '<thead><tr><th>硬指标</th><th class="num">值</th><th>说明</th></tr></thead><tbody>' +
    names.map(function (n) {
      var v = lm[n[0]];
      return '<tr><td>' + n[1] + '</td><td class="num">' + (v === null || v === undefined ? '<span class="chip unknown">null</span>' : v) + '</td><td class="small">' +
        ({ evidence_coverage: 'findings 里带 F/T 证据编号的比例', number_consistency: '1 − 数字违规数 / 抽检数字总数', unconfirmed_items: 'missing + warnings 条数',
          review_intercept_rate: '被三道代码硬闸拦下的比例', human_edit_rate: '人工确认改动比例（需留痕）' })[n[0]] + '</td></tr>';
    }).join('') + '</tbody>';
  $('ledger-note').textContent = '产线样本 n=' + LEDGER.n + '。' + LEDGER.note;

  /* ================= v12.2 证据仪表盘：KPI 带 + 来源发布时间轴 ================= */
  (function () {
    $('ek-rec').textContent = F.records.length + ' 条';
    $('ek-src').textContent = F.sources.length + ' 个';
    $('ek-miss').textContent = F.missing.length + ' 条';
    $('ek-target').textContent = (F.targets || []).length + ' 条';
    $('ek-fp').textContent = META.facts_sha16 || '—';
    $('ek-ver').textContent = '数据版本 ' + (F.data_version || '—');

    var srcByUrl = {};
    F.sources.forEach(function (s) { srcByUrl[s.url] = s; });
    var cnt = {};
    F.records.forEach(function (r) { cnt[r.url] = (cnt[r.url] || 0) + 1; });
    function shortName(n) {
      if (n.indexOf('统计公报') >= 0) return n.indexOf('惠州') >= 0 ? '惠州 2025 公报' : (n.indexOf('广东') >= 0 ? '广东 2025 公报' : '博罗 2025 公报');
      if (n.indexOf('政府工作报告') >= 0) return '2026 政府工作报告';
      if (n.indexOf('1-12月') >= 0) return '2025 1-12 月简析';
      if (n.indexOf('前三季度') >= 0) return '2026 前三季简析';
      if (n.indexOf('1-10月') >= 0) return '2026 1-10 月简析';
      if (n.indexOf('月报') >= 0) return '2026 10 月月报';
      if (n.indexOf('惠州日报') >= 0) return '惠州日报转载';
      return n.slice(0, 12);
    }
    var rows = F.sources.map(function (s) {
      return { name: shortName(s.name || ''), date: s.publish_date || '', n: cnt[s.url] || 0 };
    }).sort(function (a, b) { return a.date < b.date ? -1 : (a.date > b.date ? 1 : 0); });

    var chart = V12.guardChart($('chart-timeline'));
    if (chart) {
      chart.setOption({
        backgroundColor: 'transparent',
        grid: { left: 136, right: 30, top: 16, bottom: 34 },
        tooltip: {
          backgroundColor: '#0f1726', borderColor: '#28374f', textStyle: { color: '#e6edf7', fontSize: 12 },
          formatter: function (p) { var r = rows[p.value[1]]; return '<b>' + r.name + '</b><br>发布 ' + r.date + '<br>支撑 ' + r.n + ' 条'; }
        },
        xAxis: {
          type: 'time', axisLabel: { color: '#93a3b8', fontSize: 10.5, formatter: '{MM}-{dd}' },
          splitLine: { lineStyle: { color: 'rgba(40,55,79,0.5)' } }, axisLine: { lineStyle: { color: '#28374f' } }
        },
        yAxis: {
          type: 'category', data: rows.map(function (r) { return r.name; }),
          axisLabel: { color: '#cbd5e1', fontSize: 10.5 }, axisLine: { lineStyle: { color: '#28374f' } }
        },
        series: [{
          type: 'scatter',
          data: rows.map(function (r, i) { return { value: [r.date, i], symbolSize: Math.max(8, Math.min(34, 6 + r.n * 1.6)), itemStyle: { color: 'rgba(56,189,248,0.85)', borderColor: '#04121d', borderWidth: 1 } }; }),
          label: { show: true, position: 'right', color: '#93a3b8', fontSize: 10, formatter: function (p) { return rows[p.value[1]].n + ' 条'; } }
        }]
      });
      window.addEventListener('resize', function () { chart.resize(); });
    }
  })();

})();