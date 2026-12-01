# 명화 확장(2026-12-02 보호자 결정)

창작 그림은 천천히 하나씩 넣는 재미로, **메인은 명화 퍼즐**. 명화를 모두 **40장**으로 늘리고, 명화 갈래 안을 주제 **5개**로 나눈다:
**동물 · 식물 · 해수변 · 인물 · 풍경**(서양·동양 구분 대신 — 아이는 주제로 고른다. 누가 그렸는지는 그림 설명에 남긴다).

## 단계
1. **고르는 기준과 후보 모으기**(이 문서, `npm run museum`) — 앱은 바뀌지 않음
2. 명화 갈래를 주제 5개로 다시 나누기(기존 19장 옮기기, 그림 id 유지), 새 테마 이름 녹음
3. 첫 명화 묶음 21장 넣기(4:3 자르기·조각 수·이름 녹음)
4. 명화 숨은 그림 찾기(북적이는 그림에 찾을 대상)
5. 정리·next 확인·stable

## 1. 고르는 기준
1. **가로**: 가로/세로 1.15~1.8(4:3으로 잘라 25% 넘게 잃지 않게), 짧은 변 1200px 이상.
2. **빼는 소재**: 누드·목욕하는 사람, 죽음·해골·바니타스, 사냥·사냥감 정물, 종교 고난·성인, 전쟁·군인·무기, 폭풍·난파·불, 밤·어둠, 술·담배. (도구가 제목·주제 낱말로 1차로 거르고, 사람이 그림을 보고 다시 거른다)
3. **글씨 없음**: 화면에 글씨·낙관이 크게 있으면 빼거나, 4:3 자르기로 피할 수 있는 것만.
4. **아이 눈에 맞게**: 밝고, 알아볼 수 있는 대상(동물·꽃·과일·아이·배·집)이 크게 있고, 색 구역이 또렷할 것. 하늘·물·바탕만 넓은 그림은 조각 단서가 모자라 뺀다.
5. **출처**: 미술관 데이터에 공공 영역/CC0 표시가 있는 회화만(CLAUDE.md 콘텐츠 규칙).

## 후보 모으기 도구 — `npm run museum`
- `scripts/museum.ts`: 시카고 미술관(API·IIIF)과 클리블랜드 미술관(Open Access API)에서 주제어(주제마다 10여 개)로 공공 영역 회화를 찾는다.
  메트로폴리탄은 검색 API가 닫혀 있어(410) 작품 번호를 알 때만 쓴다.
- 거르기: 기준 1·2 + 검색어가 제목·미술관 주제 낱말에 있어야(클리블랜드 검색은 긴 설명 어디든 걸려서 엉뚱한 그림이 많이 나옴).
- 점수(0~100, 정렬용): 밝기 30% · 색 풍부함 35% · 조각 단서(5×4 칸 가운데 밋밋하지 않은 칸) 35%. **점수는 순서일 뿐 고르는 것은 눈으로**: 액자·족자 테두리가 있는 그림이나 수묵화가 점수만 높게 나오는 경우가 많다.
- 결과: `generated/museum/`(저장소에 넣지 않음) — `candidates.json`, 주제별 모아 보기 `sheet-<주제>.png`, 고른 것 `picks.png`.
- 2026-12-02 실행: 찾은 작품 831 → 기준 통과 327장. 동물 회화가 가장 적어(서양 미술관에 동물이 주인공인 밝은 그림이 드묾) 이름으로 따로 찾아 보탬.
- 시카고 IIIF는 정해진 너비만 준다(843·1686·3000 등, 480은 403).

## 고른 21장(+ 기존 19장 = 40장) — `content/museum-picks.json`
| 주제 | 작품 | 키 | 원본 |
|---|---|---|---|
| 동물 | Edward Hicks 「The Peaceable Kingdom」(c. 1816–18) | `cma-acc-1945.38` | 3400×2669 |
| 동물 | Rosa Bonheur 「Cattle at Rest on a Hillside in the Alps」(1885) | `aic-39542` | 2723×2250 |
| 동물 | 작가 미상 「The Elephant of Maharana Jai Singh of Mewar (r. 1680–98) Catches a Horse by the Tail」(c. 1680) | `cma-acc-2018.137` | 3400×2229 |
| 동물 | 작가 미상 「A Monumental Portrait of a Monkey」(c. 1705–1710) | `aic-210511` | 10145×8319 |
| 동물 | Emile van Marcke de Lummen 「Study of a Cow」(c. 1875–90) | `aic-86298` | 3000×2040 |
| 동물 | Theodor Esbern Philipsen 「Les Oies」(1897) | `aic-222003` | 2939×2250 |
| 동물 | Constant Troyon 「Pasture in Normandy」(1852) | `aic-897` | 3000×2095 |
| 식물 | Vincent van Gogh 「Grapes, Lemons, Pears, and Apples」(1887) | `aic-64957` | 2717×2250 |
| 식물 | Pierre-Auguste Renoir 「Chrysanthemums」(1881–82) | `aic-16617` | 2703×2250 |
| 식물 | Pierre-Auguste Renoir 「Fruits of the Midi」(1881) | `aic-16629` | 15754×12149 |
| 해수변 | Edward Henry Potthast 「A Holiday」(c. 1915) | `aic-71573` | 5778×4322 |
| 해수변 | Joaquín Sorolla y Bastida 「Rocks at the Lighthouse, Biarritz」(1906) | `aic-66144` | 3000×1781 |
| 해수변 | Claude Monet 「The Beach at Sainte-Adresse」(1867) | `aic-14598` | 6793×5021 |
| 해수변 | Claude Monet 「Cliff Walk at Pourville」(1882) | `aic-14620` | 6356×5090 |
| 해수변 | Paul Signac 「Les Andelys, Côte d'Aval」(1886) | `aic-122130` | 3000×1960 |
| 인물 | George Wesley Bellows 「Love of Winter」(1914) | `aic-109780` | 5767×4577 |
| 인물 | Pierre-Auguste Renoir 「Near the Lake」(1879–80) | `aic-95654` | 13618×11401 |
| 인물 | Gustave Caillebotte 「Paris Street; Rainy Day」(1877) | `aic-20684` | 9987×7755 |
| 풍경 | Claude Monet 「Poppy Field (Giverny)」(1890–91) | `aic-4783` | 6770×4397 |
| 풍경 | Claude Monet 「Sandvika, Norway」(1895) | `aic-86998` | 8923×6981 |
| 풍경 | Paul Cezanne 「Auvers, Panoramic View」(1873–75) | `aic-14556` | 12293×9759 |

자르기 메모: 「Elephant of Maharana」은 위쪽 글씨와 빨간 테두리를, 원숭이 그림은 빨간 테두리를 4:3 자르기로 뺀다. 소로야 해변(1.68)·시냐크(1.53)는 양옆을 조금 자른다.

후보(바꿔 넣을 것):
- `cma-acc-1967.193.f` Zhang Ruoai 「Desk Album: Flower and Bird Paintings (Rose)」
- `aic-16633` Alfred Sisley 「The Seine at Port-Marly, Piles of Sand」
- `aic-81555` Pierre-Auguste Renoir 「Lunch at the Restaurant Fournaise (The Rowers' Lunch)」
- `cma-acc-1985.270` Hishikawa Moronobu 「Spring Dance Scene」
- `aic-64818` Claude Monet 「Stacks of Wheat (End of Summer)」
- `aic-45838` Camille Pissarro 「Snow at Louveciennes」
- `aic-181702` Aelbert Cuyp 「A View of Vianen with a Herdsman and Cattle by a River」

## 기존 19장의 주제(2단계에서 옮김, 그림 id 그대로)
- 동물(1): 원숭이 산수(gibbons)
- 식물(5): 해바라기 · 붓꽃 · 협죽도 · 세잔 사과 두 점
- 해수변(3): 보르디게라 · 클리시 다리 낚시 · 수련 연못
- 인물(5): 그랑드자트 · 모네 가족 · 크로케 · 곽분양행락도 두 점(잔치 · 아이들 놀이)
- 풍경(5): 사이프러스 밀밭 · 추수 · 두 그루 포플러 · 고흐의 방 · 책거리
→ 새 21장을 더하면 주제마다 **8장씩**.

## 2·3단계 결과(2026-12-02, next)
- 명화 테마 `masterpieces`·`eastern`을 주제 테마 5개로 바꿈: `art-animal`(동물) · `art-plant`(식물) · `art-water`(해수변) · `art-people`(인물) · `art-land`(풍경), 순서 1~5, 창작 테마는 6~9. 그림 id·원본·변환 결과는 그대로(옮기기만).
- 새 21장: 원본은 시카고 IIIF 3000px / 클리블랜드 print(3400px). 코끼리 그림은 빨간 테두리·위쪽 글씨를, 원숭이 그림은 빨간 테두리를 빼고 손으로 4:3, 나머지는 가운데 4:3.
- 조각 수 상한(눈으로 매김, 단서 지도 참고): 12 — 언덕 위의 소·코끼리와 말·커다란 원숭이·얼룩소·양귀비 들판·눈 덮인 마을 / 20 — 거위들·목장의 소와 양·바위 해변·해변의 배·바닷가 언덕·강가 마을·언덕 위 마을 / 24 — 사이좋은 동물들·포도와 과일·국화 꽃병·알록달록 과일·바닷가 놀이·호숫가에서·비 오는 거리 / 35 — 스케이트 타는 날.
- 테마 대표 그림: 동물 코끼리와 말 · 식물 국화 꽃병 · 해수변 바닷가 놀이 · 인물 공원 나들이 · 풍경 밀밭.
- 녹음: 새 이름·말 52문장은 수진 녹음 도우미(빠진 것만)로. 그전에는 iPad 음성. 옛 이름(서양미술·동양미술 등) 녹음은 묶음에서 저절로 빠짐.

## 4단계 결과: 명화 숨은 그림 찾기(2026-12-02, next)
- 북적이거나 찾을 것이 또렷한 명화 12장에 4개씩(같은 것이 여러 군데면 아무 데나): 공원 나들이(원숭이·강아지 2·돛단배·하얀 옷 아이), 사이좋은 동물들(사자·어린 양·염소·소), 추수(낮잠 자는 아저씨·빨간 물병·교회·짚더미), 스케이트 타는 날(빨간 지붕 집·노란 머리 아이·초록 옷 입은 사람·노란 옷 아줌마), 바닷가 놀이(노란 모자·빨간 장난감·분홍 리본·노란 리본), 해변의 배(파란 배·돛단배 3·파란 옷 아저씨·바구니 2), 비 오는 거리(마차 바퀴·가로등·말·높은 모자), 목장의 소와 양(양 2·엎드린 소·목동 아저씨·멀리 있는 소 2), 곽분양행락도 아이들(날아가는 새·높은 탑·공·뾰족한 바위산), 코끼리와 말(말·하얀 상아·노란 모자·방울), 알록달록 과일(가지·빨간 피망·석류·레몬), 포도와 과일(배·사과 4·레몬 2·노란 잎 2).
- 자리는 Claude가 격자 그림을 보고 정하고 `npm run seekcheck`(`scripts/seek-check.py`) 확인 그림으로 눈으로 맞춤. 숨은 그림은 모두 19장(창작 7 + 명화 12).
- 녹음: 새 찾을 것 이름은 수진 녹음 도우미(빠진 것만)에 들어감.
