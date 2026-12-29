# 博罗 2032 协同账本 v12 · 验收报告

生成时间：2026-12-29 18:02:25 UTC+08:00

## 1. 逐页 DOM 检查（Chrome headless，file:// 离线）

| 页面 | 检查项 | 结果 |
|---|---|---|
| index.html | JS 运行时报错 | 0 条 ✓ |
| index.html | 可见文本 NaN / undefined | 无 ✓ |
| index.html | 一句话判断已渲染 | ✓ |
| index.html | 核心差距数已渲染 | ✓ |
| index.html | 三张体检灯 | ✓ |
| index.html | 图表 canvas 已出 | ✓ |
| index.html | 盲测窄条 | ✓ |
| facts.html | JS 运行时报错 | 0 条 ✓ |
| facts.html | 可见文本 NaN / undefined | 无 ✓ |
| facts.html | 关键条目含 F001 | ✓ |
| facts.html | 2025 块含 1005.45 | ✓ |
| facts.html | 2026 块含 721.1 | ✓ |
| facts.html | 起点图 canvas | ✓ |
| facts.html | 口径提醒三条 | ✓ |
| facts.html | KPI 账本 45 条 | ✓ |
| facts.html | 三地结构对照 canvas | ✓ |
| facts.html | 来源分布 canvas | ✓ |
| tunnel.html | JS 运行时报错 | 0 条 ✓ |
| tunnel.html | 可见文本 NaN / undefined | 无 ✓ |
| tunnel.html | 结构已渲染 | ✓ |
| tunnel.html | GDP 年均已渲染 | ✓ |
| tunnel.html | 份额图 canvas | ✓ |
| tunnel.html | 分解图 canvas | ✓ |
| tunnel.html | 四判据 + 不知道 | ✓ |
| tunnel.html | 同种子两次一致 | ✓ |
| tunnel.html | 快照 id | ✓ |
| tunnel.html | 临界线扫描 canvas | ✓ |
| tunnel.html | 临界线结论 | ✓ |
| duel.html | JS 运行时报错 | 0 条 ✓ |
| duel.html | 可见文本 NaN / undefined | 无 ✓ |
| duel.html | 对比表 | ✓ |
| duel.html | 3×3 扫描 9 格 | ✓ |
| duel.html | 翻转扫描结论 | ✓ |
| duel.html | 盲测按钮 | ✓ |
| duel.html | 对撞图 canvas | ✓ |
| duel.html | 六维雷达 canvas | ✓ |
| duel.html | ρ 翻转边界 canvas | ✓ |
| duel.html | 翻转边界结论 | ✓ |
| evidence.html | JS 运行时报错 | 0 条 ✓ |
| evidence.html | 可见文本 NaN / undefined | 无 ✓ |
| evidence.html | 血统表含 F036 | ✓ |
| evidence.html | 血统表含 T001 | ✓ |
| evidence.html | 缺口清单含 M004 | ✓ |
| evidence.html | 五硬指标 n=0 null | ✓ |
| evidence.html | 导出按钮 | ✓ |
| evidence.html | KPI 账本 45 条 | ✓ |
| evidence.html | 来源时间轴 canvas | ✓ |
| lab.html | JS 运行时报错 | 0 条 ✓ |
| lab.html | 可见文本 NaN / undefined | 无 ✓ |
| lab.html | 反例表含 8.92% | ✓ |
| lab.html | 反例表含 12.64% | ✓ |
| lab.html | 参数表 | ✓ |
| lab.html | 复算按钮 | ✓ |
| lab.html | 方法边界三项 | ✓ |
| lab.html | 蒙特卡洛分布 canvas | ✓ |
| lab.html | 蒙特卡洛 P10/P50/P90 | ✓ |
| sensitivity.html | JS 运行时报错 | 0 条 ✓ |
| sensitivity.html | 可见文本 NaN / undefined | 无 ✓ |
| sensitivity.html | KPI 结构 8.8 : 58.7 : 32.5 | ✓ |
| sensitivity.html | KPI 网格 2079 | ✓ |
| sensitivity.html | 龙卷风图 canvas | ✓ |
| sensitivity.html | 龙卷风 Top3 含外部景气 | ✓ |
| sensitivity.html | 前沿图 canvas | ✓ |
| sensitivity.html | 九宫格 9 格 | ✓ |
| sensitivity.html | 边际回报表 | ✓ |
| sensitivity.html | 三条读法 | ✓ |

## 2. 可复现性（URL hash）

- 默认盘 03 结构：`8.8 : 58.7 : 32.5`；带 hash `#a=10,70,20&e=强&r=0.75&s=20261229` 进入：`7.9 : 61.7 : 30.4` → 参数生效 ✓

## 3. 双视口截图 + 390 真视口诊断（iframe 壳，窗口最小宽 500 的限制已绕开）

| 页面 | 1440×1000 | 390×844 | 390 innerWidth | 390 scrollWidth | 390 溢出 | 390 JS 报错 |
|---|---|---|---|---|---|---|
| index.html | ✓ 303 KB | ✓ 115 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |
| facts.html | ✓ 233 KB | ✓ 96 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |
| tunnel.html | ✓ 246 KB | ✓ 112 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |
| duel.html | ✓ 167 KB | ✓ 102 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |
| evidence.html | ✓ 193 KB | ✓ 96 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |
| lab.html | ✓ 244 KB | ✓ 98 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |
| sensitivity.html | ✓ 231 KB | ✓ 115 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |

## 4. 结论

全部通过 ✓

逐页汇总：index.html ✓；facts.html ✓；tunnel.html ✓；duel.html ✓；evidence.html ✓；lab.html ✓；sensitivity.html ✓
