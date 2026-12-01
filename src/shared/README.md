# 한글게임에서 가져온 파일

원본 저장소: `tobbang2/Hangeul_game`, 커밋 `6d2184d` (2026-11-30).
한글게임에서 버그를 고치면 이 표를 보고 여기에도 옮긴다. 반대로 여기서 고친 것 중 한글게임에도 해당하는 것은 "한글게임에도" 칸에 적는다.

| 이 저장소 | 원본 | 바꾼 점 | 한글게임에도 |
|---|---|---|---|
| `src/audio/context.ts` | 같은 경로 | 없음 | |
| `src/audio/sfx.ts` | 같은 경로 | 없음 | |
| `src/audio/voice.ts` | 같은 경로 | 녹음 캐시 이름 `hangul-voice-` → 갈래 접두어 `jamo-…voice-` | |
| `src/audio/useScopedVoice.ts` | 같은 경로 | 없음 | |
| `src/ui/tap.ts` | 같은 경로 | 없음 | |
| `src/ui/SafeScreen.tsx`, `src/ui/errorLog.ts` | `src/ui/SafeScreen.tsx` | 오류 기록을 errorLog.ts로 나눔, 키 `hangul-error-log` → 접두어 | |
| `src/ui/confetti.ts` | `src/reward/confetti.ts` | 없음 | |
| `src/character/Dog.tsx`, `useDogMood.ts`, `dog.css` | 같은 경로 | 없음 | |
| `src/character/DogStrip.tsx`, `dogstrip.css` | 같은 경로 | `paused`: 끄는 동안 걷기 반복(rAF)과 SVG 부위 애니메이션 멈춤 | 성능에 도움(선택) |
| `src/assets/art/dog.svg`, `cat.svg` | 같은 경로 | 없음 | |
| `src/assets/fonts/jua-ks.woff2` | 같은 경로 | 없음 | |
| `src/parent/ParentGate.tsx`, `parent.css` | 같은 경로 | 없음 | |
| `src/engines/adaptive.ts` | 같은 경로 | 게임 id 목록 → 모드 id 문자열, 모드별 오답 기준(`smoothWrong`) | |
| `src/pwa.ts` | 같은 경로 | 없음 | |
| `src/index.css` | 같은 경로 | 디자인 토큰 그대로, 진단·세로 안내 스타일 추가 | |
| `src/screens/start.css` | 같은 경로 | 그림 받기 상태 스타일 추가 | |
| `scripts/sw-template.js` | 같은 경로 | 갈래 접두어 캐시만 정리, 그림 미리 받기 제외, **화면 요청은 자기 첫 화면 주소에만 답함**(stable 범위가 /next/를 품음) | 한글게임은 한 갈래라 해당 없음 |
| `scripts/sw-fill.ts`, `scripts/vite-pwa.ts` | 같은 경로 | 접두어 자리, `art/` 미리 받기 제외, CSP 넣기 | CSP는 선택 |
| `src/storage/idb.ts` | 같은 경로 | **연결이 나중에 끊겨도 다시 열기**, DB 이름 접두어, 저장소 `kv`·`progress` | **예** — 한글게임도 같은 위험 |
| `src/storage/store.ts` | 같은 경로(구조만) | **읽기 오류 = 저장 잠금, 모르는 schema = 원본 보관**(00-plan 10.1), 저장 통로를 밖에서 받아 시험 가능 | **예** — 한글게임도 같은 위험 |
| `.github/workflows/deploy.yml` | 같은 경로 | 두 갈래(stable/next), lint·브라우저 시험 추가 | lint·브라우저 시험은 선택 |
| `tsconfig*.json` | 같은 경로 | `strict: true`(한글게임은 꺼져 있음) | 선택 |

### 2차에서 더 가져온 것(한글게임 `64e0d9f`, 2026-12-01)
| 이 저장소 | 원본 | 바꾼 점 | 한글게임에 되돌릴 것 |
|---|---|---|---|
| `tools/voice-helper.template.html` | 같은 경로 | 앱 이름, 묶음 종류(대사·이름), 저장 이름 `jamo-` 접두어(IndexedDB `jamo-voice-eleven`, localStorage `jamo-eleven-voice`), 압축 이름 `jamo-audio-eleven-*.zip` | |
| `scripts/build-voice-helper.ts` | 같은 경로 | 문장 목록 = lines.ts 대사 + content.json 이름, 시험 녹음은 종류마다 고르게 20개 | |
| `scripts/import_audio.py` | 같은 경로 | 압축 이름만 | |
| `scripts/pack-audio.ts` | 같은 경로 | 묶음 2개(guide·names), content.json에서 종류를 읽음 | |
| `src/audio/direction.ts` | 같은 경로(설정만) | ELEVEN 설정 그대로, 태그는 인사에만 [playfully] | |
