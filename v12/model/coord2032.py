#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""博罗 2032 三次产业协同正推模型 coord2032 v1.0.0

设计原则（已与张凌确认）：
1. 1:5:4 只是 2032 年的结构愿望（参照虚线），不是目标函数、不是约束、不反解“怎么凑到 1:5:4”。
2. 玩家分的是有限的「100 点推动力」（工业扩产 / 三产配套 / 农业接二连三），增速是模型算出来的结果。
3. 模型只做三条透明的正向传动链：
   (a) 投入的跨产业外溢（农业“接二连三”：一产带动农产品加工→二产、冷链电商农文旅→三产）
   (b) 二产→三产 的有滞后的传导（1~3 年，弹性 × 本地协同转化率）
   (c) 三产配套不足 → 反过来拖累二产（配套承载约束，滞后 1 年）
4. 所有参数都是 D 级「模型设定」（非实证估计）。真实公报数据单独存在 facts.json。
5. 本模块只用 Python 标准库；JS 版 (v12/assets/coord2032.js) 必须与它逐位对拍（容差 1e-9）。
"""
from __future__ import annotations

import hashlib
import json
from typing import Any, Dict, List, Optional

MODEL_NAME = "coord2032"
MODEL_VERSION = "1.0.0"

# ---- L1 账本：2025 年公报真值（现价，亿元，A 级快报口径） ----
BASE_YEAR = 2025
BASE_V0 = [107.44, 549.01, 349.00]  # 一产、二产、三产
BASE_TOTAL = 1005.45
YEARS = 7  # 2026 .. 2032

# ---- 参照虚线：2032 结构愿望（C/D 级设定，非官方公报表述，仅作参照） ----
REFERENCE_LINE = [10.0, 50.0, 40.0]  # 10:50:40 = 1:5:4

# ---- 模型设定（D 级，非实证估计） ----
DEFAULTS: Dict[str, Any] = {
    "base_growth": [0.040, 0.050, 0.025],     # 惯性增速 b1,b2,b3（小数/年）
    "eta": [0.0005, 0.0008, 0.0008],            # 每 1 点推动力 → 对应产业增速提升（小数/点 = 0.05/0.08/0.08 个百分点）
    "spill_a1_to_ind": 0.0002,                 # 农业推动力 → 二产（农产品加工）小数/点（=0.02pp/点）
    "spill_a1_to_srv": 0.0003,                 # 农业推动力 → 三产（冷链/电商/农文旅）小数/点（=0.03pp/点）
    "trans_elasticity": 0.35,                  # 二产超额增速 → 三产 的弹性（1:1 量纲）
    "trans_lags": [0.30, 0.35, 0.35],          # 滞后 1/2/3 年的权重（和 = 1）
    "rho_ref": 0.55,                           # 协同转化率基准（中档）
    "carry_ratio": 0.60,                       # 三产配套投入至少为工业的 60%
    "carry_drag": 0.0005,                      # 每缺 1 点推动力 → 二产拖累 0.05pp
    "carry_drag_cap": 0.02,                    # 拖累上限（2 个百分点/年）
    "ext": {"弱": 0.85, "平": 1.0, "强": 1.12},
    "caps": [0.08, 0.15, 0.20],                # 增速上限（资源/要素约束）
}

EXTS = ("弱", "平", "强")
RHOS = {"低": 0.35, "中": 0.55, "高": 0.75}

DEFAULT_INPUTS = {
    "allocation": {"agri": 20.0, "ind": 45.0, "srv": 35.0},
    "ext": "平",
    "rho": 0.55,
    "seed": 20261229,
}

CRITERIA_NAMES = ["发动机", "家底与饭碗", "链条成色", "投入代价"]
STATES = ("高兴", "警惕", "好奇", "不知道")


def _sha(payload: Any) -> str:
    raw = json.dumps(payload, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def params_sha(params: Optional[Dict[str, Any]] = None, inputs: Optional[Dict[str, Any]] = None) -> str:
    return _sha({"model": MODEL_NAME, "version": MODEL_VERSION, "params": params or DEFAULTS, "inputs": inputs or DEFAULT_INPUTS})


def _round(x: float, nd: int = 6) -> float:
    return float(round(x + 1e-12, nd))


def cagr_newton(r: float, n: int = YEARS, iters: int = 30) -> float:
    """只用四则运算求 r^(1/n)-1（牛顿迭代），避免不同语言 pow 的最后一位差异。"""
    x = 1.0 + (r - 1.0) / n
    for _ in range(iters):
        p = 1.0
        for _ in range(n):
            p *= x
        dp = 1.0
        for _ in range(n - 1):
            dp *= x
        dp *= n
        x = x - (p - r) / dp
    return x - 1.0


def validate(allocation: Dict[str, float]) -> Dict[str, float]:
    a1 = float(allocation.get("agri", 0.0))
    a2 = float(allocation.get("ind", 0.0))
    a3 = float(allocation.get("srv", 0.0))
    if min(a1, a2, a3) < 0:
        raise ValueError("allocation must be non-negative")
    s = a1 + a2 + a3
    if abs(s - 100.0) > 1e-6:
        raise ValueError("allocation must sum to 100, got %s" % s)
    return {"agri": a1, "ind": a2, "srv": a3}


def simulate(inputs: Optional[Dict[str, Any]] = None, params: Optional[Dict[str, Any]] = None, include_raw: bool = False) -> Dict[str, Any]:
    """正推 2026–2032；输入非法时抛 ValueError。返回可直接 JSON 化的 metrics 对象。"""
    p = dict(DEFAULTS)
    p.update(params or {})
    inp = dict(DEFAULT_INPUTS)
    inp.update(inputs or {})
    alloc = validate(inp["allocation"])
    a1, a2, a3 = alloc["agri"], alloc["ind"], alloc["srv"]
    ext_label = inp.get("ext", "平")
    if ext_label not in p["ext"]:
        ext_label = "平"
    ext = float(p["ext"][ext_label])
    rho = float(inp.get("rho", 0.55))
    if rho < 0:
        rho = 0.0
    rho_scale = rho / float(p["rho_ref"])  # 中档 = 1.0

    b1, b2, b3 = [float(x) for x in p["base_growth"]]
    eta1, eta2, eta3 = [float(x) for x in p["eta"]]
    s12 = float(p["spill_a1_to_ind"]) * a1 * rho_scale
    s13 = float(p["spill_a1_to_srv"]) * a1 * rho_scale
    e1 = eta1 * a1
    e2 = eta2 * a2
    e3 = eta3 * a3
    lam = float(p["trans_elasticity"])
    lags = [float(x) for x in p["trans_lags"]]
    shortage = max(0.0, float(p["carry_ratio"]) * a2 - a3)
    drag = min(float(p["carry_drag_cap"]), float(p["carry_drag"]) * shortage)
    cap1, cap2, cap3 = [float(x) for x in p["caps"]]

    v = [float(x) for x in BASE_V0]
    total0 = sum(v)
    years: List[Dict[str, Any]] = [{
        "year": BASE_YEAR,
        "v": [_round(x, 4) for x in v],
        "shares": [_round(100.0 * x / total0, 4) for x in v],
        "gdp": _round(total0, 4),
        "g": [None, None, None],
        "gdp_growth": None,
        "decomp": None,
        "drag": 0.0,
        "transmission": 0.0,
    }]

    excess_hist: List[float] = []  # excess2 for t=1.. (index 0 == year 2026)
    decomp_sum = {"inertia": 0.0, "self": 0.0, "spill": 0.0, "trans": 0.0, "ext": 0.0}
    g_sum = [0.0, 0.0, 0.0]
    drag_max = 0.0
    trans_sum = 0.0

    for t in range(1, YEARS + 1):
        # 二产→三产 滞后传导：取前 1..3 年的超额二产增速
        trans_raw = 0.0
        for k in range(1, 4):
            if t - k >= 1:
                trans_raw += lags[k - 1] * excess_hist[t - k - 1]
        trans = lam * rho_scale * trans_raw

        drag_t = drag if t >= 2 else 0.0  # 配套欠账滞后一年显现

        g1 = b1 + e1
        g2 = ext * (b2 + e2 + s12 - drag_t)
        g3 = ext * (b3 + e3 + s13) + trans

        # 上限截断（并按比例分摊来源分解）
        raw = [g1, g2, g3]
        caps = [cap1, cap2, cap3]
        g = []
        comp = []
        for i in range(3):
            if i == 0:
                base_i, self_i, spill_i, tr_i = b1 * ext, e1 * ext, 0.0, 0.0
            elif i == 1:
                base_i = (b2 - drag_t) * ext
                self_i = e2 * ext
                spill_i = s12 * ext
                tr_i = 0.0
            else:
                base_i = b3 * ext
                self_i = e3 * ext
                spill_i = s13 * ext
                tr_i = trans
            gi = raw[i]
            if gi > caps[i] and gi > 0:
                scale_c = caps[i] / gi
                base_i, self_i, spill_i, tr_i = base_i * scale_c, self_i * scale_c, spill_i * scale_c, tr_i * scale_c
                gi = caps[i]
            g.append(gi)
            comp.append({"inertia": base_i, "self": self_i, "spill": spill_i, "trans": tr_i})
            # ext 效应 = 实测 - (未含 ext 的四项) ，不单列，直接并对齐到实测
            comp[-1]["ext"] = gi - (base_i + self_i + spill_i + tr_i)

        for i in range(3):
            v[i] = v[i] * (1.0 + g[i])
            g_sum[i] += g[i]
        total = sum(v)
        raw_total = total
        shares = [100.0 * x / total for x in v]
        prev_total = years[-1]["gdp"]
        years.append({
            "year": BASE_YEAR + t,
            "v": [_round(x, 4) for x in v],
            "shares": [_round(x, 4) for x in shares],
            "gdp": _round(total, 4),
            "g": [_round(x, 8) for x in g],
            "gdp_growth": _round(total / prev_total - 1.0, 8),
            "decomp": {k: _round(x, 8) for k, x in comp[2].items()},
            "drag": _round(drag_t, 8),
            "transmission": _round(trans, 8),
        })
        excess_hist.append(max(0.0, g[1] - b2))
        drag_max = max(drag_max, drag_t)
        trans_sum += trans
        for k in ("inertia", "self", "spill", "trans", "ext"):
            decomp_sum[k] += comp[2].get(k, 0.0)

    final = years[-1]
    multiples = [v[i] / BASE_V0[i] for i in range(3)]
    gdp_cagr = cagr_newton(raw_total / total0)
    avg_g = [g_sum[i] / YEARS for i in range(3)]
    avg_decomp = {k: decomp_sum[k] / YEARS for k in decomp_sum}

    # ---- 协同四把尺：只给四态，不打分、不排名、不和 1:5:4 比“达标” ----
    g2_last = final["g"][1]
    g3_last = final["g"][2]

    # 阈值 2026-12-29 由张凌拍板改为“可达的相对判据”（原 <3% / <1.15 在默认参数下不可达，红队指出）
    if g2_last < 0.055 or multiples[1] < 1.40:
        c1 = ("警惕", "二产发动机偏弱：2032 年增速 %.1f%%、七年只有 %.2f 倍（低于 5.5%% 或不到四成）。此时三产占比若上升，要防“被动升占比”。" % (g2_last * 100, multiples[1]))
    elif g2_last >= 0.075 and multiples[1] >= 1.60:
        c1 = ("高兴", "二产还在健康扩张：2032 年增速 %.1f%%，绝对值是 2025 年的 %.2f 倍。" % (g2_last * 100, multiples[1]))
    else:
        c1 = ("好奇", "二产增速不算低也不算强：2032 年 %.1f%%，绝对值是 2025 年的 %.2f 倍。要看这股劲是市场给的还是投入堆的。" % (g2_last * 100, multiples[1]))

    if gdp_cagr < 0.055 or multiples[0] < 1.35:
        c2 = ("警惕", "总盘子年均 %.2f%%、一产绝对值是 2025 年的 %.2f 倍——跑不赢 2025 年实绩（5.5%%）或一产七年增不到三成五，家底和饭碗都紧。" % (gdp_cagr * 100, multiples[0]))
    elif gdp_cagr >= 0.07 and multiples[0] >= 1.40:
        c2 = ("高兴", "总盘子年均 %.2f%%，一产绝对值是 2025 年的 %.2f 倍：蛋糕在变大，农业也没塌。" % (gdp_cagr * 100, multiples[0]))
    else:
        c2 = ("好奇", "总盘子年均 %.2f%%，一产绝对值是 2025 年的 %.2f 倍——不算差，也没多宽裕。" % (gdp_cagr * 100, multiples[0]))

    trans_share = (avg_decomp["trans"] / avg_g[2]) if avg_g[2] > 1e-9 else 0.0
    if trans_share >= 0.25:
        c3 = ("高兴", "三产年均增速里有 %.0f%% 来自工业扩张的滞后传导——三产是从实体经济里长出来的。" % (trans_share * 100))
    elif a3 >= 60 and trans_share < 0.15:
        c3 = ("警惕", "三产增长主要靠直接投入堆起来（工业传导只占 %.0f%%）；投入退坡后未必站得住。" % (trans_share * 100))
    else:
        c3 = ("好奇", "三产增长中工业传导约占 %.0f%%，其余来自自身投入与惯性。传导量还小，要看后续几年接不接得上。" % (trans_share * 100))

    if drag_max > 0.005:
        c4 = ("警惕", "工业冲得太快、三产配套欠账，反过来给二产踩了刹车：最大拖累 %.1f 个百分点/年。应先补配套再提速。" % (drag_max * 100))
    elif max(a1, a2, a3) >= 80:
        c4 = ("警惕", "单一方向押上八成的推动力，结构风险高度集中。")
    else:
        c4 = ("高兴", "三方向投入分散、无单一要素撞顶，配套承载约束没有触发。")

    criteria = [
        {"id": "engine", "name": CRITERIA_NAMES[0], "state": c1[0], "text": c1[1]},
        {"id": "base", "name": CRITERIA_NAMES[1], "state": c2[0], "text": c2[1]},
        {"id": "chain", "name": CRITERIA_NAMES[2], "state": c3[0], "text": c3[1]},
        {"id": "cost", "name": CRITERIA_NAMES[3], "state": c4[0], "text": c4[1]},
    ]
    # “不知道”是合法输出：就业与收入没有县级同口径公开数据，明确不判断
    criteria_gap = {
        "id": "jobs",
        "name": "就业与收入",
        "state": "不知道",
        "text": "县级三次产业就业人数与工资暂无同口径公开数据（null）。不编造、不判断——这是合法输出。",
    }

    ret = {
        "meta": {
            "model": MODEL_NAME,
            "version": MODEL_VERSION,
            "data_version": "data.v12.20261229",
            "seed": inp.get("seed", 20261229),
        },
        "inputs": {
            "allocation": alloc,
            "ext": ext_label,
            "rho": rho,
        },
        "params_sha": params_sha(p, inp),
        "base": {
            "year": BASE_YEAR,
            "v": [float(x) for x in BASE_V0],
            "shares": [_round(100.0 * x / total0, 4) for x in BASE_V0],
            "gdp": _round(total0, 4),
            "source": "2025年博罗国民经济和社会发展统计公报（A 级·快报数）",
        },
        "reference_line": {
            "shares": REFERENCE_LINE,
            "label": "1:5:4 = 10:50:40",
            "type": "reference_scenario",
            "grade": "C/D",
            "note": "2032 年结构愿望，仅作参照虚线；不入目标函数、不作约束、不计算达标概率或差距得分。",
        },
        "years": years,
        "final": {
            "year": BASE_YEAR + YEARS,
            "v": final["v"],
            "shares": final["shares"],
            "multiples": [_round(x, 4) for x in multiples],
            "gdp": final["gdp"],
            "gdp_cagr": _round(gdp_cagr, 8),
            "avg_g": [_round(x, 8) for x in avg_g],
            "last_g": final["g"],
        },
        "decomp_avg": {k: _round(x, 8) for k, x in avg_decomp.items()},
        "trans_share": _round(trans_share, 6),
        "criteria": criteria,
        "criteria_gap": criteria_gap,
        "flags": {
            "drag_max": _round(drag_max, 6),
            "trans_share": _round(trans_share, 6),
            "g1_cap_hit": bool(any((y["g"][0] or 0.0) >= cap1 - 1e-12 for y in years[1:])),
        },
        "notes": [
            "金额为 2025 年现价基数按模型增速外推，只在“2025 年不变价结构”的简化口径下比较份额；不含相对价格变动。",
            "全部参数为 D 级模型设定（非实证估计），结果不是预测，只给条件与区间。",
        ],
    }
    if include_raw:
        ret["raw"] = {
            "v": [float(x) for x in v],
            "shares": [float(x) for x in shares],
            "g": [float(x) for x in g],
            "gdp": float(raw_total),
            "gdp_cagr": float(gdp_cagr),
            "multiples": [float(x) for x in multiples],
            "avg_g": [float(x) for x in avg_g],
            "decomp_avg": {k: float(x) for k, x in avg_decomp.items()},
        }
    return ret


def canonical_json(obj: Any) -> str:
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


if __name__ == "__main__":
    import sys

    out = simulate()
    print(json.dumps(out, ensure_ascii=False, indent=2) if len(sys.argv) < 2 else canonical_json(out))