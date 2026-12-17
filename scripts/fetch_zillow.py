#!/usr/bin/env python3
"""Zillow 관측 렌트 지수(ZORI)에서 Tempe 시와 ZIP 85281 행만 뽑아 data/zillow_zori_tempe.csv 로 저장한다.

사용법:  python3 scripts/fetch_zillow.py [--raw DIR] [--start 2022-01]
  --raw DIR   원본 CSV를 내려받아 둘 폴더. 같은 이름의 파일이 이미 있으면 다시 받지 않는다.
표준 라이브러리만 쓴다.
"""
import argparse, csv, os, sys, tempfile, urllib.request

BASE = "https://files.zillowstatic.com/research/public_csvs/zori/"
FILES = {"city": "City_zori_uc_sfrcondomfr_sm_month.csv", "zip": "Zip_zori_uc_sfrcondomfr_sm_month.csv"}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def get(raw, name):
    path = os.path.join(raw, name)
    if not os.path.exists(path):
        req = urllib.request.Request(BASE + name, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=120) as r, open(path, "wb") as f:
            f.write(r.read())
    return path


def find_row(path, pred):
    with open(path, newline="", encoding="utf-8-sig") as f:
        reader = csv.DictReader(f)
        for row in reader:
            if pred(row):
                return row
    sys.exit("row not found in " + path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", default=None)
    ap.add_argument("--start", default="2022-01")
    a = ap.parse_args()
    raw = a.raw or tempfile.mkdtemp(prefix="zillow_")
    os.makedirs(raw, exist_ok=True)
    city = find_row(get(raw, FILES["city"]), lambda r: r["RegionName"] == "Tempe" and r["State"] == "AZ")
    zp = find_row(get(raw, FILES["zip"]), lambda r: r["RegionName"] == "85281")
    months = sorted(k for k in city if k[:2] == "20" and k[:7] >= a.start)
    out = os.path.join(ROOT, "data", "zillow_zori_tempe.csv")
    with open(out, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["month", "tempe_city", "zip_85281", "source"])
        for m in months:
            c, z = city.get(m, ""), zp.get(m, "")
            w.writerow([m[:7], round(float(c)) if c else "", round(float(z)) if z else "", "zillow_zori"])
    print("wrote", out, len(months), "months", months[0][:7], "to", months[-1][:7])


if __name__ == "__main__":
    main()
