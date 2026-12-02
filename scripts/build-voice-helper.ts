// 녹음 도우미(tools/voice-helper*.html, ElevenLabs) 만들기: 앱의 문장 목록·녹음 연출(태그)·녹음 설정을 템플릿에 넣는다.
// 원본: 한글게임 scripts/build-voice-helper.ts(64e0d9f). 바뀐 점: 문장 목록은 lines.ts 대사 + content.json의 테마·그림 이름,
// 목소리가 셋(direction.ts VOICES: 안내 Sujin · 멍이 Taemin · 냥이 Aria)이라 도우미도 목소리마다 한 파일.
//   npm run voice-helper              → 목소리마다 전체(tools/voice-helper.html · -dog.html · -cat.html)
//   npm run voice-helper -- --missing → 목소리마다 아직 녹음이 없는 문장만(tools/voice-helper-missing.html · -dog-missing · -cat-missing)
//                                       빠진 문장이 없는 목소리는 파일을 만들지 않는다(옛 파일은 지운다)
//   npm run voice-helper -- --check   → 파일은 만들지 않고 빠진 녹음 수만 알려 준다(import_audio.py가 끝에 부름)
// 받은 압축 파일은 python3 scripts/import_audio.py --add <zip>로 들여온다(멍이·냥이 압축은 언제나 더하기).
// API 키는 이 파일에 넣지 않는다: 도우미 화면에 그때그때 붙여 넣고, 저장하지 않는다(CLAUDE.md).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { allLineItems, norm, NAME, type Kind } from '../src/audio/lines.ts';
import { directionOf, ELEVEN, VOICES, slotOf, type Slot } from '../src/audio/direction.ts';
import type { ContentManifest } from '../src/content/types.ts';

const check = process.argv.includes('--check');
const missing = check || process.argv.includes('--missing');
const content = JSON.parse(readFileSync('public/content.json', 'utf8')) as ContentManifest;
const manifest: Record<string, string> = existsSync('audio/manifest.json') ? JSON.parse(readFileSync('audio/manifest.json', 'utf8')) : {};
const voiceMeta = existsSync('audio/voice.json') ? JSON.parse(readFileSync('audio/voice.json', 'utf8')) : {};
const every = allLineItems(content);

/** 목소리마다 이미 녹음된 문장: 안내는 예전 규칙(전체가 ElevenLabs면 목록 전부, 섞였으면 elevenKeys), 멍이·냥이는 voice.json slots */
function recorded(slot: Slot): Set<string> {
  if (slot !== 'main') return new Set<string>((voiceMeta.slots?.[slot]?.keys ?? []).map(norm));
  return new Set<string>(voiceMeta.engine === 'elevenlabs' && !voiceMeta.mixed ? Object.keys(manifest).map(norm) : (voiceMeta.elevenKeys ?? []).map(norm));
}

const SLOTS: Slot[] = ['main', 'dog', 'cat', 'story'];
const report: string[] = [];
for (const slot of SLOTS) {
  const spec = VOICES[slot];
  const mine = every.filter(l => slotOf(l.kind) === slot);
  const have = recorded(slot);
  const lines = mine.filter(l => !missing || !have.has(norm(l.text)));
  const base = 'tools/voice-helper' + (slot === 'main' ? '' : '-' + slot);
  const file = base + (missing ? '-missing' : '') + '.html';

  if (check) {
    const byKind: Record<string, number> = {};
    for (const l of lines) byKind[l.kind] = (byKind[l.kind] ?? 0) + 1;
    report.push(`${spec.who}(${spec.voiceName || '목소리 직접 고름'}) 녹음 ${mine.length - lines.length} / ${mine.length}` + (lines.length ? ` · 아직 없는 문장 ${lines.length}개 ${JSON.stringify(byKind)}` : ''));
    continue;
  }
  if (!lines.length) { if (missing && existsSync(file)) rmSync(file); console.log(`${spec.who}(${spec.voiceName || '목소리 직접 고름'}): 빠진 녹음 없음 — 도우미를 만들지 않음`); continue; }

  // 시험 녹음: 묶음(종류)마다 앞에서부터 고르게 20개
  const PROFILES: Kind[] = spec.kinds;
  const TEST_PER = 20;
  const testSet = new Set<string>();
  for (const p of PROFILES) {
    const ps = lines.filter(l => l.kind === p);
    const step = Math.max(1, Math.floor(ps.length / TEST_PER));
    for (let i = 0; i < ps.length && i / step < TEST_PER; i += step) testSet.add(norm(ps[i].text));
  }
  const out = lines.map(l => ({ kind: l.kind, profile: l.kind, text: l.text, tag: directionOf(l).tag, ...(testSet.has(norm(l.text)) ? { test: 1 } : {}) }));
  const build = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '') + '-' + createHash('sha1').update(JSON.stringify(out) + slot).digest('hex').slice(0, 8);
  const meta = {
    name: NAME, build, mode: missing ? 'missing' : 'all', total: mine.length, slot, who: spec.who, profiles: PROFILES,
    eleven: { ...ELEVEN, voiceName: spec.voiceName, voiceId: spec.voiceId },
  };
  const safe = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c');

  const tpl = readFileSync('tools/voice-helper.template.html', 'utf8');
  for (const mark of ['/*LINES*/[]', '/*META*/{}']) if (!tpl.includes(mark)) throw new Error(`템플릿에 ${mark} 자리가 없습니다`);
  writeFileSync(file, tpl.replace('/*LINES*/[]', () => safe(out)).replace('/*META*/{}', () => safe(meta)));
  const chars = out.reduce((a, l) => a + (l.tag ? l.tag.length + 1 : 0) + l.text.length, 0);
  console.log(`${file}: ${spec.who}(${spec.voiceName || '목소리 직접 고름'}) 문장 ${out.length}개(시험 ${testSet.size}) · 보낼 글자 약 ${chars.toLocaleString('ko-KR')}자 · ${ELEVEN.model} · 빌드 ${build}`);
}
if (check) console.log(report.join('\n'));
