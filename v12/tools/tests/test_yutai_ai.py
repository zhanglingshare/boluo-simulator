#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""yutai_ai.py 单测：3 个坏草稿必须被三道代码硬闸当场拦下；好草稿通过；ledger-stats 正确。

跑法：python3 v12/tools/tests/test_yutai_ai.py
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent  # v12/
CLI = ROOT / "tools" / "yutai_ai.py"


class TestYutaiCli(unittest.TestCase):
    def setUp(self) -> None:
        self.rt = Path(tempfile.mkdtemp(prefix="yutai_rt_"))

    def tearDown(self) -> None:
        shutil.rmtree(self.rt, ignore_errors=True)

    def run_cli(self, *args: str):
        return subprocess.run([sys.executable, str(CLI), "--runtime", str(self.rt), *args],
                              capture_output=True, text=True)

    def _make_task(self) -> str:
        res = self.run_cli("draft", "--template", "yanpan_public", "--out", str(self.rt / "draft.json"))
        self.assertEqual(res.returncode, 0, res.stderr)
        return json.loads(res.stdout)["task_id"]

    def test_health(self):
        res = self.run_cli("health")
        self.assertEqual(res.returncode, 0, res.stderr)
        d = json.loads(res.stdout)
        self.assertTrue(d["ok"])
        self.assertEqual(d["corpus_policy"], "public_only")
        self.assertFalse(d["gateway_configured"])

    def test_retrieve_refuses_private_corpus(self):
        res = self.run_cli("retrieve", "--corpus", "yutai-docs", "--query", "规上工业")
        self.assertEqual(res.returncode, 2)
        self.assertIn("拒绝", res.stdout)

    def test_retrieve_public_only(self):
        res = self.run_cli("retrieve", "--corpus", "public_only", "--query", "规上工业 增加值", "--topk", "3")
        self.assertEqual(res.returncode, 0, res.stderr)
        d = json.loads(res.stdout)
        self.assertTrue(d["ok"])
        self.assertGreaterEqual(len(d["hits"]), 1)
        self.assertTrue(all(h["grade"] == "A" for h in d["hits"]))

    def test_good_draft_passes(self):
        tid = self._make_task()
        good = {
            "summary": "按默认均衡盘（工业45点、三产35点、农业20点），2032 年三次产业份额约 8.8:58.7:32.5，GDP 年均 7.9%。二产在扩张、一产没塌，但三产增长里工业滞后传导占比仅约 14%，链条成色一般。就业与收入缺少同口径数据，无法判断。",
            "findings": [
                {"fact_id": "F001", "claim": "2025 年 GDP 为 1005.45 亿元（公报 A 级快报数）。"},
                {"fact_id": "F005", "claim": "2025 年三次产业结构 10.7:54.6:34.7。"}
            ],
            "number_checks": [{"name": "final.shares[2]", "value": 32.5, "source": "metrics"}],
            "missing": ["县级三次产业就业人数（null）"],
            "warnings": ["全部参数为 D 级模型设定，结果不是预测"],
            "candidate_changes": []
        }
        rp = self.rt / "reply_good.txt"
        rp.write_text(json.dumps(good, ensure_ascii=False), encoding="utf-8")
        res = self.run_cli("receive", tid, "--from", str(rp))
        self.assertEqual(res.returncode, 0, res.stdout + res.stderr)
        out = json.loads(res.stdout)
        self.assertEqual(out["code_gate"], "pass")
        self.assertEqual(out["auto_rewrite"], False)
        self.assertTrue((self.rt / "inbox" / tid / "result.json").exists())

    def test_bad_draft_wrong_number_rejected(self):
        tid = self._make_task()
        bad = {"summary": "按当前推动力，三产占比有 38.6% 的机会超过二产。",
               "findings": [{"fact_id": "F005", "claim": "2025 年结构 10.7:54.6:34.7。"}],
               "number_checks": [], "missing": [], "warnings": [], "candidate_changes": []}
        rp = self.rt / "reply_bad_num.txt"
        rp.write_text(json.dumps(bad, ensure_ascii=False), encoding="utf-8")
        res = self.run_cli("receive", tid, "--from", str(rp))
        self.assertEqual(res.returncode, 3)
        out = json.loads(res.stdout)
        self.assertEqual(out["code_gate"], "reject")
        self.assertTrue(any("38.6" in v["detail"] and v["gate"] == "numbers" for v in out["violations"]))

    def test_bad_draft_fake_evidence_rejected(self):
        tid = self._make_task()
        bad = {"summary": "根据 doc-999#p9 的统计，三产增速偏低是主要问题。",
               "findings": [{"fact_id": "doc-999#p9", "claim": "三产增速 2.7%。"}],
               "number_checks": [], "missing": [], "warnings": [], "candidate_changes": []}
        rp = self.rt / "reply_bad_evid.txt"
        rp.write_text(json.dumps(bad, ensure_ascii=False), encoding="utf-8")
        res = self.run_cli("receive", tid, "--from", str(rp))
        self.assertEqual(res.returncode, 3)
        out = json.loads(res.stdout)
        self.assertTrue(any("doc-999#p9" in v["detail"] and v["gate"] == "evidence" for v in out["violations"]))

    def test_bad_draft_schema_and_banned_rejected(self):
        tid = self._make_task()
        bad = {"summary": "建议把三产推动力调到 60 点，大家押注三产。",
               "findings": [{"fact_id": "F029", "claim": "前三季度三产增加值 223.17 亿元。"}],
               "number_checks": [], "missing": [], "warnings": [],
               "candidate_changes": [{"param": "eta[2]", "from": 0.0008, "to": 0.002, "auto_apply": True}]}
        rp = self.rt / "reply_bad_schema.txt"
        rp.write_text(json.dumps(bad, ensure_ascii=False), encoding="utf-8")
        res = self.run_cli("receive", tid, "--from", str(rp))
        self.assertEqual(res.returncode, 3)
        out = json.loads(res.stdout)
        det = " ".join(v["detail"] for v in out["violations"])
        self.assertIn("candidate_changes", det)
        self.assertIn("违禁词", det)
        self.assertIn("auto_apply", det)

    def test_ledger_stats_empty_and_after(self):
        res = self.run_cli("ledger-stats")
        d = json.loads(res.stdout)
        self.assertEqual(d["n"], 0)
        self.assertIsNone(d["metrics"]["review_intercept_rate"])
        tid = self._make_task()
        good = {"summary": "二产扩张健康，三产链条一般。", "findings": [{"fact_id": "F001", "claim": "GDP 1005.45 亿元。"}],
                "number_checks": [], "missing": ["就业数据"], "warnings": [], "candidate_changes": []}
        rp = self.rt / "r1.txt"; rp.write_text(json.dumps(good, ensure_ascii=False), encoding="utf-8")
        self.run_cli("receive", tid, "--from", str(rp))
        tid2 = self._make_task()
        bad = {"summary": "三产有 38.6% 机会。"}
        rp2 = self.rt / "r2.txt"; rp2.write_text(json.dumps(bad, ensure_ascii=False), encoding="utf-8")
        self.assertEqual(self.run_cli("receive", tid2, "--from", str(rp2)).returncode, 3)
        res = self.run_cli("ledger-stats", "--out", str(self.rt / "ledger_summary.json"))
        d = json.loads(res.stdout)
        self.assertEqual(d["n"], 2)
        self.assertAlmostEqual(d["metrics"]["review_intercept_rate"], 0.5)
        self.assertEqual(d["metrics"]["unconfirmed_items"], 1)


if __name__ == "__main__":
    unittest.main(verbosity=2)