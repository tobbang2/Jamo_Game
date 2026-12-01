// 멍이·냥이를 누르면 혼잣말 한 줄(2026-12-01 보호자 요청). 줄은 lines.ts DOG_TALK·CAT_TALK, 고르기는 engines/talk/bag.ts.
// 주머니는 기기에 기억해 두어(localStorage jamo-*talk-<누구>) 앱을 다시 켜도 한 바퀴가 끝날 때까지 같은 말이 나오지 않는다.
// 아이가 누른 것에 대한 소리이므로 지금 말을 끊고 바로 말한다(Voice.say 기본). 탭 처리 안에서 바로 부른다(타이머·비동기 아님).
import { DOG_TALK, CAT_TALK } from '../audio/lines';
import { Voice } from '../audio/voice';
import { unlockAudio } from '../audio/context';
import { emptyBag, nextTalk, validBag, type TalkBag } from '../engines/talk/bag';
import { key } from '../platform/channel';
import type { Kind } from './Dog';

const LINES: Record<Kind, string[]> = { dog: DOG_TALK, cat: CAT_TALK };
const mem: Partial<Record<Kind, TalkBag>> = {};

function load(k: Kind): TalkBag {
  if (mem[k]) return mem[k]!;
  try { const b = JSON.parse(localStorage.getItem(key(`talk-${k}`)) ?? 'null'); if (validBag(b, LINES[k].length)) return (mem[k] = b); } catch { /* 없거나 깨짐: 새로 */ }
  return (mem[k] = emptyBag());
}

/** 캐릭터 혼잣말 한 줄을 고르고 그 목소리로 말한다. 고른 문장을 돌려준다. */
export function charTalk(k: Kind): string {
  unlockAudio();
  const lines = LINES[k];
  const r = nextTalk(load(k), lines.length);
  mem[k] = r.bag;
  try { localStorage.setItem(key(`talk-${k}`), JSON.stringify(r.bag)); } catch { /* 저장 못 해도 이번 실행 동안은 기억 */ }
  const text = lines[r.index];
  void Voice.say(text, { who: k });
  return text;
}
