# 데이터 설명

모든 CSV는 UTF-8이고 첫 줄이 열 이름입니다. `source` 열은 `sources.csv`의 `id`를 가리키며, 출처가 여럿이면 `|`로 구분합니다. 빈 칸은 "자료 없음"입니다.

## sources.csv — 출처 목록

| 열 | 뜻 |
|---|---|
| `id` | 다른 CSV에서 가리키는 이름 |
| `label_ko`, `label_en`, `label_zh` | 페이지에 보이는 짧은 이름 (한국어, 영어, 중국어) |
| `title`, `publisher`, `published` | 원문 제목, 발행처, 발행일 |
| `url` | 원문 주소 |
| `checked` | 원문을 직접 열어 숫자를 확인한 날짜 |
| `how` | 확인한 방법. `original PDF`, `original data file`은 1차 자료이고, `news report on Yardi Matrix`처럼 적힌 것은 2차 자료입니다. |

## asu_enrollment.csv — ASU 등록 인원 (가을 21일차)

출처는 ABOR(Arizona Board of Regents) Fall Enrollment Report입니다. ABOR는 보고서 이름에 학년도를 씁니다. "AY2027" 보고서가 가을 2026 자료입니다.

| 열 | 뜻 | 보고서의 표 |
|---|---|---|
| `fall` | 가을 학기 연도 | |
| `asu_total` | ASU 전체 (온라인 포함) | `online_total` + `campus_total` |
| `online_total` | 온라인 과정 학생 (학부 + 대학원) | ASU.FE.3, FE.5 |
| `campus_total` | 캠퍼스 학생, 전 캠퍼스 합계 | ASU.FE.3, FE.5 |
| `campus_resident` | 캠퍼스 학생 중 애리조나 거주자 (등록금 기준) | ASU.FE.16, FE.17 |
| `campus_nonresident` | 캠퍼스 학생 중 비거주자. 타주 학생과 유학생이 함께 들어 있음 | ASU.FE.16, FE.17 |
| `tempe_undergrad`, `tempe_grad` | Tempe 캠퍼스 학부생, 대학원생 | 각 연도 보고서의 Geographic Site 표 |
| `intl_undergrad`, `intl_grad` | 유학생(Non-Resident Alien). 온라인 학생 포함 | ASU.FE.22, FE.23 |
| `first_time_undergrad` | 신입 학부생. 온라인 과정 포함 | ASU.FE.18 |

## asu_first_time_residency.csv — 신입 학부생 출신 지역

ABOR 보고서의 ASU.FE.18입니다(AY2023, AY2024 보고서에서는 ASU.FE.19). `arizona`, `other_us`(미국 다른 주), `foreign`(외국), `first_time_total`(신입 학부생 전체). 출신 주가 확인되지 않은 학생은 세 구분에서 빠져 있어서 합계와 맞지 않습니다.

## student_housing_projects.csv — 학생 주거 단지

| 열 | 뜻 |
|---|---|
| `name` | 단지 이름 |
| `owner` | `private`(민간 학생 아파트) 또는 `asu`(학교 기숙사) |
| `beds` | 침대 수. 철거는 음수 |
| `units` | 세대 수 (알려진 경우) |
| `opening_fall` | 입주가 시작되는 가을 학기 연도. 빈 칸은 미정 |
| `status` | `open`, `demolished`, `unconfirmed`(개장을 확인하지 못함), `under construction`, `construction reported`, `approved` |
| `location` | 위치 |
| `note_ko`, `note_en`, `note_zh` | 비고 (한국어, 영어, 중국어) |

페이지의 "새 침대" 그래프는 이 파일을 `owner`와 `opening_fall`로 더해서 그립니다. 가을 2025의 민간 침대만 예외로, Yardi Matrix가 집계한 완공 침대 수의 두 시점(2024년 1월, 2025년 8월) 차이를 씁니다.

## transactions.csv — 매매와 대출

보도와 보도자료에서 확인한 거래입니다.

| 열 | 뜻 |
|---|---|
| `date` | 거래 시점(연-월). 원문에 거래일이 없으면 보도된 달 |
| `property` | 단지 이름 |
| `type` | `sale`(매매), `land`(부지 매입), `construction loan`(건설 대출), `refinance`(재융자), `recapitalization`(지분 재편) |
| `amount_usd` | 금액(달러). 빈 칸은 비공개 |
| `beds`, `units` | 침대 수, 세대 수 (원문에 나온 경우) |
| `note_ko`, `note_en`, `note_zh` | 내용 (한국어, 영어, 중국어) |

## tempe_apartment_pipeline.csv — Tempe 권역의 새 아파트

MMG의 Phoenix 아파트 공급 보고서(2026년 3분기, 2026년 8월 기준)에 나온 Tempe 권역 단지입니다. `units`(세대 수), `status`(`lease-up` 입주자 모집 중, `under construction` 공사 중, `planned` 계획), `completion`(완공 시기, 연-월). `student_project`는 그 단지가 학생 전용이면 `student_housing_projects.csv`의 이름을 적습니다.

## market_indicators.csv — 시장 지표 (한 줄에 숫자 하나)

| 열 | 뜻 |
|---|---|
| `segment` | `student`(방 단위로 계약하는 학생 전용 아파트) 또는 `conventional`(집 한 채를 통째로 계약하는 그 밖의 아파트) |
| `area` | `ASU`, `US`(Yardi가 집계하는 200개 대학 시장), `US six markets`, `Phoenix metro`, `East Valley` |
| `period` | 기준 시점 |
| `metric` | 지표 이름. 예: `preleasing`(다음 학년도 침대 중 계약이 끝난 비율), `rent_per_bed`(침대당 렌트), `occupancy`(입주율), `beds_existing`(완공 침대) |
| `value`, `unit` | 값과 단위 (`pct`, `usd`, `beds`, `units`) |
| `change`, `change_unit` | 1년 전 대비 변화. `pt`는 퍼센트포인트 |

학생 아파트 지표는 모두 Yardi Matrix 집계이고, Yardi의 보고서와 공개 요약, 이를 인용한 기사에서 옮겼습니다. 페이지의 "학생 아파트 공실률"은 100에서 8월 `preleasing`을 뺀 값입니다. 1년 전 값은 `value`에서 `change`를 빼서 구합니다.

## intl_students.csv — 유학생과 학생 비자

IIE Open Doors(미국 전체, 애리조나, ASU), ICE SEVIS, 국무부 F-1 발급 통계(ApplyBoard 분석)에서 옮긴 값입니다. `change_pct`는 1년 전 대비 변화율입니다. F-1 발급 건수는 원문이 "약"으로 적은 대략적인 수치입니다. 기관마다 유학생을 세는 기준이 달라 서로 숫자가 다릅니다.

## visa_wait_times.csv — 학생 비자 인터뷰 대기

`post`(공관), `country`, `wait_months`(대기 개월 수), `at_most`(1이면 "그 개월 수 이하"), `as_of`(기준일).

## wiche_hs_graduates.csv — 고등학교 졸업생 전망

WICHE "Knocking at the College Door" 11판의 공립 + 사립 합계입니다. `class_of`(졸업 연도), `arizona`, `california`, `us`, `basis`(`reported` 또는 `projected`). `scripts/extract_wiche.py`로 만듭니다.

## zillow_zori_tempe.csv — Zillow 관측 렌트 지수

`month`, `tempe_city`(Tempe 시 전체), `zip_85281`(ASU 캠퍼스 주변 우편번호). 달러, 반올림한 값입니다. 새로 나온 매물의 호가로 만든 추정치입니다. `scripts/fetch_zillow.py`로 만듭니다.

## apartment_list_tempe.csv — Apartment List (Tempe 시)

`month`, `median_rent`(중위 렌트, 달러), `vacancy_pct`(공실 지수, %), `days_on_market`(매물 게시 기간, 일), `concession_pct`(할인 혜택을 내건 매물 비율, %, 2025년부터 집계). `scripts/fetch_apartment_list.py`로 만듭니다.
