// 그림 처리(00-plan 6.2). 넣을 때 한 번 돌리고 결과를 커밋한다.
//   npm run images                              모든 그림 변환(원본·설정이 같으면 건너뜀) → public/art, content.json
//   npm run images -- import <파일> <테마>/<id>  새 원본을 4:3으로 가운데 잘라 JPEG q95로 보관(그다음 위 명령)
// 함께 만드는 것(generated/, 커밋 안 함): 접촉 시트(로고 흔적·내용 확인), 조각 단서 지도(밋밋한 칸 표시).
import sharp from 'sharp';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ART, ART_DIR, IDS_FILE, LOCK_FILE, MANIFEST_FILE, PARAMS_KEY, THEMES_DIR, THUMB, buildManifest, readJson, readThemes, sha, srcPath, type Lock } from './content-lib.ts';
import { GRIDS } from '../src/engines/jigsaw/grid.ts';

const GEN = join(process.cwd(), 'generated');
mkdirSync(ART_DIR, { recursive: true });
mkdirSync(GEN, { recursive: true });

/** 조각 단서: 칸 안의 밝기·색 변화가 이보다 작으면 "밋밋한 칸"(하늘·벽처럼 위치 단서가 없음) */
const FLAT_SCORE = 11;
/** 밋밋한 칸이 이 비율 이하인 가장 큰 조각 수를 추천 */
const FLAT_OK = 0.15;
/** 닮은 칸: 이웃이 아닌 다른 칸과 3×3 색 배치 차이가 이보다 작으면 "헷갈리는 칸"(꽃밭처럼 비슷한 무늬 반복) */
const ALIKE_DIST = 16;
/** 헷갈리는 칸이 이 비율 이하인 가장 큰 조각 수를 추천(43개월 기준, 1차 iPad 확인 후 조정) */
const ALIKE_OK = 0.2;

async function importSource(file: string, target: string) {
  const [themeId, id] = target.split('/');
  // <id>.diff = 틀린 그림 찾기의 바꾼 그림(src/<id>.diff.jpg)
  if (!themeId || !id || !/^[a-z0-9-]+(\.diff)?$/.test(id)) throw new Error('사용법: npm run images -- import <파일> <테마>/<id(영문 소문자·숫자·-)>[.diff]');
  if (!existsSync(join(THEMES_DIR, themeId, 'theme.json'))) throw new Error(`테마 없음: ${themeId}`);
  const img = sharp(file);
  const m = await img.metadata();
  const W = m.width!, H = m.height!;
  // 4:3으로 가운데 자르기(원본 해상도 그대로)
  const w = Math.min(W, Math.round((H * 4) / 3)), h = Math.min(H, Math.round((W * 3) / 4));
  const left = Math.floor((W - w) / 2), top = Math.floor((H - h) / 2);
  mkdirSync(join(THEMES_DIR, themeId, 'src'), { recursive: true });
  const out = srcPath(themeId, `${id}.jpg`);
  await img.extract({ left, top, width: w, height: h }).flatten({ background: '#ffffff' }).jpeg({ quality: 95, mozjpeg: true }).toFile(out);
  console.log(`보관: ${out} (${W}×${H} → ${w}×${h})${w < 1500 ? ' · 주의: 가로 1500px 미만(확대해서 씀)' : ''}`);
  console.log(`theme.json에 그림 항목을 넣은 뒤 npm run images 를 실행하세요.`);
}

/** 조각 단서 지도: 격자별 밋밋한 칸 비율 */
async function clueMap(art: Buffer): Promise<{ flat: Record<string, number>; alike: Record<string, number>; cells: Record<string, boolean[]> }> {
  const W = 512, H = 384;
  const { data } = await sharp(art).resize(W, H).blur(1.2).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const flat: Record<string, number> = {}, alike: Record<string, number> = {}, cells: Record<string, boolean[]> = {};
  for (const g of GRIDS) {
    const cw = W / g.cols, ch = H / g.rows, list: boolean[] = [], feats: number[][] = [];
    for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
      let n = 0, sl = 0, sl2 = 0, sa = 0, sa2 = 0, sb = 0, sb2 = 0;
      for (let y = Math.floor(r * ch); y < Math.floor((r + 1) * ch); y++) for (let x = Math.floor(c * cw); x < Math.floor((c + 1) * cw); x++) {
        const i = (y * W + x) * 3, R = data[i], G = data[i + 1], B = data[i + 2];
        const l = 0.299 * R + 0.587 * G + 0.114 * B, a = R - G, b = (R + G) / 2 - B;
        n++; sl += l; sl2 += l * l; sa += a; sa2 += a * a; sb += b; sb2 += b * b;
      }
      const sd = (s: number, s2: number) => Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2));
      list.push(sd(sl, sl2) + 0.5 * (sd(sa, sa2) + sd(sb, sb2)) / 2 < FLAT_SCORE);
      // 3×3 작은 칸 평균색: 칸의 "생김새" 요약
      const f: number[] = [];
      for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
        let m = 0, R = 0, G = 0, B = 0;
        for (let y = Math.floor(r * ch + (sy * ch) / 3); y < Math.floor(r * ch + ((sy + 1) * ch) / 3); y++) for (let x = Math.floor(c * cw + (sx * cw) / 3); x < Math.floor(c * cw + ((sx + 1) * cw) / 3); x++) {
          const i = (y * W + x) * 3; R += data[i]; G += data[i + 1]; B += data[i + 2]; m++;
        }
        f.push(R / m, G / m, B / m);
      }
      feats.push(f);
    }
    cells[g.pieces] = list;
    flat[g.pieces] = +(list.filter(Boolean).length / list.length).toFixed(3);
    let n = 0;
    feats.forEach((f, i) => {
      const ci = i % g.cols, ri = Math.floor(i / g.cols);
      const near = feats.some((o, j) => {
        if (j === i) return false;
        const cj = j % g.cols, rj = Math.floor(j / g.cols);
        if (Math.abs(ci - cj) <= 1 && Math.abs(ri - rj) <= 1) return false;   // 바로 옆 칸은 비슷해도 위치 단서가 된다
        return Math.sqrt(f.reduce((a, v, k) => a + (v - o[k]) ** 2, 0) / f.length) < ALIKE_DIST;
      });
      if (near) n++;
    });
    alike[g.pieces] = +(n / feats.length).toFixed(3);
  }
  return { flat, alike, cells };
}

async function overlay(art: Buffer, cells: Record<string, boolean[]>, pieces: number) {
  const g = GRIDS.find(x => x.pieces === pieces)!;
  const W = 640, H = 480, cw = W / g.cols, ch = H / g.rows;
  const rects = cells[pieces].map((f, i) => (f ? `<rect x="${(i % g.cols) * cw}" y="${Math.floor(i / g.cols) * ch}" width="${cw}" height="${ch}" fill="#ff2050" fill-opacity="0.45"/>` : '')).join('');
  const lines = [...Array(g.cols + 1)].map((_, c) => `<line x1="${c * cw}" y1="0" x2="${c * cw}" y2="${H}"/>`).join('') + [...Array(g.rows + 1)].map((_, r) => `<line x1="0" y1="${r * ch}" x2="${W}" y2="${r * ch}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${rects}<g stroke="#fff" stroke-width="2">${lines}</g><text x="10" y="28" font-size="22" fill="#fff" stroke="#000" stroke-width="1">${pieces}</text></svg>`;
  return sharp(art).resize(W, H).composite([{ input: Buffer.from(svg) }]).png().toBuffer();
}

async function processAll() {
  const themes = readThemes();
  const lock = readJson<Lock>(LOCK_FILE, {});
  const ids = new Set(readJson<string[]>(IDS_FILE, []));
  const keep = new Set<string>();
  const sheet: { id: string; buf: Buffer; overlays: Buffer[] }[] = [];
  const report: string[] = [];

  for (const t of themes) for (const p of t.pictures) {
    const sp = srcPath(t.id, p.file);
    if (!existsSync(sp)) throw new Error(`원본 없음: ${sp}`);
    const src = readFileSync(sp);
    const srcHash = sha(src);
    let l = lock[p.id];
    if (!l || l.src !== srcHash || l.params !== PARAMS_KEY || !existsSync(join(ART_DIR, l.art)) || !existsSync(join(ART_DIR, l.thumb))) {
      const m = await sharp(src).metadata();
      const up = m.width! < ART.w;
      let pipe = sharp(src).resize(ART.w, ART.h, { fit: 'cover', kernel: ART.kernel });
      if (up) pipe = pipe.sharpen({ sigma: ART.sharpenWhenUpscaled });
      const art = await pipe.webp({ quality: ART.quality, effort: 6 }).toBuffer();
      const thumb = await sharp(src).resize(THUMB.w, THUMB.h, { fit: 'cover' }).webp({ quality: THUMB.quality, effort: 6 }).toBuffer();
      const artName = `${p.id}.${sha(art).slice(0, 8)}.webp`, thumbName = `${p.id}.t.${sha(thumb).slice(0, 8)}.webp`;
      writeFileSync(join(ART_DIR, artName), art);
      writeFileSync(join(ART_DIR, thumbName), thumb);
      l = { src: srcHash, params: PARAMS_KEY, art: artName, thumb: thumbName, srcW: m.width!, srcH: m.height! };
      console.log(`변환: ${p.id} (${m.width}×${m.height}${up ? ', 확대' : ''}) → ${artName} ${(art.length / 1024).toFixed(0)}KB`);
    }
    // 틀린 그림 찾기: 바꾼 그림도 판 그림과 똑같이 자르고 줄여야 자리가 맞는다(같은 4:3 원본 → 같은 cover 변환)
    if (p.spotDiff) {
      const dp = srcPath(t.id, p.spotDiff.file);
      if (!existsSync(dp)) throw new Error(`바꾼 그림 원본 없음: ${dp}`);
      const dsrc = readFileSync(dp), dHash = sha(dsrc);
      if (!l.diff || l.diff.src !== dHash || l.params !== PARAMS_KEY || !existsSync(join(ART_DIR, l.diff.art))) {
        let pipe = sharp(dsrc).resize(ART.w, ART.h, { fit: 'cover', kernel: ART.kernel });
        if ((await sharp(dsrc).metadata()).width! < ART.w) pipe = pipe.sharpen({ sigma: ART.sharpenWhenUpscaled });
        const art = await pipe.webp({ quality: ART.quality, effort: 6 }).toBuffer();
        const name = `${p.id}.d.${sha(art).slice(0, 8)}.webp`;
        writeFileSync(join(ART_DIR, name), art);
        l = { ...l, diff: { src: dHash, art: name } };
        console.log(`변환: ${p.id} 바꾼 그림 → ${name} ${(art.length / 1024).toFixed(0)}KB`);
      }
      keep.add(l.diff!.art);
    } else if (l.diff) {
      l = { ...l, diff: undefined };
    }
    const artBuf = readFileSync(join(ART_DIR, l.art));
    const { flat, alike, cells } = await clueMap(artBuf);
    l = { ...l, clue: flat, alike };
    lock[p.id] = l;
    keep.add(l.art); keep.add(l.thumb);
    ids.add(p.id);
    const rec = [...GRIDS].reverse().find(g => flat[g.pieces] <= FLAT_OK && alike[g.pieces] <= ALIKE_OK)?.pieces ?? 6;
    report.push(`${p.id.padEnd(20)} 원본 ${l.srcW}×${l.srcH}  maxPieces ${String(p.jigsaw.maxPieces).padStart(3)} (추천 ${rec})`
      + `\n${''.padEnd(20)} 밋밋한 칸 ${GRIDS.map(g => `${g.pieces}:${Math.round(flat[g.pieces] * 100)}%`).join(' ')}`
      + `\n${''.padEnd(20)} 헷갈리는 칸 ${GRIDS.map(g => `${g.pieces}:${Math.round(alike[g.pieces] * 100)}%`).join(' ')}`);
    sheet.push({ id: p.id, buf: artBuf, overlays: await Promise.all([24, 48].map(n => overlay(artBuf, cells, n))) });
  }

  // 지금 목록에 없는 옛 변환 결과 정리(커밋에서 빠짐)
  for (const f of readdirSync(ART_DIR)) if (!keep.has(f)) { unlinkSync(join(ART_DIR, f)); console.log(`지움: art/${f}`); }
  for (const id of Object.keys(lock)) if (!themes.some(t => t.pictures.some(p => p.id === id))) delete lock[id];

  writeFileSync(LOCK_FILE, JSON.stringify(lock, null, 2) + '\n');
  writeFileSync(IDS_FILE, JSON.stringify([...ids].sort(), null, 2) + '\n');
  const manifest = buildManifest(themes, lock, p => statSync(join(process.cwd(), 'public', p)).size);
  writeFileSync(MANIFEST_FILE, JSON.stringify(manifest, null, 2) + '\n');

  // 접촉 시트: 그림 + 24·48조각 단서 지도(빨강 = 밋밋한 칸)
  if (sheet.length) {
    const rowH = 480, W = 640 * 3;
    const comps = await Promise.all(sheet.flatMap(async (s, i) => [
      { input: await sharp(s.buf).resize(640, 480).png().toBuffer(), left: 0, top: i * rowH },
      { input: s.overlays[0], left: 640, top: i * rowH },
      { input: s.overlays[1], left: 1280, top: i * rowH },
    ]));
    await sharp({ create: { width: W, height: rowH * sheet.length, channels: 3, background: '#ffffff' } }).composite(comps.flat()).png().toFile(join(GEN, 'contact.png'));
  }
  console.log('\n' + report.join('\n'));
  const total = manifest.files.reduce((a, f) => a + f.bytes, 0);
  console.log(`\ncontent.json ${manifest.version} · 그림 ${manifest.themes.reduce((a, t) => a + t.pictures.length, 0)}장 · 파일 ${manifest.files.length}개 ${(total / 1024 / 1024).toFixed(1)}MB · 접촉 시트 generated/contact.png`);
}

const [cmd, a, b] = process.argv.slice(2);
if (cmd === 'import') await importSource(a, b);
else await processAll();
