#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Python ↔ JS 模型逐位对拍 + 模型不变量单测。

跑法：python3 v12/tests/test_coord2032.py
"""
from __future__ import annotations

import json
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent  # v12/
sys.path.insert(0, str(ROOT / "model"))

import coord2032 as M  # noqa: E402

SCENARIOS = [
    ("默认均衡", {"allocation": {"agri": 20, "ind": 45, "srv": 35}, "ext": "平", "rho": 0.55}),
    ("工业优先", {"allocation": {"agri": 10, "ind": 70, "srv": 20}, "ext": "平", "rho": 0.55}),
    ("三产补短板", {"allocation": {"agri": 15, "ind": 30, "srv": 55}, "ext": "平", "rho": 0.55}),
    ("农业全押", {"allocation": {"agri": 90, "ind": 5, "srv": 5}, "ext": "平", "rho": 0.55}),
    ("弱景气低协同", {"allocation": {"agri": 30, "ind": 50, "srv": 20}, "ext": "弱", "rho": 0.35}),
    ("强景气高协同", {"allocation": {"agri": 10, "ind": 40, "srv": 50}, "ext": "强", "rho": 0.75}),
    ("单押工业极端", {"allocation": {"agri": 0, "ind": 90, "srv": 10}, "ext": "平", "rho": 0.55}),
]

JS_RUNNER = r"""
const M = require(process.argv[1]);
const scenarios = JSON.parse(process.argv[2]);
const out = scenarios.map(s => {
  const r = M.simulate(s.inputs, undefined, true);
  return r.raw;
});
process.stdout.write(JSON.stringify(out));
"""


def _flat(obj, prefix=""):
    """把嵌套 dict/list 展平成 path->value（只保留数字）。"""
    items = {}
    if isinstance(obj, dict):
        for k, v in obj.items():
            items.update(_flat(v, prefix + "/" + str(k)))
    elif isinstance(obj, list):
        for i, v in enumerate(obj):
            items.update(_flat(v, prefix + "/%d" % i))
    elif isinstance(obj, bool):
        pass
    elif isinstance(obj, (int, float)):
        items[prefix] = float(obj)
    return items


class TestParity(unittest.TestCase):
    def test_python_js_parity(self):
        node = "node"
        js_path = str(ROOT / "assets" / "coord2032.js")
        payload = json.dumps([{"name": n, "inputs": i} for n, i in SCENARIOS], ensure_ascii=False)
        res = subprocess.run([node, "-e", JS_RUNNER, js_path, payload], capture_output=True, text=True)
        self.assertEqual(res.returncode, 0, res.stderr)
        js_raw = json.loads(res.stdout)
        self.assertEqual(len(js_raw), len(SCENARIOS))
        max_diff = 0.0
        worst = ""
        for (name, inp), js in zip(SCENARIOS, js_raw):
            py = M.simulate(inp, include_raw=True)["raw"]
            a, b = _flat(py), _flat(js)
            self.assertEqual(set(a), set(b), "key mismatch in " + name)
            for k in a:
                d = abs(a[k] - b[k])
                if d > max_diff:
                    max_diff, worst = d, name + k
        print("\n[parity] scenarios=%d max|Δ| = %.3e (%s)" % (len(SCENARIOS), max_diff, worst))
        self.assertLess(max_diff, 1e-9)

    def test_criteria_and_states_enums(self):
        allowed = {"高兴", "警惕", "好奇", "不知道"}
        r = M.simulate()
        self.assertEqual(len(r["criteria"]), 4)
        for c in r["criteria"]:
            self.assertIn(c["state"], allowed)
        self.assertEqual(r["criteria_gap"]["state"], "不知道")

    def test_allocation_validation(self):
        with self.assertRaises(ValueError):
            M.simulate({"allocation": {"agri": 30, "ind": 45, "srv": 35}})
        with self.assertRaises(ValueError):
            M.simulate({"allocation": {"agri": -5, "ind": 60, "srv": 45}})

    def test_determinism(self):
        a = json.dumps(M.simulate(), ensure_ascii=False, sort_keys=True)
        b = json.dumps(M.simulate(), ensure_ascii=False, sort_keys=True)
        self.assertEqual(a, b)

    def test_target_not_in_objective(self):
        """结构愿望不参与计算：参考线只作为常量出现在 reference_line 字段；删掉它不影响任何数字。"""
        r = M.simulate(include_raw=True)
        raw = r["raw"]
        # 人为改参考线，结果必须原样
        M.REFERENCE_LINE[:] = [50.0, 30.0, 20.0]
        try:
            r2 = M.simulate(include_raw=True)
        finally:
            M.REFERENCE_LINE[:] = [10.0, 50.0, 40.0]
        self.assertEqual(raw, r2["raw"])

    def test_shares_sum_to_100(self):
        for name, inp in SCENARIOS:
            r = M.simulate(inp)
            for y in r["years"]:
                self.assertAlmostEqual(sum(y["shares"]), 100.0, places=2, msg=name + str(y["year"]))

    def test_weak_growth_no_154_by_default(self):
        """默认均衡情景不会自动被拉到 40% 三产——模型不追目标。"""
        r = M.simulate()
        self.assertLess(r["final"]["shares"][2], 40.0)

    def test_drag_triggered_when_service_starved(self):
        starved = M.simulate({"allocation": {"agri": 10, "ind": 80, "srv": 10}})
        self.assertGreater(starved["flags"]["drag_max"], 0.005)
        self.assertEqual(starved["criteria"][3]["state"], "警惕")

    def test_single_push_warning(self):
        r = M.simulate({"allocation": {"agri": 10, "ind": 85, "srv": 5}})
        self.assertEqual(r["criteria"][3]["state"], "警惕")

    def test_warning_reachable_after_threshold_change(self):
        """2026-12-29 张凌拍板改阈值后：四把尺子的“警惕”都必须可达（默认参数网格）。"""
        seen = set()
        for a1 in range(0, 101, 10):
            for a2 in range(0, 101 - a1, 10):
                a3 = 100 - a1 - a2
                for ext in ("弱", "平", "强"):
                    r = M.simulate({"allocation": {"agri": a1, "ind": a2, "srv": a3}, "ext": ext, "rho": 0.35})
                    for c in r["criteria"]:
                        if c["state"] == "警惕":
                            seen.add(c["id"])
        self.assertEqual(seen, {"engine", "base", "chain", "cost"})

    def test_default_states_unchanged_after_threshold_change(self):
        r = M.simulate()
        self.assertEqual([c["state"] for c in r["criteria"]], ["高兴", "高兴", "好奇", "高兴"])


if __name__ == "__main__":
    unittest.main(verbosity=2)