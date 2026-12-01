// 직소 조각 층 조종(React 밖). 화면(JigsawScreen)은 이 클래스를 만들고, 터치를 넘기고, 알림을 받아 위 막대·완성 화면만 그린다.
// - 조각마다 div 하나(바깥: 위치·회전·크기 transform, 안쪽: 흔들기·통통). transform만 바꾼다.
// - 끌기 위치는 pointermove에서 기억만 하고 requestAnimationFrame에서 한 번 적용한다(00-plan 7.6).
// - 손가락 하나만(첫 포인터). 집기는 조각 모양 안을 눌렀을 때(쟁반에서는 작은 조각이라 몸통 상자 안도 허용).
// - 판 위 엉뚱한 곳: 살짝 흔들리고 쟁반으로(오답, 작은 소리). 쟁반·막대 위에 놓기: 그냥 쟁반으로(오답 아님).
import { Sfx } from '../../audio/sfx';
import { dragEnd, dragStart, reportCut, resetDrag } from '../../ui/diag';
import { loadBitmap } from '../../content/art';
import type { Picture } from '../../content/types';
import { gridFor } from '../../engines/jigsaw/grid';
import { cutPuzzle, knobExtent, puzzleSeed, type Puzzle } from '../../engines/jigsaw/cut';
import { createBoard, dropOnBoard, hintGroup, homeOf, isComplete, pick, placedCount, returnToTray, rotate, visibleTray, type BoardState, type Group } from '../../engines/jigsaw/board';
import type { JigsawRules } from '../../engines/jigsaw/presets';
import type { JigsawSnapshot } from '../../engines/jigsaw/resume';
import { drawBoard, drawFull, hit, release, renderPieces, shadowOf, type Rendered } from './render';
import { inside, layout, type Layout } from './layout';

export interface JigsawResult { timeMs: number; wrong: number; firstPick: boolean; eyes: number; hintLevel: number }

export interface JigsawEvents {
  onLayout(l: Layout): void;
  onPlaced(n: number): void;
  onDragging(v: boolean): void;
  /** 첫 조각이 들어갔을 때 등 마스코트 반응 */
  onCheer(kind: 'first'): void;
  onComplete(r: JigsawResult): void;
  /** 판 위에 놓을 때마다(이어서 하기 저장용). 다 맞추면 부르지 않는다 */
  onProgress?(s: JigsawSnapshot): void;
}

export interface JigsawEls { stage: HTMLElement; layer: HTMLElement; board: HTMLCanvasElement; glow: HTMLElement }

/** 이보다 작은 조각은 집을 때 손가락 위로 띄운다(00-plan 7.6) */
const LIFT_BELOW = 130;
const TAP_MOVE = 8, TAP_MS = 250;

interface Drag { gid: number; pid: number; lx: number; ly: number; s: number; lift: number; x0: number; y0: number; t0: number; moved: boolean; px: number; py: number }

export class JigsawController {
  private pz: Puzzle | null = null;
  private img: ImageBitmap | null = null;
  private rend: Rendered | null = null;
  private lay: Layout | null = null;
  private board: BoardState | null = null;
  private els = new Map<number, HTMLDivElement>();
  private slotOf = new Map<number, number>();
  private drag: Drag | null = null;
  private raf = 0;
  private t0 = 0;
  private eyes = 0;
  private hintLevel = 0;
  private idleAt = 0;
  private hintGid = -1;
  private hintTimer: ReturnType<typeof setInterval> | undefined;
  private resizeTimer: ReturnType<typeof setTimeout> | undefined;
  private done = false;
  private disposed = false;
  private readonly seed: number;
  private readonly el: JigsawEls;
  private readonly pic: Picture;
  private readonly pieces: number;
  private readonly rules: JigsawRules;
  private readonly side: 'right' | 'left';
  private readonly ev: JigsawEvents;
  private readonly resume: JigsawSnapshot | null;

  constructor(el: JigsawEls, pic: Picture, pieces: number, rules: JigsawRules, side: 'right' | 'left', ev: JigsawEvents, resume: JigsawSnapshot | null = null) {
    this.el = el; this.pic = pic; this.pieces = pieces; this.rules = rules; this.side = side; this.ev = ev;
    this.seed = puzzleSeed(pic.id, pieces, rules.cutStyle);
    // 이어서 하기: 같은 그림·조각 수·자르기 모양일 때만(App이 validSnapshot으로 확인해서 넘긴다)
    this.resume = resume && resume.picId === pic.id && resume.pieces === pieces && resume.cutStyle === rules.cutStyle ? resume : null;
  }

  /* ---------- 준비 ---------- */
  async start(): Promise<void> {
    resetDrag();
    await this.build(false);
    if (this.disposed) return;
    this.t0 = this.idleAt = performance.now();
    if (this.resume) { this.t0 -= this.resume.elapsedMs; this.eyes = this.resume.eyes; this.hintLevel = this.resume.hintLevel; }
    if (this.rules.hintAfterSec) this.hintTimer = setInterval(() => this.hintTick(), 1000);
    window.addEventListener('resize', this.onResize);
  }

  dispose() {
    this.disposed = true;
    clearInterval(this.hintTimer);
    clearTimeout(this.resizeTimer);
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    if (this.drag) dragEnd();
    release(this.rend, this.el.board);
    this.img?.close?.();
    this.el.layer.replaceChildren();
  }

  private onResize = () => {
    clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => { if (!this.drag && !this.done && !this.disposed) void this.build(true); }, 200);
  };

  private async build(keepBoard: boolean) {
    const t0 = performance.now();
    const grid = gridFor(this.pieces);
    this.img ??= await loadBitmap(this.pic.art);
    if (this.disposed) return;
    this.pz ??= cutPuzzle(grid.cols, grid.rows, this.rules.cutStyle, this.seed);
    if (!keepBoard || !this.board) this.board = this.resume ? structuredClone(this.resume.board) : createBoard(this.pz, this.rules, this.seed);
    const shown = this.rules.trayShow === 'all' ? this.pieces : Math.min(this.rules.trayShow, this.pieces);
    const { stage } = this.el;
    this.lay = layout(stage.clientWidth, stage.clientHeight, this.side, grid.cols, grid.rows, knobExtent(this.rules.cutStyle), shown);
    release(this.rend);
    this.rend = renderPieces(this.img, this.pz, this.lay.board.w, this.lay.board.h);
    drawBoard(this.el.board, this.img, this.pz, this.lay.board.w, this.lay.board.h, this.rules.ghost);
    this.el.layer.replaceChildren();
    this.els.clear();
    for (const grp of this.board.groups) {
      const el = document.createElement('div');
      el.className = 'grp';
      el.dataset.gid = String(grp.id);
      const inner = document.createElement('div');
      inner.className = 'grp-in';
      for (const pid of grp.pieces) {
        const pa = this.rend.pieces[pid];
        const { dx, dy } = this.offset(grp, pid);
        pa.canvas.className = 'pc';
        pa.canvas.style.left = `${dx - this.lay.cw / 2 - pa.m}px`;
        pa.canvas.style.top = `${dy - this.lay.ch / 2 - pa.m}px`;
        inner.appendChild(pa.canvas);
      }
      el.appendChild(inner);
      this.el.layer.appendChild(el);
      this.els.set(grp.id, el);
    }
    this.positionAll(false);
    this.ev.onLayout(this.lay);
    this.ev.onPlaced(placedCount(this.board));
    reportCut({ cutMs: this.rend.ms, pieces: this.pieces, canvasBytes: this.rend.bytes, startMs: performance.now() - t0 });
  }

  /* ---------- 배치 ---------- */
  private offset(grp: Group, pieceId: number) {
    const b = this.board!, a = grp.pieces[0];
    return { dx: ((pieceId % b.cols) - (a % b.cols)) * this.lay!.cw, dy: (Math.floor(pieceId / b.cols) - Math.floor(a / b.cols)) * this.lay!.ch };
  }

  /** 쟁반 칸 배정: 놓인 조각 자리는 비워 두고, 새로 보이게 된 조각이 빈 칸을 채운다(아이가 보던 조각이 움직이지 않게) */
  private assignSlots() {
    const vis = visibleTray(this.board!, this.rules);
    for (const gid of [...this.slotOf.keys()]) if (!vis.includes(gid)) this.slotOf.delete(gid);
    const used = new Set(this.slotOf.values());
    for (const gid of vis) {
      if (this.slotOf.has(gid)) continue;
      let i = 0; while (used.has(i)) i++;
      this.slotOf.set(gid, i); used.add(i);
    }
  }

  private transformOf(grp: Group): { x: number; y: number; s: number; r: number; hidden: boolean } {
    const L = this.lay!;
    if (grp.inTray) {
      const i = this.slotOf.get(grp.id);
      if (i === undefined) return { x: 0, y: 0, s: 1, r: 0, hidden: true };
      const sl = L.slots[i] ?? L.slots[L.slots.length - 1];
      return { x: sl.x, y: sl.y, s: L.trayScale, r: grp.rot, hidden: false };
    }
    return { x: L.board.x + grp.x * L.board.w, y: L.board.y + grp.y * L.board.h, s: 1, r: grp.rot, hidden: false };
  }

  private static apply(el: HTMLElement, t: { x: number; y: number; s: number; r: number }) {
    el.style.transform = `translate3d(${t.x}px, ${t.y}px, 0) rotate(${t.r}deg) scale(${t.s})`;
  }

  private position(grp: Group, animate: boolean) {
    const el = this.els.get(grp.id); if (!el) return;
    const t = this.transformOf(grp);
    el.style.display = t.hidden ? 'none' : '';
    el.classList.toggle('settle', animate);
    el.classList.toggle('placed', grp.placed);
    el.style.zIndex = String(grp.placed ? 1 : 10 + grp.z);
    JigsawController.apply(el, t);
    if (animate) setTimeout(() => el.classList.remove('settle'), 260);
  }

  private positionAll(animate: boolean) { this.assignSlots(); for (const grp of this.board!.groups) this.position(grp, animate); }

  /* ---------- 힌트: 가만히 있으면 ① 맞출 조각 통통 ② 자리 반짝 ---------- */
  private clearHint() {
    if (this.hintGid >= 0) this.els.get(this.hintGid)?.firstElementChild?.classList.remove('hint-bounce');
    this.hintGid = -1;
    this.el.glow.classList.remove('on');
  }

  private hintTick() {
    if (this.drag || this.done || !this.board || !this.lay) return;
    const idle = (performance.now() - this.idleAt) / 1000;
    const target = hintGroup(this.board, this.rules);
    if (target === null) return;
    if (idle >= this.rules.hintAfterSec && this.hintGid !== target) {
      this.clearHint();
      this.hintGid = target;
      this.els.get(target)?.firstElementChild?.classList.add('hint-bounce');
      this.hintLevel = Math.max(this.hintLevel, 1);
      Sfx.hint();
    }
    const gl = this.el.glow;
    if (idle >= this.rules.hintAfterSec + 10 && !gl.classList.contains('on')) {
      const L = this.lay, h = homeOf(this.board, this.board.groups.find(x => x.id === target)!.pieces[0]);
      gl.style.width = `${L.cw}px`; gl.style.height = `${L.ch}px`;
      gl.style.transform = `translate(${L.board.x + h.x * L.board.w - L.cw / 2}px, ${L.board.y + h.y * L.board.h - L.ch / 2}px)`;
      gl.classList.add('on');
      this.hintLevel = Math.max(this.hintLevel, 2);
    }
  }

  /** 완성 그림 잠깐 보기(위 막대 눈 버튼) */
  peeked() { this.eyes++; this.idleAt = performance.now(); }

  /* ---------- 끌기 ---------- */
  private point(e: PointerEvent) {
    const r = this.el.stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  /** 누른 곳의 묶음: 위에 있는 것부터, 조각 모양 안인지 본다 */
  private findAt(x: number, y: number): number | null {
    const L = this.lay!, list = this.board!.groups
      .filter(grp => !grp.placed && this.els.get(grp.id)?.style.display !== 'none')
      .sort((a, c) => c.z - a.z || Number(a.inTray) - Number(c.inTray));
    let fallback: number | null = null;
    for (const grp of list) {
      const t = this.transformOf(grp);
      const rad = (-t.r * Math.PI) / 180, ux = (x - t.x) / t.s, uy = (y - t.y) / t.s;
      const lx = ux * Math.cos(rad) - uy * Math.sin(rad), ly = ux * Math.sin(rad) + uy * Math.cos(rad);
      for (const pid of grp.pieces) {
        const pa = this.rend!.pieces[pid], { dx, dy } = this.offset(grp, pid);
        if (hit(pa, lx - (dx - L.cw / 2 - pa.m), ly - (dy - L.ch / 2 - pa.m))) return grp.id;
        // 쟁반의 작은 조각: 조각 몸통 상자 안이면 집는다(작은 손가락 배려)
        if (grp.inTray && fallback === null && Math.abs(lx - dx) <= L.cw * 0.55 && Math.abs(ly - dy) <= L.ch * 0.55) fallback = grp.id;
      }
    }
    return fallback;
  }

  /** 손가락이 닿음. 조각을 집었으면 true */
  down(e: PointerEvent): boolean {
    if (this.done || this.drag || !e.isPrimary || !this.board || !this.lay) return false;
    this.idleAt = performance.now();
    const pt = this.point(e);
    const gid = this.findAt(pt.x, pt.y);
    if (gid === null) return false;
    this.clearHint();
    const L = this.lay;
    const grp = this.board.groups.find(x => x.id === gid)!;
    const t = this.transformOf(grp);
    const rad = (-t.r * Math.PI) / 180, ux = (pt.x - t.x) / t.s, uy = (pt.y - t.y) / t.s;
    const lift = Math.min(L.cw, L.ch) < LIFT_BELOW ? L.ch * 0.45 : 0;
    this.drag = { gid, pid: e.pointerId, lx: ux * Math.cos(rad) - uy * Math.sin(rad), ly: ux * Math.sin(rad) + uy * Math.cos(rad), s: 1.06, lift, x0: pt.x, y0: pt.y, t0: performance.now(), moved: false, px: pt.x, py: pt.y };
    this.board = pick(this.board, gid);
    const el = this.els.get(gid)!;
    el.classList.remove('settle');
    el.classList.add('lifted');
    el.style.zIndex = '9999';
    const pa = this.rend!.pieces[grp.pieces[0]];
    const sh = shadowOf(pa);
    if (sh.parentElement !== el.firstElementChild) {
      const { dx, dy } = this.offset(grp, grp.pieces[0]);
      sh.className = 'pc-shadow';
      sh.style.marginLeft = `${dx - L.cw / 2 - pa.m}px`;
      sh.style.marginTop = `${dy - L.ch / 2 - pa.m}px`;
      el.firstElementChild!.prepend(sh);
    }
    Sfx.pick();
    dragStart();
    this.ev.onDragging(true);
    this.follow();
    return true;
  }

  /** 지금 손가락 자리로(프레임마다 한 번) */
  private follow = () => {
    const d = this.drag; if (!d) return;
    const grp = this.board!.groups.find(x => x.id === d.gid)!;
    const a = this.anchor(d, grp.rot, d.moved);
    JigsawController.apply(this.els.get(d.gid)!, { x: a.x, y: a.y, s: d.s, r: grp.rot });
  };

  private anchor(d: Drag, rot: number, lifted: boolean) {
    const rad = (rot * Math.PI) / 180;
    return {
      x: d.px - (d.lx * Math.cos(rad) - d.ly * Math.sin(rad)) * d.s,
      y: d.py - (d.lx * Math.sin(rad) + d.ly * Math.cos(rad)) * d.s - (lifted ? d.lift : 0),
    };
  }

  move(e: PointerEvent) {
    const d = this.drag; if (!d || e.pointerId !== d.pid) return;
    const pt = this.point(e);
    d.px = pt.x; d.py = pt.y;
    if (!d.moved && Math.hypot(pt.x - d.x0, pt.y - d.y0) > TAP_MOVE) d.moved = true;
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(this.follow);
  }

  up(e: PointerEvent) {
    const d = this.drag; if (!d || e.pointerId !== d.pid) return;
    this.drag = null;
    cancelAnimationFrame(this.raf);
    dragEnd();
    this.ev.onDragging(false);
    this.idleAt = performance.now();
    const el = this.els.get(d.gid)!;
    el.classList.remove('lifted');
    const L = this.lay!;
    let b = this.board!;
    const grp = b.groups.find(x => x.id === d.gid)!;
    // 누르기(tap): 회전 규칙이면 돌리고, 아니면 제자리로
    if (!d.moved && performance.now() - d.t0 < TAP_MS) {
      if (this.rules.rotation === 'tap90') { b = rotate(b, d.gid, this.rules); Sfx.pop(); }
      this.board = b;
      this.position(b.groups.find(x => x.id === d.gid)!, true);
      return;
    }
    const a = this.anchor(d, grp.rot, true);
    if (!inside(L.board, d.px, d.py - d.lift, Math.min(L.cw, L.ch) * 0.3)) {
      this.board = returnToTray(b, d.gid);
      this.positionAll(true);
      Sfx.thunk();
      return;
    }
    const r = dropOnBoard(b, d.gid, (a.x - L.board.x) / L.board.w, (a.y - L.board.y) / L.board.h, this.rules);
    this.board = r.state;
    if (!isComplete(r.state)) { const snap = this.snapshot(); if (snap) this.ev.onProgress?.(snap); }
    if (r.outcome === 'placed') {
      Sfx.snap();
      this.positionAll(true);
      const n = placedCount(r.state);
      this.ev.onPlaced(n);
      if (isComplete(r.state)) this.finish();
      else if (n === 1) this.ev.onCheer('first');
    } else if (r.outcome === 'wrong') {
      Sfx.softNo();
      // 그 자리에서 살짝 흔들고 쟁반으로
      const inner = el.firstElementChild as HTMLElement;
      inner.classList.remove('shake'); void inner.offsetWidth; inner.classList.add('shake');
      setTimeout(() => { inner.classList.remove('shake'); if (!this.disposed) this.positionAll(true); }, 280);
    } else {
      this.positionAll(true);
    }
  }

  /* ---------- 완성 ---------- */
  private finish() {
    this.done = true;
    this.clearHint();
    clearInterval(this.hintTimer);
    const r: JigsawResult = { timeMs: Math.round(performance.now() - this.t0), wrong: this.board!.wrong, firstPick: !!this.board!.firstPick, eyes: this.eyes, hintLevel: this.hintLevel };
    setTimeout(() => {
      if (this.disposed) return;
      if (this.img && this.lay) drawFull(this.el.board, this.img, this.lay.board.w, this.lay.board.h);
      this.ev.onComplete(r);
    }, 260);
  }

  /** 이어서 하기용 지금 판. 아직 하나도 안 놓았거나 다 맞췄으면 null */
  snapshot(): JigsawSnapshot | null {
    const b = this.board;
    if (!b || this.done) return null;
    const n = placedCount(b);
    if (n === 0 || isComplete(b)) return null;
    return {
      v: 1, picId: this.pic.id, pieces: this.pieces, cutStyle: this.rules.cutStyle, board: structuredClone(b),
      elapsedMs: Math.round(performance.now() - this.t0), eyes: this.eyes, hintLevel: this.hintLevel, at: Date.now(),
    };
  }

  /* ---------- 시험 도우미(앱 동작과 무관) ---------- */
  debug() {
    return {
      state: () => this.board,
      layout: () => this.lay,
      /** 묶음의 지금 화면 위치(기준 조각 칸 가운데) */
      at: (gid: number) => { const grp = this.board?.groups.find(x => x.id === gid); return grp ? this.transformOf(grp) : null; },
      /** 정답 자리의 화면 위치 */
      home: (gid: number) => { const b = this.board!, h = homeOf(b, b.groups.find(x => x.id === gid)!.pieces[0]); return { x: this.lay!.board.x + h.x * this.lay!.board.w, y: this.lay!.board.y + h.y * this.lay!.board.h }; },
    };
  }
}
