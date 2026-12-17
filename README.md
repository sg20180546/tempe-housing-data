# ASU Tempe 학생 주거 시장, 숫자로 보기

ASU Tempe 캠퍼스 주변 학생 주거 시장의 수요(학생 수), 공급(침대 수), 그 결과(선임대율과 렌트)를 공개 자료로 정리한 한 장짜리 웹페이지와 그 데이터입니다.

- 사이트: https://sg20180546.github.io/tempe-housing-data/
- 자료 기준일: 2026-12-17
- 문의: sbyeon12@asu.edu

## 왜 만들었나

집을 빌려주는 쪽은 공실률과 경쟁 단지 가격을 보면서 렌트를 정합니다. 빌리는 학생은 광고 가격만 봅니다. 이 저장소는 그 차이를 줄이려고, 누구나 확인할 수 있는 공개 자료만 모아 둔 곳입니다.

## 폴더 구조

| 경로 | 내용 |
|---|---|
| `index.html` | 페이지 본문과 스타일. 설명 문장은 여기에 있습니다. |
| `assets/charts.js` | 그래프를 그리는 코드. 외부 라이브러리를 쓰지 않습니다. |
| `assets/app.js` | 데이터를 읽어 그래프와 표를 페이지에 넣는 코드. |
| `assets/data.js` | `data/*.csv`에서 자동으로 만든 파일. 직접 고치지 않습니다. |
| `data/` | 모든 숫자의 원본 CSV. 파일별 설명은 [data/README.md](data/README.md)에 있습니다. |
| `data/sources.csv` | 출처 목록. 다른 CSV의 `source` 열이 이 파일의 `id`를 가리킵니다. |
| `scripts/build.py` | `data/*.csv`를 `assets/data.js`로 바꿉니다. |
| `scripts/fetch_zillow.py` | Zillow 렌트 지수에서 Tempe 행을 내려받습니다. |
| `scripts/fetch_apartment_list.py` | Apartment List 공개 데이터에서 Tempe 행을 내려받습니다. |
| `scripts/extract_wiche.py` | WICHE 고등학교 졸업생 전망 파일에서 애리조나, 캘리포니아, 미국 전체를 뽑습니다. |

## 내 컴퓨터에서 보기

`index.html`을 브라우저로 열면 됩니다. 서버나 설치할 것이 없습니다.

## 숫자를 고치거나 추가하는 방법

1. `data/` 안의 CSV를 고칩니다. 새 출처를 쓰면 `data/sources.csv`에 한 줄을 추가합니다.
2. `python3 scripts/build.py`를 실행합니다. 출처 `id`가 빠졌거나 CSV 형식이 틀리면 여기서 멈춥니다.
3. `index.html`을 열어 확인합니다. 본문 설명 문장 중 일부는 `index.html`과 `assets/app.js`에 직접 적혀 있으니, 숫자를 바꿨다면 문장도 함께 확인합니다.
4. 커밋하고 `main`에 올리면 GitHub Pages가 사이트를 갱신합니다.

매달 바뀌는 시장 데이터는 아래처럼 갱신합니다. 모두 파이썬 표준 라이브러리만 씁니다.

```sh
python3 scripts/fetch_zillow.py
python3 scripts/fetch_apartment_list.py
python3 scripts/build.py
```

ABOR 등록 인원, 단지 목록, Yardi Matrix 인용 수치는 원문을 읽고 손으로 옮긴 값입니다. 어느 표에서 옮겼는지는 [data/README.md](data/README.md)에 적었습니다.

## 숫자를 싣는 기준

- 원문(보고서 PDF, 원본 데이터 파일, 기사 본문)을 직접 열어 확인한 숫자만 실었습니다. `data/sources.csv`의 `checked` 열이 확인한 날짜이고, `how` 열이 확인한 방법입니다.
- 2차 자료를 거친 숫자(예: 기사에 인용된 Yardi Matrix 수치)는 출처 이름에 그 사실을 적었습니다.
- 확인하지 못한 숫자는 넣지 않고 아래 목록에 남겼습니다.

## 아직 넣지 못한 것

- 2023~2025년에 문을 연 민간 학생 아파트의 단지별 침대 수
- ASU 주변 선임대율과 렌트의 월별 시계열 (Yardi Matrix 유료 자료)
- 2026-27 임대 시즌 ASU 단독 렌트 변화율 (기사에는 4개 대학의 범위 3.3~6.0%만 나옴)
- 학생 아파트 매매와 대출 사례
- 리스 양도(sublease) 글의 수
- 미국 비자·이민 정책 변화의 날짜별 정리
- 승인 전 단계에 있는 개발 계획 (예: Marshall on Spence)

## 개인 정보

이 저장소에는 공개 자료만 있습니다. 개인의 계약서, 렌트 금액, 갱신 오퍼처럼 특정인을 알아볼 수 있는 자료는 넣지 않습니다. 제보할 때도 이런 자료를 저장소에 직접 올리지 말고 메일로 문의해 주세요.

## 데이터 출처와 이용

각 숫자의 저작권과 이용 조건은 원 출처에 있습니다. 다시 쓸 때는 `data/sources.csv`에 적힌 원 출처를 밝혀 주세요. Zillow 자료는 Zillow Research, Apartment List 자료는 Apartment List Research가 공개한 것입니다.

이 페이지는 공개 자료를 정리한 것이며 법률·재무 자문이 아닙니다. 숫자가 출처 원문과 다르면 원문이 맞습니다.
