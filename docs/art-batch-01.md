# 그림 묶음 1 — 동물·식물 5장 + 우리 동네 6장 (2026-12-01)

목표: 2차(테마 3 × 그림 6)의 그림. 명화 6장은 생성이 아니라 CC0 소장처에서 받는다(따로 목록).
기준 그림: **고슴도치 정원**(`content/themes/animals/src/hedgehog-garden.jpg`). 프롬프트 한 번으로 화풍·구도가 잘 나온 그림이라 앞부분을 거의 그대로 쓴다.

## 쓰는 법 (Gemini · Chat · 이미지 만들기)
1. 새 대화를 열고 **고슴도치 정원 그림을 첨부**한다.
2. 아래 **공통 앞부분 + 그림 하나의 SCENE + 공통 뒷부분**을 이어 붙여 보낸다.
3. 같은 대화에서 다음 그림은 `Next picture. Same style and rules as before, same reference image.` 한 줄 + 그 그림의 SCENE만 보낸다.
4. 그림이 앞 그림을 닮아 가거나(구도·사물 반복) 화풍이 흐트러지면 새 대화에서 1번부터 다시.
5. 맥 웹에서 **Download full size** → 파일 이름만 아래 id로 바꿔 보내면 된다(로고는 Claude가 뺀다).

### 공통 앞부분
```
Create one illustration in landscape 4:3 aspect ratio, at the highest resolution.

STYLE: Match the art style of the attached reference image exactly — a children's picture-book illustration in soft gouache with colored-pencil texture and a light, visible paper grain; warm pastel palette of sky blue, mint green, coral, sunflower yellow, soft pink and cream; gentle rounded shapes; simple friendly animal faces with small dot eyes and rosy cheeks; bright, soft daytime light with no harsh shadows; calm, cozy and happy. Use the reference ONLY for style — do not copy its hedgehog, cottage, garden or layout.
```

### 공통 뒷부분
```
PUZZLE RULES (this picture will be cut into jigsaw pieces): every area of the picture must look clearly different from every other area, with its own colors and objects. No large empty or single-color areas; sky, water or wall surfaces must have soft details. Do not repeat the same small pattern anywhere — no rows of identical flowers, fish, leaves or windows, no checkered or striped fabrics, no brick or tile textures.

DO NOT INCLUDE: any text, letters, numbers or signs with writing; logos, watermarks, borders or frames; famous or branded characters; people; anything scary, sad, dark or dangerous.
```

---

## 동물·식물 (animals)

### 1. `octopus-sea` 문어 · "바닷속 친구들과 노는 문어"
```
SCENE: A friendly coral-pink octopus in the center of a sunny shallow sea, waving two arms and holding a small yellow starfish. The octopus is large and fully visible, about one third of the picture height.
- Upper left: light rays from the surface and a round sea turtle swimming.
- Upper right: a tall mint-green kelp plant and a small orange clownfish.
- Lower left: a pink and purple coral garden with one blue sea anemone.
- Lower right: a sandy floor with a big spiral seashell and a little red crab.
- Near the corners: a white jellyfish (top-left), a yellow pufferfish (top-right), a green sea snail on a rock (bottom-left), a lilac seahorse (bottom-right).
- Bubbles rise from the octopus, each a different size.
```

### 2. `squirrel-forest` 다람쥐 · "도토리 모으는 다람쥐"
```
SCENE: A little red-brown squirrel in the center of an autumn forest clearing, hugging a big acorn, standing on a mossy log. The squirrel is large and fully visible, about one third of the picture height.
- Upper left: a maple tree with orange and red leaves and a round hole with an owl peeking out.
- Upper right: a yellow ginkgo tree and a blue sky strip with one small cloud at the very top.
- Lower left: a cluster of red-capped mushrooms with white dots and a small pile of fallen leaves of mixed colors.
- Lower right: a little stream with smooth stones and a wooden bridge.
- Near the corners: a yellow butterfly (top-left), a blue jay on a branch (top-right), a brown pinecone and a green caterpillar (bottom-left), a purple wildflower with a bee (bottom-right).
```

### 3. `calf-farm` 아기 젖소 · "농장의 아기 젖소"
```
SCENE: A cute black-and-white baby cow in the center of a sunny farmyard, wearing a small yellow bell, standing on green grass. The calf is large and fully visible, about one third of the picture height.
- Upper left: a red barn with a white door and a round hay loft window.
- Upper right: a windmill on a hill and a sky strip with one cloud at the very top.
- Lower left: a pink pig in a small mud puddle next to a wooden water trough.
- Lower right: a mother hen with two yellow chicks near a small vegetable patch with one pumpkin.
- Near the corners: a white goose (top-left), a sunflower (top-right), a blue watering can (bottom-left), a brown rabbit (bottom-right).
- The calf's black patches are big and few, not a repeating pattern.
```

### 4. `elephant-waterhole` 아기 코끼리 · "물 뿌리는 아기 코끼리"
```
SCENE: A baby elephant in the center of a sunny savanna waterhole, happily spraying a fountain of water from its trunk. The elephant is large and fully visible, about one third of the picture height.
- Upper left: a flat-topped acacia tree with a giraffe nibbling its leaves.
- Upper right: soft distant hills and a warm sky strip with one cloud at the very top.
- Lower left: tall golden grass with a little meerkat standing up.
- Lower right: the blue waterhole with a pink flamingo standing on one leg and a lily pad.
- Near the corners: an orange butterfly (top-left), a small blue bird (top-right), a green turtle (bottom-left), a red spotted ladybug on a reed (bottom-right).
- A small rainbow appears in the water spray.
```

### 5. `bear-meadow` 아기 곰 · "꽃밭에서 꿀 먹는 아기 곰"
```
SCENE: A round brown bear cub in the center of a hillside meadow, sitting and holding a small honey pot with honey dripping. The cub is large and fully visible, about one third of the picture height.
- Upper left: a beehive hanging from an oak branch with two friendly bees.
- Upper right: a blue mountain with a white top and a sky strip with one cloud at the very top.
- Lower left: a patch of mixed wildflowers in different colors and shapes — one daisy, one poppy, one bluebell, one clover.
- Lower right: blueberry bushes and a tree stump with a small picnic basket on it.
- Near the corners: a red cardinal (top-left), a yellow balloon caught on a branch (top-right), a green frog (bottom-left), a lilac butterfly (bottom-right).
```

---

## 우리 동네 (town) — 동물 이웃들이 사는 동네(사람 없음)

### 6. `playground` 놀이터 · "미끄럼틀 타는 토끼"
```
SCENE: A white bunny sliding down a big yellow slide in the center of a sunny neighborhood playground, smiling with ears flying. The bunny and slide are large, about one third of the picture height.
- Upper left: a red swing set with a little piglet swinging.
- Upper right: green park trees and a sky strip with one cloud at the very top.
- Lower left: a sandbox with a blue bucket, a toy shovel and a sandcastle.
- Lower right: a seesaw with a puppy on one end and a kitten on the other.
- Near the corners: a kite (top-left), a bird on a lamp post (top-right), a red ball (bottom-left), a water bottle and a small backpack on a bench (bottom-right).
```

### 7. `bakery` 빵집 · "빵 굽는 곰 제빵사"
```
SCENE: Inside a warm, cozy bakery, a cheerful bear baker in a white hat in the center, holding a tray of freshly baked bread. The bear is large and fully visible, about one third of the picture height.
- Upper left: a round clay oven with a soft orange glow.
- Upper right: wooden shelves with a few different breads — one baguette, one round loaf, one croissant, one pretzel (each different, not rows).
- Lower left: a glass counter with a strawberry cake, cupcakes in different colors and a jar of cookies.
- Lower right: a small table with a little cat customer drinking milk.
- Near the corners: a hanging plant (top-left), a round wall clock with no numbers (top-right), a flour sack (bottom-left), a doormat and an umbrella stand (bottom-right).
```

### 8. `bus-stop` 노란 버스 · "버스 타는 동물 친구들"
```
SCENE: A rounded yellow neighborhood bus parked in the center of a sunny street, with a smiling raccoon driver waving through the window. The bus is large and fully visible, about one third of the picture height.
- Upper left: a cream house with a red roof and a flower box.
- Upper right: a green tree and a sky strip with one cloud at the very top.
- Lower left: a bus stop bench (no sign text) with a duck holding a little suitcase.
- Lower right: a sidewalk with a fox walking a puppy on a leash and a fire hydrant.
- Near the corners: a pigeon on a roof (top-left), a hot-air balloon far away (top-right), a tulip pot (bottom-left), a blue mailbox with no text (bottom-right).
```

### 9. `fire-station` 소방서 · "소방차와 강아지 소방관"
```
SCENE: A shiny red fire truck in front of a friendly neighborhood fire station, with a brave puppy firefighter in a yellow helmet standing beside it holding a hose that sprays a gentle arc of water onto flowers. The truck and puppy are large, about one third of the picture height.
- Upper left: the fire station building with a big open door and a bell.
- Upper right: a tall green tree with a kitten resting safely on a branch and a sky strip at the very top.
- Lower left: orange traffic cones and a coiled hose.
- Lower right: a flower bed being watered, with a rainbow in the spray.
- Near the corners: a red bird (top-left), a cloud-shaped balloon (top-right), a yellow toy duck (bottom-left), a blue bucket (bottom-right).
- Nothing is on fire; it is a calm, happy practice day.
```

### 10. `fruit-shop` 과일 가게 · "과일 파는 원숭이"
```
SCENE: A smiling monkey shopkeeper in the center of a colorful outdoor fruit stand, holding a big bunch of bananas. The monkey is large and fully visible, about one third of the picture height.
- Upper left: a plain coral awning with scalloped edges and a hanging basket of grapes.
- Upper right: a cream building with a round window and a sky strip at the very top.
- Lower left: wooden crates, each with a different fruit — red apples, oranges, a watermelon cut open, strawberries.
- Lower right: a little elephant customer holding a shopping basket with a pineapple.
- Near the corners: a bird eating a cherry (top-left), a potted lemon tree (top-right), a weighing scale with no numbers (bottom-left), a small cat sleeping on a sack (bottom-right).
```

### 11. `ice-cream-truck` 아이스크림 차 · "아이스크림 받는 동물 친구들"
```
SCENE: A pastel mint ice cream truck in the center of a sunny park path, with a giraffe vendor leaning out the window handing a big strawberry ice cream cone to a happy little penguin. The truck is large and fully visible, about one third of the picture height.
- Upper left: a big shady tree with a swing hanging from it.
- Upper right: a pond with a small fountain and a sky strip with one cloud at the very top.
- Lower left: a picnic blanket in solid yellow with a sandwich and a juice cup.
- Lower right: a bench with a koala licking a blue ice cream.
- Near the corners: a red kite (top-left), a butterfly (top-right), a soccer ball (bottom-left), a flower pot with tulips (bottom-right).
- No text or pictures of letters on the truck.
```

---

## 확인할 점(받은 뒤 Claude가 본다)
- 사람·글자·숫자가 끼어들지 않았는지(빵집 시계, 버스 정류장, 과일 저울은 숫자가 생기기 쉬움)
- 조각 단서 지도: 밋밋한 칸·헷갈리는 칸 20% 이하인 최대 조각 수
- 앞 그림과 사물·구도가 겹치지 않는지(같은 대화에서 이어 만들면 닮아 가기 쉬움)
- 나중 모드: 귀퉁이 사물은 숨은 그림 찾기 대상, 선화는 색칠놀이 재료
