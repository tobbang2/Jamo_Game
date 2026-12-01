// 찾기 놀이 엔진(3차): 숨은 그림 찾기·틀린 그림 찾기가 함께 쓴다. React 비의존.
// 자리(Spot)는 [x, y, 반지름] — x·y는 그림 너비·높이에 대한 비율, 반지름은 너비 비율(00-plan 6.1).
// 판정은 넉넉하게: 아이 손가락은 크고 정확하지 않다. 자리 반지름에 손가락 여유(FINGER)를 더해 원 안이면 맞음.
import type { Spot } from '../../content/types';

/** 손가락 여유(그림 너비 비율). 12.9형 가로에서 그림 너비 ≈ 1300pt → 0.035 ≈ 45pt(손가락 끝 하나) */
export const FINGER = 0.035;
/** 이만큼 가만히 있으면 남은 것 하나를 살짝 반짝여 알려 준다(ms) */
export const HINT_IDLE_MS = 15_000;

/** 그림 위 한 점(비율)과 자리의 거리(너비 비율 단위, 가로세로 비를 맞춰서) */
export function spotDistance(s: Spot, x: number, y: number, aspect = 4 / 3): number {
  const dx = x - s[0], dy = (y - s[1]) / aspect;
  return Math.hypot(dx, dy);
}

/** 누른 점에 걸리는 자리 번호(가장 가까운 것). 없으면 -1 */
export function hitSpot(spots: readonly Spot[], x: number, y: number, slack = FINGER, aspect = 4 / 3): number {
  let best = -1, bestD = Infinity;
  spots.forEach((s, i) => {
    const d = spotDistance(s, x, y, aspect);
    if (d <= s[2] + slack && d < bestD) { best = i; bestD = d; }
  });
  return best;
}

/** 찾을 것 하나(숨은 그림: 이름 + 여러 자리 중 아무 데나 / 틀린 그림: 자리 하나) */
export interface FindItem { say?: string; spots: Spot[] }

export interface FindState {
  items: FindItem[];
  found: boolean[];
  /** 어느 것에도 안 걸린 누름 수(기록용, 벌은 없음) */
  misses: number;
  /** 힌트를 본 수 */
  hints: number;
  startedAt: number;
  doneAt: number | null;
}

export function newFind(items: FindItem[], now = Date.now()): FindState {
  return { items, found: items.map(() => false), misses: 0, hints: 0, startedAt: now, doneAt: null };
}

export type TapResult = { kind: 'found'; index: number; state: FindState } | { kind: 'again'; index: number; state: FindState } | { kind: 'miss'; state: FindState };

/**
 * 누르기: 아직 못 찾은 것에 걸리면 찾음, 이미 찾은 것이면 again(소리만), 아무것도 아니면 miss.
 * 순서는 상관없다(아이가 먼저 눈에 띄는 것부터 찾게).
 */
export function tapFind(st: FindState, x: number, y: number, now = Date.now()): TapResult {
  if (st.doneAt !== null) return { kind: 'miss', state: st };
  // 못 찾은 것을 먼저 본다(이미 찾은 것과 겹친 자리에서 새것을 놓치지 않게)
  let index = -1, bestD = Infinity, again = -1;
  st.items.forEach((it, i) => {
    const j = hitSpot(it.spots, x, y);
    if (j < 0) return;
    const d = spotDistance(it.spots[j], x, y);
    if (!st.found[i] && d < bestD) { index = i; bestD = d; }
    if (st.found[i]) again = i;
  });
  if (index >= 0) {
    const found = st.found.map((f, i) => f || i === index);
    const done = found.every(Boolean);
    return { kind: 'found', index, state: { ...st, found, doneAt: done ? now : null } };
  }
  if (again >= 0) return { kind: 'again', index: again, state: st };
  return { kind: 'miss', state: { ...st, misses: st.misses + 1 } };
}

/** 힌트로 보여 줄 것: 남은 것 중 첫째(가장 큰 자리부터 — 찾기 쉬운 것) */
export function hintTarget(st: FindState): { index: number; spot: Spot } | null {
  let pick: { index: number; spot: Spot } | null = null;
  st.items.forEach((it, i) => {
    if (st.found[i]) return;
    const s = it.spots.reduce((a, b) => (b[2] > a[2] ? b : a));
    if (!pick || s[2] > pick.spot[2]) pick = { index: i, spot: s };
  });
  return pick;
}

export const foundCount = (st: FindState) => st.found.filter(Boolean).length;
