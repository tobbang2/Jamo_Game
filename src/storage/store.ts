// 저장소: 설정·모드별 난이도·그림별 기록·놀이 시간. IndexedDB(kv 'save')에 저장한다.
// 한글게임 src/storage/store.ts(6d2184d)의 구조를 따르되, 기록을 잃는 두 경로를 막았다(00-plan 10.1):
//  1) 읽기 *오류*를 "기록 없음"으로 보지 않는다 → status 'error'면 앱이 저장을 잠근다(기본값이 기록을 덮지 않게).
//  2) 모르는 저장 형식(더 새 schema·깨진 값)은 원본을 'save-unreadable-<시각>'에 그대로 두고 기본값으로 시작한다.
// 저장 통로(Kv)를 밖에서 받으므로 단위 시험에서 오류 상황을 흉내 낼 수 있다.
import { newAdaptive, type AdaptiveState } from '../engines/adaptive';

export type ModeId = 'jigsaw';
export type PieceChoice = 'choose' | 'auto';

export interface Settings {
  voice: boolean;
  voiceRate: number;
  sfx: boolean;
  useAudioFiles: boolean;
  /** 조각 수를 아이가 고르기(3개 중) / 자동 */
  pieceChoice: PieceChoice;
  /** 쟁반 위치(왼손잡이 대비) */
  traySide: 'right' | 'left';
  /** 보호자 '진단' 표시(프레임·자르기 시간) */
  diag: boolean;
  /** 놀이 시간 알림(분, 0 = 끔) */
  playReminder: number;
  /** 보호자가 숨긴 그림 id(아이 화면·스티커북에 안 나옴, 기록은 그대로) — schema 2 */
  hiddenPictures: string[];
}

export interface JigsawRecord { done: number; best: number; lastAt: number; bestMs?: number }
/** 찾기 놀이 기록(3차): 다 찾은 횟수 */
export interface FindRecord { done: number; lastAt: number; bestMs?: number }
export interface PictureRecord { jigsaw?: JigsawRecord; seek?: FindRecord; spotdiff?: FindRecord }

export interface SaveData {
  schema: 3;
  settings: Settings;
  /** 모드별 난이도 상태(2차부터 자동 조절) */
  modes: Record<ModeId, AdaptiveState>;
  /** 그림 id → 모드별 기록. 그림 id는 영구 키(바꾸지 않음) */
  pictures: Record<string, PictureRecord>;
  /** 날짜별 놀이 시간(ms, 'YYYY-MM-DD'). 최근 120일만 */
  usage: Record<string, number>;
}

// schema 1 → 2(2차): settings.hiddenPictures 추가
// schema 2 → 3(3차): 그림 기록에 seek·spotdiff(찾기 놀이) 칸이 생김 — 예전 기록은 그대로(칸이 없을 뿐)
export const SCHEMA = 3;
/** 직소 자동 조절의 시작 단계(조각 수 목록의 칸 번호: 0=6, 1=12, …) */
export const JIGSAW_START_STEP = 1;

export const defaultSettings = (): Settings => ({
  voice: true, voiceRate: 0.9, sfx: true, useAudioFiles: true,
  pieceChoice: 'choose', traySide: 'right', diag: false, playReminder: 0, hiddenPictures: [],
});

export const defaultData = (): SaveData => ({
  schema: 3,
  settings: defaultSettings(),
  modes: { jigsaw: newAdaptive(JIGSAW_START_STEP) },
  pictures: {},
  usage: {},
});

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** 저장된 값을 지금 형식으로. 알 수 없는 형식이면 null(호출하는 쪽이 원본을 보관한다). */
export function migrate(raw: unknown): SaveData | null {
  if (!isObj(raw) || typeof raw.schema !== 'number') return null;
  if (raw.schema > SCHEMA || raw.schema < 1) return null;
  // 빠진 칸은 기본값으로 채운다(설정 항목이 늘어도 예전 저장이 깨지지 않게).
  // schema 1 → 2: hiddenPictures가 없으므로 기본값([])이 들어간다. 잘못된 값(배열 아님)도 기본값으로.
  const def = defaultData();
  const v = raw as Partial<SaveData>;
  const settings = { ...def.settings, ...(isObj(v.settings) ? v.settings : {}) } as Settings;
  if (!Array.isArray(settings.hiddenPictures)) settings.hiddenPictures = [];
  settings.hiddenPictures = settings.hiddenPictures.filter((x): x is string => typeof x === 'string');
  return {
    schema: 3,
    settings,
    modes: { jigsaw: { ...def.modes.jigsaw, ...(isObj(v.modes) && isObj(v.modes.jigsaw) ? v.modes.jigsaw : {}) } },
    pictures: isObj(v.pictures) ? { ...v.pictures } as SaveData['pictures'] : {},
    usage: isObj(v.usage) ? { ...v.usage } as SaveData['usage'] : {},
  };
}

/* ---------- 읽기·쓰기 ---------- */
export interface Kv { get(key: string): Promise<unknown>; set(key: string, v: unknown): Promise<void> }
/** ok: 읽음 · empty: 처음(기록 없음) · unreadable: 모르는 형식(원본 보관함) · error: 읽기 오류(저장 잠가야 함) */
export type LoadStatus = 'ok' | 'empty' | 'unreadable' | 'error';
export const SAVE_KEY = 'save';

export async function loadFrom(kv: Kv, now = Date.now()): Promise<{ data: SaveData; status: LoadStatus; error?: string }> {
  let raw: unknown;
  try { raw = await kv.get(SAVE_KEY); }
  catch (e) { return { data: defaultData(), status: 'error', error: String((e as Error)?.message ?? e) }; }
  if (raw === undefined || raw === null) return { data: defaultData(), status: 'empty' };
  const d = migrate(raw);
  if (d) return { data: d, status: 'ok' };
  try { await kv.set(`${SAVE_KEY}-unreadable-${now}`, raw); }
  catch (e) {
    // 원본을 옮겨 두지 못했으면 덮어쓰면 안 된다: 오류로 보고 저장을 잠근다
    return { data: defaultData(), status: 'error', error: `보관 실패: ${String((e as Error)?.message ?? e)}` };
  }
  return { data: defaultData(), status: 'unreadable' };
}

/**
 * 모아서 저장(0.3초). 잠겨 있으면 저장하지 않는다(읽기 오류 뒤 기본값이 기록을 덮지 않게).
 * 실패해도 놀이는 계속하고, 마지막 오류를 기억해 보호자 화면에 보여 준다.
 */
export function createSaver(kv: Kv, delay = 300) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: SaveData | null = null;
  let locked = true;   // 읽기가 끝나기 전에는 잠겨 있다
  let lastError: string | null = null;
  const flush = async () => {
    clearTimeout(timer);
    const d = pending; pending = null;
    if (!d || locked) return;
    try { await kv.set(SAVE_KEY, d); lastError = null; }
    catch (e) { lastError = String((e as Error)?.message ?? e); pending ??= d; }
  };
  return {
    save(d: SaveData) { pending = d; clearTimeout(timer); timer = setTimeout(() => void flush(), delay); },
    flush,
    unlock() { locked = false; },
    lock() { locked = true; },
    get locked() { return locked; },
    get lastError() { return lastError; },
  };
}

/* ---------- 기록 ---------- */
const day = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function addUsage(u: Record<string, number>, ms: number, now = Date.now()): Record<string, number> {
  const k = day(now);
  const next = { ...u, [k]: (u[k] ?? 0) + ms };
  const keys = Object.keys(next).sort();
  while (keys.length > 120) delete next[keys.shift()!];
  return next;
}

/** 찾기 놀이를 다 했을 때 */
export function recordFind(p: SaveData['pictures'], picId: string, mode: 'seek' | 'spotdiff', ms: number, now = Date.now()): SaveData['pictures'] {
  const prev = p[picId]?.[mode];
  const rec: FindRecord = { done: (prev?.done ?? 0) + 1, lastAt: now, bestMs: Math.min(prev?.bestMs ?? ms, ms) };
  return { ...p, [picId]: { ...p[picId], [mode]: rec } };
}

export function recordJigsaw(p: SaveData['pictures'], picId: string, pieces: number, ms: number, now = Date.now()): SaveData['pictures'] {
  const prev = p[picId]?.jigsaw;
  const prevBest = prev?.best ?? 0;
  // bestMs: 가장 많은 조각 수로 완성한 판 중 가장 빠른 시간
  const bestMs = pieces > prevBest ? ms : pieces === prevBest ? Math.min(prev?.bestMs ?? ms, ms) : prev?.bestMs;
  const rec: JigsawRecord = { done: (prev?.done ?? 0) + 1, best: Math.max(prevBest, pieces), lastAt: now, bestMs };
  return { ...p, [picId]: { ...p[picId], jigsaw: rec } };
}
