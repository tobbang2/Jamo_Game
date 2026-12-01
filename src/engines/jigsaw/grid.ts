// 조각 수는 격자에서 나온다(00-plan 7.1): 4:3 그림에서 조각이 정사각형에 가까운 격자만 쓴다.
export interface Grid { pieces: number; cols: number; rows: number }

export const GRIDS: readonly Grid[] = [
  { pieces: 6, cols: 3, rows: 2 },
  { pieces: 12, cols: 4, rows: 3 },
  { pieces: 20, cols: 5, rows: 4 },
  { pieces: 24, cols: 6, rows: 4 },
  { pieces: 35, cols: 7, rows: 5 },
  { pieces: 48, cols: 8, rows: 6 },
  { pieces: 63, cols: 9, rows: 7 },
  { pieces: 80, cols: 10, rows: 8 },
  { pieces: 108, cols: 12, rows: 9 },
];

/**
 * 아이에게 내는 조각 수의 상한(보호자 결정 2026-12-01, 1차 iPad 확인):
 * 만 4세 전후 기준. 6조각은 쉽게 해내고 80조각은 너무 오래 걸려 의미가 없다 → 35조각(7×5)까지만.
 * 엔진은 108조각까지 그대로 지원하고, 아이가 자라면 이 숫자만 올린다. 그림의 maxPieces는 그림이 버티는 한도라 따로 둔다.
 */
export const CHILD_MAX_PIECES = 35;

/** 그림 비율(가로/세로). 모든 그림은 4:3 */
export const ASPECT = 4 / 3;

export function gridFor(pieces: number): Grid {
  const g = GRIDS.find(x => x.pieces === pieces);
  if (!g) throw new Error(`쓰지 않는 조각 수: ${pieces}`);
  return g;
}

/** 조각 수 → 자동 조절 단계(GRIDS 칸 번호) */
export const stepOf = (pieces: number) => GRIDS.findIndex(g => g.pieces === pieces);

/** 그림이 허락하고(maxPieces) 아이 나이 상한(CHILD_MAX_PIECES)을 넘지 않는 가장 높은 단계 */
export const maxStepFor = (maxPieces: number, childMax = CHILD_MAX_PIECES) => {
  const cap = Math.min(maxPieces, childMax);
  let s = 0;
  GRIDS.forEach((g, i) => { if (g.pieces <= cap) s = i; });
  return s;
};

/**
 * 아이에게 보여 줄 선택지 3개(00-plan 7.7): 한 칸 쉬운 것, 지금(추천), 한 칸 어려운 것.
 * 그림의 maxPieces를 넘지 않는다. 맨 아래·맨 위에서는 범위 안으로 밀어 넣는다.
 */
export function choicesAround(step: number, maxPieces: number): { pieces: number[]; recommended: number } {
  const top = maxStepFor(maxPieces);
  const cur = Math.max(0, Math.min(step, top));
  let lo = Math.max(0, cur - 1);
  let hi = Math.min(top, lo + 2);
  lo = Math.max(0, hi - 2);
  const pieces: number[] = [];
  for (let s = lo; s <= hi; s++) pieces.push(GRIDS[s].pieces);
  return { pieces, recommended: GRIDS[cur].pieces };
}
