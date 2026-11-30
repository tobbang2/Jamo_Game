// 조각 수를 글자 없이 보여 주는 작은 격자 그림
import { gridFor } from '../engines/jigsaw/grid';

/** 조각 수를 글자 없이: 격자 그림 */
export function MiniGrid({ pieces, size = 44 }: { pieces: number; size?: number }) {
  const { cols, rows } = gridFor(pieces);
  const w = size, h = (size * 3) / 4;
  return (
    <svg className="mini-grid" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
      <rect x="1" y="1" width={w - 2} height={h - 2} rx="4" fill="#fff" stroke="currentColor" strokeWidth="2" />
      {[...Array(cols - 1)].map((_, i) => <line key={`c${i}`} x1={((i + 1) * w) / cols} y1="1" x2={((i + 1) * w) / cols} y2={h - 1} stroke="currentColor" strokeWidth="1.5" />)}
      {[...Array(rows - 1)].map((_, i) => <line key={`r${i}`} x1="1" y1={((i + 1) * h) / rows} x2={w - 1} y2={((i + 1) * h) / rows} stroke="currentColor" strokeWidth="1.5" />)}
    </svg>
  );
}
