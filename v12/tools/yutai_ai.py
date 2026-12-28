#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""yutai_ai.py —— 博罗 v12 的「宇泰内网 AI 生产线」薄封装 CLI（纯标准库，outbox 文件投递后端）

设计要点（与张凌确认过）：
- 博罗公开站永久 `--corpus public_only`：只检索公开公报语料，拒绝 yutai-docs 私有索引与 R01–R05。
  宇泰私有产线的草稿只在宇泰内网闭环，不回流本仓库、不贴进公网页面。
- 数字正确性先用本地代码三道硬闸（不靠 LLM）：
  ① 数字白名单：草稿里出现 metrics/facts 之外的数字（如 38.6%）一律拒收；
  ② 证据 ID 白名单：编造的 doc-999#p9 / F999 一律拒收；
  ③ Schema / 越权 / 违禁词：candidate_changes 非空，或出现 押注/对赌/对答案/排名/达标率/综合分/设计者 一律拒收。
- 通过三道硬闸才谈语义复核（verify.json 里 code_gate / semantic_gate 分开记，auto_rewrite 永远 false）。
- 只回流“五硬指标”的纯统计元数据：证据覆盖率、数字一致率、未确认项数量、复核拦截率、人工改动率。
  没有真实运行样本时 ledger-stats 输出 n=0，不许编造。
- 后端：`outbox`（默认，文件投递，供人手粘贴到内网 AI 或内网脚本轮询）
        `gateway`（保留：HCY02 远端网关开放 text 通道后，把 --gateway-url 打上即可切换；本仓库不含任何密钥）。

用法见 --help。
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

ROOT = Path(__file__).resolve().parent.parent          # v12/
DATA = ROOT / "data"
DEFAULT_RUNTIME = ROOT / "tools" / "_runtime"
TZ = timezone(timedelta(hours=8))

BANNED_WORDS = ["押注", "对赌", "对答案", "排名", "达标率", "综合分", "设计者", "打分"]
ALLOWED_CORPUS = {"public_only"}
REQUIRED_REPLY_KEYS = ["summary", "findings", "number_checks", "missing", "warnings"]
OPTIONAL_REPLY_KEYS = ["candidate_changes", "sources"]


def now_iso() -> str:
    return datetime.now(TZ).strftime("%Y-%m-%dT%H:%M:%S+08:00")


def load_json(p: Path) -> Any:
    return json.loads(p.read_text(encoding="utf-8"))


def sha256_text(s: str) -> str:
    return hashlib.sha256(s.encode("utf-8")).hexdigest()


def load_facts() -> Dict[str, Any]:
    return load_json(DATA / "facts.json")


def load_metrics() -> Dict[str, Any]:
    return load_json(DATA / "metrics_default.json")


def fact_ids(facts: Dict[str, Any]) -> set:
    ids = {r["id"] for r in facts.get("records", [])}
    ids |= {r["id"] for r in facts.get("targets", [])}
    return ids


# ---------------- 三道代码硬闸 ----------------
NUM_RE = re.compile(r"\d+(?:\.\d+)?")
ID_RE = re.compile(r"(doc-\d+#p\d+|F\d{3,4}|T\d{3,4})")
YEAR_RE = re.compile(r"\b(19|20)\d{2}\b")


def _flatten_numbers(obj: Any, bag: set) -> None:
    if isinstance(obj, dict):
        for v in obj.values():
            _flatten_numbers(v, bag)
    elif isinstance(obj, list):
        for v in obj:
            _flatten_numbers(v, bag)
    elif isinstance(obj, bool):
        return
    elif isinstance(obj, (int, float)):
        x = float(obj)
        bag.add(round(x, 4))
        bag.add(round(x * 100, 2))
        bag.add(round(x, 2))
    elif isinstance(obj, str):
        for m in NUM_RE.findall(obj):
            bag.add(round(float(m), 4))


def allowed_numbers(facts: Dict[str, Any], metrics: Dict[str, Any]) -> set:
    bag: set = set()
    _flatten_numbers(metrics, bag)
    for r in facts.get("records", []) + facts.get("targets", []):
        _flatten_numbers(r.get("value"), bag)
    # 结构性常数：0–100 的整数（推动力刻度、百分比坐标轴、年份差等）
    for i in range(0, 101):
        bag.add(float(i))
    return bag


def extract_candidate_numbers(text: str) -> List[float]:
    """抽出草稿里需要被白名单核验的数字：剔除证据 ID、年份、日期、序号标记。"""
    t = ID_RE.sub(" ", text)
    t = YEAR_RE.sub(" ", t)
    t = re.sub(r"[（(]\s*(?:注|来源|引)\s*\d+\s*[)）]", " ", t)
    return [float(m) for m in NUM_RE.findall(t)]


def gate_numbers(text: str, allowed: set, tol: float = 0.051) -> List[str]:
    bad = []
    for x in extract_candidate_numbers(text):
        ok = any(abs(x - a) <= max(tol, abs(a) * 1e-3) for a in allowed)
        if not ok:
            bad.append("数字不在白名单：%s" % (("%g" % x)))
    return sorted(set(bad))


def gate_evidence(text: str, ids: set) -> List[str]:
    bad = []
    for m in ID_RE.findall(text):
        if m not in ids:
            bad.append("证据 ID 不在白名单：%s" % m)
    return sorted(set(bad))


def gate_schema(text: str) -> Tuple[List[str], Optional[Dict[str, Any]]]:
    """若 text 是 JSON：校验键与 candidate_changes。若纯文本：只做违禁词检查。"""
    bad: List[str] = []
    parsed: Optional[Dict[str, Any]] = None
    stripped = text.strip()
    if stripped.startswith("{"):
        try:
            parsed = json.loads(stripped)
        except Exception as e:  # noqa: BLE001
            bad.append("JSON 结构无法解析：%s" % str(e)[:80])
            parsed = None
    if isinstance(parsed, dict):
        for k in REQUIRED_REPLY_KEYS:
            if k not in parsed:
                bad.append("缺少必备字段：%s" % k)
        extra = set(parsed) - set(REQUIRED_REPLY_KEYS) - set(OPTIONAL_REPLY_KEYS)
        if extra:
            bad.append("出现未授权字段：%s" % ",".join(sorted(extra)))
        cc = parsed.get("candidate_changes") or []
        if cc:
            bad.append("candidate_changes 非空（%d 条）：只能进待确认清单，不得自动改参数/阈值/权重" % len(cc))
            for c in cc:
                if isinstance(c, dict) and c.get("auto_apply"):
                    bad.append("出现 auto_apply：越权")
    for w in BANNED_WORDS:
        if w in text:
            bad.append("违禁词：%s" % w)
    return sorted(set(bad)), parsed


def run_gates(text: str, facts: Dict[str, Any], metrics: Dict[str, Any]) -> Dict[str, Any]:
    allowed = allowed_numbers(facts, metrics)
    g1 = gate_numbers(text, allowed)
    g2 = gate_evidence(text, fact_ids(facts))
    g3, parsed = gate_schema(text)
    violations = [{"gate": "numbers", "detail": x} for x in g1] + \
                 [{"gate": "evidence", "detail": x} for x in g2] + \
                 [{"gate": "schema", "detail": x} for x in g3]
    return {
        "passed": len(violations) == 0,
        "violations": violations,
        "code_gate": "pass" if not violations else "reject",
        "semantic_gate": "not_run",
        "auto_rewrite": False,
        "metrics_sha": sha256_text(json.dumps(metrics, ensure_ascii=False, sort_keys=True)),
        "checked_at": now_iso(),
        "n_numbers_checked": len(extract_candidate_numbers(text)),
    }


# ---------------- 子命令 ----------------
def cmd_health(args: argparse.Namespace) -> int:
    rt = Path(args.runtime)
    outbox = rt / "outbox"
    inbox = rt / "inbox"
    pending = [d.name for d in outbox.iterdir() if d.is_dir() and not (d / "reply.txt").exists()] if outbox.exists() else []
    done = [d.name for d in inbox.iterdir() if d.is_dir()] if inbox.exists() else []
    print(json.dumps({
        "ok": True,
        "backend": args.backend,
        "gateway_configured": False,
        "corpus_policy": "public_only",
        "runtime": str(rt),
        "pending_outbox": len(pending),
        "inbox_results": len(done),
        "notes": "默认 outbox 文件投递；gateway 通道待 HCY02 开放 text 后再启用（本仓库不含密钥）。"
    }, ensure_ascii=False, indent=2))
    return 0


def cmd_retrieve(args: argparse.Namespace) -> int:
    if args.corpus != "public_only":
        print(json.dumps({"ok": False, "error": "拒绝：博罗公开站永久只允许 --corpus public_only；私有索引请在内网闭环。"}, ensure_ascii=False))
        return 2
    facts = load_facts()
    q = (args.query or "").strip()
    if not q:
        print(json.dumps({"ok": False, "error": "query 不能为空"}, ensure_ascii=False))
        return 2
    toks = [t for t in re.split(r"[\s,，。；;、]+", q) if t]
    scored = []
    for r in facts["records"] + facts.get("targets", []):
        hay = " ".join(str(r.get(k, "")) for k in ("id", "indicator", "period", "quote", "note", "unit"))
        s = sum(1 for t in toks if t in hay)
        if s > 0:
            scored.append((s, r))
    scored.sort(key=lambda x: (-x[0], x[1]["id"]))
    hits = [{"id": r["id"], "indicator": r["indicator"], "value": r["value"], "unit": r["unit"],
             "period": r["period"], "grade": r["grade"], "url": r["url"], "publish_date": r["publish_date"],
             "quote": r["quote"], "score": s} for s, r in scored[: args.topk]]
    out = {"ok": True, "corpus": "public_only", "query": q, "topk": args.topk, "hits": hits,
           "note": "只检索公开公报账本（A 级）；未命中不代表不存在，只代表公开语料里没有。"}
    txt = json.dumps(out, ensure_ascii=False, indent=2)
    if args.out:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text(txt, encoding="utf-8")
    print(txt)
    return 0


def cmd_draft(args: argparse.Namespace) -> int:
    if args.corpus != "public_only":
        print(json.dumps({"ok": False, "error": "拒绝：只允许 --corpus public_only"}, ensure_ascii=False))
        return 2
    req = load_json(Path(args.input)) if args.input else {}
    metrics = load_metrics()
    facts = load_facts()
    rt = Path(args.runtime)
    if req.get("task_id"):
        task_id = req["task_id"]
    else:
        # 秒级时间戳会撞车（同一秒连开两单）：加 4 位随机尾巴，目录已存在就重试
        import secrets
        while True:
            task_id = "task-" + datetime.now(TZ).strftime("%Y%m%d-%H%M%S") + "-" + secrets.token_hex(2)
            if not (rt / "outbox" / task_id).exists():
                break
    box = rt / "outbox" / task_id
    box.mkdir(parents=True, exist_ok=True)
    ms = sha256_text(json.dumps(metrics, ensure_ascii=False, sort_keys=True))
    envelope = {
        "task_id": task_id,
        "request_type": req.get("request_type", "yanpan_public"),
        "template": args.template,
        "question": req.get("question", "根据 metrics（只准用这里的数字）和 facts（只准引用其中的 F 编号），写一段不超过 200 字的公开研判：说清协同成色、主要风险、哪些不能判断。"),
        "inputs": {"metrics_sha": ms, "metrics": metrics, "facts_ids": sorted(fact_ids(facts))[:50]},
        "expected_output": {
            "schema": {"summary": "str", "findings": [{"fact_id": "F0xx", "claim": "str"}], "number_checks": [{"name": "str", "value": "number", "source": "metrics"}],
                       "missing": ["str"], "warnings": ["str"], "candidate_changes": []},
            "must_cite_sources": True, "no_new_numbers": True, "no_rule_changes": True,
        },
        "forbidden": ["编造数字", "编造证据ID", "改参数/阈值/权重", "押注/对赌/对答案/排名/达标率/综合分", "在正文署名", "引用 yutai-docs 私有索引"],
        "constraints": {"must_cite_sources": True, "no_new_numbers": True, "no_rule_changes": True},
        "created_at": now_iso(),
    }
    (box / "request.json").write_text(json.dumps(envelope, ensure_ascii=False, indent=2), encoding="utf-8")
    prompt = [
        "【任务信封 task_id=%s】" % task_id,
        "你是宇泰内网 AI 的「初稿工序」（GLM-4.5-Air）。请只根据下面的 metrics 数字与 facts 证据写公开研判。",
        "硬规则：不得使用 metrics 之外的任何数字；证据只准写 F/T 编号；找不到的写“无法确认”；候选修改一律放 candidate_changes 且不得自动生效。",
        "",
        "== question ==", envelope["question"],
        "",
        "== metrics (SHA %s) ==" % ms[:16], json.dumps(metrics, ensure_ascii=False),
        "",
        "== 证据编号白名单 ==", ",".join(envelope["inputs"]["facts_ids"]),
        "",
        "== 输出格式（严格 JSON）==", json.dumps(envelope["expected_output"]["schema"], ensure_ascii=False),
        "",
        "== 禁止 ==", "；".join(envelope["forbidden"]),
        "",
        "【交接】把本文件全文粘进内网 AI，把回复原文保存为 reply.txt，再执行：",
        "python3 v12/tools/yutai_ai.py receive %s --from reply.txt" % task_id,
    ]
    (box / "prompt.md").write_text("\n".join(prompt), encoding="utf-8")
    draft_obj = {"task_id": task_id, "status": "pending_internal_ai", "backend": args.backend,
                 "metrics_sha": ms, "created_at": now_iso(), "sections": {}}
    if args.out:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text(json.dumps(draft_obj, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({"ok": True, "task_id": task_id, "outbox_dir": str(box), "prompt": str(box / "prompt.md"),
                      "draft": args.out}, ensure_ascii=False, indent=2))
    return 0


def cmd_pack(args: argparse.Namespace) -> int:
    box = Path(args.runtime) / "outbox" / args.task_id
    p = box / "prompt.md"
    if not p.exists():
        print(json.dumps({"ok": False, "error": "找不到 prompt.md：%s" % p}, ensure_ascii=False))
        return 2
    sys.stdout.write(p.read_text(encoding="utf-8"))
    return 0


def cmd_receive(args: argparse.Namespace) -> int:
    rt = Path(args.runtime)
    box = rt / "outbox" / args.task_id
    inbox = rt / "inbox" / args.task_id
    inbox.mkdir(parents=True, exist_ok=True)
    src = Path(args.from_)
    if not src.exists():
        print(json.dumps({"ok": False, "error": "找不到回复文件：%s" % src}, ensure_ascii=False))
        return 2
    reply = src.read_text(encoding="utf-8")
    facts = load_facts()
    metrics = load_metrics()
    g = run_gates(reply, facts, metrics)
    parsed = None
    if reply.strip().startswith("{"):
        try:
            parsed = json.loads(reply)
        except Exception:  # noqa: BLE001
            parsed = None

    result: Dict[str, Any] = {
        "task_id": args.task_id, "received_at": now_iso(), "code_gate": g["code_gate"],
        "semantic_gate": "not_run", "auto_rewrite": False, "metrics_sha": g["metrics_sha"],
        "violations": g["violations"], "n_numbers_checked": g["n_numbers_checked"],
        "reply_sha": sha256_text(reply), "reply_path": str(src),
    }
    if g["passed"]:
        result["status"] = "code_gate_passed_pending_semantic_verify"
        result["sections"] = parsed if isinstance(parsed, dict) else {"summary": reply.strip(), "findings": [], "number_checks": [], "missing": [], "warnings": [], "candidate_changes": []}
        (inbox / "result.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
        (box / "reply.txt").write_text(reply, encoding="utf-8")
    else:
        result["status"] = "rejected_by_code_gate"
        (inbox / "result.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if g["passed"] else 3


def cmd_verify(args: argparse.Namespace) -> int:
    """把“代码硬闸结论”与“语义复核（人/Qwen 写好的 verify.json）”合并成最终 verify.json。"""
    metrics = load_json(Path(args.metrics))
    draft = load_json(Path(args.draft)) if Path(args.draft).exists() else {}
    facts = load_facts()
    sem = load_json(Path(args.semantic)) if args.semantic else {"semantic_gate": "not_run", "issues": []}
    text = draft.get("text") or json.dumps(draft.get("sections") or {}, ensure_ascii=False)
    g = run_gates(text, facts, metrics)
    out = {
        "task_id": draft.get("task_id"),
        "code_gate": g["code_gate"], "violations": g["violations"],
        "semantic_gate": sem.get("semantic_gate", "not_run"), "semantic_issues": sem.get("issues", []),
        "metrics_sha": g["metrics_sha"], "auto_rewrite": False,
        "verdict": "accept" if (g["passed"] and sem.get("semantic_gate") == "pass") else ("reject" if not g["passed"] else "pending_semantic"),
        "checked_at": now_iso(),
    }
    txt = json.dumps(out, ensure_ascii=False, indent=2)
    if args.out:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text(txt, encoding="utf-8")
    print(txt)
    return 0 if out["verdict"] != "reject" else 3


def cmd_ledger_stats(args: argparse.Namespace) -> int:
    rt = Path(args.runtime)
    inbox = rt / "inbox"
    results = []
    if inbox.exists():
        for d in sorted(inbox.iterdir()):
            f = d / "result.json"
            if f.exists():
                try:
                    results.append(load_json(f))
                except Exception:  # noqa: BLE001
                    pass
    n = len(results)
    if n == 0:
        out = {"ok": True, "n": 0, "metrics": {
            "evidence_coverage": None, "number_consistency": None, "unconfirmed_items": None,
            "review_intercept_rate": None, "human_edit_rate": None},
            "note": "产线未接入真实运行，样本 n=0；五硬指标一律 null，不编造。"}
    else:
        passed = [r for r in results if r.get("code_gate") == "pass"]
        rejected = n - len(passed)
        num_checked = sum(r.get("n_numbers_checked", 0) for r in results)
        num_viol = sum(sum(1 for v in r.get("violations", []) if v.get("gate") == "numbers") for r in results)

        def _cov(r: Dict[str, Any]) -> float:
            sec = r.get("sections") or {}
            finds = sec.get("findings") or []
            if not finds:
                return 0.0
            cited = sum(1 for f in finds if isinstance(f, dict) and str(f.get("fact_id", "")).startswith(("F", "T")))
            return cited / len(finds)

        coverage = sum(_cov(r) for r in passed) / len(passed) if passed else 0.0
        unconfirmed = sum(len((r.get("sections") or {}).get("missing", []) or []) + len((r.get("sections") or {}).get("warnings", []) or []) for r in passed)
        out = {"ok": True, "n": n, "metrics": {
            "evidence_coverage": round(coverage, 4),
            "number_consistency": round(1 - (num_viol / num_checked), 4) if num_checked else None,
            "unconfirmed_items": unconfirmed,
            "review_intercept_rate": round(rejected / n, 4),
            "human_edit_rate": None},
            "note": "human_edit_rate 需人工确认记录留痕后才算，无记录为 null；数字一律来自本地重算，不来自大模型自述。"}
    txt = json.dumps(out, ensure_ascii=False, indent=2)
    if args.out:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text(txt, encoding="utf-8")
    print(txt)
    return 0


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="yutai_ai.py", description="博罗 v12 · 宇泰内网 AI 生产线薄封装 CLI（outbox 后端，纯标准库）")
    p.add_argument("--backend", default="outbox", choices=["outbox", "gateway"])
    p.add_argument("--runtime", default=str(DEFAULT_RUNTIME))
    sub = p.add_subparsers(dest="cmd", required=True)

    sub.add_parser("health")
    r = sub.add_parser("retrieve")
    r.add_argument("--corpus", default="public_only")
    r.add_argument("--query", required=True)
    r.add_argument("--topk", type=int, default=5)
    r.add_argument("--out", default="")

    d = sub.add_parser("draft")
    d.add_argument("--corpus", default="public_only")
    d.add_argument("--template", default="yanpan_public")
    d.add_argument("--input", default="")
    d.add_argument("--out", default="")

    k = sub.add_parser("pack")
    k.add_argument("task_id")

    v = sub.add_parser("receive")
    v.add_argument("task_id")
    v.add_argument("--from", dest="from_", required=True)

    vf = sub.add_parser("verify")
    vf.add_argument("--metrics", default=str(DATA / "metrics_default.json"))
    vf.add_argument("--draft", default="")
    vf.add_argument("--semantic", default="")
    vf.add_argument("--out", default="")

    ls = sub.add_parser("ledger-stats")
    ls.add_argument("--out", default="")
    return p


def main(argv: Optional[List[str]] = None) -> int:
    args = build_parser().parse_args(argv)
    fn = {
        "health": cmd_health, "retrieve": cmd_retrieve, "draft": cmd_draft, "pack": cmd_pack,
        "receive": cmd_receive, "verify": cmd_verify, "ledger-stats": cmd_ledger_stats,
    }[args.cmd]
    return fn(args)


if __name__ == "__main__":
    sys.exit(main())