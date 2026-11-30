// 직소 화면 배치(00-plan 7.4). iPad 12.9형 가로 1366×1024 기준이지만 어떤 크기에서도 계산한다.
// 위 막대 아래를 판(4:3) + 쟁반으로 나눈다. 쟁반 쪽은 보호자 설정(오른쪽/왼쪽).
export interface Rect { x: number; y: number; w: number; h: number }
export interface Layout {
  board: Rect; tray: Rect;
  /** 쟁반 칸 가운데(화면 좌표). 쟁반에 보이는 조각 순서대로 */
  slots: { x: number; y: number }[];
  /** 쟁반에서 조각을 줄여 보이는 비율(판 위 = 1) */
  trayScale: number;
  /** 판 위 조각 한 칸 크기와 혹 여백(px) */
  cw: number; ch: number; m: number;
}

export const BAR = 92;     // 위 막대 높이
export const PAD = 24;     // 가장자리 여백(위·아래 가장자리 쓸기 제스처와 겹치지 않게)
export const GAP = 24;

/** knob: 혹 길이 비율(cut.knobExtent) · shown: 쟁반에 한 번에 보일 조각 수 */
export function layout(W: number, H: number, side: 'right' | 'left', cols: number, rows: number, knob: number, shown: number): Layout {
  const trayW = Math.round(Math.min(340, Math.max(240, W * 0.23)));
  const availW = W - 2 * PAD - GAP - trayW, availH = H - BAR - PAD;
  const bw = Math.floor(Math.min(availW, (availH * 4) / 3));
  const bh = Math.floor((bw * 3) / 4);
  const by = BAR + Math.max(0, Math.floor((availH - bh) / 2));
  const bx = side === 'right' ? PAD : W - PAD - bw;
  const tray: Rect = { x: side === 'right' ? PAD + bw + GAP : PAD, y: BAR, w: W - 2 * PAD - GAP - bw, h: availH };
  const cw = bw / cols, ch = bh / rows, m = Math.ceil(knob * Math.min(cw, ch)) + 3;
  const pw = cw + 2 * m, ph = ch + 2 * m;
  const n = Math.max(1, shown);
  // 쟁반 칸 수: 조각이 가장 크게 보이는 열 수(1~4)
  let best = { scale: 0, c: 1, r: 1 };
  for (let c = 1; c <= 4; c++) {
    const r = Math.ceil(n / c);
    // 혹끼리는 조금 겹쳐도 괜찮다(0.85): 조각 몸통이 서로 가리지 않으면 된다
    const s = Math.min((tray.w - 8) / (c * pw * 0.85), (tray.h - 8) / (r * ph * 0.85), 0.9);
    if (s > best.scale + 1e-6) best = { scale: s, c, r };
  }
  const cellW = tray.w / best.c, cellH = Math.min(tray.h / best.r, ph * best.scale * 1.05);
  const y0 = tray.y + (tray.h - cellH * best.r) / 2;
  const slots = [...Array(n)].map((_, i) => ({ x: tray.x + cellW * (i % best.c) + cellW / 2, y: y0 + cellH * Math.floor(i / best.c) + cellH / 2 }));
  return { board: { x: bx, y: by, w: bw, h: bh }, tray, slots, trayScale: best.scale, cw, ch, m };
}

export const inside = (r: Rect, x: number, y: number, pad = 0) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad;
