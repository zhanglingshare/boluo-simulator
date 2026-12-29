#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v12 验收：Chrome headless 逐页 dump-dom 查 JS 报错/关键渲染 + 双视口截图 + 写 reports/acceptance.md

跑法：python3 v12/tests/acceptance.py
"""
from __future__ import annotations

import html as htmlmod
import json
import re
import subprocess
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

try:
    from PIL import Image
except Exception:  # noqa: BLE001
    Image = None

ROOT = Path(__file__).resolve().parent.parent  # v12/
SHOTS = ROOT / "reports" / "shots"
SHOTS.mkdir(parents=True, exist_ok=True)
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

PAGES = [
    ("index.html", "01 结论", [
        ("一句话判断已渲染", r'id="headline"[^>]*>(?!加载中)[^<]{10,}', False),
        ("核心差距数已渲染", r'id="core-gap"[^>]*>\d+(\.\d+)?%', False),
        ("三张体检灯", r'id="lamps"[^>]*>[\s\S]*?chip', False),
        ("图表 canvas 已出", r'id="chart-share"[\s\S]*?<canvas', False),
        ("盲测窄条", r'id="blind-status"', False),
        ("页头 HUD 遥测", r'class="hud"', False),
        ("结构迁移斜坡图 canvas", r'id="v13-slope"[\s\S]*?<canvas', False),
        ("试拧盘交互条", r'id="v14-try"[\s\S]*?id="v14-srv"', False),
    ]),
    ("facts.html", "02 事实", [
        ("关键条目含 F001", r'id="tbl-key"[\s\S]*?F001', False),
        ("2025 块含 1005.45", r'id="blk-2025"[\s\S]*?1005\.45', False),
        ("2026 块含 721.1", r'id="blk-2026"[\s\S]*?721\.1', False),
        ("起点图 canvas", r'id="chart-base"[\s\S]*?<canvas', False),
        ("口径提醒三条", r'现价占比 ≠ 不变价增速', False),
        ("KPI 账本 45 条", r'id="fk-rec"[^>]*>45 条<', False),
        ("三地结构对照 canvas", r'id="chart-compare"[\s\S]*?<canvas', False),
        ("来源分布 canvas", r'id="chart-src"[\s\S]*?<canvas', False),
        ("三元相图 canvas", r'id="v13-ternary"[\s\S]*?<canvas', False),
        ("迁移播放器", r'id="v14-play"[\s\S]*?id="v14-year"', False),
    ]),
    ("tunnel.html", "03 风洞", [
        ("结构已渲染", r'id="st-struct"[^>]*>\d+\.\d : \d+\.\d : \d+\.\d<', False),
        ("GDP 年均已渲染", r'id="st-cagr"[^>]*>\d+\.\d\d%<', False),
        ("份额图 canvas", r'id="chart-share-t"[\s\S]*?<canvas', False),
        ("分解图 canvas", r'id="chart-decomp"[\s\S]*?<canvas', False),
        ("四判据 + 不知道", r'id="crit-list"[\s\S]*?不知道', False),
        ("临界线扫描 canvas", r'id="chart-scan-crit"[\s\S]*?<canvas', False),
        ("临界线结论", r'id="crit-scan-note"[\s\S]*?GDP 年均最高点', False),
        ("风洞快捷情景条", r'id="v14-tunnel-presets"[\s\S]*?默认盘 20/45/35', False),
    ]),
    ("duel.html", "04 对撞", [
        ("对比表", r'id="tbl-duel"[\s\S]*?A 盘', False),
        ("3×3 扫描 9 格", r'id="tbl-scan"[\s\S]*?弱[\s\S]*?强', False),
        ("翻转扫描结论", r'id="scan-note"[^>]*>[^<]{8,}', False),
        ("盲测按钮", r'data-c="能"', False),
        ("对撞图 canvas", r'id="chart-duel"[\s\S]*?<canvas', False),
        ("六维雷达 canvas", r'id="chart-radar"[\s\S]*?<canvas', False),
        ("ρ 翻转边界 canvas", r'id="chart-edge"[\s\S]*?<canvas', False),
        ("翻转边界结论", r'id="edge-note"[\s\S]*?(交叉|不交叉)', False),
        ("A/B 结构路径 canvas", r'id="v13-path"[\s\S]*?<canvas', False),
    ]),
    ("evidence.html", "05 证据", [
        ("血统表含 F036", r'id="tbl-lineage"[\s\S]*?F036', False),
        ("血统表含 T001", r'id="tbl-lineage"[\s\S]*?T001', False),
        ("缺口清单含 M004", r'id="missing-list"[\s\S]*?M004', False),
        
        ("导出按钮", r'id="btn-csv"', False),
        ("KPI 账本 45 条", r'id="ek-rec"[^>]*>45 条<', False),
        ("证据星座 SVG", r'id="source-net"[\s\S]*?<(svg|canvas)', False),
        ("血统表搜索条", r'id="v14-q"', False),
    ]),
    ("lab.html", "06 模型室", [
        ("反例表含 8.92%", r'id="tbl-154"[\s\S]*?8\.92%', False),
        ("反例表含 12.64%", r'id="tbl-154"[\s\S]*?12\.64%', False),
        ("参数表", r'id="tbl-params"[\s\S]*?spill_a1_to_ind', False),
        ("蒙特卡洛分布 canvas", r'id="chart-mc"[\s\S]*?<canvas', False),
        ("蒙特卡洛 P10/P50/P90", r'id="mc-cagr"[^>]*>\d+\.\d+% / \d+\.\d+% / \d+\.\d+%<', False),
        ("ρ×景气 增速地形 canvas", r'id="v13-heat"[\s\S]*?<canvas', False),
        ("参数试验台 + 联动图", r'id="v14-param-lab"[\s\S]*?id="v14-lab-chart"[\s\S]*?<canvas', False),
    ]),
    ("sensitivity.html", "07 敏感度", [
        ("KPI 结构 8.8 : 58.7 : 32.5", r'id="k-struct"[^>]*>8\.8 : 58\.7 : 32\.5<', False),
        ("KPI 网格 2079", r'id="k-grid"[^>]*>2079<', False),
        ("龙卷风图 canvas", r'id="chart-tornado"[\s\S]*?<canvas', False),
        ("龙卷风 Top3 含外部景气", r'id="tornado-top3"[\s\S]*?外部景气', False),
        ("前沿图 canvas", r'id="chart-frontier"[\s\S]*?<canvas', False),
        ("九宫格 9 格", r'id="mx-scen"[\s\S]*?class="cell"[\s\S]*?class="cell"[\s\S]*?class="cell"', False),
        ("边际回报表", r'id="tbl-marginal"[\s\S]*?工业 −10 → 三产 \+10', False),
        ("三条读法", r'id="rules"[\s\S]*?免费午餐', False),
        ("九宫格自动巡游按钮", r'id="v14-tour-btn"', False),
    ]),
]


def run_dom(page: str, hash_: str = "") -> str:
    url = "file://" + str(ROOT / page) + (("#" + hash_) if hash_ else "")
    res = subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
                          "--virtual-time-budget=6000", "--window-size=1440,1000", "--dump-dom", url],
                         capture_output=True, text=True, timeout=90)
    return res.stdout


def strip_scripts(html: str) -> str:
    return re.sub(r"<script[\s\S]*?</script>", "", html)


def js_errors(html: str) -> str:
    m = re.search(r'<pre id="js-errors"[^>]*>([\s\S]*?)</pre>', html)
    return (m.group(1).strip() if m else "NO_ELEMENT")


def take_shot(page: str, w: int, h: int, out: Path) -> bool:
    url = "file://" + str(ROOT / page)
    res = subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
                          "--virtual-time-budget=6000", f"--window-size={w},{h}", f"--screenshot={out}", url],
                         capture_output=True, text=True, timeout=120)
    return out.exists() and out.stat().st_size > 10000


def mobile_check(page: str) -> dict:
    """用 390 壳（iframe 宽 390）拿真实 390 CSS 视口的内页诊断：innerWidth / scrollWidth / 溢出元素 / JS 错误。"""
    url = "file://" + str(ROOT / "tests" / "harness390.html") + "?p=" + page
    res = subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
                          "--allow-file-access-from-files", "--virtual-time-budget=9000",
                          "--window-size=520,900", "--dump-dom", url],
                         capture_output=True, text=True, timeout=120)
    m = re.search(r'<pre id="out"[^>]*>([\s\S]*?)</pre>', res.stdout)
    if not m:
        return {"ok": False, "raw": "no #out"}
    try:
        return json.loads(htmlmod.unescape(m.group(1)))
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "raw": m.group(1)[:200], "err": str(e)}


def mobile_shot(page: str, out: Path) -> bool:
    """390 壳截图（窗口 520×900，裁左侧 390×844）。"""
    url = "file://" + str(ROOT / "tests" / "harness390.html") + "?p=" + page
    tmp = Path("/tmp/v12_m390.png")
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
                    "--allow-file-access-from-files", "--virtual-time-budget=9000",
                    "--window-size=520,900", f"--screenshot={tmp}", url],
                   capture_output=True, text=True, timeout=120)
    if not tmp.exists():
        return False
    if Image is not None:
        im = Image.open(tmp).crop((0, 0, 390, 844))
        im.save(out)
    else:
        out.write_bytes(tmp.read_bytes())
    return out.exists() and out.stat().st_size > 10000


def main() -> int:
    lines = ["# 博罗 2032 协同账本 v12 · 验收报告", "",
             "生成时间：" + datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m-%d %H:%M:%S %Z"), "",
             "## 1. 逐页 DOM 检查（Chrome headless，file:// 离线）", "",
             "| 页面 | 检查项 | 结果 |", "|---|---|---|"]
    ok_all = True
    summary = []
    for page, name, checks in PAGES:
        dom = run_dom(page)
        err = js_errors(dom)
        visible = strip_scripts(dom)
        nan = "NaN" in visible
        undef = "undefined" in visible
        leak = re.search(r'内网|回填|红队|修参底稿|快照 id|账本指纹|yutai|reply\.txt|硬闸|修参流程|认账|不认账', visible)
        page_ok = (err == "") and not nan and not undef and (leak is None)
        lines.append(f"| {page} | JS 运行时报错 | {'0 条 ✓' if err == '' else '✗ ' + err[:200]} |")
        lines.append(f"| {page} | 可见文本 NaN / undefined | {'无 ✓' if not (nan or undef) else '✗ 有'} |")
        lines.append(f"| {page} | 内部流程词不出现 | {'✓' if leak is None else '✗ 泄露: ' + leak.group(0)} |")
        for label, pat, flags in checks:
            hit = re.search(pat, dom, re.S) is not None
            page_ok = page_ok and hit
            lines.append(f"| {page} | {label} | {'✓' if hit else '✗ 未命中'} |")
        summary.append((page, name, page_ok))
        ok_all = ok_all and page_ok

    # 03 页 hash 可复现：带参数进入应得到不同结构
    dom_a = run_dom("tunnel.html", "")
    dom_b = run_dom("tunnel.html", "a=10,70,20&e=%E5%BC%BA&r=0.75&s=20261229")
    ma = re.search(r'id="st-struct"[^>]*>([^<]+)<', dom_a)
    mb = re.search(r'id="st-struct"[^>]*>([^<]+)<', dom_b)
    hash_ok = bool(ma and mb and ma.group(1) != mb.group(1))
    ok_all = ok_all and hash_ok
    lines += ["", "## 2. 可复现性（URL hash）", "",
              f"- 默认盘 03 结构：`{ma.group(1) if ma else '未取到'}`；带 hash `#a=10,70,20&e=强&r=0.75&s=20261229` 进入：`{mb.group(1) if mb else '未取到'}` → {'参数生效 ✓' if hash_ok else '✗ 未变化'}"]

    lines += ["", "## 3. 双视口截图 + 390 真视口诊断（iframe 壳，窗口最小宽 500 的限制已绕开）", "",
              "| 页面 | 1440×1000 | 390×844 | 390 innerWidth | 390 scrollWidth | 390 溢出 | 390 JS 报错 |", "|---|---|---|---|---|---|---|"]
    for page, name, _ in PAGES:
        slug = page.replace(".html", "")
        p1 = SHOTS / f"{slug}_1440.png"
        p2 = SHOTS / f"{slug}_390.png"
        s1 = take_shot(page, 1440, 1000, p1)
        s2 = mobile_shot(page, p2)
        mc = mobile_check(page)
        m_ok = bool(mc.get("innerWidth") == 390 and mc.get("scrollWidth") == 390 and mc.get("errors") == "" and mc.get("diag", {}).get("overflow") is False)
        ok_all = ok_all and s1 and s2 and m_ok
        lines.append(f"| {page} | {'✓ ' + str(p1.stat().st_size // 1024) + ' KB' if s1 else '✗'} | {'✓ ' + str(p2.stat().st_size // 1024) + ' KB' if s2 else '✗'} | {mc.get('innerWidth')} | {mc.get('scrollWidth')} | {'无 ✓' if mc.get('diag', {}).get('overflow') is False else '✗ ' + str(mc.get('diag'))[:120]} | {'0 条 ✓' if mc.get('errors') == '' else '✗ ' + str(mc.get('errors'))[:120]} |")

    lines += ["", "## 4. 结论", "", ("全部通过 ✓" if ok_all else "存在未通过项 ✗"), ""]
    lines += ["逐页汇总：" + "；".join(f"{p} {'✓' if ok else '✗'}" for p, _, ok in summary), ""]
    (ROOT / "reports" / "acceptance.md").write_text("\n".join(lines), encoding="utf-8")
    print("\n".join(lines))
    return 0 if ok_all else 1


if __name__ == "__main__":
    sys.exit(main())