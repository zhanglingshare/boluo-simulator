# 博罗 2032 三次产业协同账本 · v12

> 博罗决策模拟器 v12：一个“正推、透明、可核对”的三次产业协同模拟器。
> **1:5:4 只是 2032 年的结构愿望，只画虚线；不进目标函数、不作约束、不做反解、不算达标概率。**
> 本目录独立于 `v11/`、`lab-2032/`；不修改凌哥工作台、不 push、不调用付费模型。

## 1. 打开方式（离线可用）

- 直接双击 `v12/index.html`（`file://` 打开；数据用 `data/*.js` 包装，不依赖 fetch，不需要联网）。
- 或 `python3 -m http.server 8080` 后访问 `http://localhost:8080/v12/`。
- 图表只用本目录 `vendor/echarts.min.js`（5.4.3，复制自 `legacy/2026-10-11/lib/`）。
- 密码门：右上角输入 **`zl888888`** 解锁“内网研判 / 专家直锁 / 课堂汇总底稿 / 修参底稿”等蒙版区；解锁状态记在 `localStorage/sessionStorage`。密码门只防误看，不构成安全边界；真实机密不进公开仓库。

## 2. 七页地图（v13 美术/UI 重铸 + v12.2 实验室密度）

| 页 | 文件 | 放什么 | 不放什么 |
|---|---|---|---|
| 01 结论 | `index.html` | **顶部五格 KPI 简报带**（结构 / GDP 年均 / 一产倍数 / 传导份额 / 总体四态）+ 一句话判断（≤40 字）+ 总体四态 + 1 个核心差距数（三产增长里工业传导份额）+ 三产份额轨迹带（对照 10/50/40 虚线）+ 三张体检灯（增速差 / 二产失速 / 一产缩水）+ 2026 规上工业 9% 盲测窄条 | 达标概率大数（41.4% 已撤）、公式、排名、KPI 墙 |
| 02 事实 | `facts.html` | **KPI 带（45 条 / 9 来源 / 10.7:54.6:34.7 / 5 缺口 / 指纹）+ 博罗·惠州·广东 2025 结构 100% 堆叠对照（只作对照，不是目标）+ 45 条记录来源分布条**；2025 起点结构柱、2026 前三季三业增速温差、2026 1-10 月区块、两本账分块、惠州(5.2:53.2:41.6)/广东(4.0:37.7:58.3)同口径参照、三条口径提醒、关键条目表 | 任何 2032 预测 |
| 03 风洞 | `tunnel.html` | **100 点推动力分配盘**（恒和 100）+ 外部景气（弱/平/强）+ 协同转化率 ρ（低/中/高）；高级抽屉默认关（专家直锁增速，蒙版）；份额轨迹带（P10–P90）+ 绝对值倍数 + 三产增长来源分解 + 四判据四态 + 一个“不知道”；复制可复现链接 / 结果卡 PNG / 投屏模式；**临界线扫描（只挪三产点数 0→100，看 GDP 年均与二产末年增速在哪翻转，自动标峰值与跌破 5.5 的点）+ 自动读法**；同种子两次复算一致 | 三个直接增速滑块；“距 1:5:4 还差多少” |
| 04 对撞 | `duel.html` | A/B 两套盘（工业优先 / 三产补短板 / 均衡协同预设）；三把尺子（GDP 年均 / 一产绝对值倍数 / 三产传导份额）+ 就业收入→“不知道”；外×ρ 3×3 翻转扫描；链接对比；**六维对照雷达（归一到 0–100，不是打分）+ ρ 0.2→0.9 翻转边界（自动找 A/B 交叉点）**；本地盲测（本地/课堂模式，未联网计票） | 排名、对赌/押注、人数统计 |
| 05 证据 | `evidence.html` | 数据血统表（编号/指标/值/期/发布日/口径/状态/分级/原文/核验日 + 引文）、版本与指纹、缺口 null 清单、两本公开账（2026 盲测密封 / 2032 路径核对 0 条）、导出 JSON/CSV、**KPI 带（45 条 / 9 来源 / 5 缺口 / 1 参照 / 指纹）+ 来源发布时间轴（点大小 = 支撑条目数，看来源集中度风险）**；产线五硬指标（n=0 全 null） | 内网草稿原文 |
| 06 模型室 | `lab.html` | 主公式 + 两条口径（传导份额=增速口径、滞后超额=0 初始化）、折叠《反例警示》、参数表、同种子复算 + Python 对拍、**蒙特卡洛分布（n=1500 直方图 + P10/P50/P90 区间，同款抖动规则）**、回测区（样本不足）、方法边界、**外部红队复核（认账 6 / 不认账 3 / 待拍板 1）** | 理论名词墙、L1–L4 架构图、演示跑数 |
| 07 敏感度 | `sensitivity.html` | **参数龙卷风（13 根 D 级参数低/高扰动，可切 GDP 年均/三产占比/传导份额）+ 分配有效前沿（231 组 × 9 情景 = 2 079 次计算散点 + 前沿线 + 1:5:4 仅虚线参照）+ 景气×转化率九宫格（点格子带进 03 风洞）+ 边际回报表（从默认盘挪 10 点）+ 三条自动读法** | 达标概率、目标函数、把 1:5:4 当约束 |

## 3. 模型（`model/coord2032.py` 单一算法来源；`assets/coord2032.js` 逐位对拍）

- 基数：2025 年 107.44 / 549.01 / 349.00 亿元（A 级快报）；T = 2026…2032 共 7 年。
- 公式：
  - `g1 = b1 + η1·a1`
  - `g2 = ext·(b2 + η2·a2 + σ12·a1·ρ/ρ0 − drag_t)`
  - `g3 = ext·(b3 + η3·a3 + σ13·a1·ρ/ρ0) + λ·(ρ/ρ0)·Σ_{k=1..3} w_k·max(0, g2_{t−k} − b2)`
  - `drag_t = min(2.0pp, 0.05pp·max(0, 0.6·a2 − a3))`（t ≥ 2），上限 8% / 15% / 20%
  - `a1+a2+a3 = 100` 是唯一硬约束。
- 默认参数（全 D 级）：b = 4.0 / 5.0 / 2.5%；η = 0.05 / 0.08 / 0.08 pp/点；σ12 = 0.02、σ13 = 0.03 pp/点；λ = 0.35；w = 0.30 / 0.35 / 0.35；ρ0 = 0.55（低 0.35 / 中 0.55 / 高 0.75）；ext = 0.85 / 1.00 / 1.12。
- 默认盘（20/45/35 · 外平 · ρ中）结果：**2032 结构 8.8 : 58.7 : 32.5，GDP 1711 亿元、年均 7.89%，倍数 1.41 / 1.83 / 1.59，传导份额 14.4%**；四态 = 发动机 高兴 / 家底 高兴 / 链条 好奇 / 投入代价 高兴；就业收入 = 不知道。
- 四判据阈值见 `model/coord2032.py` 的 `simulate()`；参数与阈值如要改，必须走 06 页“修参底稿”并经张凌确认（`yutai_ai.py` 的 schema 闸会拦 `candidate_changes` 非空）。

## 4. 数据（`data/`）

- `facts.json`：**45 条 A 级记录**（2025 公报 / 1-12 月简析 / 2026 政府工作报告 / 惠州日报转载 / 2026 前三季度 / 2026 1-10 月官网简析与月报 / 惠州 2025 公报 / 广东 2025 公报）+ 1 条参照项 T001（1:5:4，C/D 级、无官方出处）+ 5 条 null 缺口（M001 就业、M002 投入产出表、M003 平减指数、M004 1:5:4 出处、M006 镇街明细）。
- `target_scenario.json`：1:5:4 参照情景（`constraint=false, objective=false`）。
- `params_2032.json`：D 级参数；`metrics_default.json`：默认盘快照；`meta.json`：版本与 SHA-256 指纹；`ledger_summary.json`：产线五硬指标（n=0）。
- `*.js` 为同源生成包装（`window.V12_FACTS = …`），供 `file://` 页面直接加载；**不要手改**。
- 重新生成：`python3 v12/model/build_data.py`（在 `v12/model/` 下运行亦可）。

## 5. 宇泰内网 AI 生产线 CLI（`tools/yutai_ai.py`，纯标准库）

```bash
cd v12
python3 tools/yutai_ai.py health
python3 tools/yutai_ai.py retrieve --corpus public_only --query "规上工业 增加值" --topk 3
python3 tools/yutai_ai.py draft --template yanpan_public --out /tmp/draft.json      # 生成 outbox/<task_id>/{request.json,prompt.md}
python3 tools/yutai_ai.py pack <task_id>                                            # 打印可粘贴文本
python3 tools/yutai_ai.py receive <task_id> --from reply.txt                        # 先过三道代码硬闸，再落 inbox/<task_id>/result.json
python3 tools/yutai_ai.py verify --draft /tmp/draft.json --semantic semantic.json --out verify.json
python3 tools/yutai_ai.py ledger-stats --out ledger_summary.json
```

- 永久 `--corpus public_only`：传 `yutai-docs` 直接返回 `拒绝`。私有产线只在内网闭环。
- **三道代码硬闸**（不靠 LLM）：① 数字白名单（出现 metrics/facts 之外的数，如 `38.6%`，拒收；0–100 整数为刻度白名单）；② 证据 ID 白名单（`doc-999#p9` / `F999` 拒收）；③ Schema / 越权 / 违禁词（`candidate_changes` 非空、`auto_apply`、押注/对赌/对答案/排名/达标率/综合分/设计者 → 拒收）。
- 通过后 `verify.json` 里 `code_gate` 与 `semantic_gate` 分开记，`auto_rewrite` 永远 `false`。
- 五硬指标：证据覆盖率、数字一致率、未确认项数量、复核拦截率、人工改动率；无真实运行样本时一律 `null`（n=0）。
- 后端：`--backend outbox`（默认）；`gateway` 等 HCY02 开放 text 通道后再接，本仓库不含密钥。

## 6. 测试与验收

```bash
cd v12
python3 tests/test_coord2032.py          # Python↔JS 逐位对拍（7 情景）+ 模型不变量（9 用例）
python3 tools/tests/test_yutai_ai.py     # 产线 CLI：3 个坏草稿被拦 + 好草稿通过 + ledger-stats（8 用例）
python3 tests/acceptance.py              # Chrome headless 六页 DOM 检查 + 1440/390 双视口截图 → reports/acceptance.md
# 交互验收（滑块守恒/密码门/投屏/重置/预设/盲测）：Chrome headless 打开 tests/interaction.html 看 #out
```

- 最近结果：模型对拍 7 情景 `max|Δ| < 1e-9`（实际 0）；CLI 8/8；六页 DOM 全 ✓；390 真视口（iframe 壳）scrollWidth=390 无溢出；截图在 `reports/shots/`。
- Chrome 在 macOS 上窗口最小宽度是 500px，所以 390 档用 `tests/harness390.html`（iframe 宽 390）+ 裁剪实现。

## 7. 目录

```
v12/
├── index.html facts.html tunnel.html duel.html evidence.html lab.html
├── assets/  v12.css v12.js coord2032.js page-*.js
├── vendor/  echarts.min.js
├── data/    facts.json/js target_scenario.json/js params_2032.json/js metrics_default.json/js meta.json/js ledger_summary.json/js
├── model/   coord2032.py build_data.py
├── tools/   yutai_ai.py  tests/test_yutai_ai.py  _runtime/(gitignore)
├── tests/   test_coord2032.py acceptance.py harness390.html interaction.html
└── reports/ acceptance.md volc_redteam.json(+py) volc_triage.md shots/*.png
```

## 8. 火山免费链红队复核（2026-12-29）

- 脚本 `reports/volc_redteam.py`，免费文本通道，**0 付费**；结论“可信度低”（D 级情景，不是可发布估计）。
- 逐条处置见 `reports/volc_triage.md`；06 模型室页内也摊开（认账 6 条 / 不认账 3 条 / 已改 1 条）。

## 9. 未做 / 待张凌拍板

- 是否 `git push` 到 GitHub（本地分支 `feat/v12-coordination` 已本地提交，未推送，等确认）。
- ~~四态“警惕”可达性~~ 已改（2026-12-29 张凌拍板）：发动机 警惕 g2<5.5% 或 倍数<1.40，高兴 g2≥7.5% 且 倍数≥1.60；家底 警惕 CAGR<5.5% 或 一产倍数<1.35，高兴 CAGR≥7.0% 且 一产倍数≥1.40。默认盘四态不变；详见 `reports/volc_triage.md` 第三节。
- 是否把本站在凌哥工作台加挂载点（`v42/index.html` “区域决策模拟器”链接、`yanpan.html` 外部研判卡）——会先给 diff。
- ~~惠州 / 广东 2025 同口径参照、2026 年 1-10 月官网原文~~ 已核到并进 A 级账本（F037–F045，见 `reports/volc_triage.md` 第四节）。
- “1:5:4”官方出处仍未找到 → 按 C/D 级参照情景处理。
- `yutai_ai.py gateway` 后端待 HCY02 开放 `text` 通道。
- W-02（41.4%）的重建脚本仍是待办，但不进 v12 六页结论。

## v12.2 变更

- 02 事实：KPI 带 / 三地结构堆叠对照 / 来源分布；03 风洞：临界线扫描 + 自动读法；04 对撞：六维雷达 / ρ 翻转边界；05 证据：KPI 带 / 来源发布时间轴。
- 验收脚本 `tests/acceptance.py` 为 02/03/04/05 新增模块补检查项；全量验收（含 390 真视口）全部通过。
- 铁律未动：1:5:4 只是参照虚线，不进目标函数/约束/反解，不算达标概率。


## v13 美术/UI 重铸（视觉层）

- **公共美术层** `assets/v13-art.css`（叠在 v12.css + lab-viz.css 之上）：深空实验室底纹（等高线/径向聚光）、页头左标题 + 右 HUD 遥测条、玻璃描边面板 + 角标刻度、巨型渐变数字 KPI 卡、流光按钮与分段控件、玻璃表头与行 hover 流光。
- **页头遥测** `assets/v13-hud.js`：每页注入 DATA VERSION / LEDGER FP / SEED / CHECKED + LOCAL MODEL·READY 呼吸灯与均衡器（只读，不改数据）。
- **图表美术补丁** `assets/v13-charts.js`：注册 `v12lab` 主题、劫持 `echarts.init` 默认套用；统一玻璃 tooltip、发光折线与渐变面积、圆角渐变柱、虚线分割线、图例/轴标签配色。不改任何数据与交互。
- **旗舰可视化** `assets/v13-viz.js`：
  - 01 结构迁移斜坡图（2025 实际 → 2032 默认盘，含 1:5:4 参照刻度）；
  - 02 三元相图（博罗/惠州/广东 2025 + 博罗 2032 + 1:5:4 参照位；左侧全三角 + 右侧底部密集区放大双网格，窄屏自动上下排）；
  - 04 A/B 结构路径（二产/三产占比轨迹，实线 A、虚线 B）；
  - 06 增速地形热力图（ρ 0.2→0.9 × 外部景气 弱/平/强，默认盘白框标注，标签随底色明暗自适应）。
- 验收：`tests/acceptance.py` 新增 HUD/斜坡图/三元相图/结构路径/增速地形/证据星座检查；七页 1440 + 390 全量验收 EXIT 0。

## v13.1 客户视角净化 + 移动端顶栏（2026-12-29）

- **公开页不再出现内部过程**：删除 7 页所有“内网研判 / 回填流程 / 修参底稿 / 外部红队复核 / 同种子复算对拍 / Python 快照 / 数据版本与指纹 / 账本指纹 / 五硬指标 / 方法边界 / yutai_ai / reply.txt / receive 硬闸”等模块与字句；页头 HUD 改为客户口径（范围 / 基准年 / 口径 / 更新 / 四态不打分不排名）；页脚只留“模拟不是预测 + 1:5:4 只作参照”。
- **验收新增“内部流程词不出现”检查**（内网|回填|红队|修参底稿|快照 id|账本指纹|yutai|reply.txt|硬闸|认账|不认账），七页通过。
- **移动端（≤680px）顶栏压缩为两行**：第一行 品牌 + 密码门；第二行导航单行横滑（隐藏滚动条 + 右侧渐隐），品牌副标隐藏不再被裁切。

## v14 动态交互层（2026-12-29）

- 公共 `assets/v14-interactive.css` + `assets/v14-boot.js`：KPI 数字滚动入场（IntersectionObserver）、试拧盘/播放器/搜索条/巡游统一样式。
- 01 试拧盘：拖“三产推动力”滑杆或点预设，首屏大数字 / 3D 结构塔 / 结构轨迹图 / 判词 / KPI 实时联动。
- 02 三元相图迁移播放器：▶ 播放 2025→2032 逐年光点移动，或拖年份滑块回看。
- 03 风洞：一键情景预设条（默认盘 / 工业优先 / 三产加力 / 农业底盘），滑杆仍可细调。
- 05 证据：血统表即时搜索（指标 / 来源 / 年份 / 编号），带“匹配 n/N 条”。
- 06 参数试验台：拨 b2 / η2 / 传导弹性 λ，2032 结果与 GDP 指数路径实时重算，与默认盘对照。
- 07 敏感度：九宫格自动巡游，逐格点亮看四态翻转。
- 验收新增 6 项交互检查；七页 1440+390 全过。
