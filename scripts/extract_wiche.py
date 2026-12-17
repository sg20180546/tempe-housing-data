#!/usr/bin/env python3
"""WICHE 'Knocking at the College Door' 11판 데이터 파일(xlsx)에서 애리조나, 캘리포니아, 미국 전체의
고등학교 졸업생 수(공립 + 사립 합계)를 뽑아 data/wiche_hs_graduates.csv 로 저장한다.

사용법:  python3 scripts/extract_wiche.py PATH_TO_XLSX [--first 2022] [--last 2041]
xlsx 주소는 data/sources.csv 의 wiche_2024 행에 있다. 표준 라이브러리만 쓴다.
"""
import argparse, csv, os, re, zipfile
from xml.etree import ElementTree as ET

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AREAS = {"AZ": "arizona", "CA": "california", "_U": "us"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("xlsx")
    ap.add_argument("--first", type=int, default=2022)
    ap.add_argument("--last", type=int, default=2041)
    a = ap.parse_args()
    z = zipfile.ZipFile(a.xlsx)
    strings = ["".join(t.text or "" for t in si.iter(NS + "t")) for si in ET.fromstring(z.read("xl/sharedStrings.xml"))]
    wb = ET.fromstring(z.read("xl/workbook.xml"))
    rid = {s.get("name"): s.get(REL) for s in wb.find(NS + "sheets")}
    rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
    data, basis, header = {}, {}, None
    for _, el in ET.iterparse(z.open("xl/" + rels[rid["Data"]])):
        if el.tag != NS + "row":
            continue
        cells = {}
        for c in el:
            v = c.find(NS + "v")
            if v is not None:
                cells[re.match(r"[A-Z]+", c.get("r")).group()] = strings[int(v.text)] if c.get("t") == "s" else v.text
        el.clear()
        if header is None:
            header = {name: col for col, name in cells.items()}
            continue
        g = lambda name: cells.get(header[name])
        if (g("Stabbr") in AREAS and g("SchoolSector") == "Grand Total (public+private)"
                and g("Grade") == "High school graduates" and g("RaceEthnicity") == "Total/any"):
            year = int(g("ClassOf")[-4:])
            data.setdefault(year, {})[AREAS[g("Stabbr")]] = round(float(g("Students")))
            if g("Stabbr") == "AZ":
                basis[year] = "projected" if g("ActualProjected").startswith("Proj") else "reported"
    out = os.path.join(ROOT, "data", "wiche_hs_graduates.csv")
    with open(out, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["class_of", "arizona", "california", "us", "basis", "source"])
        for y in sorted(data):
            if a.first <= y <= a.last:
                w.writerow([y, data[y]["arizona"], data[y]["california"], data[y]["us"], basis[y], "wiche_2024"])
    print("wrote", out)


if __name__ == "__main__":
    main()
