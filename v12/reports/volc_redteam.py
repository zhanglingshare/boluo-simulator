#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""用火山方舟免费链（allow_paid=False）对 v12 模型做一次外部红队复核。
只走免费额度，不产生任何付费；结果写 reports/volc_redteam.json（仅供参考，是否改参数由张凌拍板）。
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, "/Users/pro/.ling")
import freefirst as ff  # noqa: E402

ROOT = Path(__file__).resolve().parent  # v12/reports

SYS = "你是苛刻的量化建模红队，专挑计量与结构假设的毛病。只输出一个 JSON 对象，不要解释、不要 markdown。"

PROMPT = """请红队复核下面这个县域三次产业结构“正推模拟器”的设定（博罗县，2025 年基数：一产 107.44 / 二产 549.01 / 三产 349.00 亿元，结构 10.7:54.6:34.7，GDP 1005.45 亿元）。目标是让普通人用“100 点推动力”玩，不做预测、不做优化求解；结构愿望 1:5:4 只作参照虚线，不进目标函数。

模型（T=7 年，2026–2032）：
g1 = b1 + η1·a1
g2 = ext·(b2 + η2·a2 + σ12·a1·ρ/ρ0 − drag_t)
g3 = ext·(b3 + η3·a3 + σ13·a1·ρ/ρ0) + λ·(ρ/ρ0)·Σ_{k=1..3} w_k·max(0, g2_{t−k} − b2)
drag_t = min(2.0pp, 0.05pp·max(0, 0.6·a2 − a3))，t≥2 才生效
g_i 上限 8% / 15% / 20%；a1+a2+a3 = 100（玩家分配的三业推动力点数）；ext ∈ {0.85, 1.0, 1.12}；ρ ∈ {0.35, 0.55, 0.75}，ρ0=0.55。
参数（全部 D 级设定）：b=(4.0%, 5.0%, 2.5%)；η=(0.05, 0.08, 0.08) 个百分点/点；σ12=0.02, σ13=0.03 百分点/点；λ=0.35；w=(0.30, 0.35, 0.35)。
默认盘 a=(20,45,35)、ext=1.0、ρ=0.55 → 2032 结构 8.8:58.7:32.5，GDP 年均 7.89%，三产增长中工业传导份额 14.4%。
四把尺子（只给 高兴/警惕/好奇/不知道 四态，不打分）：①二产引擎（g2<3% 或倍数<1.15 警惕；g2≥6% 且倍数≥1.3 高兴）；②家底与饭碗（m1<1 警惕；GDP年均≥6% 且 m1≥1.2 高兴；GDP年均<4% 警惕）；③链条成色（传导份额≥0.25 高兴；a3≥60 且传导<0.15 警惕）；④投入代价（drag_max>0.5pp 或 max(a)≥80 警惕）。

请只输出 JSON：{"verdict":"可信度低|中|高","top_risks":["..."],"must_fix":["..."],"suggested_param_changes":[{"param":"...","from":"...","to":"...","why":"..."}],"what_to_say_to_public":"一句给普通观众的大白话提醒","danger_of_154_if_hardened":"若把 1:5:4 当硬目标会出什么问题"}"""


def main() -> int:
    res = ff.chat(prompt=PROMPT, system=SYS, kind="text", max_tokens=1400, temperature=0.3,
                  allow_paid=False, tag="boluo-v12-redteam")
    text = res if isinstance(res, str) else json.dumps(res, ensure_ascii=False, default=str)
    out = {"tag": "boluo-v12-redteam", "allow_paid": False, "raw": text}
    try:
        import re
        m = re.search(r"\{[\s\S]*\}", text)
        out["json"] = json.loads(m.group(0)) if m else None
    except Exception as e:  # noqa: BLE001
        out["json"] = None
        out["parse_error"] = str(e)
    (ROOT / "volc_redteam.json").write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(text[:2500])
    return 0


if __name__ == "__main__":
    sys.exit(main())