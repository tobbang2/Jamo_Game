// 보호자 확인: "보호자" 버튼을 2초 동안 꾹 누르고 있어야 열린다(아이가 우연히 열기 어렵게).
// 5.1차: 시작 화면·집 화면 왼쪽 위. iPad에서 길게 누르면 Safari가 메뉴·글자 선택을 띄우며 터치를 가로채서
// 중간에 취소되던 문제 → 터치를 붙잡고(pointer capture), 길게 누르기 메뉴·확대·스크롤을 막고, 손가락이 조금 움직여도 계속 센다.
import { useEffect, useRef, useState } from 'react';
import './parent.css';

export const HOLD_MS = 2000;
const SLOP = 24;   // 이만큼(px)까지 손가락이 움직여도 취소하지 않는다

export function ParentGate({ onOpen }: { onOpen: () => void }) {
  const [holding, setHolding] = useState(false);
  const [tip, setTip] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const tipT = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const press = useRef<{ id: number; x: number; y: number; at: number } | null>(null);

  useEffect(() => () => { clearTimeout(t.current); clearTimeout(tipT.current); }, []);

  const cancel = (showTip: boolean) => {
    clearTimeout(t.current);
    const p = press.current; press.current = null;
    setHolding(false);
    // 금방 뗐으면 "꾹 눌러 주세요"를 잠깐(보호자에게만 보이는 글자, 소리 없음)
    if (showTip && p && Date.now() - p.at < HOLD_MS) { setTip(true); clearTimeout(tipT.current); tipT.current = setTimeout(() => setTip(false), 1800); }
  };
  const down = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (press.current) return;
    e.preventDefault();
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: Date.now() };
    setHolding(true); setTip(false);
    t.current = setTimeout(() => { press.current = null; setHolding(false); onOpen(); }, HOLD_MS);
  };
  const move = (e: React.PointerEvent) => {
    const p = press.current; if (!p || p.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > SLOP) cancel(false);
  };
  const up = (e: React.PointerEvent) => { if (press.current?.id === e.pointerId) cancel(true); };

  return (
    <button type="button" className={`gate${holding ? ' holding' : ''}${tip ? ' tip' : ''}`} aria-label="보호자 설정 (2초 동안 꾹 누르기)"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => cancel(false)}
      onContextMenu={e => e.preventDefault()} onClick={e => e.preventDefault()}>
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle className="ring-bg" cx="22" cy="22" r="19" />
        <circle className="ring" cx="22" cy="22" r="19" />
        <path d="M22 13.5 l2 .3 .7 2.4 2 .9 2.2-1.2 1.6 1.4 -1.1 2.3 .8 2 2.4.8 .2 2.1 -2.3.9 -.6 2.1 1.3 2.1 -1.5 1.5 -2.2-1.2 -2 .9 -.7 2.4 -2.1.2 -.9-2.3 -2.1-.7 -2.1 1.3 -1.5-1.6 1.2-2.1 -.9-2 -2.4-.8 -.1-2.1 2.3-.9 .7-2.1 -1.3-2.1 1.6-1.5 2.1 1.2 2-.9 .8-2.4 z" fill="currentColor" />
        <circle cx="22" cy="22" r="3.6" fill="#FFFFFF" />
      </svg>
      <span className="gate-label">보호자</span>
      <span className="gate-tip" aria-hidden="true">2초 꾹 눌러 주세요</span>
    </button>
  );
}
