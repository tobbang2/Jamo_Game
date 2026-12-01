// 틀린 그림 찾기: 판 그림과 바꾼 그림을 겹쳐 "다른 곳"을 자동으로 찾는다(00-plan 6.3 — 차이 지도에서 후보 → Claude가 확인).
//   npm run images -- import <바꾼 그림> <테마>/<id>.diff     (먼저 src/<id>.diff.jpg로 보관)
//   npm run spotdiff -- <테마>/<id>             → 찾은 자리와 확인 그림(generated/<id>.diff-check.png)
//   npm run spotdiff -- <테마>/<id> --write     → theme.json의 spotDiff에 적기
// AI 편집은 그림 전체를 미세하게 다시 그리기도 한다: 그러면 차이가 너무 넓게 퍼지므로 "전체가 바뀜"으로 알려 주고 적지 않는다.
// 그림이 몇 픽셀 밀린 경우도 알려 준다(앱은 두 그림을 나란히 보여 주므로 밀리면 아이가 헷갈린다 → 다시 만들기).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { THEMES_DIR, srcPath } from './content-lib.ts';
import type { Spot, ThemeSource } from '../src/content/types.ts';

const W = 512, H = 384;
/** 한 점의 색 차이(채널 최대 차이)가 이보다 크면 "다름" */
const PIXEL_T = 48;
/** 다른 점이 그림의 이 비율을 넘으면 그림 전체가 다시 그려진 것으로 본다 */
const GLOBAL_MAX = 0.12;
/** 덩어리로 칠 가장 작은 넓이(그림 넓이 비율) — 이보다 작은 것은 다시 그리며 생긴 잡티 */
const MIN_AREA = 0.0012;
/** 이 거리(픽셀, 512 기준) 안의 덩어리는 하나로 합친다 */
const MERGE_PX = 14;

async function load(path: string) {
  const { data } = await sharp(path).resize(W, H, { fit: 'cover' }).blur(1.2).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return data;
}

function diffMap(a: Buffer, b: Buffer, dx = 0, dy = 0) {
  const d = new Uint8Array(W * H);
  let sum = 0, n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const xb = x + dx, yb = y + dy;
    if (xb < 0 || yb < 0 || xb >= W || yb >= H) continue;
    const i = (y * W + x) * 3, j = (yb * W + xb) * 3;
    const v = Math.max(Math.abs(a[i] - b[j]), Math.abs(a[i + 1] - b[j + 1]), Math.abs(a[i + 2] - b[j + 2]));
    d[y * W + x] = v; sum += v; n++;
  }
  return { d, mean: sum / n };
}

interface Blob { x0: number; y0: number; x1: number; y1: number; area: number }

function blobs(mask: Uint8Array): Blob[] {
  const seen = new Uint8Array(W * H), out: Blob[] = [];
  const stack: number[] = [];
  for (let s = 0; s < W * H; s++) {
    if (!mask[s] || seen[s]) continue;
    const b: Blob = { x0: W, y0: H, x1: 0, y1: 0, area: 0 };
    stack.push(s); seen[s] = 1;
    while (stack.length) {
      const p = stack.pop()!, x = p % W, y = (p - x) / W;
      b.area++; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y);
      for (const q of [p - 1, p + 1, p - W, p + W]) {
        if (q < 0 || q >= W * H || seen[q] || !mask[q]) continue;
        if (Math.abs((q % W) - x) > 1) continue;
        seen[q] = 1; stack.push(q);
      }
    }
    out.push(b);
  }
  return out;
}

function merge(list: Blob[]): Blob[] {
  const bs = list.map(b => ({ ...b }));
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < bs.length && !changed; i++) for (let j = i + 1; j < bs.length && !changed; j++) {
      const a = bs[i], b = bs[j];
      const gapX = Math.max(0, Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1)), gapY = Math.max(0, Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1));
      if (gapX <= MERGE_PX && gapY <= MERGE_PX) {
        bs[i] = { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1), area: a.area + b.area };
        bs.splice(j, 1); changed = true;
      }
    }
  }
  return bs;
}

const [target, ...flags] = process.argv.slice(2);
const [themeId, id] = (target ?? '').split('/');
if (!themeId || !id) { console.error('사용법: npm run spotdiff -- <테마>/<id> [--write]'); process.exit(1); }
const base = srcPath(themeId, `${id}.jpg`), alt = srcPath(themeId, `${id}.diff.jpg`);
for (const f of [base, alt]) if (!existsSync(f)) { console.error(`원본 없음: ${f}`); process.exit(1); }
const a = await load(base), b = await load(alt);

// 밀림 찾기: ±6px 안에서 평균 차이가 가장 작은 자리
let best = { dx: 0, dy: 0, mean: diffMap(a, b).mean };
for (let dy = -6; dy <= 6; dy += 2) for (let dx = -6; dx <= 6; dx += 2) {
  const m = diffMap(a, b, dx, dy).mean;
  if (m < best.mean - 0.3) best = { dx, dy, mean: m };
}
const { d } = diffMap(a, b, best.dx, best.dy);
const mask = new Uint8Array(W * H);
let on = 0;
for (let i = 0; i < W * H; i++) if (d[i] > PIXEL_T) { mask[i] = 1; on++; }
const ratio = on / (W * H);
const found = merge(blobs(mask).filter(bl => bl.area >= 6)).filter(bl => bl.area / (W * H) >= MIN_AREA).sort((p, q) => q.area - p.area);
const spots: Spot[] = found.map(bl => {
  const cx = (bl.x0 + bl.x1) / 2 / W, cy = (bl.y0 + bl.y1) / 2 / H;
  const r = Math.min(0.2, Math.max(0.04, (Math.max(bl.x1 - bl.x0, (bl.y1 - bl.y0)) / 2) / W + 0.015));
  return [+cx.toFixed(3), +cy.toFixed(3), +r.toFixed(3)];
});

const warn: string[] = [];
if (best.dx || best.dy) warn.push(`바꾼 그림이 약 ${Math.round(Math.hypot(best.dx, best.dy) * 2048 / W)}px 밀려 있음 → 나란히 보면 헷갈림, 다시 만들기 권장`);
if (ratio > GLOBAL_MAX) warn.push(`다른 점이 그림의 ${(ratio * 100).toFixed(1)}% → 그림 전체가 다시 그려진 것 같음, 다시 만들기 권장`);
if (spots.length === 0) warn.push('다른 곳을 못 찾음');
if (spots.length > 6) warn.push(`다른 곳이 ${spots.length}군데 → 4살에게 많음(3~5 권장), 다시 만들기 권장`);

// 확인 그림: 위 = 판 그림 | 바꾼 그림(빨간 원), 아래 = 차이 지도
mkdirSync('generated', { recursive: true });
const circles = spots.map(s => `<circle cx="${s[0] * W}" cy="${s[1] * H}" r="${s[2] * W}" fill="none" stroke="#ff2d55" stroke-width="4"/>`).join('');
const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${circles}</svg>`);
const heat = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i++) { const v = Math.min(255, d[i] * 3); heat[i * 3] = v; heat[i * 3 + 1] = mask[i] ? 0 : v / 3; heat[i * 3 + 2] = 0; }
const out = join('generated', `${id}.diff-check.png`);
await sharp({ create: { width: W * 2, height: H * 2, channels: 3, background: '#ffffff' } }).composite([
  { input: await sharp(base).resize(W, H, { fit: 'cover' }).composite([{ input: svg }]).png().toBuffer(), left: 0, top: 0 },
  { input: await sharp(alt).resize(W, H, { fit: 'cover' }).composite([{ input: svg }]).png().toBuffer(), left: W, top: 0 },
  { input: await sharp(heat, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(), left: 0, top: H },
]).png().toFile(out);

console.log(JSON.stringify({ id, spots, changed: +(ratio * 100).toFixed(2), shift: [best.dx, best.dy] }));
for (const w of warn) console.log(`주의: ${w}`);
console.log(`확인 그림: ${out}`);

if (flags.includes('--write')) {
  if (warn.length) { console.error('주의가 있어 theme.json에 적지 않았습니다(확인 후 직접 적거나 다시 만들기).'); process.exit(2); }
  const tp = join(THEMES_DIR, themeId, 'theme.json');
  const t = JSON.parse(readFileSync(tp, 'utf8')) as ThemeSource;
  const p = t.pictures.find(q => q.id === id);
  if (!p) { console.error(`theme.json에 그림 없음: ${id}`); process.exit(1); }
  p.spotDiff = { file: `${id}.diff.jpg`, spots };
  writeFileSync(tp, JSON.stringify(t, null, 2) + '\n');
  console.log(`theme.json에 적음: ${themeId}/${id} 다른 곳 ${spots.length}군데 → npm run images`);
}
