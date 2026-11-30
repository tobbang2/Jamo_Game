// 조각 자르기(00-plan 7.5): 씨앗이 같으면 늘 같은 조각.
// - 이웃한 두 조각은 같은 변(edge) 하나를 함께 쓴다 → 한쪽의 혹과 다른 쪽의 홈이 정확히 맞물린다.
// - 변 모양은 잘 알려진 직소 혹 곡선(3개의 3차 베지어)을 씨앗 난수로 조금씩 흔든다.
// - 좌표는 화면과 무관하게 계산하고, 그릴 때 칸 크기(px)를 넘겨 경로를 만든다.
import { hashSeed, rng } from '../rng';
import type { CutStyle } from './presets';

export interface EdgeShape {
  /** 혹이 튀어나오는 쪽: +1 = 가로 변은 아래(+y), 세로 변은 오른쪽(+x) · 0 = 평평 */
  dir: -1 | 0 | 1;
  /** 혹 크기(변 길이 대비) */
  t: number;
  /** 흔들림 값 */
  a: number; b: number; c: number; d: number; e: number;
}

export interface Piece { id: number; col: number; row: number; border: boolean }

export interface Puzzle {
  cols: number; rows: number; style: CutStyle; seed: number;
  pieces: Piece[];
  /** 가로 변: h[r][c] = 칸 (c, r-1)과 (c, r) 사이(r = 0..rows). 바깥 테두리(r = 0, rows)는 평평 */
  h: EdgeShape[][];
  /** 세로 변: v[r][c] = 칸 (c-1, r)과 (c, r) 사이(c = 0..cols) */
  v: EdgeShape[][];
}

const FLAT: EdgeShape = { dir: 0, t: 0, a: 0, b: 0, c: 0, d: 0, e: 0 };

const STYLE: Record<CutStyle, { t: [number, number]; j: number }> = {
  square: { t: [0, 0], j: 0 },
  soft: { t: [0.075, 0.085], j: 0.02 },
  classic: { t: [0.095, 0.105], j: 0.035 },
  irregular: { t: [0.09, 0.115], j: 0.06 },
};

/** 혹이 칸 밖으로 나가는 최대 길이(칸의 짧은 변 대비). 조각 캔버스 여백 계산용 */
export function knobExtent(style: CutStyle): number {
  const s = STYLE[style];
  return s.t[1] === 0 ? 0 : 3 * s.t[1] + 2 * s.j + 0.02;
}

export const puzzleSeed = (pictureId: string, pieces: number, style: CutStyle) => hashSeed('jigsaw', pictureId, pieces, style);

export function cutPuzzle(cols: number, rows: number, style: CutStyle, seed: number): Puzzle {
  const rand = rng(seed);
  const st = STYLE[style];
  const edge = (): EdgeShape => {
    if (st.t[1] === 0) return FLAT;
    const jit = () => (rand() * 2 - 1) * st.j;
    return {
      dir: rand() < 0.5 ? -1 : 1,
      t: st.t[0] + rand() * (st.t[1] - st.t[0]),
      a: jit(), b: jit(), c: jit(), d: jit(), e: jit(),
    };
  };
  const h: EdgeShape[][] = [];
  for (let r = 0; r <= rows; r++) { h.push([]); for (let c = 0; c < cols; c++) h[r].push(r === 0 || r === rows ? FLAT : edge()); }
  const v: EdgeShape[][] = [];
  for (let r = 0; r < rows; r++) { v.push([]); for (let c = 0; c <= cols; c++) v[r].push(c === 0 || c === cols ? FLAT : edge()); }
  const pieces: Piece[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    pieces.push({ id: r * cols + c, col: c, row: r, border: r === 0 || c === 0 || r === rows - 1 || c === cols - 1 });
  }
  return { cols, rows, style, seed, pieces, h, v };
}

/* ---------- 경로 ---------- */
export type Pt = [number, number];

/**
 * 변 하나의 점 10개(p0 … p9): 시작 → 끝, 3차 베지어 3개(p0;p1 p2 p3 / p3;p4 p5 p6 / p6;p7 p8 p9).
 * (x0,y0)→(x1,y1) 변 위에서 l = 변 방향, w = 변의 수직(+y 또는 +x 쪽). unit = 혹 크기의 기준 길이(칸의 짧은 변).
 */
function edgePoints(e: EdgeShape, x0: number, y0: number, x1: number, y1: number, unit: number): Pt[] {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
  const ux = dx / len, uy = dy / len;
  // 가로 변이면 수직은 +y, 세로 변이면 +x (변의 진행 방향과 무관하게 "정방향" 기준)
  const nx = Math.abs(ux) > Math.abs(uy) ? 0 : 1, ny = Math.abs(ux) > Math.abs(uy) ? 1 : 0;
  if (e.dir === 0) {
    const pts: Pt[] = [];
    for (let i = 0; i <= 9; i++) { const f = i / 9; pts.push([x0 + dx * f, y0 + dy * f]); }
    return pts;
  }
  const { t, a, b, c, d, e: ee } = e;
  const s = e.dir * unit;
  const P = (l: number, w: number): Pt => [x0 + ux * l * len + nx * w * s, y0 + uy * l * len + ny * w * s];
  return [
    P(0, 0),
    P(0.2, a),
    P(0.5 + b + d, -t + c),
    P(0.5 - t + b, t + c),
    P(0.5 - 2 * t + b - d, 3 * t + c),
    P(0.5 + 2 * t + b - d, 3 * t + c),
    P(0.5 + t + b, t + c),
    P(0.5 + b + d, -t + c),
    P(0.8, ee),
    P(1, 0),
  ];
}

/**
 * 조각 하나의 테두리 점(시계 방향: 위 → 오른쪽 → 아래 → 왼쪽). 판 좌표(px) 기준.
 * 네 변이 각각 점 10개라 모두 40개(꼭짓점이 겹치므로 그릴 때는 변마다 p1부터 이어 그린다).
 */
export function pieceEdges(pz: Puzzle, p: Piece, cw: number, ch: number): [Pt[], Pt[], Pt[], Pt[]] {
  const unit = Math.min(cw, ch);
  const x0 = p.col * cw, y0 = p.row * ch, x1 = x0 + cw, y1 = y0 + ch;
  const top = edgePoints(pz.h[p.row][p.col], x0, y0, x1, y0, unit);
  const right = edgePoints(pz.v[p.row][p.col + 1], x1, y0, x1, y1, unit);
  const bottom = edgePoints(pz.h[p.row + 1][p.col], x0, y1, x1, y1, unit).reverse();
  const left = edgePoints(pz.v[p.row][p.col], x0, y0, x0, y1, unit).reverse();
  return [top, right, bottom, left];
}

/** 그리기 명령(조각 왼쪽 위 칸 모서리를 (ox, oy)로 옮긴 좌표). Path2D·SVG 어디에나 쓸 수 있다. */
export type Cmd = ['M', number, number] | ['L', number, number] | ['C', number, number, number, number, number, number] | ['Z'];

export function piecePath(pz: Puzzle, p: Piece, cw: number, ch: number, ox = 0, oy = 0): Cmd[] {
  const sx = p.col * cw - ox, sy = p.row * ch - oy;
  const edges = pieceEdges(pz, p, cw, ch);
  const T = (q: Pt): [number, number] => [q[0] - sx, q[1] - sy];
  const out: Cmd[] = [['M', ...T(edges[0][0])]];
  for (const pts of edges) {
    const flat = pts.every((q, i) => i === 0 || Math.abs((q[0] - pts[0][0]) * (pts[9][1] - pts[0][1]) - (q[1] - pts[0][1]) * (pts[9][0] - pts[0][0])) < 1e-6);
    if (flat) { out.push(['L', ...T(pts[9])]); continue; }
    for (let k = 1; k < 10; k += 3) out.push(['C', ...T(pts[k]), ...T(pts[k + 1]), ...T(pts[k + 2])]);
  }
  out.push(['Z']);
  return out;
}

/** SVG 경로 문자열(시험·화면 시안용) */
export const toSvgPath = (cmds: Cmd[]) => cmds.map(c => c[0] + (c.length > 1 ? c.slice(1).map(n => +(n as number).toFixed(2)).join(' ') : '')).join(' ');
