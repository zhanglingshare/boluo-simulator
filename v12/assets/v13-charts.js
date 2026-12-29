/* v13-charts.js —— ECharts 全局美术补丁：玻璃 tooltip / 发光折线 / 圆角柱 / 渐变面积 / 统一轴与图例
   必须在 vendor/echarts.min.js 之后、各 page-*.js 之前加载。不改数据、不改计算、不改交互逻辑。 */
(function () {
  'use strict';
  if (!window.echarts || window.__V13_CHARTS__) return;
  window.__V13_CHARTS__ = true;

  var FONT = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif';
  var PALETTE = ['#38e1ff', '#7aa2ff', '#ffc247', '#34e6a8', '#c084fc', '#ff6b7a'];
  var AXIS_LINE = 'rgba(120,165,230,0.26)';
  var SPLIT = 'rgba(120,165,230,0.085)';
  var LABEL = '#93a9c5';

  function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function toRgba(c, a) {
    if (typeof c !== 'string') return c;
    var m;
    if ((m = c.match(/^#([0-9a-fA-F]{3})$/))) {
      var h = m[1];
      return 'rgba(' + parseInt(h[0] + h[0], 16) + ',' + parseInt(h[1] + h[1], 16) + ',' + parseInt(h[2] + h[2], 16) + ',' + a + ')';
    }
    if ((m = c.match(/^#([0-9a-fA-F]{6})$/))) {
      var n = parseInt(m[1], 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    if ((m = c.match(/^rgba?\(([^)]+)\)$/))) {
      var p = m[1].split(',').map(function (s) { return parseFloat(s); });
      return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')';
    }
    return c;
  }
  function mix(a, b, k) {
    function hex(c) { c = c.replace('#', ''); if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2]; var n = parseInt(c, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    if (typeof a !== 'string' || typeof b !== 'string' || a.charAt(0) !== '#' || b.charAt(0) !== '#') return a;
    var x = hex(a), y = hex(b);
    return 'rgb(' + Math.round(x[0] + (y[0] - x[0]) * k) + ',' + Math.round(x[1] + (y[1] - x[1]) * k) + ',' + Math.round(x[2] + (y[2] - x[2]) * k) + ')';
  }
  function grad(color) {
    return { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
      { offset: 0, color: toRgba(color, 0.42) },
      { offset: 0.55, color: toRgba(color, 0.14) },
      { offset: 1, color: toRgba(color, 0.01) }
    ] };
  }

  /* ---------- 主题 ---------- */
  echarts.registerTheme('v12lab', {
    backgroundColor: 'transparent',
    color: PALETTE,
    textStyle: { fontFamily: FONT, color: '#dce9f8' },
    categoryAxis: {
      axisLine: { show: true, lineStyle: { color: AXIS_LINE } },
      axisTick: { show: false },
      axisLabel: { color: LABEL },
      splitLine: { show: false }
    },
    valueAxis: {
      axisLine: { show: false, lineStyle: { color: AXIS_LINE } },
      axisTick: { show: false },
      axisLabel: { color: LABEL },
      splitLine: { lineStyle: { color: SPLIT, type: 'dashed' } }
    },
    legend: { textStyle: { color: '#a7bcd7' } }
  });

  /* ---------- 单图补丁 ---------- */
  function fixAxis(ax, isCategory) {
    if (!ax || typeof ax !== 'object') return;
    if (!ax.axisLabel) ax.axisLabel = {};
    if (ax.axisLabel.color === undefined) ax.axisLabel.color = LABEL;
    if (ax.axisLabel.fontSize === undefined) ax.axisLabel.fontSize = 11;
    if (ax.axisTick === undefined) ax.axisTick = { show: false };
    if (ax.axisLine === undefined) ax.axisLine = { show: true, lineStyle: { color: AXIS_LINE } };
    else if (isObj(ax.axisLine)) {
      if (!ax.axisLine.lineStyle) ax.axisLine.lineStyle = { color: AXIS_LINE };
      else if (ax.axisLine.lineStyle.color === undefined) ax.axisLine.lineStyle.color = AXIS_LINE;
    }
    var v = ax.type === 'value' || ax.type === 'log' || ax.type === 'time';
    if (v) {
      if (ax.splitLine === undefined) ax.splitLine = { lineStyle: { color: SPLIT, type: 'dashed' } };
      else if (isObj(ax.splitLine) && ax.splitLine.show !== false) {
        if (!ax.splitLine.lineStyle) ax.splitLine.lineStyle = { color: SPLIT, type: 'dashed' };
        else {
          if (ax.splitLine.lineStyle.color === undefined) ax.splitLine.lineStyle.color = SPLIT;
          if (ax.splitLine.lineStyle.type === undefined) ax.splitLine.lineStyle.type = 'dashed';
        }
      }
    } else if (ax.splitLine && isObj(ax.splitLine) && ax.splitLine.show !== false) {
      if (!ax.splitLine.lineStyle) ax.splitLine.lineStyle = { color: SPLIT };
      else if (ax.splitLine.lineStyle.color === undefined) ax.splitLine.lineStyle.color = SPLIT;
    }
    if (ax.axisPointer === undefined) ax.axisPointer = { lineStyle: { color: 'rgba(120,200,255,0.5)' } };
  }

  function fixSeries(s, idx, palette) {
    if (!isObj(s)) return;
    var baseColor = s.color || (s.itemStyle && typeof s.itemStyle.color === 'string' ? s.itemStyle.color : null)
      || (s.lineStyle && typeof s.lineStyle.color === 'string' ? s.lineStyle.color : null)
      || palette[idx % palette.length];
    var type = s.type;

    if (type === 'line') {
      var hidden = s.lineStyle && s.lineStyle.opacity === 0;
      if (hidden) return;               // P10–P90 带：不动
      if (s.lineStyle === undefined) s.lineStyle = {};
      if (s.lineStyle.width === undefined || s.lineStyle.width < 2.6) s.lineStyle.width = 2.8;
      if (s.lineStyle.color === undefined) s.lineStyle.color = baseColor;
      if (s.smooth === undefined && s.step === undefined) s.smooth = 0.32;
      if (s.symbol === undefined) s.symbol = 'circle';
      if (s.symbolSize === undefined) s.symbolSize = 6;
      if (s.itemStyle === undefined) s.itemStyle = {};
      if (s.itemStyle.borderColor === undefined) { s.itemStyle.borderColor = '#050a14'; s.itemStyle.borderWidth = 1.6; }
      if (s.itemStyle.color === undefined) s.itemStyle.color = baseColor;
      s.lineStyle.shadowBlur = 14;
      s.lineStyle.shadowColor = toRgba(baseColor, 0.55);
      if (s.areaStyle && s.areaStyle.color === undefined) s.areaStyle.color = grad(baseColor);
      return;
    }
    if (type === 'bar') {
      if (!s.itemStyle) s.itemStyle = {};
      var c = s.itemStyle.color || baseColor;
      if (s.itemStyle.color === undefined && typeof baseColor === 'string') s.itemStyle.color = baseColor;
      if (!s.stack && s.itemStyle.borderRadius === undefined) s.itemStyle.borderRadius = [6, 6, 2, 2];
      if (typeof c === 'string' && c.charAt(0) === '#' && Array.isArray(s.data) && s.data.length && typeof s.data[0] === 'number') {
        s.itemStyle.color = { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [
          { offset: 0, color: mix(c, '#ffffff', 0.28) },
          { offset: 0.6, color: c },
          { offset: 1, color: mix(c, '#000000', 0.32) }
        ] };
      }
      s.itemStyle.shadowBlur = 16;
      s.itemStyle.shadowColor = toRgba(typeof c === 'string' ? c : '#38e1ff', 0.28);
      if (!s.emphasis) s.emphasis = {};
      if (!s.emphasis.itemStyle) s.emphasis.itemStyle = {};
      s.emphasis.itemStyle.shadowBlur = 26;
      return;
    }
    if (type === 'scatter' || type === 'effectScatter' || type === 'pictorialBar') {
      if (!s.itemStyle) s.itemStyle = {};
      if (s.itemStyle.shadowBlur === undefined) s.itemStyle.shadowBlur = 14;
      if (s.itemStyle.shadowColor === undefined) s.itemStyle.shadowColor = toRgba(baseColor, 0.55);
      return;
    }
  }

  function beautify(opt, chart) {
    if (!isObj(opt)) return opt;
    opt.backgroundColor = 'transparent';
    if (!opt.textStyle) opt.textStyle = {};
    if (opt.textStyle.fontFamily === undefined) opt.textStyle.fontFamily = FONT;
    if (!opt.color) opt.color = PALETTE;
    var palette = Array.isArray(opt.color) ? opt.color : PALETTE;

    if (isObj(opt.tooltip)) {
      opt.tooltip.backgroundColor = 'rgba(6,12,23,0.94)';
      opt.tooltip.borderColor = 'rgba(90,175,255,0.42)';
      opt.tooltip.borderWidth = 1;
      opt.tooltip.padding = [9, 13];
      if (!opt.tooltip.textStyle) opt.tooltip.textStyle = {};
      opt.tooltip.textStyle.color = '#e8f1ff';
      opt.tooltip.textStyle.fontSize = 12;
      opt.tooltip.extraCssText = 'border-radius:12px;box-shadow:0 18px 46px rgba(0,0,0,.62);backdrop-filter:blur(6px);';
      if (opt.tooltip.axisPointer && isObj(opt.tooltip.axisPointer)) {
        if (!opt.tooltip.axisPointer.lineStyle) opt.tooltip.axisPointer.lineStyle = { color: 'rgba(120,200,255,0.45)' };
      }
    }
    if (isObj(opt.legend)) {
      if (!opt.legend.textStyle) opt.legend.textStyle = {};
      if (opt.legend.textStyle.color === undefined) opt.legend.textStyle.color = '#a7bcd7';
      if (opt.legend.itemWidth === undefined) opt.legend.itemWidth = 14;
      if (opt.legend.itemHeight === undefined) opt.legend.itemHeight = 8;
      if (opt.legend.itemGap === undefined) opt.legend.itemGap = 16;
    }
    if (opt.xAxis) {
      var xs = Array.isArray(opt.xAxis) ? opt.xAxis : [opt.xAxis];
      for (var i = 0; i < xs.length; i++) fixAxis(xs[i], xs[i] && xs[i].type === 'category');
    }
    if (opt.yAxis) {
      var ys = Array.isArray(opt.yAxis) ? opt.yAxis : [opt.yAxis];
      for (var j = 0; j < ys.length; j++) fixAxis(ys[j], ys[j] && ys[j].type === 'category');
    }
    if (opt.radar && isObj(opt.radar)) {
      if (!opt.radar.axisName) opt.radar.axisName = {};
      if (opt.radar.axisName.color === undefined) opt.radar.axisName.color = '#a7bcd7';
      if (opt.radar.splitLine && isObj(opt.radar.splitLine)) {
        opt.radar.splitLine.lineStyle = opt.radar.splitLine.lineStyle || {};
        if (opt.radar.splitLine.lineStyle.color === undefined) opt.radar.splitLine.lineStyle.color = 'rgba(120,170,235,0.18)';
      }
      if (opt.radar.splitArea && isObj(opt.radar.splitArea)) {
        opt.radar.splitArea.areaStyle = opt.radar.splitArea.areaStyle || {};
        if (opt.radar.splitArea.areaStyle.color === undefined) opt.radar.splitArea.areaStyle.color = ['rgba(20,34,58,0.35)', 'rgba(10,18,32,0.35)'];
      }
    }
    if (opt.visualMap) {
      var vm = Array.isArray(opt.visualMap) ? opt.visualMap : [opt.visualMap];
      vm.forEach(function (v) {
        if (!v) return;
        if (!v.textStyle) v.textStyle = {};
        if (v.textStyle.color === undefined) v.textStyle.color = LABEL;
      });
    }
    if (opt.series && Array.isArray(opt.series)) {
      for (var k = 0; k < opt.series.length; k++) fixSeries(opt.series[k], k, palette);
    }
    if (opt.animationDuration === undefined) opt.animationDuration = 900;
    if (opt.animationEasing === undefined) opt.animationEasing = 'cubicOut';
    return opt;
  }

  /* ---------- 劫持 init：默认主题 + setOption 美化 ---------- */
  var origInit = echarts.init;
  echarts.init = function (dom, theme, opts) {
    var chart = origInit.call(echarts, dom, theme || 'v12lab', opts);
    if (!chart || chart.__v13wrapped) return chart;
    chart.__v13wrapped = true;
    var origSet = chart.setOption;
    chart.setOption = function (option) {
      try { option = beautify(option, chart); } catch (e) { /* 美化失败不影响原图 */ }
      var args = Array.prototype.slice.call(arguments);
      args[0] = option;
      return origSet.apply(chart, args);
    };
    return chart;
  };
})();