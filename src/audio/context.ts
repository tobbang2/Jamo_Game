// 앱 전체가 함께 쓰는 Web Audio 컨텍스트. iOS는 사용자 터치 안에서 깨워야 한다.
let ctx: AudioContext | null = null;
let out: GainNode | null = null;

export function audio(): { ctx: AudioContext; out: GainNode } | null {
  return ctx && out ? { ctx, out } : null;
}

export function unlockAudio() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      out = ctx.createGain();
      out.gain.value = 0.7;
      out.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state !== 'running') void ctx.resume();
    const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();
    s.buffer = b; s.connect(ctx.destination); s.start(0);
  } catch { /* 소리가 안 나도 놀이는 계속 */ }
}

export function resumeAudio() {
  if (ctx && ctx.state !== 'running') void ctx.resume().catch(() => {});
}
