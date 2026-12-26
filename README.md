# 연아의 그림 놀이집 (가칭)

글자를 몰라도 그림과 소리만으로 혼자 노는 유아용 그림 놀이 앱(PWA). 직소 퍼즐에서 시작해 색칠놀이·숨은 그림 찾기·틀린 그림 찾기로 자란다. iPad Pro 12.9형 3세대, 가로 화면, 손가락 조작 기준.

- 현재 상태·남은 일·새 환경 준비: [`docs/HANDOFF.md`](docs/HANDOFF.md) (메인 놀이는 숨은 그림 찾기)
- 확인용 주소: https://tobbang2.github.io/Jamo_Game/next/ (Safari → 공유 → 홈 화면에 추가) · 아이용: https://tobbang2.github.io/Jamo_Game/ 
- 설계: `docs/design/00-plan.md`
- 작업 원칙과 확정 사항: [`CLAUDE.md`](CLAUDE.md)
- 그림 만들기: [`docs/art-prompts.md`](docs/art-prompts.md)
- 자매 프로젝트: [한글 놀이집](https://github.com/tobbang2/Hangeul_game) — 기반 코드·마스코트·목소리를 공유한다.

## 개발
```bash
npm install
npm run dev          # 개발 서버
npm test             # 단위 시험
npm run lint         # 경고 0
npm run build        # 배포용 빌드(JAMO_CHANNEL=stable|next)
npx playwright test  # 브라우저 시험(빌드 후)
npm run images       # 그림 변환(넣을 때 한 번, 결과 커밋)
```
`main`에 올리면 GitHub Actions가 검사·시험 후 `/next/`에 배포한다. 성공하면 같은 커밋을 `stable`(아이용 `/`)에도 올린다: `git push origin main:stable`.
