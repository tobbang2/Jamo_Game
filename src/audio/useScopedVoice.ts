// 놀이 화면 전용 목소리: 화면이 닫힌 뒤에는 아무 말도 하지 않는다.
// (집 버튼으로 나간 뒤에도 늦게 끝난 안내·힌트·타이머가 말을 이어 가던 문제 — 5.1차 5회 피드백)
import { useEffect, useRef, useState } from 'react';
import { Voice, type SayOpts } from './voice';

export interface ScopedVoice {
  say: (text: string, o?: SayOpts) => Promise<void>;
  seq: (list: string[], gap?: number, o?: { after?: boolean }) => Promise<void>;
  /** 화면이 아직 열려 있는지(타이머·힌트에서 확인) */
  alive: () => boolean;
}

export function useScopedVoice(): ScopedVoice {
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; Voice.stop(); };
  }, []);
  const [v] = useState<ScopedVoice>(() => ({
    say: (t, o) => (alive.current ? Voice.say(t, o) : Promise.resolve()),
    seq: (l, g, o) => (alive.current ? Voice.seq(l, g, o) : Promise.resolve()),
    alive: () => alive.current,
  }));
  return v;
}
