// 놀이 화면 오류 기록: 기기 안(localStorage)에만 최근 5개. 보호자 화면에서 본다(밖으로 보내지 않음).
import { key } from '../platform/channel';

export const ERROR_LOG_KEY = key('error-log');
export function errorLog(): { at: number; where: string; msg: string }[] {
  try { return JSON.parse(localStorage.getItem(ERROR_LOG_KEY) ?? '[]'); } catch { return []; }
}
export function logError(where: string, msg: string) {
  try {
    const list = [{ at: Date.now(), where, msg: msg.slice(0, 200) }, ...errorLog()].slice(0, 5);
    localStorage.setItem(ERROR_LOG_KEY, JSON.stringify(list));
  } catch { /* 무시 */ }
}
