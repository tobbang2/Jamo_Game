/* 그림 놀이집 서비스 워커. 빌드 때 scripts/vite-pwa.ts가 VERSION·PREFIX·FILES 자리를 채운다.
 * 원본: 한글게임 scripts/sw-template.js(6d2184d). 바뀐 점(00-plan 3·6.3장):
 * - 캐시 이름은 갈래 접두어(PREFIX)로 시작한다. 한글게임(hangul-*)과 같은 주소라 남의 캐시는 절대 지우지 않는다.
 * - 그림(art/)은 미리 받지 않는다. 앱이 시작 화면에서 진행을 보여 주며 PREFIX+'art' 캐시에 받는다.
 * - 화면 요청(navigate)은 이 앱의 첫 화면 주소일 때만 저장본으로 답한다. stable(/Jamo_Game/)의 서비스 워커 범위가
 *   next(/Jamo_Game/next/)를 품고 있어서, 아무 화면 요청에나 답하면 next 주소에 stable 앱이 나온다.
 * - 새 버전은 뒤에서 내려받아 "대기"만 한다. 놀이 중에는 바꾸지 않고, 앱이 시작 화면에서 SKIP_WAITING을 보낸다.
 */
const VERSION = '__VERSION__';
const PREFIX = '__PREFIX__';
const FILES = __FILES__;
const CACHE = `${PREFIX}app-${VERSION}`;
const OWN = [CACHE, `${PREFIX}art`];   // 이 앱이 답할 때 찾아보는 캐시(녹음 캐시는 이름에 버전이 붙어 아래에서 접두어로 찾음)

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    // 하나씩 받아 두면 큰 파일 하나가 늦어도 나머지는 저장된다. 실패하면 설치를 다시 시도하게 던진다.
    for (const f of FILES) {
      if (await c.match(f, { ignoreVary: true })) continue;
      const r = await fetch(new Request(f, { cache: 'reload' }));
      if (!r.ok) throw new Error(`precache ${f} ${r.status}`);
      await c.put(f, r);
    }
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    // 이 갈래의 옛 앱 캐시만 지운다(PREFIX+'app-'로 시작하고 지금 것이 아닌 것)
    for (const k of await caches.keys()) if (k.startsWith(`${PREFIX}app-`) && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'SKIP_WAITING') self.skipWaiting();
  if (d.type === 'STATUS' && e.ports[0]) {
    caches.open(CACHE).then(async c => {
      let cached = 0;
      for (const f of FILES) if (await c.match(f, { ignoreVary: true })) cached++;
      e.ports[0].postMessage({ version: VERSION, total: FILES.length, cached });
    });
  }
});

const scopePath = () => new URL(self.registration.scope).pathname;

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const scope = scopePath();
  if (!url.pathname.startsWith(scope)) return;
  if (req.mode === 'navigate') {
    // 이 앱의 첫 화면만 저장본으로. 그 밖의 주소(예: stable 범위 안의 /next/)는 손대지 않는다.
    const rest = url.pathname.slice(scope.length);
    if (rest !== '' && rest !== 'index.html') return;
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      return (await c.match('./index.html', { ignoreVary: true })) || (await c.match('./', { ignoreVary: true })) || fetch(req);
    })());
    return;
  }
  e.respondWith((async () => {
    // ignoreVary: 서버가 'Vary: Origin'을 붙이면 모듈 스크립트가 저장본과 안 맞아 오프라인에서 못 찾는다(한글게임 5차에서 확인)
    for (const name of OWN) {
      const hit = await (await caches.open(name)).match(req, { ignoreSearch: true, ignoreVary: true });
      if (hit) return hit;
    }
    for (const k of await caches.keys()) {
      if (!k.startsWith(`${PREFIX}voice-`)) continue;
      const hit = await (await caches.open(k)).match(req, { ignoreSearch: true, ignoreVary: true });
      if (hit) return hit;
    }
    try { return await fetch(req); } catch { return new Response('', { status: 504 }); }
  })());
});
