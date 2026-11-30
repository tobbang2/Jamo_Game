// 색종이·별·하트. 정해진 시간만 그리고 멈춘다(오래된 iPad 배터리·발열 고려).
const COLORS = ['#FF8A7A', '#FFCF4D', '#4FD1AE', '#74C0FC', '#B9A2FF', '#FF9FCB', '#ffffff'];
type Kind = 'star' | 'heart' | 'dot' | 'rib';
interface P { k: Kind; x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; c: string; life: number; age: number }

export function runConfetti(cv: HTMLCanvasElement, ms: number): () => void {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  const W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * d; cv.height = H * d;
  const x = cv.getContext('2d');
  if (!x) return () => {};
  const parts: P[] = [];
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  const burst = (n: number) => {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), sp = rnd(5, 14);
      parts.push({ k: pick<Kind>(['star', 'heart', 'dot', 'rib', 'star']), x: W / 2 + rnd(-40, 40), y: H * 0.42 + rnd(-30, 30),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - rnd(3, 7), r: rnd(7, 14), rot: rnd(0, 6), vr: rnd(-0.2, 0.2), c: pick(COLORS), life: rnd(120, 200), age: 0 });
    }
  };
  const star = (r: number) => { x.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = (i * Math.PI) / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); };
  burst(110);
  const t2 = setTimeout(() => burst(50), 700);
  const t0 = performance.now();
  let raf = 0, run = true;
  const loop = () => {
    if (!run) return;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    for (let i = parts.length - 1; i >= 0; i--) if (parts[i].age >= parts[i].life) parts.splice(i, 1);
    for (const p of parts) {
      p.age++; p.vy += 0.28; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      x.setTransform(d, 0, 0, d, p.x * d, p.y * d); x.rotate(p.rot); x.globalAlpha = Math.min(1, (p.life - p.age) / 30);
      x.fillStyle = p.c; x.strokeStyle = '#3B2A4F'; x.lineWidth = 2.5;
      if (p.k === 'star') { star(p.r); x.fill(); x.stroke(); }
      else if (p.k === 'heart') { const r = p.r; x.beginPath(); x.moveTo(0, r * 0.35); x.bezierCurveTo(-r * 1.2, -r * 0.4, -r * 0.5, -r * 1.2, 0, -r * 0.45); x.bezierCurveTo(r * 0.5, -r * 1.2, r * 1.2, -r * 0.4, 0, r * 0.35); x.fill(); x.stroke(); }
      else if (p.k === 'dot') { x.beginPath(); x.arc(0, 0, p.r * 0.55, 0, 7); x.fill(); x.stroke(); }
      else { x.fillRect(-p.r * 0.9, -p.r * 0.3, p.r * 1.8, p.r * 0.6); x.strokeRect(-p.r * 0.9, -p.r * 0.3, p.r * 1.8, p.r * 0.6); }
    }
    x.globalAlpha = 1;
    if (performance.now() - t0 < ms || parts.length) raf = requestAnimationFrame(loop);
  };
  loop();
  return () => { run = false; cancelAnimationFrame(raf); clearTimeout(t2); };
}
