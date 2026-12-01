// 녹음 도우미(tools/voice-helper*.html, ElevenLabs) 만들기: 앱의 문장 목록·녹음 연출(태그)·녹음 설정을 템플릿에 넣는다.
// 원본: 한글게임 scripts/build-voice-helper.ts(64e0d9f). 바뀐 점: 문장 목록은 lines.ts 대사 + content.json의 테마·그림 이름.
//   npm run voice-helper              → 전체(tools/voice-helper.html) — 시험 녹음(묶음마다 20개)도 여기서
//   npm run voice-helper -- --missing → 아직 ElevenLabs 녹음이 없는 문장만(tools/voice-helper-missing.html) — 그림을 더한 뒤
//   npm run voice-helper -- --check   → 파일은 만들지 않고 빠진 녹음 수만 알려 준다(import_audio.py가 끝에 부름)
// 받은 압축 파일은 python3 scripts/import_audio.py <zip>(전체 교체) 또는 --add(더하기)로 들여온다.
// API 키는 이 파일에 넣지 않는다: 도우미 화면에 그때그때 붙여 넣고, 저장하지 않는다(CLAUDE.md).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { allLineItems, norm, NAME, type Kind } from '../src/audio/lines.ts';
import { directionOf, ELEVEN } from '../src/audio/direction.ts';
import type { ContentManifest } from '../src/content/types.ts';

const check = process.argv.includes('--check');
const missing = check || process.argv.includes('--missing');
const content = JSON.parse(readFileSync('public/content.json', 'utf8')) as ContentManifest;
const manifest: Record<string, string> = existsSync('audio/manifest.json') ? JSON.parse(readFileSync('audio/manifest.json', 'utf8')) : {};
const voiceMeta = existsSync('audio/voice.json') ? JSON.parse(readFileSync('audio/voice.json', 'utf8')) : {};
// ElevenLabs 녹음이 있는 문장: 전체가 ElevenLabs면 목록 전부, 섞여 있으면 elevenKeys에 적힌 것만
const elevenKeys = new Set<string>(voiceMeta.engine === 'elevenlabs' && !voiceMeta.mixed ? Object.keys(manifest).map(norm) : (voiceMeta.elevenKeys ?? []).map(norm));
const every = allLineItems(content);
const lines = every.filter(l => !missing || !elevenKeys.has(norm(l.text)));

if (check) {
  const byKind: Record<string, number> = {};
  for (const l of lines) byKind[l.kind] = (byKind[l.kind] ?? 0) + 1;
  console.log(`ElevenLabs 녹음이 있는 문장 ${every.length - lines.length} / 전체 ${every.length} · 아직 없는 문장 ${lines.length}개` + (lines.length ? ` ${JSON.stringify(byKind)}` : ''));
  process.exit(0);
}

// 시험 녹음: 묶음(종류)마다 앞에서부터 고르게 20개
const PROFILES: Kind[] = ['대사', '이름'];
const TEST_PER = 20;
const testSet = new Set<string>();
for (const p of PROFILES) {
  const ps = lines.filter(l => l.kind === p);
  const step = Math.max(1, Math.floor(ps.length / TEST_PER));
  for (let i = 0; i < ps.length && i / step < TEST_PER; i += step) testSet.add(norm(ps[i].text));
}
const out = lines.map(l => ({ kind: l.kind, profile: l.kind, text: l.text, tag: directionOf(l).tag, ...(testSet.has(norm(l.text)) ? { test: 1 } : {}) }));
const build = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') + '-' + createHash('sha1').update(JSON.stringify(out)).digest('hex').slice(0, 8);
const meta = { name: NAME, build, mode: missing ? 'missing' : 'all', total: every.length, eleven: ELEVEN };
const safe = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');

const tpl = readFileSync('tools/voice-helper.template.html', 'utf8');
for (const mark of ['/*LINES*/[]', '/*META*/{}']) if (!tpl.includes(mark)) throw new Error(`템플릿에 ${mark} 자리가 없습니다`);
const file = missing ? 'tools/voice-helper-missing.html' : 'tools/voice-helper.html';
writeFileSync(file, tpl.replace('/*LINES*/[]', () => safe(out)).replace('/*META*/{}', () => safe(meta)));
const chars = out.reduce((a, l) => a + (l.tag ? l.tag.length + 1 : 0) + l.text.length, 0);
console.log(`${file}: 문장 ${out.length}개(시험 ${testSet.size}) · 보낼 글자 약 ${chars.toLocaleString('ko-KR')}자 · ${ELEVEN.voiceName} ${ELEVEN.model} · 빌드 ${build}`);
