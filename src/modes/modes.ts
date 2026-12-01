// 놀이 등록표(00-plan 5장): 놀이 하나 = 항목 하나. 그림에 재료가 있어야 그 놀이가 나온다(CLAUDE.md 콘텐츠 규칙).
// 색칠놀이는 선화가 들어오면 여기에 더한다.
import type { Picture } from '../content/types';
import { L } from '../audio/lines';

export type PlayMode = 'jigsaw' | 'seek' | 'spotdiff';

export interface ModeInfo {
  id: PlayMode;
  /** 단추를 누르면 읽어 주는 이름 */
  line: string;
  supports(p: Picture): boolean;
}

export const MODES: readonly ModeInfo[] = [
  { id: 'jigsaw', line: L.modeJigsaw, supports: () => true },
  { id: 'seek', line: L.modeSeek, supports: p => !!p.seek?.length },
  { id: 'spotdiff', line: L.modeSpot, supports: p => !!p.spotDiff?.spots.length },
];

export const modesFor = (p: Picture) => MODES.filter(m => m.supports(p));
