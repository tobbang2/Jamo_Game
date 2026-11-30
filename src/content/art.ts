// 그림 받기(00-plan 6.3): 앱이 시작 화면에서 진행을 보여 주며 받는다. 서비스 워커는 그림을 미리 받지 않는다.
// - 파일 이름에 내용 해시가 있으므로 캐시 하나(PREFIX+'art')에 이름 그대로 넣는다.
// - content.json 목록에 없는 파일만 지운다 → 바뀐 그림만 다시 받는다.
// - 한글게임 녹음 묶음 받기(voice.ts downloadPacks)와 같은 모양: 상태를 구독하고, 실패해도 놀이는 계속.
import { key } from '../platform/channel';
import type { Content } from './load';

export interface ArtState { status: 'idle' | 'checking' | 'downloading' | 'ready' | 'partial' | 'unsupported'; done: number; total: number; bytes: number; totalBytes: number }

const CACHE = key('art');
let state: ArtState = { status: 'idle', done: 0, total: 0, bytes: 0, totalBytes: 0 };
const listeners = new Set<(s: ArtState) => void>();
const set = (p: Partial<ArtState>) => { state = { ...state, ...p }; listeners.forEach(f => f(state)); };
export const artState = () => state;
export const onArt = (f: (s: ArtState) => void) => { listeners.add(f); f(state); return () => { listeners.delete(f); }; };

const hasCaches = () => typeof caches !== 'undefined';
const url = (path: string) => new URL(`./${path}`, document.baseURI).href;

let running: Promise<void> | null = null;

/** 목록의 그림을 모두 받아 둔다(이미 있는 것은 건너뜀). 옛 파일은 지운다. */
export function syncArt(c: Content): Promise<void> {
  running ??= (async () => {
    if (!hasCaches()) { set({ status: 'unsupported' }); return; }
    set({ status: 'checking', total: c.files.length, done: 0, totalBytes: c.files.reduce((a, f) => a + f.bytes, 0), bytes: 0 });
    const cache = await caches.open(CACHE);
    const want = new Set(c.files.map(f => url(f.path)));
    // 옛 파일 정리(이 앱 캐시 안에서만)
    for (const req of await cache.keys()) if (!want.has(req.url)) await cache.delete(req);
    let done = 0, bytes = 0, failed = 0;
    const missing: typeof c.files = [];
    for (const f of c.files) {
      if (await cache.match(url(f.path))) { done++; bytes += f.bytes; } else missing.push(f);
    }
    set({ done, bytes });
    if (missing.length) set({ status: 'downloading' });
    // 작은 것(썸네일)부터: 고르기 화면이 먼저 채워지게
    for (const f of [...missing].sort((a, b) => a.bytes - b.bytes)) {
      try {
        const r = await fetch(url(f.path), { cache: 'no-cache' });
        if (!r.ok) throw new Error(String(r.status));
        await cache.put(url(f.path), r);
        done++; bytes += f.bytes;
      } catch { failed++; }
      set({ done, bytes });
    }
    set({ status: failed ? 'partial' : 'ready' });
  })().finally(() => { running = null; });
  return running;
}

/** 그림 한 장을 비트맵으로(캐시 → 인터넷). 조각 자르기용 */
export async function loadBitmap(path: string): Promise<ImageBitmap> {
  let r: Response | undefined;
  if (hasCaches()) r = await (await caches.open(CACHE)).match(url(path));
  if (!r) r = await fetch(url(path));
  if (!r.ok) throw new Error(`그림을 못 받았어요: ${path}`);
  return createImageBitmap(await r.blob());
}

/** 썸네일 등 <img>에 쓸 주소: 서비스 워커가 art 캐시에서 답한다. 서비스 워커가 없으면 그냥 인터넷 */
export const artUrl = (path: string) => `./${path}`;
