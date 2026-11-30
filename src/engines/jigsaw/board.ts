// 직소 판 상태(00-plan 7.3): 처음부터 "묶음(Group)" 단위.
// - 1차에서는 묶음마다 조각 1개지만, 위치·회전·놓임은 묶음에 둔다 → 나중에 조각끼리 붙이기(join)를 켜도 모델이 그대로다.
// - 위치는 판 좌표(0~1, 가로는 판 너비, 세로는 판 높이 기준)의 "기준 조각 칸 가운데". 회전도 그 점을 중심으로.
// - 화면 px을 모르므로 화면 배치가 바뀌어도 저장된 상태가 깨지지 않는다.
// React·DOM과 무관한 순수 함수: 상태를 받아 새 상태를 돌려준다.
import { rng, shuffle } from '../rng';
import { ASPECT } from './grid';
import type { JigsawRules } from './presets';
import type { Puzzle } from './cut';

export interface Group {
  id: number;
  /** 조각 id 목록. 첫 번째가 기준 조각 */
  pieces: number[];
  /** 기준 조각 칸 가운데의 판 좌표(쟁반에 있을 때는 의미 없음) */
  x: number; y: number;
  /** 회전(도, 시계 방향). 0이어야 제자리에 들어간다 */
  rot: number;
  placed: boolean;
  inTray: boolean;
  z: number;
}

export interface BoardState {
  cols: number; rows: number;
  groups: Group[];
  /** 쟁반 순서(묶음 id). 쟁반에 있는 묶음만 화면에 보인다 */
  tray: number[];
  zTop: number;
  /** 판 위 엉뚱한 곳에 놓은 횟수 */
  wrong: number;
  /** 처음 집은 조각이 바로 제자리에 들어갔나(처음 놓기 전에는 null) */
  firstPick: boolean | null;
}

export type DropOutcome = 'placed' | 'joined' | 'wrong' | 'loose';

/** 회전 허용 오차(도): 이 안이면 0으로 본다(자유 회전용) */
export const ROT_TOL = 12;

export const normRot = (r: number) => ((r % 360) + 360) % 360;
const rotOk = (r: number) => { const n = normRot(r); return n <= ROT_TOL || n >= 360 - ROT_TOL; };

export function createBoard(pz: Puzzle, rules: JigsawRules, seed: number): BoardState {
  const rand = rng(seed ^ 0x9e3779b9);
  const groups: Group[] = pz.pieces.map(p => ({
    id: p.id, pieces: [p.id], x: 0, y: 0,
    rot: rules.rotation === 'none' ? 0 : [0, 90, 180, 270][Math.floor(rand() * 4)],
    placed: false, inTray: true, z: 0,
  }));
  const ids = pz.pieces.map(p => p.id);
  const tray = rules.edgeFirst
    ? [...shuffle(ids.filter(i => pz.pieces[i].border), rand), ...shuffle(ids.filter(i => !pz.pieces[i].border), rand)]
    : shuffle(ids, rand);
  return { cols: pz.cols, rows: pz.rows, groups, tray, zTop: 0, wrong: 0, firstPick: null };
}

/** 조각 칸 가운데의 정답 판 좌표 */
export const homeOf = (s: BoardState, pieceId: number) => {
  const c = pieceId % s.cols, r = Math.floor(pieceId / s.cols);
  return { x: (c + 0.5) / s.cols, y: (r + 0.5) / s.rows };
};

const findGroup = (s: BoardState, gid: number) => {
  const g = s.groups.find(x => x.id === gid);
  if (!g) throw new Error(`묶음 없음: ${gid}`);
  return g;
};
const replace = (s: BoardState, g: Group): BoardState => ({ ...s, groups: s.groups.map(x => (x.id === g.id ? g : x)) });

/** 쟁반에서 지금 보이는 묶음(trayShow 개수만) */
export function visibleTray(s: BoardState, rules: JigsawRules): number[] {
  const inTray = s.tray.filter(id => findGroup(s, id).inTray);
  return rules.trayShow === 'all' ? inTray : inTray.slice(0, rules.trayShow);
}

/** 집기: 맨 위로 올린다 */
export function pick(s: BoardState, gid: number): BoardState {
  const g = findGroup(s, gid);
  const zTop = s.zTop + 1;
  return { ...replace(s, { ...g, z: zTop }), zTop };
}

/** 누르면 90° 돌기(tap90) */
export function rotate(s: BoardState, gid: number, rules: JigsawRules, deg = 90): BoardState {
  if (rules.rotation === 'none') return s;
  const g = findGroup(s, gid);
  if (g.placed) return s;
  return replace(s, { ...g, rot: normRot(g.rot + deg) });
}

/** 판 좌표 → 정사각 비율 좌표(회전 계산용): 가로를 판 비율만큼 늘린다 */
const toSq = (x: number, y: number): [number, number] => [x * ASPECT, y];
const fromSq = (x: number, y: number): [number, number] => [x / ASPECT, y];

/** 묶음 안 조각의 칸 가운데 판 좌표(기준 조각 기준, 회전 반영) */
export function piecePos(s: BoardState, g: Group, pieceId: number): { x: number; y: number } {
  const anchor = homeOf(s, g.pieces[0]), me = homeOf(s, pieceId);
  const [ax, ay] = toSq(anchor.x, anchor.y), [mx, my] = toSq(me.x, me.y);
  const rad = (g.rot * Math.PI) / 180, dx = mx - ax, dy = my - ay;
  const [rx, ry] = [dx * Math.cos(rad) - dy * Math.sin(rad), dx * Math.sin(rad) + dy * Math.cos(rad)];
  const [gx, gy] = toSq(g.x, g.y);
  const [x, y] = fromSq(gx + rx, gy + ry);
  return { x, y };
}

/** 칸 단위 거리(가로는 칸 너비, 세로는 칸 높이로 나눔) */
const cellDist = (s: BoardState, ax: number, ay: number, bx: number, by: number) => Math.hypot((ax - bx) * s.cols, (ay - by) * s.rows);

/**
 * 판 위에 놓기. (x, y) = 기준 조각 칸 가운데의 판 좌표.
 * - 회전이 맞고 정답 자리에서 snap 칸 안이면 → placed(정확한 자리로)
 * - join이 켜져 있고 이웃 묶음과 맞물리면 → joined
 * - 쟁반 정리(sorted)면 → wrong(쟁반으로 돌아감, 오답 1회)
 * - 흩뿌림(scattered)이면 → loose(그 자리에 둠)
 */
export function dropOnBoard(s: BoardState, gid: number, x: number, y: number, rules: JigsawRules): { state: BoardState; outcome: DropOutcome; into?: number } {
  const g = findGroup(s, gid);
  const home = homeOf(s, g.pieces[0]);
  const first = s.firstPick === null;
  if (rotOk(g.rot) && cellDist(s, x, y, home.x, home.y) <= rules.snap) {
    const placed: Group = { ...g, x: home.x, y: home.y, rot: 0, placed: true, inTray: false, z: 0 };
    return { state: { ...replace(s, placed), firstPick: first ? true : s.firstPick }, outcome: 'placed' };
  }
  const moved: Group = { ...g, x, y, inTray: false };
  if (rules.join) {
    const j = tryJoin(replace(s, moved), gid, rules);
    if (j) return { state: { ...j.state, firstPick: first ? false : s.firstPick }, outcome: 'joined', into: j.into };
  }
  if (rules.tray === 'sorted') {
    return { state: { ...replace(s, { ...g, inTray: true }), wrong: s.wrong + 1, firstPick: first ? false : s.firstPick }, outcome: 'wrong' };
  }
  return { state: { ...replace(s, moved), firstPick: first ? false : s.firstPick }, outcome: 'loose' };
}

/** 쟁반에 내려놓기(오답 아님) */
export function returnToTray(s: BoardState, gid: number): BoardState {
  const g = findGroup(s, gid);
  return replace(s, { ...g, inTray: true, placed: false });
}

/**
 * 조각끼리 붙기: 움직인 묶음의 조각과 이웃 칸 조각을 가진 다른 묶음이, 같은 회전이고 서로 맞는 자리(snap 안)에 있으면 합친다.
 * 합친 묶음은 상대 묶음의 위치·회전을 따른다. 상대가 이미 놓인(placed) 묶음이면 합쳐진 묶음도 놓인다.
 */
export function tryJoin(s: BoardState, gid: number, rules: JigsawRules): { state: BoardState; into: number } | null {
  const g = findGroup(s, gid);
  const mine = new Set(g.pieces);
  for (const other of s.groups) {
    if (other.id === gid || other.inTray) continue;
    if (!other.placed && normRot(other.rot - g.rot) !== 0) continue;
    if (other.placed && !rotOk(g.rot)) continue;
    // 이웃 칸 짝이 하나라도 있는가
    const touching = other.pieces.some(q => {
      const qc = q % s.cols, qr = Math.floor(q / s.cols);
      return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dc, dr]) => {
        const c = qc + dc, r = qr + dr;
        return c >= 0 && r >= 0 && c < s.cols && r < s.rows && mine.has(r * s.cols + c);
      });
    });
    if (!touching) continue;
    // 상대 묶음이 기대하는 내 기준 조각 자리
    const want = piecePos(s, other, g.pieces[0]);
    if (cellDist(s, g.x, g.y, want.x, want.y) > rules.snap) continue;
    const merged: Group = { ...other, pieces: [...other.pieces, ...g.pieces], z: other.placed ? 0 : Math.max(other.z, g.z) };
    return { state: { ...s, groups: s.groups.filter(x => x.id !== gid).map(x => (x.id === other.id ? merged : x)), tray: s.tray.filter(t => t !== gid) }, into: other.id };
  }
  return null;
}

export const placedCount = (s: BoardState) => s.groups.filter(g => g.placed).reduce((a, g) => a + g.pieces.length, 0);
export const isComplete = (s: BoardState) => placedCount(s) === s.cols * s.rows;

/** 힌트로 보여 줄 조각: 쟁반에 보이는 것 중 첫 번째 */
export const hintGroup = (s: BoardState, rules: JigsawRules): number | null => visibleTray(s, rules)[0] ?? null;
