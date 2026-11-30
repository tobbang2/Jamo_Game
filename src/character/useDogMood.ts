// 게임 화면들이 함께 쓰는 강아지 표정 상태: 잠깐 표정을 바꿨다가 기본으로 돌아온다.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Mood } from './Dog';

export function useDogMood(initial: Mood = 'idle') {
  const [mood, setMood] = useState<Mood>(initial);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flash = useCallback((m: Mood, ms = 1400) => {
    clearTimeout(t.current);
    setMood(m);
    t.current = setTimeout(() => setMood('idle'), ms);
  }, []);
  const hold = useCallback((m: Mood) => { clearTimeout(t.current); setMood(m); }, []);
  useEffect(() => () => clearTimeout(t.current), []);
  return { mood, flash, hold };
}
