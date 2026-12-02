// 효과음: 파일 없이 Web Audio로 합성(오프라인·용량 0). 오답음은 부드럽게.
import { audio } from './context';

let enabled = true;
export const setSfxEnabled = (v: boolean) => { enabled = v; };

function note(f: number, t = 0, d = 0.25, o: { type?: OscillatorType; to?: number; slide?: number; vol?: number; a?: number } = {}) {
  const a = audio();
  if (!a || !enabled) return;
  try {
    const { ctx } = a, T = ctx.currentTime + t, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(f, T);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, T + (o.slide ?? d));
    g.gain.setValueAtTime(0.0001, T);
    g.gain.exponentialRampToValueAtTime(o.vol ?? 0.25, T + (o.a ?? 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, T + d);
    osc.connect(g); g.connect(a.out); osc.start(T); osc.stop(T + d + 0.05);
  } catch { /* 무시 */ }
}
/** 짧은 잡음 터짐(필터로 모양을 잡아 '철컥'·'톡' 같은 기계 소리) */
function noise(t: number, d: number, o: { type: BiquadFilterType; f: number; q?: number; vol: number; to?: number }) {
  const a = audio();
  if (!a || !enabled) return;
  try {
    const { ctx } = a, T = ctx.currentTime + t, n = Math.ceil(ctx.sampleRate * d);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;   // 빠르게 사그라드는 잡음
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf; f.type = o.type; f.Q.value = o.q ?? 1;
    f.frequency.setValueAtTime(o.f, T); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, T + d);
    g.gain.setValueAtTime(o.vol, T);
    src.connect(f); f.connect(g); g.connect(a.out); src.start(T); src.stop(T + d + 0.02);
  } catch { /* 무시 */ }
}
const bell = (f: number, t = 0, d = 0.6, v = 0.22) => { note(f, t, d, { vol: v }); note(f * 2, t, d * 0.6, { vol: v * 0.3 }); note(f * 3.01, t, d * 0.35, { vol: v * 0.1 }); };

export const Sfx = {
  pop: () => note(520, 0, 0.12, { to: 900, slide: 0.08, vol: 0.18, type: 'triangle' }),
  pick: () => note(620, 0, 0.13, { to: 940, vol: 0.16, type: 'triangle' }),
  /** 조각이 제자리에 '철컥'(2026-12-02 보호자 요청: 너무 조용해 밋밋함): 두 번 맞물리는 금속 딸깍 + 낮은 쿵 + 작은 반짝 */
  snap: () => {
    noise(0, 0.035, { type: 'bandpass', f: 3200, q: 2.5, vol: 0.55 });          // 철
    note(190, 0, 0.09, { to: 120, vol: 0.28, type: 'triangle' });              // 쿵(몸통)
    noise(0.055, 0.05, { type: 'bandpass', f: 2200, q: 3, vol: 0.7, to: 1400 }); // 컥
    note(140, 0.055, 0.12, { to: 90, vol: 0.3, type: 'sine' });
    bell(1568, 0.1, 0.28, 0.08);                                                // 맞았다는 작은 반짝
  },
  /** 미술관 방을 넘길 때 작은 발소리 두 번 */
  step: () => { noise(0, 0.06, { type: 'lowpass', f: 500, vol: 0.5 }); noise(0.16, 0.06, { type: 'lowpass', f: 460, vol: 0.45 }); },
  thunk: () => note(240, 0, 0.1, { to: 170, vol: 0.14, type: 'triangle' }),
  /** 오답: 놀라지 않을 만큼 작고 둥근 소리 */
  softNo: () => { note(392, 0, 0.16, { vol: 0.12, type: 'sine' }); note(330, 0.12, 0.2, { vol: 0.1, type: 'sine' }); },
  hint: () => { bell(1046, 0, 0.3, 0.1); bell(1318, 0.12, 0.35, 0.1); },
  /** 하나 맞혔을 때: 짧게(바로 뒤에 낱말 소리가 나오므로 겹치지 않게) */
  ok: () => { bell(784, 0, 0.22, 0.16); bell(1175, 0.09, 0.3, 0.16); },
  /** 또링: 찾았다!(듀오링고 정답음처럼 밝게 두 번 올라가는 소리, 2026-12-02 보호자 요청) */
  found: () => {
    const tone = (f: number, t: number, d: number, v: number) => { note(f, t, d, { vol: v, type: 'triangle', a: 0.004 }); note(f * 2, t, d * 0.5, { vol: v * 0.35, a: 0.004 }); note(f * 3, t, d * 0.25, { vol: v * 0.12, a: 0.004 }); };
    tone(1046.5, 0, 0.16, 0.3);      // 또(도6)
    tone(1568, 0.085, 0.42, 0.32);   // 링(솔6)
    note(2093, 0.085, 0.3, { vol: 0.05 });
  },
  /** 띠링: 새 문제가 나왔다는 짧은 알림(낱말보다 먼저) */
  ting: () => { bell(1318, 0, 0.25, 0.14); bell(1760, 0.1, 0.4, 0.14); },
  dingdong: () => { bell(784, 0, 0.5, 0.24); bell(659, 0.2, 0.5, 0.24); bell(1047, 0.4, 1, 0.26); },
  sparkle: () => { for (let i = 0; i < 5; i++) bell(1500 + Math.random() * 1500, i * 0.06, 0.28, 0.06); },
  fanfare: () => {
    [523, 659, 784, 1047].forEach((f, i) => bell(f, i * 0.12, 0.5, 0.22));
    bell(1319, 0.52, 1.2, 0.22); bell(1568, 0.52, 1.2, 0.14);
    for (let i = 0; i < 6; i++) bell(1800 + Math.random() * 1600, 0.75 + i * 0.09, 0.3, 0.06);
  },
  /** 냥이: 짧고 귀여운 '야옹'(올라갔다 내려오는 음 + 모음처럼 변하는 필터) */
  meow: () => {
    const a = audio();
    if (!a || !enabled) return;
    try {
      const { ctx } = a, T = ctx.currentTime, D = 0.42;
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(620, T); o.frequency.linearRampToValueAtTime(880, T + D * 0.35); o.frequency.exponentialRampToValueAtTime(520, T + D);
      v.frequency.value = 7; vg.gain.value = 14; v.connect(vg); vg.connect(o.frequency);   // 살짝 떨리는 소리
      f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(900, T); f.frequency.linearRampToValueAtTime(1700, T + D * 0.4); f.frequency.linearRampToValueAtTime(1000, T + D);
      g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(0.22, T + 0.05); g.gain.setValueAtTime(0.22, T + D * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, T + D);
      o.connect(f); f.connect(g); g.connect(a.out); o.start(T); v.start(T); o.stop(T + D + 0.05); v.stop(T + D + 0.05);
    } catch { /* 무시 */ }
  },
  woof: () => {
    const a = audio();
    if (!a || !enabled) return;
    try {
      const { ctx } = a, T = ctx.currentTime;
      [0, 0.22].forEach(dt => {
        const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(520, T + dt); o.frequency.exponentialRampToValueAtTime(300, T + dt + 0.14);
        f.type = 'bandpass'; f.Q.value = 2.4; f.frequency.setValueAtTime(1100, T + dt);
        g.gain.setValueAtTime(0.0001, T + dt); g.gain.exponentialRampToValueAtTime(0.3, T + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, T + dt + 0.16);
        o.connect(f); f.connect(g); g.connect(a.out); o.start(T + dt); o.stop(T + dt + 0.2);
      });
    } catch { /* 무시 */ }
  },
};
