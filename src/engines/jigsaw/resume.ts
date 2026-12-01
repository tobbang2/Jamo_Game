// 이어서 하기(2차): 하다 만 직소 판을 저장해 두었다가 같은 그림을 다시 누르면 그 자리에서 잇는다.
// 판 상태(BoardState)는 판 좌표(0~1)만 쓰는 순수 데이터라 화면 크기가 달라도 그대로 되살릴 수 있다.
// 조각 모양은 (그림, 조각 수, 자르기 모양)의 씨앗값으로 늘 같게 다시 자르므로 저장하지 않는다(CLAUDE.md 코드 규칙).
import type { BoardState } from './board';
import { GRIDS } from './grid';

export interface JigsawSnapshot {
  v: 1;
  picId: string;
  pieces: number;
  cutStyle: string;
  board: BoardState;
  /** 지금까지 논 시간(ms). 되살리면 이만큼 지난 것으로 시작 */
  elapsedMs: number;
  eyes: number;
  hintLevel: number;
  at: number;
}

/** IndexedDB 'progress' 저장소의 키: 그림마다 하나(조각 수가 달라도 마지막 판만) */
export const progressKey = (picId: string) => `jigsaw:${picId}`;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/**
 * 저장된 값이 지금 되살릴 수 있는 판인지 확인한다. 아니면 null(호출하는 쪽이 지운다).
 * - 형식·그림 id·자르기 모양이 맞아야 하고(자르기 모양이 바뀌면 조각이 달라진다),
 * - 조각 수가 지금 허락되는 값이어야 하고(아이 나이 상한·그림 maxPieces가 바뀌었을 수 있다),
 * - 판의 격자와 조각 목록이 그 조각 수와 맞고, 모든 조각이 정확히 한 번씩 있어야 한다.
 */
export function validSnapshot(x: unknown, picId: string, cutStyle: string, allowed: (pieces: number) => boolean): JigsawSnapshot | null {
  if (!isObj(x) || x.v !== 1 || x.picId !== picId || x.cutStyle !== cutStyle) return null;
  const pieces = x.pieces;
  if (typeof pieces !== 'number' || !allowed(pieces)) return null;
  const g = GRIDS.find(q => q.pieces === pieces);
  const b = x.board;
  if (!g || !isObj(b) || b.cols !== g.cols || b.rows !== g.rows || !Array.isArray(b.groups) || !Array.isArray(b.tray)) return null;
  const seen = new Set<number>();
  for (const grp of b.groups as unknown[]) {
    if (!isObj(grp) || !Array.isArray(grp.pieces) || typeof grp.x !== 'number' || typeof grp.y !== 'number') return null;
    for (const p of grp.pieces as unknown[]) {
      if (typeof p !== 'number' || p < 0 || p >= pieces || seen.has(p)) return null;
      seen.add(p);
    }
  }
  if (seen.size !== pieces) return null;
  const placed = (b.groups as { placed?: unknown }[]).filter(q => q.placed === true).length;
  if (placed === 0 || placed === (b.groups as unknown[]).length) return null;   // 하나도 안 놓았거나 이미 다 맞춘 판은 이을 것이 없다
  return x as unknown as JigsawSnapshot;
}
