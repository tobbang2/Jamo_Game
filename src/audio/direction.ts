// 녹음 연출(ElevenLabs): 한글게임 src/audio/direction.ts(2026-11-30)와 같은 설정·같은 원칙.
// 화면 글자와 앱이 찾는 키(norm(text))는 그대로 두고, 녹음할 때만 앞에 태그를 붙인다.
// 태그는 [playfully] 하나만(인사·멍이·냥이 혼잣말), 나머지는 태그 없음, 문장부호 다듬기 없음 — 바꾸면 전부 다시 녹음해야 하니 신중히.
// 목소리는 셋(2026-12-01): 안내·이름 Sujin, 멍이 Taemin, 냥이 Aria. 모델·안정성은 같다. 녹음 도우미도 목소리마다 따로 만든다.
import { L, type Kind, type Line } from './lines.ts';

export const TAGS = { play: '[playfully]' } as const;

/** 녹음 설정: 목소리 Sujin, v4 Turbo, 안정성 0.6, 줄마다 고정 seed(도우미가 문장으로 정함) — CLAUDE.md 확정 사항 */
export const ELEVEN = {
  voiceName: 'Sujin',
  voiceId: 'pMGmTiH3eBuKZ8CJ6GxY',   // 공유 라이브러리 원본 id(내 목록에 추가하면 id가 달라진다)
  model: 'eleven_v4_turbo',
  stability: 0.6,
  similarity: 0.75,
} as const;

/** 목소리 자리(slot): 녹음 도우미 파일·압축·voice.json의 칸 이름 */
export type Slot = 'main' | 'dog' | 'cat' | 'story';
export interface VoiceSpec { slot: Slot; who: string; voiceName: string; voiceId: string; kinds: Kind[] }
/**
 * 목소리마다: voiceId가 비어 있으면 도우미가 이름으로 찾는다(내 목소리 → 공유 라이브러리의 한국어 목소리).
 * 찾은 id는 녹음 압축의 voice.json에 남으니, 확인되면 여기에 적어 둔다.
 */
export const VOICES: Record<Slot, VoiceSpec> = {
  main: { slot: 'main', who: '안내(수진)', voiceName: ELEVEN.voiceName, voiceId: ELEVEN.voiceId, kinds: ['대사', '이름'] },
  dog: { slot: 'dog', who: '멍이', voiceName: 'Taemin', voiceId: 'Ir7oQcBXWiq4oFGROCfj', kinds: ['멍이'] },   // 2026-12-02 녹음에 쓴 id(보호자 내 목소리에 추가된 것)
  // 명화 해설: 수진과 다른 목소리를 보호자가 녹음 도우미에서 고른다(이름·id를 정해 두지 않음, 2026-12-02)
  // 2026-12-02 보호자가 고른 목소리: Sunnie - Warm, Rich & Encouraging(한국어). 다른 목소리로 바꾸려면 둘 다 비우면 도우미가 다시 고르게 한다
  story: { slot: 'story', who: '명화 해설', voiceName: 'Sunnie', voiceId: 'QAnVEbEYPLIfRp4SgtMe', kinds: ['해설'] },
  cat: { slot: 'cat', who: '냥이', voiceName: 'Aria', voiceId: 'O2KReOFLpoR65nz6C9Se', kinds: ['냥이'] },   // Aria - Bright & Youthful Korean
};
export const slotOf = (k: Kind): Slot => (k === '멍이' ? 'dog' : k === '냥이' ? 'cat' : k === '해설' ? 'story' : 'main');

export interface Direction { tag: string; spoken: string; rule: string }

export function directionOf(l: Line): Direction {
  if (l.text === L.greet) return { tag: TAGS.play, spoken: l.text, rule: '인사' };
  if (l.kind === '멍이' || l.kind === '냥이') return { tag: TAGS.play, spoken: l.text, rule: '혼잣말' };
  return { tag: '', spoken: l.text, rule: l.kind === '이름' ? '이름' : '안내' };
}
