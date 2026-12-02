# 그림 묶음 4 — 명화 틀린 그림 찾기(3차 마무리, 2026-12-02)

보호자 결정(2026-12-02): 3차는 명화로 틀린 그림 6~8장을 만들어 닫는다(색칠놀이는 나중).
명화는 붓 자국이 많아 Gemini가 아무 데나 고치면 그림 전체가 다시 그려지기 쉽다 → **그림마다 바꿀 곳 3군데를 정해서** 부탁한다.

## 만드는 법(Gemini 앱, 그림마다)
1. **새 대화**, 원본 1장 첨부 — Claude가 보낸 `jamo-spotdiff-originals.zip`의 그림(앱 퍼즐과 똑같이 4:3으로 자른 것). 미술관 원본이 아니라 꼭 이 파일로.
2. 아래 **공통 머리말 + 그 그림의 3줄**을 붙여 넣기
3. 결과가 원본과 구도·색이 달라졌거나 3군데 말고도 바뀐 곳이 많으면 **Redo with Pro**(또는 다시 생성)
4. **Download full size** → 파일 이름은 그대로 두고 Claude에게 보내기(여러 장을 한꺼번에 보내도 됨, 어느 그림인지 알려 주기)

## 공통 머리말
```
This is a famous painting. Edit it for a spot-the-difference game for a 4-year-old.
Make exactly these 3 changes and keep everything else exactly the same: same size and framing, same composition, same brush strokes and painting style, same colors, nothing moved or redrawn.
Each change must be big and easy to see. Do not change any faces. No text, letters, numbers or logos.
```

## 그림마다 3줄
| # | 그림(파일) | 바꿀 곳 |
|---|---|---|
| 1 | 고흐의 방 `01-van-gogh-bedroom.jpg` | 1. Change the red blanket on the bed to bright green. 2. Remove the chair in the front, next to the bed, completely. 3. Add a small orange cat sleeping on the floor in the front. |
| 2 | 사과 바구니 `02-cezanne-basket-apples.jpg` | 1. Change the dark wine bottle to bright blue. 2. Remove the stack of cookies on the plate completely. 3. Add one big yellow banana on the white tablecloth. |
| 3 | 포도와 과일 `03-van-gogh-grapes.jpg` | 1. Change the green pear to bright red. 2. Remove one of the lemons at the top completely. 3. Add a small blue butterfly in an empty spot of the background. |
| 4 | 알록달록 과일 `04-renoir-fruits-midi.jpg` | 1. Change the purple eggplant on the left to bright yellow. 2. Remove the round pomegranate on the right completely. 3. Add one green apple in an empty spot on the white cloth. |
| 5 | 바닷가 놀이 `05-potthast-holiday.jpg` | 1. Change the yellow hat to bright red. 2. Remove the small red toy on the sand completely. 3. Add a big blue-and-white beach ball on the sand. |
| 6 | 해변의 배 `06-monet-sainte-adresse.jpg` | 1. Change the big blue boat on the sand to bright red. 2. Remove one of the sailboats on the sea completely. 3. Add a white seagull flying in the sky. |
| 7 | 사이좋은 동물들 `07-hicks-peaceable-kingdom.jpg` | 1. Change the color of the cow on the right to bright black-and-white spots. 2. Remove the goat at the bottom right completely. 3. Add a small white rabbit in the grass at the bottom left. |
| 8 | 스케이트 타는 날 `08-bellows-love-of-winter.jpg` | 1. Change the red coat of the child in the front to bright blue. 2. Remove the small house with the red roof in the background completely. 3. Add a red wooden sled on the ice in an empty spot. |

## 받은 뒤(Claude)
`docs/design/03-slice3.md` "틀린 그림 찾기" 넣기 순서(로고 빼기 → import `.diff` → `npm run spotdiff` 확인 그림을 눈으로 → `--write` → `npm run images`).
자동 찾기가 "전체가 다시 그려짐(다른 점 12% 초과)·밀림·다른 곳 7군데 이상"이면 그 그림만 다시 만들어 달라고 부탁한다.
명화는 붓 자국 때문에 잡티가 많을 수 있다: 3군데가 또렷하고 나머지가 작은 잡티면, 확인 그림을 보고 3군데만 적는다.

## 결과
| 그림 | 받은 날 | 다른 곳 | 메모 |
|---|---|---|---|
