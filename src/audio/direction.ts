// 녹음 연출(ElevenLabs): 한글게임 src/audio/direction.ts(2026-11-30)와 같은 설정·같은 원칙.
// 화면 글자와 앱이 찾는 키(norm(text))는 그대로 두고, 녹음할 때만 앞에 태그를 붙인다.
// 태그는 [playfully] 하나만(인사), 나머지는 태그 없음, 문장부호 다듬기 없음 — 바꾸면 전부 다시 녹음해야 하니 신중히.
import { L, type Line } from './lines.ts';

export const TAGS = { play: '[playfully]' } as const;

/** 녹음 설정: 목소리 Sujin, v4 Turbo, 안정성 0.6, 줄마다 고정 seed(도우미가 문장으로 정함) — CLAUDE.md 확정 사항 */
export const ELEVEN = {
  voiceName: 'Sujin',
  voiceId: 'pMGmTiH3eBuKZ8CJ6GxY',   // 공유 라이브러리 원본 id(내 목록에 추가하면 id가 달라진다)
  model: 'eleven_v4_turbo',
  stability: 0.6,
  similarity: 0.75,
} as const;

export interface Direction { tag: string; spoken: string; rule: string }

export function directionOf(l: Line): Direction {
  if (l.text === L.greet) return { tag: TAGS.play, spoken: l.text, rule: '인사' };
  return { tag: '', spoken: l.text, rule: l.kind === '이름' ? '이름' : '안내' };
}
