# 博罗 2032 协同账本 v12 · 验收报告

生成时间：2026-12-29 07:07:02 UTC+08:00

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
| tunnel.html | JS 运行时报错 | 0 条 ✓ |
| tunnel.html | 可见文本 NaN / undefined | 无 ✓ |
| tunnel.html | 结构已渲染 | ✓ |
| tunnel.html | GDP 年均已渲染 | ✓ |
| tunnel.html | 份额图 canvas | ✓ |
| tunnel.html | 分解图 canvas | ✓ |
| tunnel.html | 四判据 + 不知道 | ✓ |
| tunnel.html | 同种子两次一致 | ✓ |
| tunnel.html | 快照 id | ✓ |
| duel.html | JS 运行时报错 | 0 条 ✓ |
| duel.html | 可见文本 NaN / undefined | 无 ✓ |
| duel.html | 对比表 | ✓ |
| duel.html | 3×3 扫描 9 格 | ✓ |
| duel.html | 翻转扫描结论 | ✓ |
| duel.html | 盲测按钮 | ✓ |
| duel.html | 对撞图 canvas | ✓ |
| evidence.html | JS 运行时报错 | 0 条 ✓ |
| evidence.html | 可见文本 NaN / undefined | 无 ✓ |
| evidence.html | 血统表含 F036 | ✓ |
| evidence.html | 血统表含 T001 | ✓ |
| evidence.html | 缺口清单含 M004 | ✓ |
| evidence.html | 五硬指标 n=0 null | ✓ |
| evidence.html | 导出按钮 | ✓ |
| lab.html | JS 运行时报错 | 0 条 ✓ |
| lab.html | 可见文本 NaN / undefined | 无 ✓ |
| lab.html | 反例表含 8.92% | ✓ |
| lab.html | 反例表含 12.64% | ✓ |
| lab.html | 参数表 | ✓ |
| lab.html | 复算按钮 | ✓ |
| lab.html | 方法边界三项 | ✓ |

## 2. 可复现性（URL hash）

- 默认盘 03 结构：`8.8 : 58.7 : 32.5`；带 hash `#a=10,70,20&e=强&r=0.75&s=20261229` 进入：`7.9 : 61.7 : 30.4` → 参数生效 ✓

## 3. 双视口截图 + 390 真视口诊断（iframe 壳，窗口最小宽 500 的限制已绕开）

| 页面 | 1440×1000 | 390×844 | 390 innerWidth | 390 scrollWidth | 390 溢出 | 390 JS 报错 |
|---|---|---|---|---|---|---|
| index.html | ✓ 287 KB | ✓ 125 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |
| facts.html | ✓ 318 KB | ✓ 87 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |
| tunnel.html | ✓ 253 KB | ✓ 110 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |
| duel.html | ✓ 176 KB | ✓ 100 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |
| evidence.html | ✓ 246 KB | ✓ 119 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |
| lab.html | ✓ 244 KB | ✓ 96 KB | 390 | 390 | 无 ✓ | 0 条 ✓ |

## 4. 结论

全部通过 ✓

逐页汇总：index.html ✓；facts.html ✓；tunnel.html ✓；duel.html ✓；evidence.html ✓；lab.html ✓
