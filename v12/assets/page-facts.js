/* 02 事实页逻辑：2025 起点结构 + 2026 前三季增速温差 + 两本账 + 口径提醒 + 关键条目表 */
(function () {
  'use strict';
  V12.mountChrome('facts');
  var F = window.V12_FACTS, byId = {};
  function $id(id) { return document.getElementById(id); }
  F.records.concat(F.targets || []).forEach(function (r) { byId[r.id] = r; });

  function li(id) {
    var r = byId[id];
    if (!r) return '';
    var val = typeof r.value === 'number' ? (Math.abs(r.value) >= 1000 ? r.value.toLocaleString('zh-CN') : r.value) : r.value;
    return '<div class="kv"><b>' + r.indicator + '</b><span>' + val + ' ' + V12.esc(r.unit) + '<span class="small">（' + r.period + '，' + r.status + '，' + r.grade + ' 级）</span></span></div>';
  }
  function fill(el, ids) { el.innerHTML = ids.map(li).join(''); }

  fill(document.getElementById('blk-2025'), ['F001', 'F002', 'F003', 'F004', 'F005', 'F006', 'F007', 'F008', 'F009', 'F010', 'F011', 'F012', 'F013', 'F014', 'F015', 'F017']);
  fill(document.getElementById('blk-2026'), ['F028', 'F029', 'F030', 'F031', 'F032', 'F033', 'F034', 'F035', 'F036']);
  fill(document.getElementById('blk-2026m10'), ['F037', 'F038', 'F039', 'F040', 'F041']);

  document.getElementById('base-note').innerHTML = '2025 年 GDP <b>' + byId.F001.value + ' 亿元</b>（+5.5%，不变价），结构 <b>' + byId.F005.value + '</b>。' +
    '按原值精确计算为 10.69 : 54.60 : 34.71；页面显示四舍五入到 0.1。';

  /* 参照 */
  function refRow(label, gdpId, strId) {
    var g = byId[gdpId], t = byId[strId];
    if (!g || !t) return '<div class="kv"><b>' + label + '</b><span>null <span class="small">— 待核</span></span></div>';
    return '<div class="kv"><b>' + label + '</b><span>结构 <b>' + t.value + '</b> <span class="small">（' + g.value.toLocaleString('zh-CN') + ' 亿元，' + t.period + '，' + t.status + '，A 级）</span></span></div>';
  }
  document.getElementById('ref-block').innerHTML =
    refRow('惠州市（2025 年）', 'F042', 'F043') +
    refRow('广东省（2025 年）', 'F044', 'F045') +
    '<div class="kv"><b>博罗县（2025 年）</b><span>结构 <b>' + byId.F005.value + '</b> <span class="small">（' + byId.F001.value + ' 亿元，快报数，A 级）</span></span></div>' +
    '<p class="hint">三个同口径参照排在一起：博罗二产占比 54.6% 高于惠州 53.2%、远高于广东 37.7%，三产占比 34.7% 低于惠州 41.6%、广东 58.3%。只为对照，不作目标。</p>';

  /* 图表 */
  var P = V12.palette();
  var cBase = V12.guardChart(document.getElementById('chart-base'));
  if (cBase) {
    var vals = [byId.F002.value, byId.F003.value, byId.F004.value];
    var tot = vals[0] + vals[1] + vals[2];
    var cols = ['#4ade80', '#60a5fa', '#fbbf24'];
    cBase.setOption({
      backgroundColor: 'transparent',
      grid: { left: 56, right: 18, top: 16, bottom: 26 },
      tooltip: { trigger: 'item', formatter: function (p) { return p.seriesName + '：' + p.value + ' 亿元（' + (p.value / tot * 100).toFixed(1) + '%）'; } },
      xAxis: { type: 'value', max: tot, axisLabel: { color: '#93a3b8', fontSize: 11, formatter: '{value}' }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.5)' } } },
      yAxis: { type: 'category', data: ['2025 年'], axisLabel: { color: '#93a3b8' }, axisLine: { lineStyle: { color: '#28374f' } } },
      series: ['一产', '二产', '三产'].map(function (nm, i) {
        return {
          name: nm, type: 'bar', stack: 'gdp', barWidth: 46, data: [vals[i]],
          itemStyle: { color: cols[i], borderRadius: i === 0 ? [4, 0, 0, 4] : (i === 2 ? [0, 4, 4, 0] : 0) },
          label: { show: true, color: '#04121d', fontWeight: 700, fontSize: 11, formatter: (vals[i] / tot * 100).toFixed(1) + '%\n' + vals[i] + '亿' }
        };
      })
    });
    window.addEventListener('resize', function () { cBase.resize(); });
  }

  var cQ3 = V12.guardChart(document.getElementById('chart-q3'));
  if (cQ3) {
    cQ3.setOption({
      backgroundColor: 'transparent',
      grid: { left: 44, right: 18, top: 34, bottom: 26 },
      tooltip: { trigger: 'axis', valueFormatter: function (v) { return v + '%'; } },
      xAxis: { type: 'category', data: ['一产', '二产', '三产'], axisLabel: { color: '#e6edf7', fontSize: 12 }, axisLine: { lineStyle: { color: '#28374f' } } },
      yAxis: { type: 'value', axisLabel: { color: '#93a3b8', fontSize: 11, formatter: '{value}%' }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.5)' } } },
      series: [{
        name: '2026 前三季度同比（不变价）', type: 'bar', barWidth: 40,
        data: [6.2, 5.4, 1.2],
        itemStyle: { color: function (p) { return ['#4ade80', '#60a5fa', '#fbbf24'][p.dataIndex]; } },
        label: { show: true, position: 'top', color: '#e6edf7', fontWeight: 700, formatter: '{c}%' },
        markLine: { silent: true, symbol: 'none', lineStyle: { color: '#f87171', type: 'dashed' }, label: { color: '#f87171', formatter: 'GDP 4.1%', fontSize: 11 }, data: [{ yAxis: 4.1 }] }
      }]
    });
    window.addEventListener('resize', function () { cQ3.resize(); });
  }

  /* 关键条目表 */
  var ids = ['F001', 'F005', 'F008', 'F009', 'F011', 'F012', 'F015', 'F028', 'F029', 'F030', 'F031', 'F032'];
  var rows = ids.map(function (id) { return byId[id]; }).filter(Boolean);
  document.getElementById('tbl-key').innerHTML =
    '<thead><tr><th>编号</th><th>指标</th><th class="num">值</th><th>期</th><th>状态</th><th>级</th><th>来源</th></tr></thead><tbody>' +
    rows.map(function (r) {
      return '<tr><td class="mono">' + r.id + '</td><td>' + V12.esc(r.indicator) + '</td><td class="num">' + V12.esc(String(r.value)) + ' <span class="small">' + V12.esc(r.unit) + '</span></td><td>' + r.period + '</td><td>' + r.status + '</td><td><span class="tag ' + r.grade.toLowerCase() + '">' + r.grade + '</span></td><td><a href="' + r.url + '" target="_blank" rel="noopener">原文</a> <span class="small">' + r.publish_date + '</span></td></tr>';
    }).join('') + '</tbody>';
  document.getElementById('facts-meta').textContent = '数据版本 ' + F.data_version + ' · 生成于 ' + F.generated_at + ' · 共 ' + F.records.length + ' 条 A 级记录 + ' + F.targets.length + ' 条参照项 + ' + F.missing.length + ' 条 null 缺口。';

  /* ================= v12.2 事实仪表盘：KPI 带 + 三地结构对照 + 来源分布 ================= */
  (function () {
    var META = window.V12_META || {};
    $id('fk-rec').textContent = F.records.length + ' 条';
    $id('fk-src').textContent = F.sources.length + ' 个';
    $id('fk-ref').textContent = byId.F005 ? byId.F005.value.replace(/:/g, ' : ') : '—';
    $id('fk-miss').textContent = F.missing.length + ' 条';
    $id('fk-fp').textContent = META.facts_sha16 || '—';
    $id('fk-ver').textContent = '数据版本 ' + (F.data_version || '—');

    function parseStruct(v) { return String(v).split(':').map(Number); }
    var rowsC = [
      { name: '博罗 2025', v: parseStruct(byId.F005.value) },
      { name: '惠州 2025', v: parseStruct(byId.F043.value) },
      { name: '广东 2025', v: parseStruct(byId.F045.value) }
    ];
    var cCmp = V12.guardChart($id('chart-compare'));
    if (cCmp) {
      var cols = ['#4ade80', '#60a5fa', '#fbbf24'];
      cCmp.setOption({
        backgroundColor: 'transparent',
        grid: { left: 78, right: 18, top: 18, bottom: 26 },
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: '#0f1726', borderColor: '#28374f', textStyle: { color: '#e6edf7', fontSize: 12 } },
        legend: { show: true, top: 0, right: 0, itemWidth: 12, itemHeight: 8, textStyle: { color: '#93a3b8', fontSize: 11 }, data: ['一产', '二产', '三产'] },
        xAxis: { type: 'value', max: 100, axisLabel: { color: '#93a3b8', fontSize: 11, formatter: '{value}%' }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.5)' } } },
        yAxis: { type: 'category', data: rowsC.map(function (r) { return r.name; }).reverse(), axisLabel: { color: '#cbd5e1', fontSize: 12 }, axisLine: { lineStyle: { color: '#28374f' } } },
        series: ['一产', '二产', '三产'].map(function (nm, i) {
          return {
            name: nm, type: 'bar', stack: 's', barWidth: 26,
            data: rowsC.map(function (r) {
              var v = r.v[i];
              return v < 8 ? { value: v, label: { position: 'top', color: '#dbe9fb', textBorderColor: 'rgba(4,8,15,.9)', textBorderWidth: 3 } } : v;
            }).reverse(),
            itemStyle: { color: cols[i] },
            label: { show: true, color: '#04121d', fontWeight: 700, fontSize: 11,
              formatter: function (p) { return p.value.toFixed(1) + '%'; } }
          };
        })
      });
      window.addEventListener('resize', function () { cCmp.resize(); });
    }

    /* 来源分布 */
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
    var srcRows = Object.keys(cnt).map(function (u) {
      var s = srcByUrl[u] || {};
      return { name: shortName(s.name || u), date: (s.publish_date || '').slice(5), n: cnt[u] };
    }).sort(function (a, b) { return b.n - a.n; });
    var cSrc = V12.guardChart($id('chart-src'));
    if (cSrc) {
      cSrc.setOption({
        backgroundColor: 'transparent',
        grid: { left: 166, right: 44, top: 10, bottom: 24 },
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, backgroundColor: '#0f1726', borderColor: '#28374f', textStyle: { color: '#e6edf7', fontSize: 12 },
          formatter: function (ps) { var r = srcRows[ps[0].dataIndex]; return '<b>' + r.name + '</b><br>支撑 ' + r.n + ' 条 · 发布 ' + (r.date || '—'); } },
        xAxis: { type: 'value', minInterval: 1, axisLabel: { color: '#93a3b8', fontSize: 11 }, splitLine: { lineStyle: { color: 'rgba(40,55,79,0.5)' } } },
        yAxis: { type: 'category', data: srcRows.map(function (r) { return r.name + (r.date ? '（' + r.date + '）' : ''); }).reverse(),
          axisLabel: { color: '#cbd5e1', fontSize: 11 }, axisLine: { lineStyle: { color: '#28374f' } } },
        series: [{
          name: '条目数', type: 'bar', barWidth: 14,
          data: srcRows.map(function (r) { return r.n; }).reverse(),
          itemStyle: { color: 'rgba(56,189,248,0.75)', borderRadius: [0, 4, 4, 0] },
          label: { show: true, position: 'right', color: '#93a3b8', fontSize: 11, formatter: '{c} 条' }
        }]
      });
      window.addEventListener('resize', function () { cSrc.resize(); });
    }
  })();
})();