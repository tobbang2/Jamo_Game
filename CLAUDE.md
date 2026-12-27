# 연아의 그림 놀이집 (가칭) — 작업 원칙

**지금 상태·남은 일·환경 준비는 `docs/HANDOFF.md`를 먼저 읽는다**(일이 끝나면 그 문서의 상태도 고친다). 전체 설계는 `docs/design/00-plan.md`, 차수별 결정은 `docs/design/NN-*.md`를 따른다.
자매 프로젝트: 한글게임 `tobbang2/Hangeul_game` — 기반 코드와 원칙을 그대로 가져온다(아래 "한글게임에서 가져온 원칙").

## 확정 사항 (다시 묻지 않는다)
- 대상: 연아(유아, 만 3~4세). 생년월일과 그것을 알 수 있는 정보(어느 날짜 기준 몇 개월 같은 것)는 공개 저장소 문서에 적지 않는다(2026-12-02 정리). 글자는 사실상 못 읽음 → 그림·소리 우선. 종이 퍼즐은 혼자 10조각 안팎.
- 기기: iPad Pro 12.9형 3세대(A12X, 2018), **가로 화면**, 손가락만. 화면 1366×1024pt.
- 형태: **웹앱(PWA)**, GitHub Pages 배포. 네이티브는 하지 않는다(2026-11-30 결정). 다만 저장·소리·파일 접근은 `src/platform/` 한 곳에 모아 나중에 앱 껍데기(Capacitor 등)로 감쌀 수 있게 둔다.
- 별도 앱: 한글게임과 합치지 않는다(용량·고장 격리). 코드는 복사해 와서 이 저장소에서 따로 고친다.
- **메인 놀이는 숨은 그림 찾기**(2026-12-13 보호자 결정: 작은 화면에서 퍼즐 조각 집기는 만 4세에게 어렵다). 놀이 고르기(`src/modes/modes.ts` 순서)에서 숨은 그림이 맨 앞·가장 크고, 퍼즐·틀린 그림은 그 옆. 퍼즐은 쉬운 선택지로 남김: 새 저장은 6조각부터(`JIGSAW_START_STEP` 0), 새싹·잎·꽃은 붙는 범위 넓음(snap 0.95·0.75·0.6)·쟁반엔 조각 몇 개만(trayShow 4·8·6)이라 한 조각이 크다. 명화는 60장(주제마다 12장, 2026-12-13 숨은 그림용 북적이는 장면 20장 더함: 시카고·클리블랜드·메트로폴리탄, 숨은 그림 46/60, 2026-12-27. 창작 그림은 모두 숨은 그림이 있고, 새 창작 그림에도 넣는다). 틀린 그림은 뒤로 미룸(만든 도구·`docs/art-batch-04.md`는 그대로 둠). 나머지 14장은 찾을 것이 또렷하지 않아 퍼즐만(억지로 만들지 않는다). 숨은 그림 낱말은 되도록 이미 녹음된 것으로 고른다.
- 놀이(모드): ① 직소 퍼즐(1·2차) → ② 색칠놀이(칸 채우기)·③ 숨은 그림 찾기·④ 틀린 그림 찾기(3차에 한꺼번에). 같은 그림 데이터를 모드들이 공유한다.
- 조각 수: 만 4세 전후 기준 35조각까지(`CHILD_MAX_PIECES`, 보호자 결정 2026-12-01). 엔진은 108까지 지원.
- 그림: **AI 일러스트(Gemini 나노바나나)**. 화풍 기준 프롬프트는 `docs/art-prompts.md`. 명화는 저작권이 끝난 작품만. Claude가 그린 SVG 그림은 쓰지 않는다(마스코트 제외).
- 마스코트: 한글게임의 강아지 **멍이**와 검은 고양이 **냥이**를 그대로 쓴다(그림·이름 동일).
- 음성: 한글게임과 같은 **ElevenLabs Sujin · eleven_v4_turbo · 안정성 0.6 · 줄마다 고정 seed**. 멍이·냥이 혼잣말은 따로 **멍이 Taemin · 냥이 Aria**, 명화 해설은 **Sunnie**(같은 모델·안정성, 2026-12-01·02 보호자 결정, `src/audio/direction.ts` VOICES). 사전 녹음 파일 → 없으면 iPad 내장 음성. 실시간 TTS·서버 없음. 키는 녹음 도우미에 그때그때 붙여 넣고 저장하지 않는다.
- 데이터: 기기 안(IndexedDB)에만. 백업 내보내기/불러오기 포함. 계정·광고·외부 링크·분석 없음.
- 진동 없음(iPad에 진동 부품 없음): 손맛은 소리 + 움직임으로.

## 단계별 승인
- 차수마다 설계 문서(`docs/design/`)를 쓰고, 사용자의 iPad 확인과 승인을 받은 뒤 다음 차수로 간다.
- 0차(설계) 승인 2026-11-30. 1차(직소 수직 슬라이스)는 iPad에서 대강 확인(2026-12-01, `docs/design/01-slice1.md`). 차수는 2·3차로 줄임(2026-12-01). 2차(퍼즐 마무리) 승인·첫 stable 2026-12-01(`docs/design/02-slice2.md`), 현재: **3차**(`docs/design/03-slice3.md`) — 숨은 그림 찾기 중심으로 진행, 틀린 그림·색칠은 뒤로 미룸. 녹음은 2026-12-27 기준 모두 채움: 수진 297 · 멍이 12 · 냥이 12 · 해설 Sunnie 60(문장을 더한 뒤에는 `npm run voice-helper -- --missing`이 정확한 목록).
- **명화 확장**(2026-12-02 보호자 결정, `docs/design/04-masterpieces.md`): 메인은 명화(2026-12-13부터 숨은 그림 찾기가 메인 놀이), 40장 → 60장, 명화 갈래 안은 주제 5개(동물·식물·해수변·인물·풍경). 1단계(기준·후보 모으기)·2단계(주제 5개로 재구성)·3단계(21장 넣기) 끝(next, 2026-12-02), 고른 목록 `content/museum-picks.json`. 4단계 명화 숨은 그림 찾기 12장(2026-12-02). 이어서 명화 이야기(05-story)·연아의 미술관(06-gallery) 구현. 2026-12-13 20장 더함(총 60장).

## 한글게임에서 가져온 원칙
- 틀려도 부드럽게: 경고음·빨간 강조 없음. 틀린 자리에 놓은 조각은 살짝 흔들리며 쟁반으로 돌아간다.
- 안내 멘트는 적게: 놀이 안내는 첫 판에만. **칭찬 문장은 자동으로 읽지 않는다.** 완성 때는 그림 이름만 한 번.
- 아이 화면은 글자를 읽지 않아도 쓸 수 있어야 한다(아이콘+음성). 화면의 글자는 누르면 소리가 난다.
- 앱이 말하는 문장은 반드시 `src/audio/lines.ts`에(화면 코드에 직접 쓰지 않음) — 녹음 목록의 원천.
- 놀이 화면의 말은 `useScopedVoice()`(화면이 닫히면 침묵). 비동기 콜백·타이머에서 `Voice.say` 직접 호출 금지.
- 앱 업데이트(서비스 워커)는 놀이 중에 적용하지 않는다: 시작 화면 또는 보호자 화면에서만.
- 성능: A12X 기준. 움직임은 transform/opacity, 큰 backdrop-filter 금지, 전체 화면 캔버스 애니메이션은 시간 제한.
- 보호자 화면: 홈 왼쪽 위 2초 꾹 누르기.

## 저장 경계 (한글게임과 같은 주소 tobbang2.github.io)
- 모든 저장 이름은 `jamo-` 접두어: IndexedDB `jamo-play`, localStorage `jamo-*`, 캐시 `jamo-app-`·`jamo-voice-`·`jamo-art-`. 한글게임에서 복사한 코드의 `hangul-` 이름은 반드시 바꾼다.
- 서비스 워커·앱은 자기 접두어 캐시만 지운다. 백업 `app` 값 `jamo-play`.
- 한글게임에서 가져온 파일은 `src/shared/README.md`에 원본 경로와 커밋(`6d2184d`부터)을 적는다.
- 저장 규칙(00-plan 10.1): 읽기 *오류*면 저장 잠금(기본값이 기록을 덮지 않게), 모르는 schema는 원본을 `save-unreadable-<시각>`에 보관, IndexedDB 연결 끊김은 다시 열기, 불러오기 전 자동 백업, 내보내기는 공유 시트.

## 배포 (두 갈래)
- `main` → `/Jamo_Game/next/`(보호자 확인용, 저장 접두어 `jamo-next-`), `stable` → `/Jamo_Game/`(아이용).
- **2026-12-02 보호자 결정: next·stable을 구분하지 않고 자동으로 함께 배포한다.** 작업은 `main`에 올리고, `main`의 CI(검사·시험·배포)가 성공하면 이어서 같은 커밋을 `stable`에 올린다. CI가 실패하면 어느 쪽에도 올리지 않는다. (예전 규칙 '보호자 요청 시에만 stable'은 폐지)
- CI: validate → test → lint(경고 0) → build → 브라우저 시험(Playwright) → 배포. 하나라도 실패하면 배포하지 않는다.
- index.html에 CSP(자기 주소·blob·data만). 외부 주소를 부르는 코드를 넣지 않는다.

## 캐릭터 혼잣말(2026-12-01)
- 멍이·냥이를 누르면 `src/character/talk.ts`가 `DOG_TALK`·`CAT_TALK`(lines.ts)에서 한 줄: 섞은 주머니(`src/engines/talk/bag.ts`)라 한 바퀴 안에서 겹치지 않고, 바퀴 경계에서도 연달아 같은 말 없음. 주머니는 localStorage `jamo-*talk-dog|cat`.
- `Voice.say(text, { who: 'dog'|'cat' })`: 입·손짓은 말하는 쪽만(`Voice.speaker`). 안내 목소리(main)는 멍이 입. 녹음이 없으면 iPad 음성 높낮이로만 구분.
- 녹음 도우미는 목소리마다 한 파일(`tools/voice-helper[-dog|-cat][-missing].html`). 멍이·냥이 압축(`jamo-audio-eleven-dog|cat-*.zip`)은 `import_audio.py`가 언제나 더하기로, voice.json `slots.dog|cat`에 따로 적는다. 묶음은 `pack-chars.mp3`.
- 세 목소리 문장은 서로 겹치면 안 된다(녹음 열쇠가 문장, 단위 시험이 확인).

## 명화 이야기(2026-12-02, `docs/design/05-story.md`)
- 명화 60점에 `story`(theme.json, 3~4문장, 숫자는 말로 — validate가 확인). 놀이 위 막대의 **펼친 책** 단추 → `src/ui/StoryPopup.tsx`(완성 그림 팝업, **어디를 눌러도 즉시 멈추고 닫힘**). 미리보기 단추 아이콘은 **그림(액자)**(`src/ui/icons.tsx`). 창작 그림엔 이야기 없음. **녹음이 들어온 해설만 단추가 보인다**(`src/ui/storyReady.ts`, `Voice.recorded`): 녹음 전 미리 듣기는 보호자 화면 스위치(localStorage `jamo-*story-all`).
- 해설 목소리는 수진과 다른 **보호자가 고르는 목소리**(2026-12-02 Sunnie로 녹음, VOICES `story`에 적어 둠. 이름·id를 비우면 다시 고르기) → 녹음 도우미 `tools/voice-helper-story[-missing].html`이 내 목소리 목록/ID 넣기로 고름. 압축 `jamo-audio-eleven-story-*.zip`은 slots.story, 묶음 `pack-story.mp3`. `Voice.say(..., { who: 'story' })` — 멍이·냥이 입은 가만히.
- 효과음(2026-12-02): 조각 맞춤 `Sfx.snap` = '철컥'(잡음 딸깍 두 번 + 쿵), 찾기 정답 `Sfx.found` = '또링'(두 음 올라감). 찾기 화면의 찾을 것은 위 막대 **가운데** 띠(돋보기 + 큰 동그라미).

## 연아의 미술관(2026-12-02, `docs/design/06-gallery.md`)
- 홈 오른쪽 위 미술관 단추(예전 스티커북 자리) → `src/screens/gallery/GalleryScreen.tsx`(lazy). 방 = 명화 주제 5개 + 마지막 **스티커 방**(창작 그림, `StickerBook`).
- 액자: `src/engines/gallery/gallery.ts` — 아무 놀이(퍼즐·숨은 그림·틀린 그림)든 하나 끝내면 걸림(2026-12-13). 빈 액자 → 나무(놀이 하나 · 퍼즐 6~12) → 은(놀이 둘 · 퍼즐 20~24) → 금(놀이 셋 · 퍼즐 35), 지난번 방문 뒤 끝내면 한 번 반짝(localStorage `jamo-*gallery-seen`), 처음엔 가장 최근 완성 그림의 방. 숨은 그림 다 찾으면 돋보기 표시.
- 걸린 그림을 누르면 크게 + 이름(해설 녹음이 있으면 펼친 책), 빈 액자를 누르면 그 그림의 놀이로 바로(App `focusPic` → PicturesScreen `focus`). 저장 형식은 바꾸지 않음.

## 코드 규칙
- 그림 id는 영구 키: 바꾸거나 지우지 않는다(빼려면 `hidden: true`).
- 직소 조각 수는 격자에서 나온다: 6(3×2) 12(4×3) 20(5×4) 24(6×4) 35(7×5) 48(8×6) 63(9×7) 80(10×8) 108(12×9).
- 직소 상태는 처음부터 "묶음(Group)" 단위, 위치는 판 좌표(0~1). 회전·조각끼리 붙기·쟁반 표시 수는 엔진이 지원하고 프리셋에서 켠다.
- 성능(00-plan 7.8): 끌기 위치는 rAF에서 한 번 적용, 화면을 떠날 때 캔버스 크기 0으로, 끄는 동안 마스코트 정지, 모드 화면은 lazy import. 진단 표시로 프레임을 잰다.
- 콘텐츠 불러오기는 출처 두 개(builtin 저장소 + local 기기)를 합치는 구조. 1차는 builtin만.
- 규칙·출제·난이도·조각 자르기·판정은 `src/engines/`의 순수 TypeScript(React 비의존, 단위 테스트 대상).
- React는 화면과 터치만. 끌기 중 위치는 DOM transform으로 직접 바꾸고, 상태 변화(놓기·맞춤)만 React 상태로.
- 조각 자르기는 씨앗값 결정적: 같은 (그림, 조각 수, 자르기 모양)이면 늘 같은 조각. 이어서 하기 저장의 전제.
- 그림·테마·난이도 프리셋은 **데이터**(`content/`, `src/engines/*/presets.ts`). 새 기능은 엔진이 지원하고 프리셋에서 켠다.
- 저장 형식을 바꾸면 schema 버전을 올리고 `migrate()`에 변환 + 테스트. IndexedDB 구조 변경은 `idb.ts` DB_VERSION.
- 문서·주석은 한국어, 식별자는 영어.

## 콘텐츠 규칙
- 테마 = `content/themes/<theme-id>/` 폴더 하나(`theme.json` + 그림). 형식은 `docs/design/00-plan.md` 4장.
- 홈은 두 단계(2026-12-01): 테마의 `group`이 `art`(명화: 주제 5개 `art-animal`·`art-plant`·`art-water`·`art-people`·`art-land`, 2026-12-02) 또는 `creative`(창작: Gemini 그림 테마들).
- 그림 규격: 4:3 가로, 원본 2048×1536 이상 권장(작으면 확대 처리). **넣을 때 `npm run images`로 한 번 변환해 결과(`public/art/<id>.<해시>.webp`, 썸네일 480×360)를 커밋**한다. CI에서 다시 변환하지 않는다(도구 버전 차이로 그림 전체 재다운로드 방지).
- `maxPieces`는 그림이 버틸 수 있는 조각 수(아이 나이는 성장 단계가 맡음). 조각 단서 지도의 밋밋한 칸·헷갈리는 칸 비율을 보고 정한다(기준: 둘 다 20% 이하, 1차 iPad 확인 뒤 조정).
- 명화는 CC0 소장처(메트로폴리탄·미국 국립미술관·레이크스·시카고 미술관·클리블랜드 미술관·스미스소니언) 파일만, 미술관 데이터에서 공공 영역/CC0 표시를 확인한 것만(2026-12-01 보호자 결정: 클리블랜드·스미스소니언 추가, e뮤지엄은 쓰지 않음). 공공누리 그림은 출처 조건을 `credit`에.
- 그림을 넣을 때: 화면 구석의 생성 도구 표시(로고) 없는지 확인, 무섭거나 어두운 장면·글자가 든 그림 제외, `maxPieces`(어울리는 최대 조각 수)를 직접 보고 매긴다.
- 모드별 재료(선화·찾을 대상 위치·바꾼 그림)는 선택 항목. 재료가 없는 그림은 그 모드에 나타나지 않는다.
- 추가 후 `npm run validate`와 `npm test` 통과.

## 명령
- `npm run dev` / `npm run build`(JAMO_CHANNEL=stable|next, 없으면 dev) / `npm test` / `npm run lint`(경고 0) / `npm run validate`
- 명화 후보 모으기: `npm run museum`(시카고·클리블랜드 공개 데이터 → `generated/museum/` 주제별 모아 보기 시트, 고르는 것은 눈으로). `npm run museum -- --seek`는 찾을 것이 많은 북적이는 장면 주제어(+메트로폴리탄 v1.1 검색) → `generated/museum-seek/`
- 숨은 그림 자리 확인: `npm run seekcheck -- [그림id…]` → `generated/seek-check/<id>.png`·`all.png`(번호 동그라미를 눈으로 본다)
- 그림 묶음 프롬프트: `docs/art-batch-NN.md`(어떤 프롬프트로 어떤 그림이 나왔는지 기록)
- 그림 넣기: (Gemini 로고가 있으면 먼저 `python3 scripts/gemini-unmark.py <원본> generated/<id>.png` → `.check.png` 확대 비교를 눈으로 확인) → `npm run images -- import <파일> <테마>/<id>` → theme.json에 항목 추가 → `npm run images`(변환·조각 단서 지도·content.json) → `generated/contact.png`를 직접 본다
- 브라우저 시험: `npm run build && npx playwright test` (개발 환경은 `CHROME_PATH=/usr/bin/google-chrome`)
- 두 갈래 시험: `scripts/build-site.sh . [stable 소스]` → `npx playwright test -c playwright.site.config.ts`
- 시험 도구는 앱의 CSP를 우회해야 페이지 안 코드를 실행할 수 있다(`bypassCSP`). CSP 자체는 `csp.spec.ts`가 우회 없이 확인.
- 틀린 그림 넣기: `gemini-unmark.py` → `npm run images -- import <파일> <테마>/<id>.diff` → `npm run spotdiff -- <테마>/<id>`(확인 그림 `generated/<id>.diff-check.png`를 직접 본다) → `--write` → `npm run images`
- 화면 확인: 시험 도우미 `window.__jamo`(조각 위치·정답 위치), `window.__diag()`(프레임·자르기 시간)

## 구조 메모
- 3차: 놀이 등록표 `src/modes/modes.ts`(재료 있는 그림만), 찾기 엔진 `src/engines/find/find.ts`, 화면 `screens/find/FindScreen.tsx`(숨은 그림·틀린 그림 공용, lazy).
- 직소 화면 = `screens/jigsaw/JigsawScreen.tsx`(위 막대·완성 화면, React) + `controller.ts`(조각 층, React 밖) + `render.ts`(조각 비트맵) + `layout.ts`(배치 계산).
- 규칙은 `rulesFor(조각 수)`(presets.ts). 2차에서 보호자의 성장 단계 선택과 합친다.
