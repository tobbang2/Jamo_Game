// 캐릭터 혼잣말 고르기(2026-12-01): 섞은 주머니에서 하나씩 꺼낸다 → 한 바퀴를 다 말하기 전에는 같은 말이 다시 나오지 않는다.
// 주머니가 비면 다시 섞되, 새 바퀴의 첫 말이 방금 한 말과 같지 않게 한다(바퀴 경계에서도 연달아 같은 말 없음).
// 순수 함수(React·저장소 비의존). 상태는 부르는 쪽이 저장한다(useCharTalk: localStorage).

export interface TalkBag {
  /** 아직 꺼내지 않은 줄 번호(앞에서부터 꺼냄) */
  left: number[];
  /** 마지막으로 말한 줄 번호(-1 = 없음) */
  last: number;
}

export const emptyBag = (): TalkBag => ({ left: [], last: -1 });

function shuffled(n: number, rand: () => number): number[] {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** 저장해 둔 주머니가 지금 줄 수와 맞는지(문장을 더하거나 뺐으면 새로 섞는다) */
export function validBag(b: unknown, n: number): b is TalkBag {
  if (!b || typeof b !== 'object') return false;
  const x = b as TalkBag;
  if (!Array.isArray(x.left) || typeof x.last !== 'number' || x.last >= n) return false;
  const seen = new Set<number>();
  for (const i of x.left) { if (!Number.isInteger(i) || i < 0 || i >= n || seen.has(i)) return false; seen.add(i); }
  return true;
}

/** 다음 줄 번호와 새 주머니. n = 줄 수(1 이상). */
export function nextTalk(bag: TalkBag, n: number, rand: () => number = Math.random): { index: number; bag: TalkBag } {
  if (n <= 0) throw new Error('no lines');
  let left = validBag(bag, n) ? bag.left : [];
  const last = validBag(bag, n) ? bag.last : -1;
  if (!left.length) {
    left = shuffled(n, rand);
    if (n > 1 && left[0] === last) [left[0], left[n - 1]] = [left[n - 1], left[0]];
  }
  const [index, ...rest] = left;
  return { index, bag: { left: rest, last: index } };
}
