// 연아의 미술관(2026-12-02, docs/design/06-gallery.md) 규칙: 액자 등급·새로 걸림·처음 보여 줄 방.
// 순수 함수(React·저장소 비의존). 기록은 저장 형식 그대로(jigsaw·seek·spotdiff의 done·best·lastAt)를 읽기만 한다.

/** 놀이 한 가지의 기록(저장 형식의 일부만 읽는다) */
interface PlayRec { done?: number; best?: number; lastAt?: number }
export interface GalleryRec { jigsaw?: PlayRec; seek?: PlayRec; spotdiff?: PlayRec }

/**
 * 액자(2026-12-13 보호자 결정: 숨은 그림이 메인이 되어 아무 놀이든 끝내면 걸린다).
 * 빈 액자 → 나무(놀이 하나 끝냄, 또는 퍼즐 6~12조각) → 은(서로 다른 놀이 둘, 또는 퍼즐 20~24) → 금(놀이 셋, 또는 퍼즐 35 이상).
 * 같은 그림을 다른 놀이로도 해 보고 싶게.
 */
export type Frame = 'empty' | 'wood' | 'silver' | 'gold';

const RANK: Frame[] = ['empty', 'wood', 'silver', 'gold'];
const max = (a: Frame, b: Frame): Frame => (RANK.indexOf(a) >= RANK.indexOf(b) ? a : b);

export function jigsawFrame(best: number | undefined): Frame {
  if (!best) return 'empty';
  if (best >= 35) return 'gold';
  if (best >= 20) return 'silver';
  return 'wood';
}

/** 끝낸 놀이 가짓수(퍼즐·숨은 그림·틀린 그림) */
export const kindsDone = (r: GalleryRec | undefined) => [r?.jigsaw, r?.seek, r?.spotdiff].filter(x => !!x?.done).length;

/** 걸린 그림인가: 아무 놀이든 한 번이라도 끝냈으면 */
export const isHung = (r: GalleryRec | undefined) => kindsDone(r) > 0;

export function frameOf(r: GalleryRec | undefined): Frame {
  const n = kindsDone(r);
  const byKinds: Frame = n >= 3 ? 'gold' : n === 2 ? 'silver' : n === 1 ? 'wood' : 'empty';
  return max(byKinds, jigsawFrame(r?.jigsaw?.best));
}

/** 가장 최근에 끝낸 시각(놀이 어느 것이든) */
export const lastAtOf = (r: GalleryRec | undefined): number | undefined => {
  const ts = [r?.jigsaw?.lastAt, r?.seek?.lastAt, r?.spotdiff?.lastAt].filter((t): t is number => !!t);
  return ts.length ? Math.max(...ts) : undefined;
};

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
