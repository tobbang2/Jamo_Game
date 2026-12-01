// 콘텐츠 불러오기(00-plan 6.4): 출처 두 개를 합친다.
// - builtin: 저장소의 content.json(서비스 워커가 미리 받아 둠)
// - local:   기기에 보호자가 넣은 그림(이후 차수). 1차에서는 비어 있다.
import type { ContentManifest, Picture, Theme } from './types';

export interface Content { version: string; themes: Theme[]; byId: Map<string, Picture>; files: ContentManifest['files'] }

/** 기기 출처(이후 차수에서 IndexedDB 'pictures'로 채운다) */
async function localThemes(): Promise<Theme[]> { return []; }

const inSeason = (t: Theme, now = new Date()) => {
  if (!t.season) return true;
  const md = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const { from, to } = t.season;
  return from <= to ? md >= from && md <= to : md >= from || md <= to;
};

export async function loadContent(): Promise<Content> {
  const r = await fetch('./content.json', { cache: 'no-cache' }).catch(() => null)
    ?? await caches?.match?.('./content.json').catch(() => undefined) ?? null;
  if (!r || !r.ok) throw new Error('content.json을 읽지 못했어요');
  const m = await r.json() as ContentManifest;
  const local = await localThemes();
  const themes = [...m.themes, ...local].filter(t => inSeason(t)).sort((a, b) => a.order - b.order);
  const byId = new Map<string, Picture>();
  for (const t of themes) for (const p of t.pictures) byId.set(p.id, p);
  return { version: m.version, themes, byId, files: m.files };
}

/** 그림이 있는 테마만(빈 테마는 홈에 보이지 않는다) */
export const playableThemes = (c: Content) => c.themes.filter(t => t.pictures.length > 0);
export const themeIcon = (t: Theme) => t.pictures.find(p => p.id === t.icon) ?? t.pictures[0];

/** 보호자가 숨긴 그림을 뺀 콘텐츠(아이 화면용). 기록·byId는 그대로 두어 스티커북·보호자 화면이 이름을 찾을 수 있게 한다 */
export function withoutHidden(c: Content, hidden: readonly string[]): Content {
  if (!hidden.length) return c;
  const h = new Set(hidden);
  return { ...c, themes: c.themes.map(t => ({ ...t, pictures: t.pictures.filter(p => !h.has(p.id)) })) };
}
