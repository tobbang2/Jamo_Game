// 아주 작은 IndexedDB 도우미(외부 라이브러리 없음). 원본: 한글게임 src/storage/idb.ts(6d2184d).
// 바뀐 점(00-plan 10.1):
// - DB 이름은 갈래 접두어(jamo-play / jamo-next-play): 한글게임 'hangul-play'와 같은 주소에 있다.
// - 연결이 나중에 끊겨도(iPad가 오래 뒤로 보낸 앱의 연결을 닫는 일이 있다) 다시 열고 한 번 더 시도한다.
//   한글게임은 '열기 실패' 때만 다시 열고, 열린 뒤 끊긴 연결은 계속 붙들고 있었다.
import { key } from '../platform/channel';

const DB_NAME = key('play');
const DB_VERSION = 1;
const STORES = ['kv', 'progress'] as const;
type StoreName = typeof STORES[number];

let dbp: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  dbp ??= new Promise<IDBDatabase>((res, rej) => {
    if (typeof indexedDB === 'undefined') { rej(new Error('no indexedDB')); return; }
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => {
      const d = r.result;
      for (const s of STORES) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s);
    };
    r.onsuccess = () => {
      const d = r.result;
      // 브라우저가 연결을 닫거나 다른 탭이 새 버전을 열면 다음 요청 때 새로 연다
      const drop = () => { if (dbp && current === d) { dbp = null; current = null; } };
      d.onclose = drop;
      d.onversionchange = () => { d.close(); drop(); };
      current = d;
      res(d);
    };
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('indexedDB blocked'));
  });
  dbp.catch(() => { dbp = null; });
  return dbp;
}
let current: IDBDatabase | null = null;

const req = <T>(r: IDBRequest<T>) => new Promise<T>((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

/** 연결 오류(닫힌 연결·잃은 연결)면 새로 열고 한 번 더 시도 */
async function run<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      const d = await open();
      return await req(fn(d.transaction(store, mode).objectStore(store)));
    } catch (e) {
      const name = (e as DOMException)?.name;
      const lost = name === 'InvalidStateError' || name === 'UnknownError' || /connection|closing|lost/i.test(String((e as Error)?.message));
      if (attempt === 0 && lost) { try { current?.close(); } catch { /* 무시 */ } dbp = null; current = null; continue; }
      throw e;
    }
  }
}

export const kvGet = <T>(k: string) => run('kv', 'readonly', s => s.get(k) as IDBRequest<T | undefined>);
export const kvSet = async (k: string, v: unknown) => { await run('kv', 'readwrite', s => s.put(v, k)); };
export const kvKeys = () => run('kv', 'readonly', s => s.getAllKeys() as IDBRequest<IDBValidKey[]>);
export const progGet = <T>(k: string) => run('progress', 'readonly', s => s.get(k) as IDBRequest<T | undefined>);
export const progSet = async (k: string, v: unknown) => { await run('progress', 'readwrite', s => s.put(v, k)); };
/** 이어서 하기 저장 전부: [키, 값] */
export async function progEntries(): Promise<[string, unknown][]> {
  const keys = await run('progress', 'readonly', s => s.getAllKeys());
  const vals = await run('progress', 'readonly', s => s.getAll());
  return keys.map((k, i) => [String(k), vals[i]]);
}
export const progClear = async () => { await run('progress', 'readwrite', s => s.clear()); };
export const progDel = async (k: string) => { await run('progress', 'readwrite', s => s.delete(k)); };

/** 브라우저가 공간이 부족할 때 지우지 않도록 요청(홈 화면 앱에서 효과적) */
export async function persist(): Promise<boolean> {
  try { return (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false; } catch { return false; }
}
export async function storageInfo() {
  try {
    const e = await navigator.storage?.estimate?.();
    return { persisted: (await navigator.storage?.persisted?.()) ?? false, usage: e?.usage ?? 0, quota: e?.quota ?? 0 };
  } catch { return { persisted: false, usage: 0, quota: 0 }; }
}
