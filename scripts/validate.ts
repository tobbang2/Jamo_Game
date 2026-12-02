// 콘텐츠 검사(CI에서 맨 먼저): 그림 id 영구성, 원본·변환 결과·content.json이 서로 맞는지.
// 실패하면 배포하지 않는다. 변환은 하지 않는다(00-plan 6.2: 넣을 때 한 번만).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ART_DIR, IDS_FILE, LOCK_FILE, MANIFEST_FILE, PARAMS_KEY, THEMES_DIR, buildManifest, readJson, readThemes, sha, srcPath, type Lock } from './content-lib.ts';
import { GRIDS } from '../src/engines/jigsaw/grid.ts';

const errors: string[] = [], warns: string[] = [];
const err = (m: string) => errors.push(m), warn = (m: string) => warns.push(m);

const themes = readThemes();
const lock = readJson<Lock>(LOCK_FILE, {});
const lockedIds = readJson<string[]>(IDS_FILE, []);
const seen = new Map<string, string>();

for (const t of themes) {
  if (t.group !== 'art' && t.group !== 'creative') err(`테마 갈래(group)는 art 또는 creative: ${t.id}`);
  if (!existsSync(join(THEMES_DIR, t.id, 'theme.json'))) err(`테마 폴더 이름과 id가 다름: ${t.id}`);
  if (!t.name?.trim() || !t.say?.trim()) err(`테마 이름·말 없음: ${t.id}`);
  for (const p of t.pictures) {
    const where = `${t.id}/${p.id}`;
    if (!/^[a-z0-9-]+$/.test(p.id)) err(`그림 id 형식(영문 소문자·숫자·-): ${where}`);
    if (seen.has(p.id)) err(`그림 id 중복: ${p.id} (${seen.get(p.id)}, ${t.id})`);
    seen.set(p.id, t.id);
    if (!p.name?.trim() || !p.say?.trim()) err(`그림 이름·말 없음: ${where}`);
    if (!p.credit?.trim()) err(`출처(credit) 없음: ${where}`);
    if (!GRIDS.some(g => g.pieces === p.jigsaw?.maxPieces)) err(`maxPieces는 격자 조각 수 중 하나여야 함: ${where} (${p.jigsaw?.maxPieces})`);
    // 3차 재료: 자리는 0~1 비율, 반지름은 너무 작거나 크지 않게(아이 손가락·한 군데만 가리키게)
    const badSpot = (s: unknown) => !Array.isArray(s) || s.length !== 3 || s.some(v => typeof v !== 'number' || v < 0 || v > 1) || s[2] < 0.01 || s[2] > 0.25;
    for (const [i, tg] of (p.seek ?? []).entries()) {
      if (!tg.say?.trim()) err(`숨은 그림 ${i + 1}번 이름 없음: ${where}`);
      if (!tg.spots?.length || tg.spots.some(badSpot)) err(`숨은 그림 자리 잘못됨: ${where} ${tg.say}`);
    }
    // 명화 이야기: 명화에만, 녹음할 만한 길이(20초 안팎), 숫자는 말로(녹음 엔진이 읽기 나름 — '2년' 같은 오독 방지)
    if (p.story !== undefined) {
      if (t.group !== 'art') err(`이야기는 명화에만: ${where}`);
      if (!p.story.trim() || p.story.length > 180) err(`이야기 길이(1~180자): ${where} (${p.story.length})`);
      if (/[0-9]/.test(p.story)) err(`이야기의 숫자는 말로 쓰기: ${where}`);
    }
    if (p.spotDiff) {
      if (!p.spotDiff.file || !existsSync(srcPath(t.id, p.spotDiff.file))) err(`바꾼 그림 원본 없음: ${where} ${p.spotDiff.file}`);
      if (!p.spotDiff.spots?.length || p.spotDiff.spots.some(badSpot)) err(`틀린 그림 자리 잘못됨: ${where}`);
    }
    const sp = srcPath(t.id, p.file);
    if (!existsSync(sp)) { err(`원본 없음: ${sp}`); continue; }
    const l = lock[p.id];
    if (!l) { err(`변환 안 됨: ${where} → npm run images`); continue; }
    if (l.src !== sha(readFileSync(sp))) err(`원본이 바뀌었는데 변환 안 됨: ${where} → npm run images`);
    if (l.params !== PARAMS_KEY) err(`변환 설정이 바뀌었는데 변환 안 됨: ${where} → npm run images`);
    for (const f of [l.art, l.thumb]) {
      const fp = join(ART_DIR, f);
      if (!existsSync(fp)) { err(`변환 결과 없음: art/${f}`); continue; }
      const h = f.split('.').at(-2)!;
      if (!sha(readFileSync(fp)).startsWith(h)) err(`파일 이름의 해시와 내용이 다름: art/${f}`);
    }
    if (!p.hidden && l.srcW < 1500) warn(`원본 해상도 낮음(가로 ${l.srcW}px, 확대해서 씀): ${where} — iPad에서 선명도 확인`);
  }
}

// 그림 id는 영구 키: 한 번 들어간 id는 지울 수 없다(빼려면 hidden: true)
for (const id of lockedIds) if (!seen.has(id)) err(`사라진 그림 id: ${id} — 기록·스티커가 이 id를 가리킵니다. 지우지 말고 "hidden": true로`);

// public/art에 목록 밖 파일이 없어야 한다
const used = new Set(Object.values(lock).flatMap(l => [l.art, l.thumb]));
if (existsSync(ART_DIR)) for (const f of readdirSync(ART_DIR)) if (!used.has(f)) err(`쓰지 않는 그림 파일: art/${f} → npm run images`);

// content.json이 지금 원본과 맞는가
if (!errors.length) {
  try {
    const want = buildManifest(themes, lock, p => statSync(join(process.cwd(), 'public', p)).size);
    const have = readJson<unknown>(MANIFEST_FILE, null);
    if (JSON.stringify(want) !== JSON.stringify(have)) err('public/content.json이 원본과 다름 → npm run images');
  } catch (e) { err(String((e as Error).message)); }
}

const pics = themes.reduce((a, t) => a + t.pictures.filter(p => !p.hidden).length, 0);
for (const w of warns) console.log(`주의: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`오류: ${e}`);
  console.error(`\n검사 실패(${errors.length}건)`);
  process.exit(1);
}
console.log(`검사 통과: 테마 ${themes.length}개, 그림 ${pics}장`);
