# 그림 만들기 안내 (Gemini · Google AI Plus)

2026-11-30 기준. 요금제 한도와 메뉴 이름은 자주 바뀐다. 다르게 보이면 Gemini 도움말 "Generate & edit images with Gemini Apps"를 확인한다.

## 1. 한 번만 해 두는 설정
- **워터마크**: 2026-12-01 확인 결과 Gemini 설정에 끄는 메뉴가 보이지 않는다. 로고가 있는 채로 보내면 Claude가 `scripts/gemini-unmark.py`로 뺀다(덧칠한 반투명 흰색만 거꾸로 계산해서 밑그림 보존, 결과는 확대 비교로 확인). 로고 근처(오른쪽 아래 귀퉁이)에 중요한 사물이 와도 괜찮다.
- **맥(웹)에서 받기**: gemini.google.com에서 그림 위에 마우스 → **Download full size**. 유료 요금제는 2K로 받는다(무료는 1K). 앱·모바일에서 받으면 더 작게 저장된다는 사용자 보고가 있으니, 받은 파일의 가로가 2000px 안팎인지 확인한다(맥: 파일 선택 후 스페이스 → 정보).
  - 1차 토끼 그림은 1195px였다. 2K로 받으면 확대 없이 앱 판 크기(2048×1536)에 거의 그대로 맞는다.
- **스킬 만들기(권장)**: 2026-11부터 Gem이 **스킬(skill)**로 바뀌었다. gemini.google.com(맥 웹) → 사이드바 Customize(안 보이면 More) → Skills → Create → Create manually. 이름 `yeona-puzzle-art`, 지침은 아래 "지침 전문", 토끼 그림을 참고 파일로. 대화창에서 `/yeona-puzzle-art`로 부른다(곧 `@`로 바뀐다고 함).
  - 도움말에 "스킬에서 안 되는 기본 도구"로 동영상·음악·Canvas 등이 적혀 있고 **그림 만들기는 언급이 없다** → 처음 한 번 시험해 보고, 그림이 안 나오거나 화풍이 흐트러지면 아래 대체 방법으로.
  - 대체 방법: 테마마다 새 Chat 하나. 첫 메시지에 지침 전문 + 토끼 그림 첨부, 그다음부터는 주제 두 줄만.

### 지침 전문(스킬 지침 또는 대화 첫 메시지에 그대로, 2026-12-01)
Tasks(작업) 모드가 아니라 **Chat** 모드에서 쓴다. Tasks는 전화·예약·구매처럼 앱 밖 일을 대신하는 기능이다.
```
You are the illustrator for a jigsaw puzzle app for a 3-year-old girl.
Whenever I give you a subject, generate exactly ONE image. Do not write explanations, do not ask questions, and do not offer resizing, cropping, watermark removal, format conversion or tiling — another tool does that.

STYLE — always identical, matching the attached reference image:
- Children's picture-book illustration, soft gouache with colored-pencil texture and a light paper grain.
- Warm pastel palette: sky blue, mint green, coral, sunflower yellow, soft pink, cream.
- Gentle rounded shapes; friendly simple faces with small dot eyes and rosy cheeks.
- Bright daytime, soft even light, no harsh shadows.
- Use the reference image ONLY for style. Never copy its subject or layout.

COMPOSITION — made for cutting into puzzle pieces:
- Landscape 4:3, highest available resolution.
- One main subject, large, near the center, about one third of the picture, fully visible.
- The whole picture is filled with distinct details: every area looks different from every other area, so each puzzle piece has a clue.
- One small, distinct object near each of the four corners, each a different color.
- Sky or plain wall takes at most the top 15%. No large empty or single-color areas.
- Never repeat the same small pattern across the picture (no field of identical flowers, no tiled bricks, no rows of identical windows).

NEVER:
- Text, letters, numbers, writing on signs, logos, brands, famous characters, watermark, border, frame.
- Scary, sad, dangerous, dark or night scenes; sharp tools; close-up realistic human faces.
```
요청은 이렇게 짧게:
```
Subject: {주인공과 하는 일}, in {장소}.
Corner objects: {사물 4개}.
```

## 2. 모델 쓰는 순서
- 기본 모델(Nano Banana 2)은 빠르다. **구도 잡기는 기본 모델로**, 여러 번 고쳐 보며 마음에 드는 장면을 찾는다.
- 마음에 드는 장면이 나오면 그림 아래 더보기(⋯) → **Redo with Pro**(Nano Banana Pro)로 최종본을 만든다. 디테일·지시 따르기가 더 좋다. 다만 다시 그리는 것이라 구도가 조금 바뀔 수 있다 → 둘 다 받아서 보내 주면 비교해서 고른다.
- 한도: 하루 단위로 초기화된다. 공식 표 기준 AI Plus는 이미지 하루 약 50장, Pro로 다시 하기 약 50장(수시로 바뀜). 기본 모델 한도를 다 쓰면 Pro로 다시 하기도 막힌다 → 하루에 테마 하나(6장 안팎)씩이 적당하다.

## 3. 화풍 고정문 (토끼 꽃밭 기준, 바꾸지 않는다)
```
Children's picture-book illustration in the exact art style of the attached reference:
soft gouache with colored-pencil texture, warm pastel palette (sky blue, mint green, coral, sunflower yellow, soft pink),
gentle rounded shapes, friendly cute faces, light paper texture.
Landscape 4:3 aspect ratio. No text, no letters, no logos, no border, no frame.
```

## 4. 주제 쓰는 틀 (퍼즐용 구도 규칙 포함)
```
Subject: {주인공} {하고 있는 일}, in {장소}.
Composition for a jigsaw puzzle:
- the main subject is large, near the center, filling about one third of the picture
- {작은 사물 4~5개}, one in each corner area, each a different color
- every area of the picture has something distinct; sky or plain wall at most the top 15%
- avoid repeating the same small pattern across the whole picture
Cheerful, safe, daytime.
```
`{작은 사물}`의 예: 무당벌레, 나비, 빨간 새, 노란 우산, 파란 공, 달팽이.
- 네 귀퉁이에 서로 다른 색의 작은 사물을 두면 **테두리 조각에 단서**가 생기고(퍼즐), 나중에 **숨은 그림 찾기 대상**으로 그대로 쓸 수 있다(4차).
- "같은 무늬 반복 금지"는 그림 처리 도구의 **헷갈리는 칸** 지표를 낮춘다(토끼 꽃밭은 비슷한 꽃이 많아 48조각에서 13%).

## 5. 다듬기: 다시 그리지 말고 고쳐 달라고 하기
만든 그림을 이어서 대화로 고친다(전체를 다시 그리지 않아서 마음에 드는 부분이 남는다).
- `Keep everything else exactly the same. Make the sky area smaller and add a small red bird in the top-left corner.`
- `Keep everything else exactly the same. Change the large plain green field in the bottom-right into a small pond with a duck.`
- `Keep everything else exactly the same. Remove the text on the sign.`

## 6. 피할 것
- 글자(간판·책 표지 등), 실제 브랜드·캐릭터, 어둡거나 무서운 장면, 사람 얼굴이 크게 나오는 장면(아이가 무서워할 수 있음, 표정이 어색해지기 쉬움).
- 연아 본인의 사진을 Gemini에 올릴 필요는 없다. 가족 사진 퍼즐은 나중에 앱 안에서(기기 안에만 저장) 만든다.

## 7. 보내는 법
- 받은 파일(PNG) 그대로 채팅에 첨부 + 테마와 이름. 예: "동물·식물 / 오리 연못", "우리 동네 / 놀이터".
- Pro 버전과 기본 버전이 둘 다 있으면 둘 다 보내 주면 조각 단서 지도로 비교해서 고른다.
- Claude가 하는 일: `npm run images -- import` → 조각 단서 지도(밋밋한 칸·헷갈리는 칸)와 추천 최대 조각 수 → 접촉 시트 확인 → 문제 있으면 "5장 고치기" 문장을 만들어 돌려준다.

## 8. 모드별 추가 재료 (3차부터)
- **색칠놀이 선화**: 원본을 첨부하고 `Turn this exact illustration into a clean black-and-white coloring page: thick closed outlines, no shading, no gray, white background, same composition. Landscape 4:3.` → 선이 끊기지 않게 Pro로 만드는 것을 권장.
- **틀린 그림 찾기**: 원본을 첨부하고 `Make an exact copy of this illustration with only these changes: {바꿀 것 2~3가지}. Keep everything else pixel-identical.` → 차이 위치는 Claude가 두 그림을 비교해 찾는다.
- **숨은 그림 찾기**: 추가 그림 필요 없음. 4장의 귀퉁이 사물이 찾을 대상이 된다.
