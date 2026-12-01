// 백업(2차): 기록을 파일 하나로 내보내고 다시 불러온다. 기기 밖으로 나가는 유일한 길이라 보호자가 직접 누를 때만.
// - 내보내기: iPad 공유 시트(파일에 저장·AirDrop·메일). 공유를 못 하는 브라우저는 내려받기.
// - 불러오기: 지금 기록을 먼저 'save-before-import-<시각>'에 자동 보관한 뒤 바꾼다(00-plan 10.1).
// 형식이 바뀌면 FORMAT을 올리고 parseBackup에 예전 형식 읽기를 더한다(저장 schema와 따로: 저장은 migrate가 맡는다).
import { migrate, type SaveData } from './store';
import { validSnapshot, type JigsawSnapshot } from '../engines/jigsaw/resume';

export const APP_ID = 'jamo-play';
export const FORMAT = 1;

export interface BackupFile {
  app: typeof APP_ID;
  format: number;
  exportedAt: string;
  /** 앱 갈래(stable/next/dev) — 참고용, 다른 갈래 백업도 불러올 수 있다 */
  channel: string;
  save: SaveData;
  /** 이어서 하기 판(키 → 판) */
  progress: Record<string, JigsawSnapshot>;
}

export function makeBackup(save: SaveData, progress: Record<string, JigsawSnapshot>, channel: string, now = new Date()): BackupFile {
  return { app: APP_ID, format: FORMAT, exportedAt: now.toISOString(), channel, save, progress };
}

export const backupName = (now = new Date()) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `jamo-backup-${now.getFullYear()}${p(now.getMonth() + 1)}${p(now.getDate())}-${p(now.getHours())}${p(now.getMinutes())}.json`;
};

export type ParseResult = { ok: true; save: SaveData; progress: Record<string, JigsawSnapshot>; exportedAt: string } | { ok: false; why: string };

/** 백업 파일 글을 읽는다. 다른 앱(한글게임 등)의 백업·더 새 형식·깨진 기록은 거절한다 */
export function parseBackup(text: string): ParseResult {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return { ok: false, why: '파일을 읽을 수 없어요(JSON 아님)' }; }
  const o = raw as Partial<BackupFile> | null;
  if (!o || typeof o !== 'object') return { ok: false, why: '백업 파일이 아니에요' };
  if (o.app !== APP_ID) return { ok: false, why: `이 앱의 백업이 아니에요(${String(o.app ?? '알 수 없음')})` };
  if (typeof o.format !== 'number' || o.format > FORMAT) return { ok: false, why: '더 새 버전 앱에서 만든 백업이에요. 앱을 업데이트한 뒤 불러와 주세요' };
  const save = migrate(o.save);
  if (!save) return { ok: false, why: '기록 형식을 읽을 수 없어요' };
  // 이어서 하기 판은 모양만 대강 확인해 들여오고, 그림과 맞는지는 앱이 열 때 다시 본다
  const progress: Record<string, JigsawSnapshot> = {};
  if (o.progress && typeof o.progress === 'object') {
    for (const [k, v] of Object.entries(o.progress)) {
      const picId = (v as { picId?: unknown })?.picId;
      const cut = (v as { cutStyle?: unknown })?.cutStyle;
      if (typeof picId === 'string' && typeof cut === 'string' && validSnapshot(v, picId, cut, () => true)) progress[k] = v as JigsawSnapshot;
    }
  }
  return { ok: true, save, progress, exportedAt: String(o.exportedAt ?? '') };
}

/** 파일로 내보내기: 공유 시트(되면) → 내려받기. 'shared' | 'downloaded' | 'cancelled' */
export async function shareOrDownload(file: BackupFile): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const name = backupName(new Date(file.exportedAt));
  const blob = new Blob([JSON.stringify(file)], { type: 'application/json' });
  const f = new File([blob], name, { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [f] })) {
    try { await nav.share({ files: [f], title: name }); return 'shared'; }
    catch (e) { if ((e as DOMException)?.name === 'AbortError') return 'cancelled'; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}
