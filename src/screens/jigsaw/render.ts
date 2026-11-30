// 조각 그리기(00-plan 7.5): 놀이 시작 때 조각마다 캔버스 하나에 잘라 그린다.
// - 테두리 선·얕은 입체감은 비트맵에 미리 그린다(끄는 동안 다시 그리지 않음).
// - 그림자는 CSS filter가 아니라 미리 만든 그림자 캔버스(집은 조각만, 처음 집을 때 한 번 만들어 둠).
// - 화면을 떠날 때 release()로 캔버스 크기를 0으로: iPad Safari는 캔버스 메모리 총량 한도가 있다.
import { knobExtent, piecePath, type Cmd, type Puzzle } from '../../engines/jigsaw/cut';

export interface PieceArt {
  id: number;
  canvas: HTMLCanvasElement;
  /** 조각 모양(조각 캔버스 좌표, CSS px). 누른 곳이 조각 안인지 판정 */
  path: Path2D;
  /** 혹을 위한 여백(CSS px): 캔버스 왼쪽 위 = 칸 왼쪽 위 - (m, m) */
  m: number;
  w: number; h: number;
  shadow: HTMLCanvasElement | null;
}

export interface Rendered { pieces: PieceArt[]; cw: number; ch: number; m: number; bytes: number; ms: number }

const toPath = (cmds: Cmd[]) => {
  const p = new Path2D();
  for (const c of cmds) {
    if (c[0] === 'M') p.moveTo(c[1], c[2]);
    else if (c[0] === 'L') p.lineTo(c[1], c[2]);
    else if (c[0] === 'C') p.bezierCurveTo(c[1], c[2], c[3], c[4], c[5], c[6]);
    else p.closePath();
  }
  return p;
};

const dprOf = () => Math.min(window.devicePixelRatio || 1, 2);

/**
 * 원본 그림의 (sx, sy, sw, sh) 부분을 (dx, dy, dw, dh)에 그리되, 그림 밖으로 나가는 부분은 잘라서 그린다.
 * (Safari 일부 버전은 원본 범위를 벗어난 drawImage를 아예 그리지 않는다)
 */
function drawClamped(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) {
  const kx = dw / sw, ky = dh / sh;
  const x0 = Math.max(0, sx), y0 = Math.max(0, sy), x1 = Math.min(img.width, sx + sw), y1 = Math.min(img.height, sy + sh);
  if (x1 <= x0 || y1 <= y0) return;
  ctx.drawImage(img, x0, y0, x1 - x0, y1 - y0, dx + (x0 - sx) * kx, dy + (y0 - sy) * ky, (x1 - x0) * kx, (y1 - y0) * ky);
}

export function renderPieces(img: ImageBitmap, pz: Puzzle, boardW: number, boardH: number): Rendered {
  const t0 = performance.now();
  const dpr = dprOf();
  const cw = boardW / pz.cols, ch = boardH / pz.rows;
  const m = Math.ceil(knobExtent(pz.style) * Math.min(cw, ch)) + 3;
  const w = cw + 2 * m, h = ch + 2 * m;
  const ix = img.width / boardW, iy = img.height / boardH;   // 판 px → 원본 px
  let bytes = 0;
  const pieces: PieceArt[] = pz.pieces.map(p => {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr);
    cv.style.width = `${w}px`; cv.style.height = `${h}px`;
    bytes += cv.width * cv.height * 4;
    const ctx = cv.getContext('2d')!;
    ctx.scale(dpr, dpr);
    const path = toPath(piecePath(pz, p, cw, ch, m, m));
    ctx.save();
    ctx.clip(path);
    const bx = p.col * cw - m, by = p.row * ch - m;   // 이 캔버스가 덮는 판 영역의 왼쪽 위
    drawClamped(ctx, img, bx * ix, by * iy, w * ix, h * iy, 0, 0, w, h);
    // 얕은 입체감: 안쪽 위·왼쪽은 밝게, 아래·오른쪽은 어둡게(조각 안에서만)
    const bevel = Math.max(1.5, Math.min(cw, ch) * 0.018);
    ctx.lineWidth = bevel * 2;
    ctx.translate(bevel * 0.6, bevel * 0.6);
    ctx.strokeStyle = 'rgba(255,255,255,0.42)';
    ctx.stroke(path);
    ctx.translate(-bevel * 1.2, -bevel * 1.2);
    ctx.strokeStyle = 'rgba(59,42,79,0.22)';
    ctx.stroke(path);
    ctx.restore();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(59,42,79,0.38)';
    ctx.stroke(path);
    return { id: p.id, canvas: cv, path, m, w, h, shadow: null };
  });
  return { pieces, cw, ch, m, bytes, ms: performance.now() - t0 };
}

/** 집은 조각의 그림자(한 번 만들어 둠): 조각 모양을 흐리게 칠한 캔버스 */
export function shadowOf(pa: PieceArt): HTMLCanvasElement {
  if (pa.shadow) return pa.shadow;
  const dpr = dprOf();
  const pad = 18;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil((pa.w + pad * 2) * dpr); cv.height = Math.ceil((pa.h + pad * 2) * dpr);
  cv.style.width = `${pa.w + pad * 2}px`; cv.style.height = `${pa.h + pad * 2}px`;
  cv.style.left = `${-pad}px`; cv.style.top = `${-pad + 8}px`;
  const ctx = cv.getContext('2d')!;
  ctx.scale(dpr, dpr);
  // 경로를 화면 밖에 칠하고 그림자만 안쪽으로 떨어뜨린다(모든 Safari에서 되는 흐림 방법)
  const far = 10000;
  ctx.translate(pad - far, pad);
  ctx.shadowColor = 'rgba(40,24,60,0.38)';
  ctx.shadowBlur = 14 * dpr;
  ctx.shadowOffsetX = far * dpr;
  ctx.fillStyle = '#000';
  ctx.fill(pa.path);
  pa.shadow = cv;
  return cv;
}

/** 판 밑그림: 흐린 그림 + 조각 자리 테두리 */
export function drawBoard(cv: HTMLCanvasElement, img: ImageBitmap, pz: Puzzle, boardW: number, boardH: number, ghost: number) {
  const dpr = dprOf();
  cv.width = Math.ceil(boardW * dpr); cv.height = Math.ceil(boardH * dpr);
  const ctx = cv.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, boardW, boardH);
  ctx.globalAlpha = ghost;
  ctx.drawImage(img, 0, 0, boardW, boardH);
  ctx.globalAlpha = 1;
  const cw = boardW / pz.cols, ch = boardH / pz.rows;
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(59,42,79,0.16)';
  for (const p of pz.pieces) ctx.stroke(toPath(piecePath(pz, p, cw, ch, p.col * cw, p.row * ch)));
}

/** 완성 그림(조각 층을 걷은 뒤) */
export function drawFull(cv: HTMLCanvasElement, img: ImageBitmap, boardW: number, boardH: number) {
  const ctx = cv.getContext('2d')!;
  const dpr = dprOf();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.globalAlpha = 1;
  ctx.drawImage(img, 0, 0, boardW, boardH);
}

let hitCtx: CanvasRenderingContext2D | null = null;
/** (x, y): 조각 캔버스 좌표(CSS px) */
export function hit(pa: PieceArt, x: number, y: number): boolean {
  hitCtx ??= document.createElement('canvas').getContext('2d');
  return !!hitCtx?.isPointInPath(pa.path, x, y);
}

/** 화면을 떠날 때: 캔버스 메모리를 바로 돌려준다 */
export function release(r: Rendered | null, ...more: (HTMLCanvasElement | null)[]) {
  for (const p of r?.pieces ?? []) { p.canvas.width = p.canvas.height = 0; if (p.shadow) p.shadow.width = p.shadow.height = 0; }
  for (const c of more) if (c) c.width = c.height = 0;
}
