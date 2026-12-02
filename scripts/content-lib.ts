// 콘텐츠 도구 공통(images.ts·validate.ts): 테마 읽기, 그림 변환 규칙, content.json 만들기.
// 원칙(00-plan 6.2): 그림은 넣을 때 한 번 변환해 결과를 커밋한다. CI는 변환하지 않는다(도구 버전 차이로 바이트가 바뀌면
// iPad가 그림 전체를 다시 받게 되므로). 원본(src)과 변환 설정이 같으면 예전 결과를 그대로 쓴다(art-lock.json).
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ContentManifest, ThemeSource, Picture, Spot, Theme } from '../src/content/types.ts';

export const ROOT = process.cwd();
export const THEMES_DIR = join(ROOT, 'content/themes');
export const ART_DIR = join(ROOT, 'public/art');
export const LOCK_FILE = join(ROOT, 'content/art-lock.json');
export const IDS_FILE = join(ROOT, 'content/ids.lock.json');
export const MANIFEST_FILE = join(ROOT, 'public/content.json');

/** 변환 설정: 바꾸면 모든 그림이 다시 만들어진다(= iPad가 다시 받음). 신중히. */
export const ART = { w: 2048, h: 1536, quality: 85, kernel: 'lanczos3', sharpenWhenUpscaled: 0.6 } as const;
export const THUMB = { w: 480, h: 360, quality: 80 } as const;
export const PARAMS_KEY = JSON.stringify({ ART, THUMB });

export interface LockEntry {
  src: string; params: string; art: string; thumb: string; srcW: number; srcH: number; clue?: Record<string, number>; alike?: Record<string, number>;
  /** 틀린 그림 찾기의 바꾼 그림 변환 결과 */
  diff?: { src: string; art: string };
}
export type Lock = Record<string, LockEntry>;

export const sha = (buf: Buffer | string) => createHash('sha256').update(buf).digest('hex');
export const readJson = <T>(p: string, fallback: T): T => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) as T : fallback);

export function readThemes(): ThemeSource[] {
  return readdirSync(THEMES_DIR, { withFileTypes: true })
    .filter(d => d.isDirectory() && existsSync(join(THEMES_DIR, d.name, 'theme.json')))
    .map(d => JSON.parse(readFileSync(join(THEMES_DIR, d.name, 'theme.json'), 'utf8')) as ThemeSource)
    .sort((a, b) => a.order - b.order);
}

export const srcPath = (themeId: string, file: string) => join(THEMES_DIR, themeId, 'src', file);

/** content.json 만들기(같은 입력이면 같은 출력: 버전은 내용 해시) */
export function buildManifest(themes: ThemeSource[], lock: Lock, size: (path: string) => number): ContentManifest {
  const out: Theme[] = [];
  const files: ContentManifest['files'] = [];
  for (const t of themes) {
    const pictures: Picture[] = [];
    for (const p of t.pictures) {
      if (p.hidden) continue;
      const l = lock[p.id];
      if (!l) throw new Error(`변환 결과 없음: ${p.id} (npm run images)`);
      const pic: Picture = { id: p.id, source: 'builtin', name: p.name, say: p.say, credit: p.credit, art: `art/${l.art}`, thumb: `art/${l.thumb}`, w: ART.w, h: ART.h, jigsaw: { ...p.jigsaw } };
      files.push({ path: `art/${l.art}`, bytes: size(`art/${l.art}`) }, { path: `art/${l.thumb}`, bytes: size(`art/${l.thumb}`) });
      if (p.story) pic.story = p.story;
      if (p.seek?.length) pic.seek = p.seek.map(t => ({ say: t.say, spots: t.spots.map(s => [...s] as Spot) }));
      if (p.spotDiff?.spots.length) {
        if (!l.diff) throw new Error(`바꾼 그림 변환 결과 없음: ${p.id} (npm run images)`);
        pic.spotDiff = { art: `art/${l.diff.art}`, spots: p.spotDiff.spots.map(s => [...s] as Spot) };
        files.push({ path: `art/${l.diff.art}`, bytes: size(`art/${l.diff.art}`) });
      }
      pictures.push(pic);
    }
    out.push({ id: t.id, name: t.name, say: t.say, order: t.order, group: t.group, icon: t.icon ?? pictures[0]?.id ?? '', season: t.season ?? null, pictures });
  }
  const body = { themes: out, files };
  return { version: sha(JSON.stringify(body)).slice(0, 10), ...body };
}
