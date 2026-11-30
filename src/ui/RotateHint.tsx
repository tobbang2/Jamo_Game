// 세로 화면 안내: iPad 홈 화면 앱은 방향 고정을 지원하지 않으므로, 세로면 "옆으로 눕혀 줘"를 보여 준다(놀이는 그대로 아래에 있음).
import { useEffect, useState } from 'react';
import { Dog } from '../character/Dog';
import { Voice } from '../audio/voice';
import { L } from '../audio/lines';

const portrait = () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth * 1.05;

export function RotateHint() {
  const [on, setOn] = useState(portrait);
  useEffect(() => {
    let said = false;
    const f = () => {
      const p = portrait();
      setOn(p);
      if (p && !said) { said = true; void Voice.say(L.rotate); }
    };
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  if (!on) return null;
  return (
    <div className="rotate-hint" role="alert" aria-label={L.rotate}>
      <svg viewBox="0 0 120 120" aria-hidden="true" className="rotate-ipad">
        <rect x="34" y="14" width="52" height="92" rx="10" fill="#fff" stroke="currentColor" strokeWidth="6" />
        <path d="M100 70 A40 40 0 0 1 70 104" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
        <path d="M66 94 L70 104 L80 100" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <Dog mood="think" talkWithVoice className="rotate-dog" />
    </div>
  );
}
