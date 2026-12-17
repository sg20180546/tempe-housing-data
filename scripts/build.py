#!/usr/bin/env python3
"""data/*.csv 를 읽어 assets/data.js 를 만든다. 페이지(index.html)는 이 파일만 읽는다.

사용법:  python3 scripts/build.py
- 숫자처럼 보이는 값은 숫자로, 빈 칸은 null 로 바꾼다.
- 모든 CSV의 source 열에 적힌 출처 id가 data/sources.csv 에 있는지 검사한다. 없으면 실패한다.
표준 라이브러리만 쓴다.
"""
import csv, datetime, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
NUM = re.compile(r"-?\d+(\.\d+)?$")
TEXT_COLS = {"fall", "month", "period", "as_of", "published", "checked", "class_of", "opening_fall"}


def read(name):
    with open(os.path.join(DATA, name), newline="", encoding="utf-8") as f:
        rows = []
        for line, row in enumerate(csv.DictReader(f), start=2):
            if None in row or None in row.values():
                sys.exit("%s line %d: 열 개수가 머리글과 다릅니다 (쉼표가 든 값은 따옴표로 감싸세요)" % (name, line))
            out = {}
            for k, v in row.items():
                v = (v or "").strip()
                if v == "":
                    out[k] = None
                elif k not in TEXT_COLS and NUM.match(v):
                    out[k] = float(v) if "." in v else int(v)
                else:
                    out[k] = v
            rows.append(out)
        return rows


def main():
    files = sorted(f for f in os.listdir(DATA) if f.endswith(".csv"))
    tables = {f[:-4]: read(f) for f in files}
    ids = {s["id"] for s in tables["sources"]}
    if len(ids) != len(tables["sources"]):
        sys.exit("duplicate id in sources.csv")
    bad = []
    for name, rows in tables.items():
        for i, row in enumerate(rows, start=2):
            for sid in str(row.get("source") or "").split("|"):
                if sid and sid not in ids:
                    bad.append("%s.csv line %d: unknown source '%s'" % (name, i, sid))
    if bad:
        sys.exit("\n".join(bad))
    payload = {"built": datetime.date.today().isoformat(), "tables": tables}
    out = os.path.join(ROOT, "assets", "data.js")
    with open(out, "w", encoding="utf-8") as f:
        f.write("/* 자동 생성 파일. 직접 고치지 말고 data/*.csv 를 고친 뒤 python3 scripts/build.py 를 실행하세요. */\n")
        f.write("window.THD = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print("wrote", out, "-", ", ".join("%s(%d)" % (k, len(v)) for k, v in tables.items()))


if __name__ == "__main__":
    main()
