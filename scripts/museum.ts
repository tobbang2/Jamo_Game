// 명화 후보 모으기(명화 확장 1단계, docs/design/04-masterpieces.md):
// 미술관 공개 데이터에서 공공 영역(CC0) 회화를 주제어로 찾고, 기준(가로·해상도·빼는 소재)으로 거른 뒤
// 작은 그림을 받아 점수(밝기·색 풍부함·조각 단서)를 매기고 주제별 모아 보기 시트를 만든다. 고르는 것은 사람(시트를 직접 본다).
//   npm run museum               → generated/museum/candidates.json + sheet-<주제>.png
//   npm run museum -- --refresh  → 받아 둔 검색·작은 그림을 버리고 다시
// 출처: 메트로폴리탄 미술관(v1.1 검색 + 작품 쪽, --seek 때) · 시카고 미술관(api.artic.edu, IIIF) · 클리블랜드 미술관(openaccess-api.clevelandart.org).
//   메트로폴리탄은 검색 API가 닫혀 있어(2026-12 기준 410) 작품 번호를 알 때만 쓴다.
// 앱 코드가 아니다(개발 도구): 앱은 외부 주소를 부르지 않는다(CSP).
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { readThemes } from './content-lib.ts';

export type Topic = 'animal' | 'plant' | 'water' | 'people' | 'land';
export const TOPIC_NAME: Record<Topic, string> = { animal: '동물', plant: '식물', water: '해수변', people: '인물', land: '풍경' };

/** 주제어(영어 검색어). 한 작품이 여러 주제에 걸리면 먼저 나온 주제 + also에 기록 */
const QUERIES: Record<Topic, string[]> = {
  animal: ['dog', 'cat', 'horse', 'cows cattle', 'sheep', 'birds', 'rabbit', 'deer', 'ducks geese', 'rooster chickens', 'monkey', 'tiger', 'butterfly'],
  plant: ['flowers', 'sunflowers', 'roses', 'garden', 'still life fruit', 'orchard blossoms', 'peonies', 'water lilies', 'vase of flowers', 'poppies'],
  water: ['beach', 'seashore', 'harbor', 'boats', 'sailboats', 'river', 'lake', 'coast', 'waves sea', 'fishing'],
  people: ['children', 'family', 'picnic', 'mother and child', 'girl', 'children playing', 'dance', 'market', 'skating', 'boating party'],
  land: ['village', 'snow winter', 'wheat field', 'mountains', 'autumn', 'spring trees', 'haystacks', 'poplars', 'countryside', 'meadow'],
};

/** 빼는 소재(제목·주제 낱말): 누드·죽음·사냥감·종교 고난·전쟁·폭풍·어둠 등(04-masterpieces.md 기준 2) */
const BAN = /\b(nudes?|naked|bath(ers?|ing)?|dead|death|dying|skulls?|vanitas|hunt(ing|er|ers)?|game piece|dead game|crucif\w*|christ|jesus|martyr\w*|saints?|madonna|virgin|holy|biblical|religio\w*|battle|war|warriors?|soldiers?|execution|blood|wreck|shipwreck|storm|fire|burning|slaughter\w*|butcher\w*|kill\w*|fight\w*|prison|funeral|mourn\w*|grief|sick|plague|devil|hell|demons?|satan|witch\w*|ghosts?|night|nocturne|moonlight|drunk\w*|smok\w*|weapons?|guns?|swords?)\b/i;

/** 숨은 그림 찾기용(2026-12-13): 찾을 것이 많은 북적이는 장면을 주제어로. `npm run museum -- --seek` → generated/museum-seek */
const SEEK_QUERIES: Record<Topic, string[]> = {
  animal: ['farm animals', 'barnyard', 'peaceable kingdom', 'cattle pasture', 'poultry yard', 'zoo animals', 'sheep flock'],
  plant: ['garden party', 'flower market', 'orchard harvest', 'picking flowers', 'vegetable market', 'garden figures'],
  water: ['harbor scene', 'regatta', 'fishing village', 'beach figures', 'ferry', 'boats harbor'],
  people: ['skaters', 'children games', 'village fair', 'kermis', 'festival', 'market square', 'street scene', 'circus'],
  land: ['winter village', 'harvest', 'village street', 'town view', 'farm yard', 'country fair'],
};
const seekMode = process.argv.includes('--seek');
if (seekMode) Object.assign(QUERIES, SEEK_QUERIES);
const OUT = seekMode ? 'generated/museum-seek' : 'generated/museum';
const THUMB_W = 843;   // 시카고 IIIF가 허용하는 너비(480은 403)
const UA = { 'AIC-User-Agent': 'jamo-play (child puzzle app, dev tool)', 'User-Agent': 'jamo-play-dev' };
const refresh = process.argv.includes('--refresh');

export interface Cand {
  key: string;            // aic-123 / cma-456
  src: 'aic' | 'cma' | 'met';
  id: string;
  title: string; artist: string; date: string; origin: string;
  w: number; h: number;   // 원본 크기
  topic: Topic; also: Topic[];
  page: string;           // 미술관 작품 쪽
  image: string;          // 큰 그림 주소(받을 때)
  thumb: string;
  credit: string;         // theme.json credit 초안
  words: string;          // 제목 + 미술관 주제 낱말(검색어가 정말 그림의 주제인지 확인용)
  score?: { lum: number; color: number; clue: number; total: number };
}

/** 검색어 낱말 하나라도(복수형 포함) 제목·주제에 있으면 그림의 주제로 본다 */
function about(q: string, text: string): boolean {
  const t = text.toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(w => w.length > 2 && !['and', 'the', 'life'].includes(w))
    .some(w => new RegExp(`\\b${w.replace(/s$/, '')}(s|es)?\\b`).test(t));
}
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
async function getJson(url: string, init?: RequestInit): Promise<unknown> {
  for (let a = 0; ; a++) {
    const r = await fetch(url, { ...init, headers: { ...UA, ...(init?.headers ?? {}) } }).catch(() => null);
    if (r?.ok) return r.json();
    if (a >= 3) throw new Error(`${r?.status ?? 'net'} ${url}`);
    await sleep(1500 * (a + 1));
  }
}

/** 이미 들어 있는 명화(credit의 작품 쪽 주소)는 후보에서 뺀다 */
function existing(): Set<string> {
  const s = new Set<string>();
  for (const t of readThemes()) for (const p of t.pictures) {
    const c = (p as { credit?: string }).credit ?? '';
    const a = c.match(/artic\.edu\/artworks\/(\d+)/); if (a) s.add(`aic-${a[1]}`);
    const m = c.match(/clevelandart\.org\/art\/([\w.]+)/); if (m) s.add(`cma-acc-${m[1]}`);
    const e = c.match(/metmuseum\.org\/art\/collection\/search\/(\d+)/); if (e) s.add(`met-${e[1]}`);
  }
  return s;
}

async function searchAic(q: string, topic: Topic): Promise<Cand[]> {
  const body = {
    q, limit: 60,
    query: { bool: { must: [{ term: { is_public_domain: true } }, { term: { artwork_type_id: 1 } }] } },
    fields: ['id', 'title', 'artist_title', 'date_display', 'place_of_origin', 'image_id', 'thumbnail', 'subject_titles', 'term_titles'],
  };
  const j = await getJson('https://api.artic.edu/api/v1/artworks/search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }) as { data: Record<string, unknown>[] };
  return j.data.flatMap(d => {
    const th = d.thumbnail as { width?: number; height?: number } | null;
    if (!d.image_id || !th?.width || !th.height) return [];
    const words = [d.title, ...((d.subject_titles as string[]) ?? []), ...((d.term_titles as string[]) ?? [])].join(' | ');
    if (BAN.test(words)) return [];
    if (!about(q, [d.title, ...((d.subject_titles as string[]) ?? [])].join(' | '))) return [];
    const id = String(d.id), img = String(d.image_id);
    const title = String(d.title ?? ''), artist = String(d.artist_title ?? '작가 미상'), date = String(d.date_display ?? '');
    return [{
      key: `aic-${id}`, src: 'aic', id, title, artist, date, origin: String(d.place_of_origin ?? ''),
      w: th.width, h: th.height, topic, also: [],
      page: `https://www.artic.edu/artworks/${id}`,
      image: `https://www.artic.edu/iiif/2/${img}/full/3000,/0/default.jpg`,
      thumb: `https://www.artic.edu/iiif/2/${img}/full/${THUMB_W},/0/default.jpg`,
      credit: `${artist}, 「${title}」(${date}), 시카고 미술관 소장 · 공공 영역(CC0) · https://www.artic.edu/artworks/${id}`, words,
    } satisfies Cand];
  });
}

async function searchCma(q: string, topic: Topic): Promise<Cand[]> {
  const u = `https://openaccess-api.clevelandart.org/api/artworks/?q=${encodeURIComponent(q)}&cc0=1&type=Painting&has_image=1&limit=50`;
  const j = await getJson(u) as { data: Record<string, unknown>[] };
  return j.data.flatMap(d => {
    const im = d.images as { web?: { url: string }; print?: { url: string; width: string; height: string } } | null;
    if (!im?.print?.url || !im.web?.url || d.share_license_status !== 'CC0') return [];
    const words = [d.title, d.description, ...((d.alternate_titles as string[]) ?? [])].join(' | ');
    if (BAN.test(String(words))) return [];
    // 클리블랜드 검색은 긴 설명 어디에든 걸리면 나온다 → 제목이나 설명 첫 문장에 있어야
    if (!about(q, [d.title, String(d.description ?? '').split('.')[0], ...((d.alternate_titles as string[]) ?? [])].join(' | '))) return [];
    const acc = String(d.accession_number), title = String(d.title ?? '');
    const creators = (d.creators as { description?: string }[] | null) ?? [];
    const artist = creators[0]?.description?.replace(/\s*\(.*$/, '') || '작가 미상';
    const date = String(d.creation_date ?? '');
    return [{
      key: `cma-acc-${acc}`, src: 'cma', id: acc, title, artist, date, origin: ((d.culture as string[]) ?? []).join(', '),
      w: Number(im.print.width), h: Number(im.print.height), topic, also: [],
      page: `https://clevelandart.org/art/${acc}`,
      image: im.print.url, thumb: im.web.url,
      credit: `${creators[0]?.description ?? '작가 미상'}, 「${title}」(${date}), 클리블랜드 미술관 소장(${acc}) · CC0 · https://clevelandart.org/art/${acc}`, words: String(words).slice(0, 400),
    } satisfies Cand];
  });
}

/** 메트로폴리탄: v1.1 검색(쪽 나눔) → 작품 쪽에서 공공 영역·그림 확인. 그림 크기(px)는 모르니 cm 비율만 쓰고 해상도는 통과로 본다(원본은 대체로 매우 큼) */
async function searchMet(q: string, topic: Topic): Promise<Cand[]> {
  const j = await getJson(`https://collectionapi.metmuseum.org/public/collection/v1.1/search?q=${encodeURIComponent(q)}&isPublicDomain=true&hasImages=true&medium=Paintings&limit=40&offset=0`) as { objectIDs?: number[] };
  const out: Cand[] = [];
  for (const oid of (j.objectIDs ?? []).slice(0, 40)) {
    let d: Record<string, unknown>;
    try { d = await getJson(`https://collectionapi.metmuseum.org/public/collection/v1/objects/${oid}`) as Record<string, unknown>; } catch { continue; }
    await sleep(120);
    if (!d.isPublicDomain || !d.primaryImage || !d.primaryImageSmall || d.classification && !/paint/i.test(String(d.classification))) continue;
    const tags = ((d.tags as { term: string }[] | null) ?? []).map(t => t.term);
    const title = String(d.title ?? ''), words = [title, ...tags].join(' | ');
    if (BAN.test(words)) continue;
    if (!about(q, words)) continue;
    const dm = String(d.dimensions ?? '').match(/\(([\d.]+) x ([\d.]+) cm\)/);
    const hcm = dm ? Number(dm[1]) : 0, wcm = dm ? Number(dm[2]) : 0;
    if (!hcm || !wcm) continue;
    const artist = String(d.artistDisplayName || '작가 미상'), date = String(d.objectDate ?? '');
    out.push({
      key: `met-${oid}`, src: 'met', id: String(oid), title, artist, date, origin: String(d.culture ?? ''),
      w: Math.round(wcm * 100), h: Math.round(hcm * 100), topic, also: [],
      page: `https://www.metmuseum.org/art/collection/search/${oid}`,
      image: String(d.primaryImage), thumb: String(d.primaryImageSmall),
      credit: `${artist}, 「${title}」(${date}), 메트로폴리탄 미술관 소장 · 공공 영역(CC0) · https://www.metmuseum.org/art/collection/search/${oid}`, words,
    } satisfies Cand);
  }
  return out;
}

/** 점수: 밝기(평균 밝기), 색 풍부함(Hasler–Süsstrunk), 조각 단서(4:3 가운데를 5×4로 나눠 밋밋하지 않은 칸 비율) */
async function score(buf: Buffer): Promise<NonNullable<Cand['score']>> {
  const img = sharp(buf).removeAlpha();
  const m = await img.metadata();
  const W = m.width!, H = m.height!;
  // 4:3 가운데
  let cw = W, ch = Math.round(W * 3 / 4);
  if (ch > H) { ch = H; cw = Math.round(H * 4 / 3); }
  const { data, info } = await sharp(buf).removeAlpha().extract({ left: Math.floor((W - cw) / 2), top: Math.floor((H - ch) / 2), width: cw, height: ch })
    .resize(320, 240, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height;
  let lum = 0, rg = 0, yb = 0, rg2 = 0, yb2 = 0;
  const L = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b; L[i] = l; lum += l;
    const a = r - g, c = 0.5 * (r + g) - b; rg += a; yb += c; rg2 += a * a; yb2 += c * c;
  }
  lum /= n; rg /= n; yb /= n;
  const color = Math.sqrt(rg2 / n - rg * rg + yb2 / n - yb * yb) + 0.3 * Math.sqrt(rg * rg + yb * yb);
  // 칸마다 밝기 변화(가장자리 세기 평균): 작으면 밋밋한 칸
  const GX = 5, GY = 4, cwid = info.width / GX, chei = info.height / GY;
  let busy = 0;
  for (let gy = 0; gy < GY; gy++) for (let gx = 0; gx < GX; gx++) {
    let e = 0, k = 0;
    for (let y = Math.floor(gy * chei) + 1; y < Math.floor((gy + 1) * chei) - 1; y++) for (let x = Math.floor(gx * cwid) + 1; x < Math.floor((gx + 1) * cwid) - 1; x++) {
      const i = y * info.width + x; e += Math.abs(L[i + 1] - L[i - 1]) + Math.abs(L[i + info.width] - L[i - info.width]); k++;
    }
    if (e / k > 14) busy++;
  }
  const clue = busy / (GX * GY);
  // 합계(0~100): 밝기 110~200을 좋게, 색 풍부함, 단서
  const lumS = Math.max(0, Math.min(1, (lum - 80) / 80)), colS = Math.max(0, Math.min(1, color / 70));
  const total = Math.round(100 * (0.3 * lumS + 0.35 * colS + 0.35 * clue));
  return { lum: Math.round(lum), color: Math.round(color), clue: +clue.toFixed(2), total };
}

async function pool<T>(items: T[], k: number, fn: (t: T, i: number) => Promise<void>) {
  let i = 0;
  await Promise.all([...Array(k)].map(async () => { while (i < items.length) { const n = i++; await fn(items[n], n); } }));
}

async function main() {
  if (refresh && existsSync(OUT)) rmSync(OUT, { recursive: true });
  mkdirSync(join(OUT, 'thumbs'), { recursive: true });
  const cacheFile = join(OUT, 'search.json');
  let found: Cand[];
  const metFile = join(OUT, 'search-met.json');
  if (seekMode && existsSync(cacheFile) && !existsSync(metFile)) {   // 시카고·클리블랜드 검색은 받아 뒀고 메트로폴리탄만 더한다
    const extra: Cand[] = [];
    for (const topic of Object.keys(QUERIES) as Topic[]) for (const q of QUERIES[topic]) {
      try { const r = await searchMet(q, topic); extra.push(...r); console.log(`${TOPIC_NAME[topic]} met "${q}": ${r.length}`); } catch (e) { console.log(`${TOPIC_NAME[topic]} met "${q}": 실패 ${(e as Error).message}`); }
    }
    writeFileSync(metFile, JSON.stringify(extra));
  }
  if (existsSync(cacheFile)) { found = JSON.parse(readFileSync(cacheFile, 'utf8')); if (existsSync(metFile)) found.push(...JSON.parse(readFileSync(metFile, 'utf8'))); }
  else {
    found = [];
    for (const topic of Object.keys(QUERIES) as Topic[]) for (const q of QUERIES[topic]) {
      for (const [name, fn] of (seekMode ? [['aic', searchAic], ['cma', searchCma], ['met', searchMet]] : [['aic', searchAic], ['cma', searchCma]]) as unknown as [string, (q: string, t: Topic) => Promise<Cand[]>][]) {
        try { const r = await fn(q, topic); found.push(...r); console.log(`${TOPIC_NAME[topic]} ${name} "${q}": ${r.length}`); }
        catch (e) { console.log(`${TOPIC_NAME[topic]} ${name} "${q}": 실패 ${(e as Error).message}`); }
        await sleep(400);
      }
    }
    writeFileSync(cacheFile, JSON.stringify(found));
  }
  // 합치기(같은 작품은 하나, 처음 주제 + also)
  const have = existing();
  const by = new Map<string, Cand>();
  for (const c of found) {
    if (have.has(c.key)) continue;
    const o = by.get(c.key);
    if (o) { if (o.topic !== c.topic && !o.also.includes(c.topic)) o.also.push(c.topic); continue; }
    by.set(c.key, { ...c, also: [] });
  }
  // 기준 1: 가로(4:3으로 잘라 25% 넘게 잃지 않게 1.15~1.8), 해상도(짧은 변 1200px 이상)
  const cands = [...by.values()].filter(c => { const r = c.w / c.h; return r >= 1.15 && r <= 1.8 && Math.min(c.w, c.h) >= 1200; });
  console.log(`찾은 작품 ${by.size} → 가로·해상도 통과 ${cands.length}`);

  // 작은 그림 받기: 시카고 IIIF는 빠르게 많이 부르면 403을 준다 → 둘씩, 실패하면 쉬었다가 다시
  await pool(cands, 2, async c => {
    const f = join(OUT, 'thumbs', `${c.key}.jpg`);
    try {
      if (!existsSync(f)) {
        for (let a = 0; ; a++) {
          const r = await fetch(c.thumb, { headers: UA }).catch(() => null);
          if (r?.ok) { writeFileSync(f, Buffer.from(await r.arrayBuffer())); break; }
          if (a >= 4) throw new Error(String(r?.status ?? 'net'));
          await sleep(3000 * (a + 1));
        }
        await sleep(250);
      }
      c.score = await score(readFileSync(f));
    } catch (e) { console.log(`작은 그림 실패 ${c.key}: ${(e as Error).message}`); }
  });
  const ok = cands.filter(c => c.score).sort((a, b) => b.score!.total - a.score!.total);
  writeFileSync(join(OUT, 'candidates.json'), JSON.stringify(ok, null, 1));

  // 주제별 모아 보기 시트: 점수 순 상위 48장, 번호(n)·출처·점수
  const CW = 300, CH = 225, CAP = 34, COLS = 8;
  for (const topic of Object.keys(QUERIES) as Topic[]) {
    const list = ok.filter(c => c.topic === topic).slice(0, 48);
    const rows = Math.ceil(list.length / COLS);
    const comps: sharp.OverlayOptions[] = [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i], x = (i % COLS) * CW, y = Math.floor(i / COLS) * (CH + CAP);
      const tile = await sharp(join(OUT, 'thumbs', `${c.key}.jpg`)).resize(CW - 6, CH - 6, { fit: 'contain', background: '#ffffff' }).toBuffer();
      comps.push({ input: tile, left: x + 3, top: y + 3 });
      const esc = (s: string) => s.replace(/[<>&"]/g, ' ').slice(0, 34);
      const svg = `<svg width="${CW}" height="${CAP}"><text x="4" y="14" font-size="13" font-family="sans-serif" font-weight="bold">${i + 1}. ${esc(c.artist)}</text><text x="4" y="29" font-size="11" font-family="sans-serif">${c.key} · ${c.score!.total} (L${c.score!.lum} C${c.score!.color} K${c.score!.clue})</text></svg>`;
      comps.push({ input: Buffer.from(svg), left: x, top: y + CH });
    }
    const file = join(OUT, `sheet-${topic}.png`);
    await sharp({ create: { width: CW * COLS, height: Math.max(1, rows) * (CH + CAP), channels: 3, background: '#ffffff' } }).composite(comps).png().toFile(file);
    writeFileSync(join(OUT, `sheet-${topic}.json`), JSON.stringify(list.map((c, i) => ({ n: i + 1, key: c.key, title: c.title, artist: c.artist, date: c.date, score: c.score })), null, 1));
    console.log(`${file}: ${list.length}장 (${TOPIC_NAME[topic]} 후보 전체 ${ok.filter(c => c.topic === topic).length})`);
  }
}

await main();
