#!/usr/bin/env python3
"""Apartment List 공개 데이터에서 Tempe 시 행만 뽑아 data/apartment_list_tempe.csv 로 저장한다.

Apartment List는 매달 파일 주소가 바뀐다. 그래서 자료 페이지에서 최신 CSV 주소를 찾아 내려받는다.
사용법:  python3 scripts/fetch_apartment_list.py [--raw DIR] [--start 2022-01]
표준 라이브러리만 쓴다.
"""
import argparse, csv, os, re, sys, tempfile, urllib.request

PAGE = "https://www.apartmentlist.com/research/category/data-rent-estimates"
WANT = {  # 결과 열 이름: 파일 이름에 들어 있는 문자열
    "median_rent": "Apartment_List_Rent_Estimates_20",
    "vacancy_pct": "Apartment_List_Vacancy_Index_",
    "days_on_market": "Apartment_List_Time_On_Market_",
    "concession_pct": "Apartment_List_Concession_Rates_",
}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36"}


def fetch(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as r:
        return r.read()


def tempe_row(path, overall_only):
    with open(path, newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            if row.get("location_name") == "Tempe, AZ" and row.get("location_type") == "City":
                if overall_only and row.get("bed_size", "overall") != "overall":
                    continue
                return row
    sys.exit("Tempe row not found in " + path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", default=None)
    ap.add_argument("--start", default="2022-01")
    a = ap.parse_args()
    raw = a.raw or tempfile.mkdtemp(prefix="apartmentlist_")
    os.makedirs(raw, exist_ok=True)
    page_path = os.path.join(raw, "page.html")
    if not os.path.exists(page_path):
        with open(page_path, "wb") as f:
            f.write(fetch(PAGE))
    html = open(page_path, encoding="utf-8", errors="replace").read()
    links = sorted(set(re.findall(r"(?:https:)?//assets\.ctfassets\.net/[A-Za-z0-9/_.-]+\.csv", html)))
    rows = {}
    for col, key in WANT.items():
        hit = [u for u in links if key in u]
        if not hit:
            sys.exit("link not found for " + key)
        url = hit[-1] if hit[-1].startswith("http") else "https:" + hit[-1]
        path = os.path.join(raw, os.path.basename(url))
        if not os.path.exists(path):
            with open(path, "wb") as f:
                f.write(fetch(url))
        rows[col] = tempe_row(path, col == "median_rent")
        print(col, "<-", os.path.basename(url))
    months = sorted(k for k in rows["median_rent"] if re.match(r"20\d\d_\d\d$", k) and k.replace("_", "-") >= a.start)
    out = os.path.join(ROOT, "data", "apartment_list_tempe.csv")

    def val(col, m):
        v = rows[col].get(m, "")
        if v in ("", "NA"):
            return ""
        x = float(v)
        if col in ("vacancy_pct", "concession_pct"):
            return round(x * 100, 1)
        return round(x, 1) if col == "days_on_market" else round(x)

    with open(out, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["month"] + list(WANT) + ["source"])
        for m in months:
            w.writerow([m.replace("_", "-")] + [val(c, m) for c in WANT] + ["apartmentlist"])
    print("wrote", out, len(months), "months")


if __name__ == "__main__":
    main()
