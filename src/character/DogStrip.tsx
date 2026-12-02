// 상단 바의 멍이와 냥이: 홈 버튼과 오른쪽 버튼 사이 길을 각자 어슬렁거리며 걷는다(5.1차: 냥이 추가).
// 원본: 한글게임 src/character/DogStrip.tsx(6d2184d). 바뀐 점(00-plan 7.5): paused면 걷기 반복(rAF)을 멈추고
// SVG 부위 애니메이션도 멈춘다 — 조각을 끄는 동안 같은 프레임을 다투지 않게.
// 말할 때나 게임이 표정을 바꿀 때(힌트·칭찬·놀람)는 둘 다 그 자리에 멈춰 정면을 본다. 말하는 쪽(멍이)은 손을 흔든다.
// 걷는 위치는 화면 다시 그리기 없이 transform으로만 바꾼다(성능). 둘이 너무 겹치지 않게 서로 떨어진 곳을 목적지로 고른다.
import { useEffect, useRef, useState } from 'react';
import { Dog, type Mood, type Kind } from './Dog';
import { useDogMood } from './useDogMood';
import { Voice } from '../audio/voice';
import { charTalk } from './talk';
import './dogstrip.css';

const SPEED = 70;                  // px/초
const PAUSE: [number, number] = [1200, 3600];   // 목적지에서 쉬는 시간(ms)
const APART = 110;                 // 두 친구 사이 최소 거리(px)

type Pos = Record<Kind, number>;

function Walker({ kind, mood, attention, track, pos, start, onTap, label, paused }:
  { kind: Kind; mood: Mood; attention: boolean; track: React.RefObject<HTMLDivElement | null>; pos: React.RefObject<Pos>; start: number; onTap?: () => void; label: string; paused: boolean }) {
  const walkerRef = useRef<HTMLDivElement>(null);
  const [gait, setGait] = useState<'stand' | 'left' | 'right'>('stand');
  const attRef = useRef(attention);
  useEffect(() => { attRef.current = attention; }, [attention]);
  const pausedRef = useRef(paused);
  useEffect(() => { pausedRef.current = paused; }, [paused]);

  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const tr = track.current, wk = walkerRef.current;
    if (!tr || !wk) return;
    const other: Kind = kind === 'dog' ? 'cat' : 'dog';
    let x = 0, target = 0, pauseUntil = performance.now() + 800 + start * 1200, last = performance.now(), raf = 0, nap: ReturnType<typeof setTimeout> | undefined, cur: typeof gait = 'stand';
    const maxX = () => Math.max(0, tr.clientWidth - wk.offsetWidth);
    x = maxX() * start; target = x;
    const set = (g: typeof gait) => { if (g !== cur) { cur = g; setGait(g); } };
    const loop = (t: number) => {
      // 멈춤: 프레임마다 돌지 않고 0.25초마다 확인만
      if (pausedRef.current) { set('stand'); last = t; nap = setTimeout(() => { raf = requestAnimationFrame(loop); }, 250); return; }
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      const mx = maxX();
      if (x > mx) x = mx;
      if (attRef.current || reduce) {
        set('stand');
        pauseUntil = t + 900;   // 말이 끝나도 잠깐 그대로 서 있다가 다시 걷기
      } else if (t < pauseUntil) {
        set('stand');
      } else if (Math.abs(target - x) < 2) {
        pauseUntil = t + PAUSE[0] + Math.random() * (PAUSE[1] - PAUSE[0]);
        // 다음 목적지: 너무 가깝지 않고, 다른 친구와도 떨어진 곳
        let n = Math.random() * mx, guard = 0;
        while ((Math.abs(n - x) < mx * 0.2 || Math.abs(n - (pos.current?.[other] ?? -999)) < APART) && guard++ < 12) n = Math.random() * mx;
        target = n;
        set('stand');
      } else {
        const d = Math.sign(target - x);
        x += d * Math.min(Math.abs(target - x), SPEED * dt);
        set(d > 0 ? 'right' : 'left');
      }
      if (pos.current) pos.current[kind] = x;
      wk.style.transform = `translateX(${x}px)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); clearTimeout(nap); };
  }, [kind, start, track, pos]);

  return (
    <div className={`dog-walker ${kind}${gait === 'stand' ? '' : ` walking ${gait}`}`} ref={walkerRef}>
      <Dog kind={kind} mood={mood} onTap={onTap} label={label} talkWithVoice className="strip-dog" />
    </div>
  );
}

/** onTap: 멍이를 눌렀을 때 게임이 따로 할 일(표정 등). 누르면 멍이·냥이는 언제나 혼잣말 한 줄(talk.ts). */
export function DogStrip({ mood, onTap, label = '강아지 친구 멍이', paused = false }: { mood: Mood; onTap?: () => void; label?: string; paused?: boolean }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const pos = useRef<Pos>({ dog: 0, cat: 0 });
  const [talking, setTalking] = useState(false);
  const [catTalking, setCatTalking] = useState(false);
  const cat = useDogMood();
  // 해설은 다른 사람 목소리: 멍이·냥이는 가만히
  useEffect(() => Voice.onSpeaking(on => { const who = Voice.speaker; setTalking(on && who !== 'story'); setCatTalking(on && who === 'cat'); }), []);
  const attention = talking || mood !== 'idle';
  // 말하는데 게임이 특별한 표정을 주지 않았으면 말하는 쪽이 손을 흔든다(안내·멍이 목소리 = 멍이, 냥이 목소리 = 냥이).
  const dogMood: Mood = mood !== 'idle' ? mood : talking && !catTalking ? 'wave' : 'idle';
  const catMood: Mood = cat.mood !== 'idle' ? cat.mood : catTalking ? 'wave' : mood;
  return (
    <div className={`dog-track${paused ? ' frozen' : ''}`} ref={trackRef}>
      <Walker kind="dog" mood={dogMood} attention={attention} track={trackRef} pos={pos} start={0.3} onTap={() => { onTap?.(); charTalk('dog'); }} label={label} paused={paused} />
      <Walker kind="cat" mood={catMood} attention={attention || cat.mood !== 'idle'} track={trackRef} pos={pos} start={0.7} paused={paused}
        onTap={() => { cat.flash('happy', 1400); charTalk('cat'); }} label="고양이 친구 냥이" />
    </div>
  );
}
