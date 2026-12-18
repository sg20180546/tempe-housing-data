#!/usr/bin/env python3
"""data/*.csv 를 assets/data.js 로, i18n/*.json 을 assets/i18n.js 로 만든다. 페이지(index.html)는 이 두 파일만 읽는다.

사용법:  python3 scripts/build.py
- 숫자처럼 보이는 값은 숫자로, 빈 칸은 null 로 바꾼다.
- 모든 CSV의 source 열에 적힌 출처 id가 data/sources.csv 에 있는지 검사한다. 없으면 실패한다.
- 언어 파일(ko, en, zh)의 키, 목록 길이, {변수} 이름이 서로 같은지 검사한다. 다르면 실패한다.
- index.html 의 스크립트 주소에 파일 내용 해시(?v=...)를 붙인다. assets/ 의 코드를 고친 뒤에도 이 스크립트를 실행한다.
표준 라이브러리만 쓴다.
"""
import csv, datetime, hashlib, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
I18N = os.path.join(ROOT, "i18n")
LANGS = ["ko", "en", "zh"]   # 첫 번째가 기준 언어
VAR = re.compile(r"\{(\w+)\}")
NUM = re.compile(r"-?\d+(\.\d+)?$")
TEXT_COLS = {"fall", "month", "period", "as_of", "published", "checked", "class_of", "opening_fall", "completion", "date"}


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


def build_i18n():
    """언어 파일을 읽어 서로 맞는지 확인하고 assets/i18n.js 로 쓴다."""
    dicts = {}
    for lang in LANGS:
        with open(os.path.join(I18N, lang + ".json"), encoding="utf-8") as f:
            dicts[lang] = json.load(f)
    base, bad = dicts[LANGS[0]], []
    shape = lambda v: [sorted(set(VAR.findall(x))) for x in (v if isinstance(v, list) else [v])]
    for lang in LANGS[1:]:
        d = dicts[lang]
        for k in base:
            if k not in d:
                bad.append("%s.json: 키 없음 '%s'" % (lang, k))
            elif isinstance(base[k], list) != isinstance(d[k], list) or shape(base[k]) != shape(d[k]):
                bad.append("%s.json: '%s' 의 목록 길이나 {변수}가 %s.json 과 다름" % (lang, k, LANGS[0]))
        bad += ["%s.json: %s.json 에 없는 키 '%s'" % (lang, LANGS[0], k) for k in d if k not in base]
    if bad:
        sys.exit("\n".join(bad))
    out = os.path.join(ROOT, "assets", "i18n.js")
    with open(out, "w", encoding="utf-8") as f:
        f.write("/* 자동 생성 파일. 직접 고치지 말고 i18n/*.json 을 고친 뒤 python3 scripts/build.py 를 실행하세요. */\n")
        f.write("window.I18N = " + json.dumps(dicts, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print("wrote", out, "-", ", ".join("%s(%d)" % (k, len(v)) for k, v in dicts.items()))


def stamp_assets():
    """index.html 의 <script src="assets/x.js"> 에 ?v=내용 해시 를 붙인다.
    파일 내용이 바뀌면 주소도 바뀌므로, 브라우저에 남은 옛 파일이 새 파일과 섞이지 않는다."""
    path = os.path.join(ROOT, "index.html")
    with open(path, encoding="utf-8") as f:
        html = f.read()

    def repl(m):
        with open(os.path.join(ROOT, "assets", m.group(1)), "rb") as f:
            return '<script src="assets/%s?v=%s"></script>' % (m.group(1), hashlib.sha1(f.read()).hexdigest()[:8])

    new, n = re.subn(r'<script src="assets/([\w.-]+\.js)(?:\?v=\w+)?"></script>', repl, html)
    if not n:
        sys.exit("index.html: assets 스크립트 태그를 찾지 못했습니다")
    if new != html:
        with open(path, "w", encoding="utf-8") as f:
            f.write(new)
    print("stamped", n, "script tags in index.html")


def main():
    build_i18n()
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
    stamp_assets()


if __name__ == "__main__":
    main()
