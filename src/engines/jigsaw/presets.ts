// 직소 규칙 묶음(00-plan 7.2)과 성장 단계 프리셋(7.7). 새 기능은 엔진이 지원하고 여기서 켠다.
import type { AdaptiveOpts } from '../adaptive';
import { maxStepFor } from './grid';
export type CutStyle = 'square' | 'soft' | 'classic' | 'irregular';

export interface JigsawRules {
  cutStyle: CutStyle;
  /** none: 회전 없음 · tap90: 누르면 90° · free: 손가락 둘로 자유 회전(이후) */
  rotation: 'none' | 'tap90' | 'free';
  /** 밑그림 진하기 0~0.5 */
  ghost: number;
  /** 붙는 범위(조각 크기 대비, 0.4 = 조각 크기의 40% 안이면 쏙) */
  snap: number;
  /** sorted: 쟁반에 정리 · scattered: 판 둘레에 흩뿌림(판 위에 아무 데나 내려놓기 허용) */
  tray: 'sorted' | 'scattered';
  /** 쟁반에 한 번에 보이는 조각 수(나머지는 놓을 때마다 채워짐) */
  trayShow: number | 'all';
  /** 테두리 조각을 먼저 */
  edgeFirst: boolean;
  /** 판 밖에서 조각끼리 붙기 */
  join: boolean;
  /** 가만히 있으면 맞출 조각 하나가 통통(초). 0 = 끔 */
  hintAfterSec: number;
}

export type StageId = 'sprout' | 'leaf' | 'flower' | 'tree' | 'forest';

export interface Stage { id: StageId; name: string; pieces: number[]; rules: JigsawRules }

const base: JigsawRules = {
  // 밑그림: 1차 iPad 확인에서 "다소 진하다"(2026-12-01) → 0.3에서 0.2로, 다음 단계들도 같은 비율로 낮춤
  cutStyle: 'classic', rotation: 'none', ghost: 0.2, snap: 0.4, tray: 'sorted', trayShow: 'all',
  edgeFirst: false, join: false, hintAfterSec: 20,
};

export const STAGES: readonly Stage[] = [
  // 작은 화면에서 손가락으로 집기 어렵다는 보호자 의견(2026-12-13): 새싹·잎은 근처에만 놓아도 붙고(snap↑),
  // 쟁반에는 조각 몇 개만 보여 한 조각이 크게 보인다(trayShow↓)
  { id: 'sprout', name: '새싹', pieces: [6, 12], rules: { ...base, snap: 0.95, trayShow: 4 } },
  // 20조각부터는 쟁반에 다 펼치면 조각이 1/3 크기로 작아져서(1차 화면 확인) 12개씩 보여 준다
  { id: 'leaf', name: '잎', pieces: [20, 24], rules: { ...base, ghost: 0.13, snap: 0.75, edgeFirst: true, trayShow: 8 } },
  { id: 'flower', name: '꽃', pieces: [35, 48], rules: { ...base, ghost: 0.07, snap: 0.6, edgeFirst: true, trayShow: 6 } },
  { id: 'tree', name: '나무', pieces: [48, 63], rules: { ...base, ghost: 0, edgeFirst: true, trayShow: 8, rotation: 'tap90' } },
  { id: 'forest', name: '숲', pieces: [80, 108], rules: { ...base, ghost: 0, trayShow: 10, rotation: 'tap90', tray: 'scattered', join: true, cutStyle: 'irregular' } },
];

export const stage = (id: StageId) => STAGES.find(s => s.id === id)!;

/** 1차: 새싹 단계. 아이에게 내는 조각 수는 grid.ts의 CHILD_MAX_PIECES(35)까지. 나무·숲 단계는 엔진에 남겨 두고 쓰지 않는다. */
export const DEFAULT_RULES: JigsawRules = stage('sprout').rules;

/**
 * 조각 수에 맞는 규칙: 그 조각 수를 가진 성장 단계의 규칙(여러 단계에 있으면 앞 단계).
 * 단계에 없는 조각 수는 그보다 작은 조각 수를 가진 마지막 단계를 따른다.
 * 1차에서는 성장 단계를 보호자가 고르지 않으므로 조각 수로 정한다(2차에서 보호자 단계 선택과 합친다).
 */
export function rulesFor(pieces: number): JigsawRules {
  const exact = STAGES.find(s => s.pieces.includes(pieces));
  if (exact) return exact.rules;
  const lower = [...STAGES].reverse().find(s => Math.min(...s.pieces) <= pieces);
  return (lower ?? STAGES[0]).rules;
}

/* ---------- 자동 조절(2차) ---------- */

/**
 * 직소 "순조로움" 기준(00-plan 7.7): 오답 ≤ 조각 수 × 0.1, 힌트 ≤ ①, 시간 ≤ 20초 + 조각당 8초.
 * 3판 연속 순조로우면 추천 조각 수를 한 칸 올리고, 최근 3판 중 2판을 어려워하면 내린다(adaptive.ts RULES).
 * 아이가 추천보다 쉬운 조각 수를 고른 판은 그 단계 기록이라 추천을 움직이지 않는다.
 */
export const JIGSAW_SMOOTH = { baseMs: 20_000, perPieceMs: 8_000, wrongRate: 0.1 };

export const jigsawAdaptive = (): AdaptiveOpts => ({
  maxStep: maxStepFor(Infinity),
  smoothTime: r => JIGSAW_SMOOTH.baseMs + JIGSAW_SMOOTH.perPieceMs * r.size,
  smoothWrong: r => Math.floor(r.size * JIGSAW_SMOOTH.wrongRate),
});
