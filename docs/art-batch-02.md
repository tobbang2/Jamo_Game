# 그림 묶음 2 — 구도를 바꾼 그림 10장 (2026-12-01)

묶음 1을 같은 대화·같은 기준 그림으로 이어 만들었더니 **배경이 거의 똑같아졌다**(정원·오두막·연못·돌길이 반복).
원인: ① 프롬프트의 네 귀퉁이 칸 틀이 늘 같았고 ② 같은 대화를 이어 써서 앞 그림을 닮아 갔고 ③ 첨부한 기준 그림이 화풍뿐 아니라 배치까지 끌어당겼다.

## 바꾼 쓰는 법
- **그림마다 새 대화, 첨부 없이** 프롬프트 하나만 보낸다(화풍은 STYLE 문단이 맡는다).
- 그림마다 **장소·시점·구도**를 다르게 고른다: 단면도(인형의 집), 언덕 위 전망, 방 안 비스듬히, 아래에서 위로 S자, 무대처럼 옆에서, 골짜기 내려다보기 등.
- "넣지 말 것"에는 앞 그림들에 자주 나온 배경(정원·오두막·연못·바닷가)을 적는다.
- 피하고 싶은 것을 이름으로 부르지 않는다: "striped-free", "cobblestone-free"처럼 쓰면 오히려 그것이 나온다 → "plain", "dirt path"처럼 원하는 것만 쓴다.
- 인물·동물 수를 지정하면(일곱 난쟁이, 무지개 양 일곱) 받은 뒤 꼭 센다.
- 동화는 저작권이 끝난 원작(그림 형제·페로·영국 옛이야기·이솝)만, 디즈니 판의 옷·색·모자는 "넣지 말 것"에 콕 집어 적는다.

## 결과

| id | 테마 | 구도 | 결과 메모 |
|---|---|---|---|
| fire-station | 우리 동네 | 앞벽을 뗀 단면도(2층 + 종탑) | 좋음. 너구리 옆 "zZ" 글자와 장화 위 로고 자국은 손으로 지움 → 다음부터 잠자는 장면엔 `"Zzz"` 금지를 넣는다 |
| ice-cream-truck | 우리 동네 | 바닷가, 차를 비스듬히 | 좋음(프롬프트 원문은 대화 기록에만 있음) |
| kindergarten | 우리 동네 | 단면도(방 셋 + 다락) | 기린 → 고양이 선생님, 미끄럼틀 뺌(보호자 요청) |
| octopus-sea | 동물·식물 | 바닷속 정원 | 묶음 1 프롬프트 |
| rainbow-sheep | 동물·식물 | 골짜기를 비스듬히 내려다봄, 개울·길이 엇갈림 | 양 일곱 마리 색 맞음 |
| snow-white | 동화 | 방 안을 천장 구석에서 | **난쟁이가 여덟으로 그려짐**(보호자 확인 대기). 말은 "백설공주와 난쟁이들"로 숫자를 피함 |
| jack-beanstalk | 동화 | 아래에서 위로 S자 콩나무 | 거인은 자는 모습(보호자 요청으로 넣음) |
| cinderella | 동화 | 아이 눈높이, 마법 가루가 왼쪽→오른쪽 | 분홍 드레스, 디즈니 판과 다름 |
| tortoise-hare | 동화 | 무대처럼 옆에서 보는 경주로 | 좋음 |
| hokkaido-flower-hills | 여행 | 언덕 위 전망, 휘어지는 꽃줄무늬 | 줄무늬 꽃밭이라 조각 수 상한 63으로 낮춤 |

고슴도치 정원은 같은 그림이 다시 와서 넣지 않았다.

---

## 프롬프트 원문

### fire-station
```
Create one illustration in landscape 4:3 aspect ratio, at the highest resolution.

STYLE: A children's picture-book illustration in soft gouache with colored-pencil texture and a light, visible paper grain. Warm pastel palette of soft red, sky blue, mint green, sunflower yellow, soft pink, lilac and cream. Gentle rounded shapes, simple friendly animal faces with small dot eyes and rosy cheeks. Bright, soft daylight with no harsh shadows. Cheerful and cozy.

CAMERA AND LAYOUT: A straight-on cutaway cross-section of a friendly neighborhood fire station, like a dollhouse with the front wall removed, so we can see inside every room at once. The building fills almost the whole picture. Walls are smooth painted surfaces in cream and soft red. Only small bits of blue sky show beside the roof at the top corners, and a thin strip of sidewalk runs along the bottom.

ROOMS:
- Ground floor (the widest part, bottom half): a big shiny red fire truck with a folded ladder, shown from the side, large and fully visible, about one third of the picture. A white bunny in a yellow helmet happily washes the truck with a sponge, surrounded by soap bubbles of different sizes. On the back wall: three helmets of different colors (yellow, red, blue) on hooks and one coiled hose.
- Center: a shiny golden fire pole connecting the floors, with a puppy firefighter sliding down it, smiling with ears flying.
- Upper floor left: a cozy bedroom with a bunk bed and a plain lilac blanket, a sleepy raccoon yawning, and a round window.
- Upper floor right: a small kitchen where a cat chef in a white hat flips pancakes, with a teapot and a bowl of fruit on the table.
- Roof: a little bell tower with a golden bell.
- Sidewalk in front: one orange traffic cone, a fire hydrant and a planter with tulips.

CORNERS (small, each a different color): a yellow bird on the roof edge (top-left), a rooster-shaped weather vane (top-right), a blue toy fire truck on the sidewalk (bottom-left), a pair of coral rain boots (bottom-right).

MOOD: A calm, happy practice day. Nothing is burning.

PUZZLE RULES (this picture will be cut into jigsaw pieces): every room and area must look clearly different from every other, with its own colors and objects. No large empty or single-color walls; each wall has a small picture frame, shelf or plant. Do not repeat the same small pattern anywhere — no rows of identical windows, helmets or tools, no checkered or striped fabrics, no brick or tile textures.

DO NOT INCLUDE: fire, flames or smoke; garden, cottage, pond, park or beach scenery; any text, letters, numbers or signs with writing (including on the truck, helmets and building); logos, badges, watermarks, borders or frames; famous or branded characters; people; anything scary, sad, dark or dangerous.
```

### kindergarten
```
Create one illustration in landscape 4:3 aspect ratio, at the highest resolution.

STYLE: A children's picture-book illustration in soft gouache with colored-pencil texture and a light, visible paper grain. Warm pastel palette of butter yellow, mint green, peach, sky blue, soft pink, lilac and cream. Gentle rounded shapes, simple friendly animal faces with small dot eyes and rosy cheeks. Bright, soft morning light coming through the windows, no harsh shadows. Cheerful and cozy.

CAMERA AND LAYOUT: A straight-on cutaway cross-section of a small, wide kindergarten house with a tall pointed butter-yellow roof, like a dollhouse with the front wall removed. It is one wide floor with three rooms side by side, plus a cozy attic loft tucked under the pointed roof. The building fills almost the whole picture. Only small bits of blue sky show beside the roof, and a thin strip of green grass runs along the bottom.

ROOMS:
- Center room (the biggest, the heart of the picture): a kind orange tabby cat teacher with round glasses and a peach cardigan sits on a big round mint-green rug, reading a picture book to a duckling, a piglet and a baby elephant who sit and listen happily. The open book shows only a simple picture of a smiling moon.
- Left room: an art corner with a wooden easel where a little brown bear paints a big orange sun, a small table with paint pots of different colors, and two simple paintings pinned on the wall (a flower and a fish).
- Right room: a block corner where a fox builds a tall tower from wooden blocks of different shapes and colors, with a small wooden toy train on the floor and a potted plant.
- Attic loft: a quiet nap-and-book nook with big soft cushions, a koala sleeping on a cloud-shaped pillow, a short bookshelf with books in different colors and no writing on them, and a round window.
- Roof: a bird's nest with two baby birds on the roof peak.
- Grass in front: a red watering can and a little row of tulips.

CORNERS (small, each a different color): a butterfly near the roof (top-left), a small white cloud with a sun peeking out (top-right), a ladybug on the grass (bottom-left), a snail with a lilac shell (bottom-right).

MOOD: A peaceful, happy morning. Everyone is calm and smiling.

PUZZLE RULES (this picture will be cut into jigsaw pieces): every room and area must look clearly different from every other, with its own colors and objects. No large empty or single-color walls; each wall has one small object such as a plant, a painting or a shelf. Do not repeat the same small pattern anywhere — no rows of identical cubbies, chairs, crayons or windows, no checkered or striped fabrics, no brick, tile or wood-plank textures.

DO NOT INCLUDE: alphabet or number charts, clocks, calendars, name tags or labels; any text, letters, numbers or signs with writing (including on books, blocks and the building); garden, cottage, pond, park, playground or beach scenery; logos, watermarks, borders or frames; famous or branded characters; people; anything scary, sad, dark or dangerous.
```

### hokkaido-flower-hills
```
Create one illustration in landscape 4:3 aspect ratio, at the highest resolution.

STYLE: A children's picture-book illustration in soft gouache with colored-pencil texture and a light, visible paper grain. Fresh summer palette of poppy red, lavender purple, sunflower yellow, marigold orange, soft pink, white, mint green and sky blue. Gentle rounded shapes, simple friendly animal faces with small dot eyes and rosy cheeks. Bright, clear summer daylight, no harsh shadows. Cheerful and airy.

CAMERA AND LAYOUT: A wide view from the top of a gentle hill, looking across softly rolling hills covered in flower fields, inspired by the rainbow flower hills of Biei in Hokkaido, Japan. Big curving bands of flowers follow the shape of the hills, each band a different color and a different kind of flower: red poppies, purple lavender, yellow sunflowers, orange marigolds, pink cosmos and white daisies. The bands are wide and curve in different directions, not straight parallel lines. The hills fill most of the picture. At the very top, a soft row of distant blue mountains with snowy peaks, and only a thin strip of sky with one or two small clouds.

SCENES ON THE HILLS:
- Foreground center (the largest, the heart of the picture): a cheerful little green tractor pulling an open wooden wagon with a plain cream canopy along a curving dirt path between the flowers. Riding in the wagon and waving: a red fox, a white bunny and a little brown bear cub. A raccoon drives the tractor.
- Left middle: a small wooden fence around a grassy paddock with three fluffy alpacas of different colors (white, caramel, chocolate brown), one munching a flower.
- Right middle: a little red-roofed farmhouse with a big round hay bale beside it.
- Top of a far hill: one tall, lonely, round green tree.
- Along the path: a small ezo flying squirrel peeking from the flowers and a butterfly.

CORNERS (small, each a different color): a fluffy round white long-tailed tit bird on a flower stem (top-left), a red-and-white kite in the sky (top-right), a woven picnic basket with corn on the cob (bottom-left), a ladybug on a sunflower leaf (bottom-right).

MOOD: A happy summer travel day. Everyone is relaxed and smiling.

PUZZLE RULES (this picture will be cut into jigsaw pieces): every area must look clearly different from every other. Each flower band must have its own color and flower shape, and each band must have at least one small object or animal on it so no area is only flowers. Keep the sky small. No large empty areas of a single color. Do not repeat the same small pattern anywhere — no long rows of identical fence posts, no checkered or striped fabrics, no brick or tile textures.

DO NOT INCLUDE: any text, letters, numbers or signs with writing, including Japanese characters, on the tractor, wagon, farmhouse or anywhere else; town buildings, roads with cars, cottage gardens, ponds or beach scenery; logos, watermarks, borders or frames; famous or branded characters; people; anything scary, sad, dark or dangerous.
```

### snow-white
```
Create one illustration in landscape 4:3 aspect ratio, at the highest resolution.

STYLE: A classic European fairy-tale picture-book illustration in soft gouache with colored-pencil texture and a light, visible paper grain. Warm palette of rose pink, mint green, honey yellow, berry red, lilac, sky blue and cream. Gentle rounded shapes, simple friendly faces with small dot eyes and rosy cheeks. Bright, soft afternoon sunlight streaming through the windows, no harsh shadows. Cozy and joyful. An original look, not based on any animated film.

STORY: The happy scene from the Brothers Grimm tale where Snow White lives with the seven dwarfs in their tiny cottage in the forest.

CAMERA AND LAYOUT: Inside the dwarfs' cozy little cottage, seen from a slightly high three-quarter angle, as if peeking in from a corner of the ceiling. A long wooden table runs diagonally from the front-left to the back-right. The room fills the whole picture: no sky except through the windows.

CHARACTERS:
- Snow White (center, the heart of the picture): a kind young girl with fair skin, rosy cheeks and black hair in one long braid tied with a mint-green ribbon and tucked with small white flowers. She wears a rose-pink dress with a cream apron. She smiles as she sets a big berry pie on the table.
- The seven dwarfs, each clearly different: different beard colors and shapes (white, gray, brown, ginger, black, short, long), different clothes colors, and each wears a different small hat (a round felt cap, a knitted beanie, a short pointed cap, a beret, a cap with a feather, a hood, a little straw hat). They do different things:
  1. walking in through the open front door on the left, carrying a basket of shiny colorful gems,
  2. hanging his hat on a wall peg,
  3. washing his hands in a small basin,
  4. already sitting at the table holding a spoon, smiling,
  5. playing a little wooden flute,
  6. sweeping the floor with a small broom,
  7. feeding crumbs to a bluebird on the windowsill.
- Forest friends: a rabbit under the table, a squirrel on a shelf, and a spotted fawn peeking in through the round window.

DETAILS:
- On the table: seven little plates and seven little cups, each a different color.
- Through a wide archway at the back right: a small bedroom with seven little beds in a row of different heights, each with a plain blanket of a different color.
- Walls painted soft cream, with a round window showing a sunny green forest, a small shelf with jars, and a plain fireplace with a copper kettle.

CORNERS (small, each a different color): a hanging bunch of dried lavender (top-left), a little bird house hanging by the window (top-right), a pair of tiny boots by the door (bottom-left), a basket of mushrooms (bottom-right).

MOOD: A warm, happy home. Everyone is calm and smiling.

PUZZLE RULES (this picture will be cut into jigsaw pieces): every area of the room must look clearly different from every other, with its own colors and objects. No large empty or single-color walls or floor. Do not repeat the same small pattern anywhere — no checkered or striped fabrics, no patchwork quilts, no brick, stone, tile or wood-plank textures.

DO NOT INCLUDE: apples; a queen, a mirror, a witch or a glass coffin; fire or flames; a blue bodice with puffed red sleeves, a yellow skirt or a red hair bow; droopy stocking caps or big round noses on the dwarfs; any text, letters, numbers or signs with writing; logos, watermarks, borders or frames; other people besides Snow White and the seven dwarfs; anything scary, sad, dark or dangerous.
```

### jack-beanstalk
```
Create one illustration in landscape 4:3 aspect ratio, at the highest resolution.

STYLE: A classic European fairy-tale picture-book illustration in soft gouache with colored-pencil texture and a light, visible paper grain. Fresh palette of leaf green, spring green, honey gold, sky blue, peach, lilac, soft pink and cream. Gentle rounded shapes, simple friendly faces with small dot eyes and rosy cheeks. Bright, soft morning sunlight, no harsh shadows. Joyful and full of wonder. An original look, not based on any film.

STORY: The English fairy tale "Jack and the Beanstalk": Jack has climbed the magic beanstalk that grew overnight, and is almost at the land above the clouds, where a giant is taking a nap.

CAMERA AND LAYOUT: A wide storybook view showing the whole journey from the ground to the clouds in one picture. A huge, thick magic beanstalk grows from the bottom-left, winds up through the middle of the picture in a big S-shaped curve, and reaches a land of fluffy clouds in the upper right. The bottom fifth is the countryside, the middle is the beanstalk climbing through the air with a few low clouds, and the upper third is the cloud land.

SCENES, FROM BOTTOM TO TOP:
- Bottom (countryside): a small cottage with a plain honey-colored roof, where Jack's mother in a lilac dress and cream headscarf waves happily from the doorway. A gentle white cow with soft brown spots stands in a little green field beside a small vegetable patch.
- Middle (the beanstalk): Jack, a cheerful boy with curly brown hair, a mustard-yellow shirt, a leaf-green vest and short brown trousers, sits safely on a giant leaf about halfway up, holding on to the stalk with one hand and waving with the other, smiling. The beanstalk has leaves of many different sizes, curly tendrils, a few big bean pods and some white and purple bean flowers. On the beanstalk: a squirrel climbing up behind Jack, a bird's nest with two baby birds, a snail, and a ladybug. Three birds of different colors fly beside it.
- Top (cloud land, the other heart of the picture): big, soft clouds of different shapes, tinted peach, lilac and pink. On the clouds stands a friendly castle with round pastel towers and a big rounded door. In front of the door, a big, gentle giant sits leaning back against the castle wall, fast asleep with a peaceful little smile. He has a round rosy face, closed eyes, a curly ginger beard, a sky-blue tunic and a soft brown cap. A golden hen sits contentedly on his lap beside one shiny golden egg, and a small golden harp leans against the wall next to him. He is so big that he is about as tall as the castle door while sitting.

CORNERS (small, each a different color): a rainbow arc peeking from behind a cloud (top-left), a little red kite flying near the castle (top-right), a pail of milk beside the cow (bottom-left), three shiny magic beans in an open hand-sized pouch on a tree stump (bottom-right).

MOOD: An exciting, happy adventure. Jack is safe, brave and smiling; the giant is sleeping peacefully and looks kind.

PUZZLE RULES (this picture will be cut into jigsaw pieces): every area must look clearly different from every other. The beanstalk leaves must vary in size and shape, with small animals or flowers on them, so no area is only leaves. Keep the open blue sky small; fill the space with clouds of different shapes and colors, the beanstalk, the castle and the giant. No large empty areas of a single color. Do not repeat the same small pattern anywhere — no checkered or striped fabrics, no patches on clothes, no brick, stone, tile or thatch textures.

DO NOT INCLUDE: the giant awake, angry, shouting, showing teeth, or holding a club or any weapon; an axe; anyone falling; a broken or cut beanstalk; "Zzz" or any text, letters, numbers or signs with writing; logos, watermarks, borders or frames; other people besides Jack, his mother and the giant; anything scary, sad, dark or dangerous.
```

### cinderella
```
Create one illustration in landscape 4:3 aspect ratio, at the highest resolution.

STYLE: A classic European fairy-tale picture-book illustration in soft gouache with colored-pencil texture and a light, visible paper grain. Warm palette of blush pink, peach, honey gold, pumpkin orange, lilac, mint green and cream. Gentle rounded shapes, simple friendly faces with small dot eyes and rosy cheeks. Bright, glowing golden sunset light, soft and warm, no harsh shadows and no dark night. Magical and joyful. An original look, not based on any animated film.

STORY: The fairy tale "Cinderella" by Charles Perrault: the magical moment when the fairy godmother waves her wand and turns a pumpkin into a coach and mice into horses, so Cinderella can go to the ball.

CAMERA AND LAYOUT: A wide view at a child's eye level in the little garden behind Cinderella's house, at golden sunset. A sparkling ribbon of magic dust flows from the fairy godmother's wand in a big curve from left to right across the picture, linking the scenes. The ground and the scene fill most of the picture; the peach-and-pink sunset sky takes only the top quarter.

SCENES, FROM LEFT TO RIGHT:
- Left: a small pumpkin patch with a few pumpkins of different sizes and colors (orange, pale green, cream) on curly vines, and a wooden wheelbarrow. Beside it, the kitchen door of a small house, with a broom leaning against the wall.
- Center (the heart of the picture): Cinderella, a kind young woman with warm chestnut-brown hair in a loose low bun circled by small pink flowers, spins happily in her new ball gown: blush pink with a soft peach underskirt and tiny gold sparkles. Sparkling glass slippers peek out under the hem. Beside her stands the fairy godmother: a plump, kind old fairy with silver-white hair in a bun, small see-through wings and a mint-green and lilac gown, smiling and waving a slim wand with a little star on top.
- Right: the finished coach, shaped like a big round pumpkin, pumpkin-orange with honey-gold trim and curly vine-shaped wheels, pulled by four white horses with flowing manes. A friendly round coachman with a big ginger mustache sits on top, holding the reins and tipping his hat. Two little gray mice without clothes sit on the garden wall nearby, watching in wonder.
- Far right background: a winding dirt path leading to a small pastel castle on a hill, its windows glowing warm yellow.

CORNERS (small, each a different color): two white doves on a branch (top-left), the first little evening star (top-right), a watering can with a sprig of lavender (bottom-left), a basket of tiny pumpkins (bottom-right).

MOOD: A happy, magical evening full of wonder. Everyone is smiling.

PUZZLE RULES (this picture will be cut into jigsaw pieces): every area must look clearly different from every other, with its own colors and objects. No large empty areas of a single color; keep the sky small. Do not repeat the same small pattern anywhere — no checkered or striped fabrics, no patches on clothes, no brick, stone, cobblestone or tile textures.

DO NOT INCLUDE: a stepmother or stepsisters; a clock or clock face; a dark night sky; a silver-blue or pale blue ball gown; blonde hair with a black headband; a blue hooded cloak with a pink bow; mice wearing clothes; a white coach with gold swirls; any text, letters, numbers or signs with writing; logos, watermarks, borders or frames; other people besides Cinderella, the fairy godmother and the coachman; anything scary, sad, dark or dangerous.
```

### rainbow-sheep
```
Create one illustration in landscape 4:3 aspect ratio, at the highest resolution.

STYLE: A children's picture-book illustration in soft gouache with colored-pencil texture and a light, visible paper grain. Bright, cheerful palette with fresh greens, sky blue and cream, plus the rainbow colors of the sheep. Gentle rounded shapes, simple friendly animal faces with small dot eyes and rosy cheeks. Bright, soft spring daylight, no harsh shadows. Happy and playful.

CAMERA AND LAYOUT: A slightly high three-quarter view looking down into a small, gentle green valley on a sheep farm. A narrow sparkling stream winds from the top-left down to the bottom-right, crossed by a little wooden footbridge. A curving dirt path winds the other way, from the bottom-left up to a red barn in the top-right. The stream and path divide the meadow into different areas. Soft rolling hills at the back, and only a thin strip of sky at the very top.

THE SEVEN RAINBOW SHEEP (exactly seven, each with very fluffy wool in one clear, different color, soft cream faces and little dark hooves, each doing something different, spread across the whole picture):
1. Strawberry-red sheep: munching a clover flower near the bottom-left.
2. Tangerine-orange sheep: curled up asleep in the shade of a round apple tree.
3. Lemon-yellow sheep: happily jumping over a small log.
4. Apple-green sheep: drinking from the stream by the footbridge.
5. Sky-blue sheep: trotting along the path as the sheepdog guides it toward the barn.
6. Deep periwinkle-blue sheep: sitting down with a butterfly resting on its nose.
7. Violet-purple sheep: wearing a little daisy flower crown, peeking out from behind a hay bale.

FARM FRIENDS AND PLACES:
- A cheerful black-and-white sheepdog with a red bandana, running alongside the sky-blue sheep with its tongue out (center, the heart of the picture).
- A red barn with a plain white door and a small round window (top-right), with a wooden wheelbarrow full of hay beside it.
- A small brown donkey pulling a little hay cart along the path.
- A white mother goose with three fluffy yellow goslings walking in a line near the stream.
- A round apple tree with red apples (middle-left) and a few round hay bales.
- Patches of clover, clumps of wildflowers in different colors (poppies, daisies, buttercups, bluebells) scattered so the grass is never plain.

CORNERS (small, each a different color): a small white cloud shaped like a sheep (top-left), a bluebird on the barn roof (top-right), a woven basket of rainbow-colored balls of yarn (bottom-left), a little brown bunny among the clover (bottom-right).

MOOD: A sunny, happy day on the farm. Every animal is calm and smiling.

PUZZLE RULES (this picture will be cut into jigsaw pieces): every area must look clearly different from every other, with its own colors and objects. No large empty areas of plain grass or sky. Do not repeat the same small pattern anywhere — use a short wooden gate instead of a long fence, no rows of identical fence posts, no checkered or striped fabrics, no brick, stone, tile or wood-plank textures.

DO NOT INCLUDE: any other sheep besides the seven rainbow sheep (no white sheep); any text, letters, numbers or signs with writing (including on the barn and cart); ponds, beaches, town buildings or roads with cars; logos, watermarks, borders or frames; famous or branded characters; people; anything scary, sad, dark or dangerous.
```

### tortoise-hare
```
Create one illustration in landscape 4:3 aspect ratio, at the highest resolution.

STYLE: A classic picture-book illustration in soft gouache with colored-pencil texture and a light, visible paper grain. Fresh, sunny palette of meadow green, sky blue, sunflower yellow, carrot orange, soft pink, lilac and cream. Gentle rounded shapes, simple friendly animal faces with small dot eyes and rosy cheeks. Bright, warm midday sunlight, no harsh shadows. Cheerful and lively.

STORY: Aesop's fable "The Tortoise and the Hare": the hare is so far ahead that he takes a nap, while the tortoise keeps walking slowly and steadily and passes him.

CAMERA AND LAYOUT: A side view like a storybook stage, seen at a low angle from the edge of the meadow. A winding dirt race path runs across the whole picture from the start on the left to the finish on the right, with small ups and downs over little hills. Animal spectators line the path in front and behind. Leafy trees, bushes and flowers fill the background, with only a thin strip of sky at the top.

SCENES, FROM LEFT TO RIGHT:
- Left (the start): two short poles with a loose ribbon on the ground. A wise owl sits on a low branch above, holding a small plain green flag as the referee. A family of three mice stands on a big red-and-white mushroom, waving.
- Center-left (the heart of the picture): a big round shady tree. Under it, the hare, light brown with long ears and a sky-blue scarf, is fast asleep on his back with a dreamy smile, one paw on a basket of carrots.
- Center-right: the tortoise, with a green shell, a kind determined smile and a little red bandana, walks slowly and steadily along the path, just passing the sleeping hare. A ladybug rides on his shell. He crosses a tiny wooden footbridge over a little brook.
- Right (the finish): a fox and a badger hold a pink ribbon across the path between them, smiling. Around them, cheering spectators: two squirrels waving small flags of different colors (yellow and lilac), a frog on a stone, a hedgehog and a mole peeking out of the ground. A small table with a cup of water and a fresh leaf of lettuce waits for the winner.
- Along the path: a patch of sunflowers, clumps of daisies and poppies, a small bee, and a butterfly.

CORNERS (small, each a different color): a bird in flight carrying a twig (top-left), a smiling sun peeking through the leaves (top-right), a little blue watering can (bottom-left), a pile of three acorns (bottom-right).

MOOD: A happy, friendly race day. Everyone is cheerful; the tortoise is calm and proud, and the hare is peacefully dreaming.

PUZZLE RULES (this picture will be cut into jigsaw pieces): every area must look clearly different from every other, with its own colors and objects. No large empty areas of plain grass, path or sky. Do not repeat the same small pattern anywhere — no long strings of identical flags or bunting, no checkered or striped fabrics, no checkered finish flag, no brick, stone, tile or wood-plank textures.

DO NOT INCLUDE: "Zzz", "START", "FINISH" or any text, letters, numbers or signs with writing (including on flags, ribbons and race bibs); clocks or stopwatches; anyone laughing at or teasing someone; a sad or crying hare; ponds, beaches, town buildings or roads with cars; logos, watermarks, borders or frames; famous or branded characters; people; anything scary, sad, dark or dangerous.
```
