// PWA(5차): 서비스 워커 등록·업데이트 상태. 앱 업데이트는 놀이 중에 적용하지 않는다.
// - 새 버전은 뒤에서 내려받아 "대기"한다.
// - 시작 화면(놀이 전)에 있을 때 대기 중인 새 버전이 있으면 그때 적용하고 새로 고친다.
// - 놀이 중에는 표시만 하고, 보호자 화면의 "지금 적용" 버튼으로도 적용할 수 있다.
// 아티팩트 미리보기처럼 서비스 워커를 쓸 수 없는 곳에서는 조용히 건너뛴다(앱은 그대로 동작).
export type PwaState = 'unsupported' | 'installing' | 'ready' | 'update' | 'error';
type Listener = (s: PwaState) => void;

let reg: ServiceWorkerRegistration | null = null;
/** 지금 화면이 놀이 전(시작 화면)인가: 앱이 알려 준다 */
let idleScreen = true;
let state: PwaState = 'unsupported';
const listeners = new Set<Listener>();
// 새 버전이 준비된 순간 시작 화면(놀이 전)이면 바로 적용: 시작 화면 확인보다 설치가 늦게 끝나도 놓치지 않게
const set = (s: PwaState) => { state = s; listeners.forEach(f => f(s)); if (s === 'update' && idleScreen) applyUpdate(); };
export const pwaState = () => state;
export const onPwa = (f: Listener) => { listeners.add(f); f(state); return () => { listeners.delete(f); }; };
export function setIdleScreen(v: boolean) { idleScreen = v; if (v && state === 'update') applyUpdate(); }

export async function registerPwa() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  try {
    reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
  } catch { set('error'); return; }
  const hadController = !!navigator.serviceWorker.controller;
  const track = (w: ServiceWorker | null) => {
    if (!w) return;
    const upd = () => {
      if (w.state === 'installed') set(hadController ? 'update' : 'ready');
      if (w.state === 'activated' && !hadController) set('ready');
      if (w.state === 'redundant' && state === 'installing') set('error');
    };
    w.addEventListener('statechange', upd); upd();
  };
  if (reg.waiting && hadController) set('update');
  else if (reg.installing) { set('installing'); track(reg.installing); }
  else if (reg.active) set('ready');
  reg.addEventListener('updatefound', () => { if (state !== 'update') set(hadController ? state : 'installing'); track(reg!.installing); });
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !reloading) { reloading = true; location.reload(); } });
  if (state === 'update' && idleScreen) applyUpdate();
  // 이미 설치된 뒤에는 새 버전이 있는지 한 번 확인(인터넷이 없으면 조용히 실패)
  if (hadController) reg.update().catch(() => {});
}

/** 대기 중인 새 버전 적용(시작 화면 또는 보호자 버튼에서만 부른다) */
export function applyUpdate() {
  reg?.waiting?.postMessage({ type: 'SKIP_WAITING' });
  // 앱이 막 열리는 순간(이전 문서가 아직 정리 중)에는 전환이 미뤄질 때가 있어 한 번 더 보낸다(놀이 전 화면일 때만)
  setTimeout(() => { if (idleScreen && reg?.waiting) reg.waiting.postMessage({ type: 'SKIP_WAITING' }); }, 2500);
}

/** 오프라인 저장 진행 상황 */
export function offlineStatus(): Promise<{ version: string; total: number; cached: number } | null> {
  const w = reg?.active ?? reg?.waiting ?? reg?.installing;
  if (!w) return Promise.resolve(null);
  return new Promise(res => {
    const ch = new MessageChannel();
    const t = setTimeout(() => res(null), 3000);
    ch.port1.onmessage = e => { clearTimeout(t); res(e.data); };
    w.postMessage({ type: 'STATUS' }, [ch.port2]);
  });
}
export const buildTime = () => (typeof __BUILD_TIME__ === 'string' ? __BUILD_TIME__ : '');

/** 업데이트 확인 결과(시작 화면 오른쪽 아래 단추) */
export type UpdateCheck =
  | { kind: 'latest'; version: string }
  | { kind: 'updating'; version: string; latest: string }
  | { kind: 'offline'; version: string | null }
  | { kind: 'unsupported' };

/**
 * 지금 버전(서비스 워커가 가진 것)과 서버의 최신 버전(version.json, 캐시 없이)을 비교한다.
 * 다르면 새 버전을 받기 시작한다: 받기가 끝나면 시작 화면에서 저절로 적용되고 새로 고쳐진다(set → applyUpdate).
 */
export async function checkForUpdate(): Promise<UpdateCheck> {
  if (!reg) return { kind: 'unsupported' };
  const cur = (await offlineStatus())?.version ?? null;
  let latest: string;
  try {
    const r = await fetch('./version.json', { cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    latest = ((await r.json()) as { version: string }).version;
  } catch { return { kind: 'offline', version: cur }; }
  if (cur && cur === latest && !reg.waiting) return { kind: 'latest', version: cur };
  if (reg.waiting) { applyUpdate(); return { kind: 'updating', version: cur ?? '', latest }; }
  try { await reg.update(); } catch { return { kind: 'offline', version: cur }; }
  return { kind: 'updating', version: cur ?? '', latest };
}
