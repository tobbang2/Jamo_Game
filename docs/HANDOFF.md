# 인수인계 — Claude Code에서 이어서 작업하기

2026-12-26 기준. 새 작업을 시작할 때 이 문서와 `CLAUDE.md`를 먼저 읽는다. 일이 끝나면 1·2장을 고친다.

## 1. 지금 상태
| | 그림 놀이집(이 저장소) | 한글 놀이집 |
|---|---|---|
| 저장소 | `tobbang2/Jamo_Game` | `tobbang2/Hangeul_game` |
| 주소 | 아이용 `tobbang2.github.io/Jamo_Game/` · 확인용 `/Jamo_Game/next/` | `tobbang2.github.io/Hangeul_game/` |
| 배포 | `main` 성공 → 같은 커밋을 `stable`에 | `main`에 올리면 바로 |
| 마지막 기능 커밋 | `034b754`(main·stable 같음) | `c8fe2a1` |
| 새로 내려받아 확인(2026-12-26) | 데이터 검사·린트·빌드 통과, 단위 60 · 브라우저 18 통과 | 데이터 검사·빌드 통과, 단위 100 통과. 린트 경고 있음(실패 아님). 브라우저 시험은 돌리지 않음 |

그림 놀이집의 내용:
- 그림 72장(명화 60 = 주제 5개 × 12, 창작 12 중 `bunny-garden` 1장은 숨김).
- 놀이: 숨은 그림 찾기(메인) 39장 = 명화 32 + 창작 7, 직소 퍼즐 모든 그림, 틀린 그림 찾기 0장(화면·도구만 있음), 색칠 없음.
- 명화 이야기 60편(녹음 40편), 연아의 미술관, 멍이·냥이 혼잣말, 보호자 화면, 백업.

## 2. 남은 일 (위에서부터)
1. **녹음 118개**: 2026-12-13에 더한 명화 20장의 수진 98문장, 해설(Sunnie) 20편. 그 전까지 이름·찾을 것은 iPad 음성으로 나오고, 새 20장의 이야기 단추는 숨겨진다. 방법은 5장.
2. **숨은 그림이 없는 명화 28장 채우기**(주제 하나씩):
   - 동물 5: `monkeys-landscape` `bonheur-cattle-alps` `monkey-portrait` `van-marcke-cow` `philipsen-geese`
   - 식물 6: `van-gogh-sunflowers` `van-gogh-irises` `van-gogh-oleanders` `cezanne-apples-primroses` `cezanne-basket-apples` `renoir-chrysanthemums`
   - 해수변 6: `monet-bordighera` `van-gogh-fishing-spring` `monet-water-lily-pond` `sorolla-biarritz` `monet-cliff-walk` `signac-les-andelys`
   - 인물 4: `manet-monet-family` `homer-croquet` `guo-ziyi-banquet` `renoir-near-the-lake`
   - 풍경 7: `van-gogh-wheat-field` `kandinsky-two-poplars` `van-gogh-bedroom` `chaekgeori-screen` `monet-poppy-field` `monet-sandvika` `cezanne-auvers`
   - 찾을 것이 또렷하지 않은 그림은 억지로 만들지 않는다(그 그림은 퍼즐만).
3. **iPad 확인**(보호자): 숨은 그림의 작은 자리가 손가락으로 잘 눌리는지, 퍼즐 붙는 범위(snap)와 쟁반 조각 수(trayShow), 미술관 12장 석 줄.
4. 뒤로 미룸(보호자 결정, 만든 것은 지우지 않는다): 틀린 그림 8장(`docs/art-batch-04.md`, 바꾼 그림 필요), 색칠놀이(선화 필요).

아직 결정하지 않은 제안: 시작 화면 '이어서' 단추, 효과음 크기 조절, 놀이 시간 제한.

## 3. 새 환경 준비
- Node 22, git, GitHub 로그인(`gh auth login`), Google Chrome(브라우저 시험), Python 3.
- 녹음 들여오기(`import_audio.py`, 두 저장소 모두)에는 ffmpeg도 설치한다(소리 다듬기·검사).
```bash
git clone https://github.com/tobbang2/Jamo_Game.git
cd Jamo_Game
npm ci
pip install -r scripts/requirements.txt   # 그림 도구를 쓸 때만
npm run validate && npm test && npm run lint && npm run build && npx playwright test
```
- 크롬을 못 찾으면 `CHROME_PATH=<크롬 실행 파일>`을 붙인다.
- `Found another Vite preview process`가 나오면 전에 띄운 `vite preview`를 끈다(포트 4173).
- Windows는 WSL을 권한다(`scripts/build-site.sh`가 bash).

## 4. 일하는 순서
1. `main`에서 고친다 → 3장의 검사 전부 통과.
2. 커밋하고 `git push origin main` → `gh run watch`로 CI 확인.
3. 성공하면 `git push origin main:stable`, 실패하면 stable에 올리지 않는다.
4. 화면이 바뀌면 보호자에게 iPad에서 볼 것을 짧게 알린다.

## 5. 자주 하는 일
- **숨은 그림 더하기**: `content/themes/<테마>/theme.json`의 `seek: [{ say, spots: [[x, y, 반지름]] }]`(그림 비율 0~1) → `npm run images` → `npm run seekcheck -- <id>` → `generated/seek-check/<id>.png`를 **눈으로** 확인. 그림마다 3~4개.
- **녹음**: `npm run voice-helper -- --missing` → `tools/voice-helper*-missing.html`을 보호자가 브라우저로 열어 녹음 → 받은 zip마다 `python3 scripts/import_audio.py <zip> --add` → `npm run build`·시험. ElevenLabs 키는 도우미에만 붙여 넣고 파일·대화에 남기지 않는다.
- **명화 후보**: `npm run museum -- --seek` → 시트를 눈으로 고른다. CC0만.
- **틀린 그림을 다시 시작할 때**: 원본은 `content/themes/<테마>/src/<id>.jpg`(이미 4:3). 넣는 순서는 `docs/design/03-slice3.md`.

## 6. 저장소에 없는 것
- `generated/`(확인 그림·후보 시트), `tools/voice-helper*.html`, `dist/`, `site/`는 명령으로 다시 만든다.
- 놀이 기록은 iPad 안에만 있다. 작업 환경을 옮겨도 그대로이고, 옮기려면 보호자 화면의 백업을 쓴다.
- 비밀 키는 저장소·CI 어디에도 없다.

## 7. 조심할 것
- 두 저장소 모두 **공개**다. 아이의 생년월일이나 그것을 셈할 수 있는 말은 문서·커밋에 적지 않는다.
- 두 앱은 같은 주소(`tobbang2.github.io`)를 쓴다. 저장 이름은 `jamo-`로 시작해야 하고 `hangul-`은 건드리지 않는다.
- 그림 id, 저장소 이름은 바꾸지 않는다(기록과 홈 화면 아이콘이 매달려 있다).
- 같은 저장소를 여러 곳에서 고칠 수 있으니 시작할 때 `git pull`.
