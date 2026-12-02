// 녹음 원본(audio/*.mp3 + manifest.json)을 앱용 묶음 파일로 합친다. 원본: 한글게임 scripts/pack-audio.ts(64e0d9f).
//   public/audio/pack-<이름>.mp3 : mp3를 이어 붙인 것(guide = 앱 대사, names = 테마·그림 이름, chars = 멍이·냥이 혼잣말, story = 명화 해설)
//   public/audio/pack.json        : { version, files, sizes, clips: { 문장: [파일 번호, 시작 위치, 길이] } }
// version은 묶음 내용의 해시: 녹음이 바뀌면 앱이 녹음을 새로 받는다. 묶음은 서비스 워커가 아니라 앱이 받는다(vite-pwa.ts).
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { allLineItems, norm } from '../src/audio/lines.ts';
import type { ContentManifest } from '../src/content/types.ts';

const SRC = 'audio', OUT = 'public/audio';
mkdirSync(OUT, { recursive: true });
if (!existsSync(join(SRC, 'manifest.json'))) {
  writeFileSync(join(OUT, 'pack.json'), JSON.stringify({ version: 'none', files: [], sizes: [], clips: {} }));
  console.log('녹음 원본이 없어 빈 묶음을 만들었습니다(앱은 iPad 음성을 씁니다).');
  process.exit(0);
}
const content = JSON.parse(readFileSync('public/content.json', 'utf8')) as ContentManifest;
const manifest: Record<string, string> = JSON.parse(readFileSync(join(SRC, 'manifest.json'), 'utf8'));
const FILES = ['guide', 'names', 'chars', 'story'];
const kindOf = new Map(allLineItems(content).map(l => [norm(l.text), l.kind]));
let dropped = 0;
const clips: Record<string, [number, number, number]> = {};
const parts: Buffer[][] = FILES.map(() => []);
const offs = FILES.map(() => 0);
const seen = new Map<string, [number, number, number]>();
for (const [text, file] of Object.entries(manifest)) {
  // 지금 앱이 쓰지 않는 문장(지운 대사·숨긴 뒤 빠진 이름 등)은 넣지 않는다
  const kind = kindOf.get(norm(text));
  if (!kind) { dropped++; continue; }
  const f = kind === '이름' ? 1 : kind === '멍이' || kind === '냥이' ? 2 : kind === '해설' ? 3 : 0;
  const key = `${f}:${file}`;
  if (!seen.has(key)) {
    const b = readFileSync(join(SRC, file));
    seen.set(key, [f, offs[f], b.length]);
    parts[f].push(b); offs[f] += b.length;
  }
  clips[text] = seen.get(key)!;
}
const names = FILES.map(n => `pack-${n}.mp3`);
const bufs = parts.map(p => Buffer.concat(p));
FILES.forEach((_, i) => writeFileSync(join(OUT, names[i]), bufs[i]));
const version = createHash('sha1').update(Buffer.concat(bufs)).digest('hex').slice(0, 10);
writeFileSync(join(OUT, 'pack.json'), JSON.stringify({ version, files: names, sizes: bufs.map(b => b.length), clips }));
if (existsSync(join(SRC, 'voice.json'))) copyFileSync(join(SRC, 'voice.json'), join(OUT, 'voice.json'));
console.log(`음성 묶음: ${Object.keys(clips).length}문장(쓰지 않는 녹음 ${dropped}개 제외) → ` + names.map((n, i) => `${n} ${(offs[i] / 1024 / 1024).toFixed(2)}MB`).join(', '));
