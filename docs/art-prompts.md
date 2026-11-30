# 그림 만들기 안내 (Gemini 나노바나나)

## 준비
- Gemini 설정 → **Media Watermark 끄기**(오른쪽 아래 반짝이 로고가 퍼즐 조각에 남지 않게). 끈 뒤에 만든 그림부터 적용된다.
- 가로 4:3, 가능하면 가장 큰 해상도로 받는다.

## 화풍 기준 프롬프트 (2026-11-30 토끼 꽃밭으로 확정)
```
A gentle children's picture-book illustration of {주제},
soft gouache and colored-pencil texture, warm pastel palette (sky blue, mint green, coral, sunflower yellow),
large clear main subject in the center, distinct color areas, simple friendly shapes, no text, no border,
landscape 4:3
```
`{주제}`만 바꾼다. 예: `a white bunny sitting in a sunny flower garden`

## 퍼즐에 좋은 그림
- 주인공이 크고 가운데에 있다.
- 구역마다 색이 달라 조각마다 위치 단서가 있다.
- 하늘·벽처럼 넓고 밋밋한 면이 적다.
- 글자, 무서운 표정, 어두운 장면이 없다.

## 모드별 추가 재료 (3차부터)
- **색칠놀이 선화**: 원본을 첨부하고 `Turn this exact illustration into a clean black-and-white coloring page: thick closed outlines, no shading, no gray, white background, same composition.`
- **틀린 그림 찾기**: 원본을 첨부하고 `Make an exact copy of this illustration with only these changes: {바꿀 것 2~3가지}. Keep everything else pixel-identical.` → 차이 위치는 Claude가 두 그림을 비교해 찾는다.
- **숨은 그림 찾기**: 추가 그림 필요 없음. 찾을 대상은 그림을 넣을 때 Claude가 표시한다.
