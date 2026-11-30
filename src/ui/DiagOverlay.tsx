// 진단 표시(보호자 화면에서 켬): 화면 오른쪽 아래 작은 글자. 아이 놀이를 가리지 않게 누를 수 없고 작다.
import { useEffect, useState } from 'react';
import { onDiag, type DiagState } from './diag';

export function DiagOverlay() {
  const [d, setD] = useState<DiagState | null>(null);
  useEffect(() => onDiag(setD), []);
  if (!d) return null;
  const pct = d.dragFrames ? Math.round((d.dropped / d.dragFrames) * 1000) / 10 : 0;
  return (
    <div className="diag" aria-hidden="true">
      끌기 {d.fps || '-'}fps · 놓친 프레임 {pct}% · 최악 {d.worstMs}ms<br />
      자르기 {d.cutMs}ms · 시작 {d.startMs}ms · {d.pieces}조각 · 캔버스 {d.canvasMB}MB
    </div>
  );
}
