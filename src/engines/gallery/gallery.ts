// 연아의 미술관(2026-12-02, docs/design/06-gallery.md) 규칙: 액자 등급·새로 걸림·처음 보여 줄 방.
// 순수 함수(React·저장소 비의존). 기록은 저장 형식 그대로(jigsaw.best·lastAt, seek.done)를 읽기만 한다.

/** 액자: 안 함(빈 액자) → 나무(6~12조각) → 은(20~24) → 금(35 이상). 같은 그림을 더 어렵게 다시 하고 싶게 */
export type Frame = 'empty' | 'wood' | 'silver' | 'gold';

export function frameOf(best: number | undefined): Frame {
  if (!best) return 'empty';
  if (best >= 35) return 'gold';
  if (best >= 20) return 'silver';
  return 'wood';
}

/** 지난번 미술관에 온 뒤(seenAt) 처음 완성한 그림이면 새로 걸림(액자가 한 번 반짝). 처음 오는 날(seenAt 0)은 반짝이지 않는다 */
export function isNew(lastAt: number | undefined, seenAt: number): boolean {
  return seenAt > 0 && !!lastAt && lastAt > seenAt;
}

/** 처음 보여 줄 방: 가장 최근에 완성한 그림이 있는 방(없으면 첫 방) */
export function startRoom(rooms: string[][], lastAtOf: (id: string) => number | undefined): number {
  let best = 0, at = 0;
  rooms.forEach((ids, i) => { for (const id of ids) { const t = lastAtOf(id) ?? 0; if (t > at) { at = t; best = i; } } });
  return best;
}
