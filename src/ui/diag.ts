// 진단(00-plan 7.8): 보호자의 "좀 느린 것 같아요"를 숫자로 바꾼다. 켜져 있을 때만 화면에 보이고, 기기 밖으로 보내지 않는다.
// - 끄는 동안 프레임 간격(놓친 프레임 = 25ms 넘는 간격)
// - 조각 자르기 시간, 조각 캔버스 메모리 어림
export interface DiagState {
  dragFrames: number; dropped: number; worstMs: number; fps: number;
  cutMs: number; pieces: number; canvasMB: number; startMs: number;
}
let s: DiagState = { dragFrames: 0, dropped: 0, worstMs: 0, fps: 0, cutMs: 0, pieces: 0, canvasMB: 0, startMs: 0 };
const ls = new Set<(d: DiagState) => void>();
const emit = () => ls.forEach(f => f(s));
export const onDiag = (f: (d: DiagState) => void) => { ls.add(f); f(s); return () => { ls.delete(f); }; };
export const diagState = () => s;

let raf = 0, last = 0, t0 = 0, frames = 0;
/** 끌기 시작: 프레임 재기 */
export function dragStart() {
  cancelAnimationFrame(raf);
  last = t0 = performance.now(); frames = 0;
  const tick = (t: number) => {
    const dt = t - last; last = t; frames++;
    s = { ...s, dragFrames: s.dragFrames + 1, dropped: s.dropped + (dt > 25 ? 1 : 0), worstMs: Math.max(s.worstMs, Math.round(dt)) };
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
}
export function dragEnd() {
  cancelAnimationFrame(raf);
  const ms = performance.now() - t0;
  if (ms > 200) s = { ...s, fps: Math.round((frames * 1000) / ms) };
  emit();
}
export function reportCut(o: { cutMs: number; pieces: number; canvasBytes: number; startMs: number }) {
  s = { ...s, cutMs: Math.round(o.cutMs), pieces: o.pieces, canvasMB: +(o.canvasBytes / 1048576).toFixed(1), startMs: Math.round(o.startMs) };
  emit();
}
export function resetDrag() { s = { ...s, dragFrames: 0, dropped: 0, worstMs: 0, fps: 0 }; emit(); }

// 브라우저 시험에서 읽을 수 있게(앱 동작에는 영향 없음)
if (typeof window !== 'undefined') (window as unknown as { __diag?: () => DiagState }).__diag = () => s;
