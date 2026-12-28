#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 v12 的 L1 账本与模型快照：facts.json / target_scenario.json / params_2032.json / metrics_default.json
并同步写出可被 file:// 页面直接 <script src> 加载的 data/*.js 包装文件（一份数据，两种格式，同源生成）。
"""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Any, Dict, List

from coord2032 import DEFAULTS, DEFAULT_INPUTS, MODEL_VERSION, REFERENCE_LINE, simulate

ROOT = Path(__file__).resolve().parent.parent  # v12/
DATA = ROOT / "data"
DATA.mkdir(parents=True, exist_ok=True)

TZ = timezone(timedelta(hours=8))
NOW = datetime.now(TZ).strftime("%Y-%m-%dT%H:%M:%S+08:00")
DATA_VERSION = "data.v12.20261229"

U_GB = "http://www.boluo.gov.cn/bmzb/xtjj/tjyj/tjfx/content/post_5801531.html"          # 2025统计公报
U_24Q = "https://www.boluo.gov.cn/blgk/qjmb/content/post_5719003.html"                  # 2025年1-12月简析
U_ZFG = "http://www.boluo.gov.cn/zwgk/zfgzbg/content/post_5717382.html"                 # 2026政府工作报告
U_26Q3 = "https://www.boluo.gov.cn/bmzb/xtjj/tjyj/tjfx/content/post_5883865.html"       # 2026前三季度简析
U_HZRB = "https://www.boluo.gov.cn/zwgk/zwdt/bmdt/content/post_5712218.html"            # 2026-02-10 惠州日报
U_26M10 = "https://www.boluo.gov.cn/bmzb/xtjj/tjyj/tjfx/content/post_5902933.html"      # 2026年1-10月简析
U_26M10T = "https://www.boluo.gov.cn/bmzb/xtjj/tjyj/tjsj/content/post_5902947.html"     # 2026年10月统计月报
U_HZGB = "http://www.huizhou.gov.cn/attachment/0/345/345988/5777381.pdf"                 # 2025年惠州统计公报
U_GDGB = "http://www.gd.gov.cn/attachment/0/610/610621/4880034.pdf"                      # 2025年广东统计公报

D = "2026-07-01"   # 2025公报发布日期
D2 = "2026-02-13"
D3 = "2026-02-14"
D4 = "2026-11-01"
D5 = "2026-02-10"
D6 = "2026-11-27"
D7 = "2026-05-12"
D8 = "2026-03-31"


def rec(**kw: Any) -> Dict[str, Any]:
    base = {"id": "", "indicator": "", "period": "", "value": None, "unit": "", "basis": "",
            "status": "", "grade": "A", "url": "", "publish_date": "", "quote": "", "note": ""}
    base.update(kw)
    return base


RECORDS: List[Dict[str, Any]] = [
    # ---------- 2025 年统计公报（A 级·快报数） ----------
    rec(id="F001", indicator="地区生产总值(GDP)", period="2025年", value=1005.45, unit="亿元",
        basis="现价总量；增速按不变价", status="快报数", grade="A", url=U_GB, publish_date=D,
        quote="2025年全县地区生产总值（GDP）1005.45亿元，按不变价格计算，比上年增长（以下简称增长）5.5%。"),
    rec(id="F002", indicator="第一产业增加值", period="2025年", value=107.44, unit="亿元",
        basis="现价；增速按不变价", status="快报数", grade="A", url=U_GB, publish_date=D,
        quote="第一、第二、第三产业分别实现增加值107.44 亿元、 549.01 亿元和349.0亿元，分别增长7.8%、 6.9%和 2.7%，三次产业结构为10.7： 54.6： 34.7。"),
    rec(id="F003", indicator="第二产业增加值", period="2025年", value=549.01, unit="亿元",
        basis="现价；增速按不变价", status="快报数", grade="A", url=U_GB, publish_date=D,
        quote="第二、第三产业分别实现增加值549.01 亿元和349.0亿元，分别增长6.9%和 2.7%。"),
    rec(id="F004", indicator="第三产业增加值", period="2025年", value=349.00, unit="亿元",
        basis="现价；增速按不变价", status="快报数", grade="A", url=U_GB, publish_date=D,
        quote="第三产业实现增加值349.0亿元，增长2.7%。"),
    rec(id="F005", indicator="三次产业结构", period="2025年", value="10.7:54.6:34.7", unit="%（现价占比）",
        basis="现价占比（与不变价增速口径不同）", status="快报数", grade="A", url=U_GB, publish_date=D,
        quote="三次产业结构为10.7： 54.6： 34.7。",
        note="按增加值原值精确计算为 10.6858 : 54.6034 : 34.7108，模型用原值计算份额，页面显示才四舍五入。"),
    rec(id="F006", indicator="人均GDP", period="2025年", value=81757, unit="元",
        basis="现价", status="快报数", grade="A", url=U_GB, publish_date=D,
        quote="2025年人均GDP81757 元，增长4.3% 。"),
    rec(id="F007", indicator="GDP年均增速（2021—2025）", period="2021-2025", value=6.9, unit="%",
        basis="不变价", status="公报", grade="A", url=U_GB, publish_date=D,
        quote="2021-2025年 GDP年均增长6.9%。"),
    rec(id="F008", indicator="规模以上工业增加值增速", period="2025年", value=8.7, unit="%",
        basis="不变价", status="快报数", grade="A", url=U_GB, publish_date=D,
        quote="2025年全县规模以上工业增加值增长8.7%，比 2020年增长53.3%，2021-2025 年年均增长8.9%。",
        note="公报注释：2025年GDP、金融业增加值、交通运输仓储和邮政业增加值、规上工业增加值增速为快报数。"),
    rec(id="F009", indicator="固定资产投资增速", period="2025年", value=-18.8, unit="%",
        basis="现价", status="公报", grade="A", url=U_GB, publish_date=D,
        quote="全年全社会固定资产投资下降 18.8%，……分产业看，第一产业投资下降 64.7%；第二产业投资下降12.7%；第三产业投资下降25.9%。分领域看，工业投资下降12.7%；房地产开发投资下降 47.6%；基础设施投资下降0.3%。"),
    rec(id="F010", indicator="社会消费品零售总额", period="2025年", value=296.99, unit="亿元",
        basis="现价；增速名义", status="公报", grade="A", url=U_24Q, publish_date=D2,
        quote="2025年全县社会消费品零售总额296.99亿元，增长3.9%。"),
    rec(id="F011", indicator="地方一般公共预算收入", period="2025年", value=95.27, unit="亿元",
        basis="可比口径", status="公报", grade="A", url=U_GB, publish_date=D,
        quote="全年地方一般公共预算收入95.27亿元，增长0.2%（按可比口径）。"),
    rec(id="F012", indicator="全社会用电量", period="2025年", value=123.83, unit="亿千瓦时",
        basis="实物量", status="公报", grade="A", url=U_24Q, publish_date=D2,
        quote="2025年全县全社会用电量123.83亿千瓦时，增长7.3%。其中工业用电量83.10亿千瓦时，增长6.8%。"),
    rec(id="F013", indicator="常住人口 / 城镇化率", period="2025年末", value=123.94, unit="万人 / %",
        basis="年末人口", status="公报", grade="A", url=U_GB, publish_date=D,
        quote="2025年末，全县常住人口123.94万人，其中城镇人口74.60万人，农村人口49.34万人，城镇化率60.19%。"),
    rec(id="F014", indicator="居民人均可支配收入", period="2025年", value=40626, unit="元",
        basis="现价；实际增速剔除价格因素", status="公报", grade="A", url=U_24Q, publish_date=D2,
        quote="全年全县居民人均可支配收入 40626元，增长4.5%，剔除价格因素，实际增长5.0%。"),
    rec(id="F015", indicator="农林牧渔业总产值", period="2025年", value=169.24, unit="亿元",
        basis="现价", status="公报", grade="A", url=U_24Q, publish_date=D2,
        quote="2025年全县农林牧渔业总产值169.24亿元，增长8.2%……种植业产值104.77亿元，增长6.0%；牧业产值32.24亿元，下降0.3%。"),
    rec(id="F016", indicator="规上民营工业企业 / 增加值占比", period="2025年", value=1189, unit="家 / 68.6%",
        basis="现价占比", status="公报", grade="A", url=U_GB, publish_date=D,
        quote="2025年，全县规模以上民营工业企业1189家，占规上工业企业数的84.5%，实现增加值增长7.0%，占全县规上工业增加值的68.6%。"),
    rec(id="F017", indicator="高新技术企业数", period="2025年末", value=686, unit="家",
        basis="登记数", status="公报", grade="A", url=U_GB, publish_date=D,
        quote="2025年末，全县拥有高新技术企业686家（含迁入企业）。"),
    rec(id="F018", indicator="规上电子信息 / 电气机械 / 高技术制造业增速", period="2025年", value="17.2 / 16.9 / 16.8", unit="%",
        basis="产值（前两项）/ 增加值（高技术）", status="公报", grade="A", url=U_24Q, publish_date=D2,
        quote="2025年规上电子信息产业产值增长17.2%……规上电气机械和器材制造业产值增长16.9%……规上高技术制造业增加值增长16.8%。"),
    rec(id="F019", indicator="本外币存款 / 贷款余额", period="2025年末", value="1298.83 / 1243.15", unit="亿元",
        basis="余额；同比", status="公报", grade="A", url=U_24Q, publish_date=D2,
        quote="12月末，全县金融机构各项本外币存款余额1298.83亿元，下降0.5%；本外币贷款余额1243.15亿元，下降0.1%。"),
    # ---------- 2026 年政府工作报告（目标类） ----------
    rec(id="F020", indicator="2026年 GDP 增长预期目标", period="2026年", value="6.5—7", unit="%",
        basis="预期目标", status="政府工作报告", grade="A", url=U_ZFG, publish_date=D3,
        quote="今年经济社会发展的主要预期目标是：地区生产总值增长6.5%—7%，在实际工作中努力争取更好结果。"),
    rec(id="F021", indicator="2026年 规上工业增加值增长目标", period="2026年", value=9, unit="%以上",
        basis="预期目标", status="政府工作报告", grade="A", url=U_ZFG, publish_date=D3,
        quote="规模以上工业增加值增长9%以上，社会消费品零售总额增长4.5%，外贸进出口总额增长5%，一般公共预算收入增长3%。",
        note="“规上工业增加值增长9%以上”是 2026 年政府工作预期目标；本报告全文未见“1:5:4”或三次产业结构比例目标。"),
    rec(id="F022", indicator="“十五五”GDP 目标", period="2030年", value=1600, unit="亿元",
        basis="规划目标", status="政府工作报告", grade="A", url=U_ZFG, publish_date=D3,
        quote="“十五五”时期我县经济社会发展的主要目标任务是：经济总量持续壮大，地区生产总值达到1600亿元。"),
    rec(id="F023", indicator="“十五五”规上工业企业数 / 规上工业总产值目标", period="2030年", value="2500 / 3600", unit="家 / 亿元",
        basis="规划目标", status="政府工作报告", grade="A", url=U_ZFG, publish_date=D3,
        quote="规上工业企业数量突破2500家，规上工业总产值突破3600亿元，奋力打造珠江东岸先进制造业基地。"),
    rec(id="F024", indicator="2026年重点项目 / 年度计划投资", period="2026年", value="171 / 200", unit="宗 / 亿元以上",
        basis="计划口径", status="政府工作报告", grade="A", url=U_ZFG, publish_date=D3,
        quote="计划安排2026年重点项目171宗、年度投资200亿元以上。"),
    rec(id="F025", indicator="2026年固定资产投资目标", period="2026年", value=390, unit="亿元以上",
        basis="计划口径", status="政府工作报告", grade="A", url=U_ZFG, publish_date=D3,
        quote="力争完成固定资产投资390亿元以上。"),
    rec(id="F026", indicator="“十四五”规上工业企业数 / 工业投资占比", period="2025年末", value="1407 / 59.5", unit="家 / %",
        basis="规划回顾", status="政府工作报告", grade="A", url=U_ZFG, publish_date=D3,
        quote="规上工业企业1407家……工业投资年均增速达20.7%，五年完成投资超1000亿元，占固定资产投资比重从27.8%提高至59.5%。"),
    rec(id="F027", indicator="2026年产业园区目标（工业投资 / 规上工业产值）", period="2026年", value="110 / 550", unit="亿元",
        basis="计划口径", status="政府网转载惠州日报", grade="A", url=U_HZRB, publish_date=D5,
        quote="推动园区提质扩能，力争全年供地新动工项目25宗、新投产30宗，实现工业投资110亿元、规上工业产值550亿元。"),
    # ---------- 2026 年前三季度运行简析（初步数/累计） ----------
    rec(id="F028", indicator="地区生产总值(GDP)", period="2026年前三季度", value=721.10, unit="亿元",
        basis="现价总量；增速按不变价", status="初步核算", grade="A", url=U_26Q3, publish_date=D4,
        quote="2026年前三季度全县地区生产总值 721.10亿元，按不变价格计算，同比增长4.1%。"),
    rec(id="F029", indicator="三次产业增加值（前三季度）", period="2026年前三季度", value="79.48 / 418.45 / 223.17", unit="亿元",
        basis="现价；增速按不变价", status="初步核算", grade="A", url=U_26Q3, publish_date=D4,
        quote="第一产业增加值79.48亿元，增长6.2%；第二产业增加值418.45 亿元，增长5.4% ；第三产业增加值 223.17亿元，增长1.2% 。",
        note="前三季度为累计口径，不能与 2025 年全年数直接比较；且这是“季度累计”不能直接当“全年结构”。"),
    rec(id="F030", indicator="规上工业增加值增速（前三季度）", period="2026年前三季度", value=8.9, unit="%",
        basis="不变价", status="初步核算", grade="A", url=U_26Q3, publish_date=D4,
        quote="前三季度全县规上工业总产值增长 8.7%……规上工业增加值增长8.9% ，增速比上半年提高 1.4个百分点，其中规上制造业增加值增长9.5%。"),
    rec(id="F031", indicator="固投 / 工业投资（前三季度）", period="2026年前三季度", value="-33.4 / -44.7", unit="%",
        basis="现价", status="初步核算", grade="A", url=U_26Q3, publish_date=D4,
        quote="前三季度全县固定资产投资下降33.4%……其中，工业投资下降 44.7%，……占固定资产投资比重48%。",
        note="窗口不同：前三季度工业投资 -44.7%；网络流传的 -45.7% 属 1-10 月窗口，本表单暂未核到官网原文，标注为缺失待核。"),
    rec(id="F032", indicator="社会消费品零售总额（前三季度）", period="2026年前三季度", value=230.89, unit="亿元",
        basis="现价", status="初步核算", grade="A", url=U_26Q3, publish_date=D4,
        quote="前三季度全县社会消费品零售总额 230.89亿元，增长3.6%。"),
    rec(id="F033", indicator="服务业分行业增速（前三季度）", period="2026年前三季度", value="7.7 / 5.5", unit="%",
        basis="不变价", status="初步核算", grade="A", url=U_26Q3, publish_date=D4,
        quote="其中，交通运输、仓储和邮政业，租赁和商务服务业增加值分别增长7.7%、5.5%……1-8月全县规上服务业营业收入同比增长6.3%。"),
    rec(id="F034", indicator="全社会用电量（前三季度）", period="2026年前三季度", value=103.9, unit="亿千瓦时",
        basis="实物量", status="初步核算", grade="A", url=U_26Q3, publish_date=D4,
        quote="全县全社会用电量103.9亿千瓦时，增长12%；其中，工业用电量68.91亿千瓦时，增长12%。"),
    rec(id="F035", indicator="一般公共预算收入（前三季度）", period="2026年前三季度", value=64.64, unit="亿元",
        basis="同比", status="初步核算", grade="A", url=U_26Q3, publish_date=D4,
        quote="前三季度全县一般公共预算收入64.64亿元，下降2.2% 。"),
    rec(id="F036", indicator="农林牧渔业总产值（前三季度）", period="2026年前三季度", value=130.32, unit="亿元",
        basis="现价", status="初步核算", grade="A", url=U_26Q3, publish_date=D4,
        quote="前三季度全县农林牧渔业总产值 130.32亿元，增长6.9%。"),
    # ---------- 2026 年 1-10 月（官网原文已核，原 M005 缺口关闭） ----------
    rec(id="F037", indicator="规上工业增加值（1-10月）", period="2026年1-10月", value=8.5, unit="%",
        basis="同比（不变价）", status="官网简析", grade="A", url=U_26M10, publish_date=D6,
        quote="1-10月全县规上工业总产值增长8.9%，比前三季度提高0.2个百分点；规上工业增加值增长8.5%，比前三季度回落0.4个百分点。"),
    rec(id="F038", indicator="固定资产投资（1-10月）", period="2026年1-10月", value=-34.9, unit="%",
        basis="同比", status="官网简析", grade="A", url=U_26M10, publish_date=D6,
        quote="1-10月全县固定资产投资下降34.9%，降幅比前三季度扩大1.5个百分点。"),
    rec(id="F039", indicator="工业投资（1-10月）", period="2026年1-10月", value=-45.7, unit="%",
        basis="同比", status="官网简析", grade="A", url=U_26M10, publish_date=D6,
        quote="1-10月工业投资下降45.7%；基础设施投资下降37.3%；房地产开发投资下降36.3%。"),
    rec(id="F040", indicator="社会消费品零售总额（1-10月）", period="2026年1-10月", value=255.58, unit="亿元",
        basis="现价", status="官网月报", grade="A", url=U_26M10T, publish_date=D6,
        quote="社会消费品零售总额(亿元) 255.58；增幅(%) 3.2。（2026年10月统计月报）"),
    rec(id="F041", indicator="一般公共预算收入（1-10月）", period="2026年1-10月", value=70.83, unit="亿元",
        basis="同比", status="官网简析", grade="A", url=U_26M10, publish_date=D6,
        quote="1-10月全县一般公共预算收入70.83亿元，下降1.1%，降幅比前三季度收窄1.1个百分点。"),
    # ---------- 同口径参照：惠州市 2025（A 级） ----------
    rec(id="F042", indicator="惠州市 GDP", period="2025年", value=6363.66, unit="亿元",
        basis="现价总量；增速按不变价", status="统计公报", grade="A", url=U_HZGB, publish_date=D7,
        quote="2025年全市地区生产总值6363.66亿元，按不变价格计算，同比增长4.5%。其中，第一产业增加值333.48亿元，增长5.6%；第二产业增加值3383.90亿元，增长5.9%；第三产业增加值2646.29亿元，增长2.6%。"),
    rec(id="F043", indicator="惠州市三次产业结构", period="2025年", value="5.2:53.2:41.6", unit="%（现价占比）",
        basis="现价占比", status="统计公报", grade="A", url=U_HZGB, publish_date=D7,
        quote="三次产业结构调整为5.2:53.2:41.6。"),
    # ---------- 同口径参照：广东省 2025（A 级） ----------
    rec(id="F044", indicator="广东省 GDP", period="2025年", value=145846.76, unit="亿元",
        basis="现价总量；增速按不变价", status="统计公报（初步核算数）", grade="A", url=U_GDGB, publish_date=D8,
        quote="全年广东实现地区生产总值（初步核算数）145846.76亿元，比上年增长3.9%。其中，第一产业增加值5891.80亿元，增长4.5%；第二产业增加值54993.50亿元，增长2.4%；第三产业增加值84961.46亿元，增长4.7%。"),
    rec(id="F045", indicator="广东省三次产业结构", period="2025年", value="4.0:37.7:58.3", unit="%（现价占比）",
        basis="现价占比", status="统计公报（初步核算数）", grade="A", url=U_GDGB, publish_date=D8,
        quote="三次产业结构比重为4.0:37.7:58.3。"),
]

TARGETS = [
    rec(id="T001", indicator="2032 年三次产业结构参照愿望 1:5:4（10:50:40）", period="2032年", value="10:50:40",
        unit="%", basis="结构愿望（参照情景）", status="设定情景，非官方公报直接表述", grade="C/D",
        url="", publish_date="",
        quote="（无官方公报原文出处；经检索 2026 年博罗县政府工作报告全文未见“1:5:4”或三次产业结构比例目标。）",
        note="张凌明确：1:5:4 只是 2032 年的结构愿望，不是约束、不是目标函数、不反解“怎么凑到”。页面只画淡淡虚线，不计算达标概率或差距得分。"),
]

MISSING = [
    {"id": "M001", "item": "县级三次产业就业人数 / 工资（年度同口径序列）", "status": "null",
     "reason": "公开渠道未检索到同口径年度序列；就业维度只在模型里给方向，不编数，判据显示“不知道”。"},
    {"id": "M002", "item": "县级投入产出表（非竞争型）", "status": "null",
     "reason": "县级不发布；不做伪 Leontief 系数，产业关联只用公开定性与“模型设定”参数并标注。"},
    {"id": "M003", "item": "三次产业可比价基期与平减指数明细", "status": "null",
     "reason": "公报只有现价占比与不变价增速，两者口径不同；模型在“2025 年不变价结构”简化口径下推演，并提示不含相对价格变动。"},
    {"id": "M004", "item": "“1:5:4”官方出处", "status": "null",
     "reason": "检索博罗县政府工作报告（2026-02-14）未含此表述；按 C/D 级参照情景处理，待补来源。"},
    {"id": "M006", "item": "镇街 / 企业名录级明细", "status": "null",
     "reason": "不收集、不展示、不排名。"},
]

FACTS = {
    "schema": "v12.facts/1.0",
    "generated_at": NOW,
    "data_version": DATA_VERSION,
    "disclaimer": "本表只收可回溯到官方原文的公开数据（A 级）。初步数与年报数/快报数分块标注，不混算；缺失一律 null。",
    "sources": [
        {"name": "2025年博罗国民经济和社会发展统计公报（博罗县统计局）", "url": U_GB, "publish_date": D},
        {"name": "2025年1-12月全县经济运行情况简析", "url": U_24Q, "publish_date": D2},
        {"name": "2026年博罗县政府工作报告", "url": U_ZFG, "publish_date": D3},
        {"name": "2026年前三季度全县经济运行情况简析", "url": U_26Q3, "publish_date": D4},
        {"name": "惠州日报（博罗县政府网转载）：广东首个千亿县力争“十五五”GDP达1600亿元", "url": U_HZRB, "publish_date": D5},
        {"name": "2026年1-10月全县经济运行情况简析（博罗县统计局）", "url": U_26M10, "publish_date": D6},
        {"name": "2026年10月统计月报（博罗县统计局）", "url": U_26M10T, "publish_date": D6},
        {"name": "2025年惠州市国民经济和社会发展统计公报", "url": U_HZGB, "publish_date": D7},
        {"name": "2025年广东省国民经济和社会发展统计公报", "url": U_GDGB, "publish_date": D8},
    ],
    "records": RECORDS,
    "targets": TARGETS,
    "missing": MISSING,
}

TARGET_SCENARIO = {
    "id": "target_154",
    "label": "1:5:4（10:50:40）",
    "shares": REFERENCE_LINE,
    "type": "reference_scenario",
    "grade": "C/D",
    "official_source": None,
    "constraint": False,
    "objective": False,
    "note": "2032 年结构愿望：只作参照虚线。不入目标函数、不作约束、不反解、不计算达标概率、不作评分。",
    "user_statement": "1:5:4 只是一个 2032 年的结构愿望。不要被它绑架！",
}

PARAMS_2032 = {
    "model": "coord2032",
    "version": MODEL_VERSION,
    "grade": "D",
    "note": "以下全部为 D 级【模型设定】参数（非实证估计）；任何修改须走 06 模型室参数表变更记录并经张凌确认。",
    "defaults": DEFAULTS,
    "default_inputs": DEFAULT_INPUTS,
    "ext_labels": {"弱": "外部订单与景气偏弱", "平": "外部订单与景气平稳", "强": "外部订单与景气偏强"},
    "seeds": {"default_seed": 20261229, "mc_draws": 2000},
}


def write_json(name: str, obj: Any) -> None:
    p = DATA / name
    p.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")


def write_js(name: str, var: str, obj: Any) -> None:
    p = DATA / name
    p.write_text("// 由 v12/model/build_data.py 从同源 JSON 生成，勿手改。\nwindow.%s = %s;\n" % (var, json.dumps(obj, ensure_ascii=False)), encoding="utf-8")


def main() -> None:
    write_json("facts.json", FACTS)
    write_json("target_scenario.json", TARGET_SCENARIO)
    write_json("params_2032.json", PARAMS_2032)

    metrics = simulate(DEFAULT_INPUTS)
    metrics["meta"]["generated_at"] = NOW
    metrics["meta"]["data_version"] = DATA_VERSION
    write_json("metrics_default.json", metrics)

    # file:// 页面用 JS 包装（同一份数据）
    write_js("facts.js", "V12_FACTS", FACTS)
    write_js("target_scenario.js", "V12_TARGET", TARGET_SCENARIO)
    write_js("params_2032.js", "V12_PARAMS", PARAMS_2032)
    write_js("metrics_default.js", "V12_METRICS_DEFAULT", metrics)

    # 数据版本可核对指纹
    digest = hashlib.sha256(json.dumps(FACTS["records"], ensure_ascii=False, sort_keys=True).encode("utf-8")).hexdigest()[:16]
    meta = {"data_version": DATA_VERSION, "model_version": MODEL_VERSION,
            "facts_sha16": digest, "params_sha": metrics["params_sha"], "generated_at": NOW,
            "facts_file_sha256": hashlib.sha256((DATA / "facts.json").read_bytes()).hexdigest(),
            "metrics_file_sha256": hashlib.sha256((DATA / "metrics_default.json").read_bytes()).hexdigest()}
    write_json("meta.json", meta)
    write_js("meta.js", "V12_META", meta)

    # 产线五硬指标账本（真实运行样本 n=0 时一律 null，不编造）
    ledger = {"ok": True, "n": 0, "metrics": {"evidence_coverage": None, "number_consistency": None,
              "unconfirmed_items": None, "review_intercept_rate": None, "human_edit_rate": None},
              "note": "产线未接入真实运行，样本 n=0；五硬指标一律 null，不编造。"}
    write_json("ledger_summary.json", ledger)
    write_js("ledger_summary.js", "V12_LEDGER", ledger)
    print("OK ->", DATA)
    print(json.dumps(meta, ensure_ascii=False))


if __name__ == "__main__":
    main()