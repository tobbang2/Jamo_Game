// 직소 엔진 시험: 격자, 자르기 결정성·맞물림, 놓기 판정, 회전, 조각끼리 붙기, 쟁반 표시
import { isSmooth, newAdaptive, updateAdaptive, type RoundResult } from '../adaptive';
import { describe, expect, it } from 'vitest';
import { GRIDS, choicesAround, gridFor, maxStepFor } from './grid';
import { cutPuzzle, pieceEdges, piecePath, puzzleSeed, knobExtent, toSvgPath } from './cut';
import { createBoard, dropOnBoard, homeOf, isComplete, pick, piecePos, placedCount, returnToTray, rotate, visibleTray, hintGroup } from './board';
import { DEFAULT_RULES, STAGES, jigsawAdaptive, rulesFor, type JigsawRules } from './presets';
import { progressKey, validSnapshot, type JigsawSnapshot } from './resume';

const rules = (o: Partial<JigsawRules> = {}): JigsawRules => ({ ...DEFAULT_RULES, ...o });
const make = (pieces = 12, r: JigsawRules = rules(), id = 'bunny') => {
  const g = gridFor(pieces);
  const seed = puzzleSeed(id, pieces, r.cutStyle);
  const pz = cutPuzzle(g.cols, g.rows, r.cutStyle, seed);
  return { pz, s: createBoard(pz, r, seed) };
};

describe('격자', () => {
  it('모든 격자는 4:3에 가깝게 정사각형 조각(가로세로 비 0.85~1.15)', () => {
    for (const g of GRIDS) {
      expect(g.cols * g.rows).toBe(g.pieces);
      const cellAspect = (4 / g.cols) / (3 / g.rows);
      expect(cellAspect).toBeGreaterThan(0.85);
      expect(cellAspect).toBeLessThan(1.15);
    }
  });
  it('선택지 3개: 지금 단계를 가운데로, 그림 최대를 넘지 않게', () => {
    expect(choicesAround(1, 24)).toEqual({ pieces: [6, 12, 20], recommended: 12 });
    expect(choicesAround(0, 24)).toEqual({ pieces: [6, 12, 20], recommended: 6 });
    expect(choicesAround(5, 24)).toEqual({ pieces: [12, 20, 24], recommended: 24 });
    expect(choicesAround(2, 12)).toEqual({ pieces: [6, 12], recommended: 12 });
    expect(maxStepFor(35)).toBe(4);
    // 아이 나이 상한: 그림이 80·108을 버텨도 35까지만
    expect(maxStepFor(108)).toBe(4);
    expect(maxStepFor(80, 108)).toBe(7);
    expect(choicesAround(8, 108)).toEqual({ pieces: [20, 24, 35], recommended: 35 });
  });
  it('조각 수에 맞는 규칙: 12는 새싹, 20은 잎(12개씩), 35는 꽃, 63은 나무', () => {
    expect(rulesFor(12)).toBe(STAGES[0].rules);
    expect(rulesFor(20).trayShow).toBe(12);
    expect(rulesFor(35)).toBe(STAGES[2].rules);
    expect(rulesFor(63).rotation).toBe('tap90');
  });
  it('성장 단계 프리셋의 조각 수는 모두 격자에 있다', () => {
    for (const st of STAGES) for (const p of st.pieces) expect(() => gridFor(p)).not.toThrow();
  });
});

describe('자르기', () => {
  it('같은 씨앗 → 같은 조각, 다른 그림 → 다른 조각', () => {
    const a = cutPuzzle(4, 3, 'classic', puzzleSeed('bunny', 12, 'classic'));
    const b = cutPuzzle(4, 3, 'classic', puzzleSeed('bunny', 12, 'classic'));
    const c = cutPuzzle(4, 3, 'classic', puzzleSeed('house', 12, 'classic'));
    expect(a).toEqual(b);
    expect(JSON.stringify(a.h)).not.toEqual(JSON.stringify(c.h));
  });

  it('이웃 조각의 맞닿은 변은 정확히 같은 곡선(반대 방향)', () => {
    for (const style of ['classic', 'soft', 'irregular', 'square'] as const) {
      const pz = cutPuzzle(5, 4, style, 42);
      const cw = 100, ch = 93;
      for (const p of pz.pieces) {
        const [, right, bottom] = pieceEdges(pz, p, cw, ch);
        if (p.col < pz.cols - 1) {
          const nb = pz.pieces[p.id + 1];
          const left = pieceEdges(pz, nb, cw, ch)[3];
          expect([...left].reverse()).toEqual(right);
        }
        if (p.row < pz.rows - 1) {
          const nb = pz.pieces[p.id + pz.cols];
          const top = pieceEdges(pz, nb, cw, ch)[0];
          expect([...top].reverse()).toEqual(bottom);
        }
      }
    }
  });

  it('테두리 변은 평평하고, 혹은 여백 안에 들어간다', () => {
    const pz = cutPuzzle(4, 3, 'classic', 7);
    const cw = 120, ch = 120, ext = knobExtent('classic') * 120;
    for (const p of pz.pieces) {
      const pts = pieceEdges(pz, p, cw, ch).flat();
      for (const [x, y] of pts) {
        expect(x).toBeGreaterThanOrEqual(p.col * cw - ext - 1e-6);
        expect(x).toBeLessThanOrEqual((p.col + 1) * cw + ext + 1e-6);
        expect(y).toBeGreaterThanOrEqual(p.row * ch - ext - 1e-6);
        expect(y).toBeLessThanOrEqual((p.row + 1) * ch + ext + 1e-6);
      }
      if (p.row === 0) expect(pieceEdges(pz, p, cw, ch)[0].every(([, y]) => y === 0)).toBe(true);
    }
  });

  it('경로 명령: 네모 조각은 직선 4개, 클래식 안쪽 조각은 곡선', () => {
    const sq = cutPuzzle(3, 2, 'square', 1);
    expect(piecePath(sq, sq.pieces[0], 100, 100).filter(c => c[0] === 'L')).toHaveLength(4);
    const cl = cutPuzzle(3, 2, 'classic', 1);
    const mid = piecePath(cl, cl.pieces[1], 100, 100);
    expect(mid.filter(c => c[0] === 'C').length).toBeGreaterThanOrEqual(9);
    expect(toSvgPath(mid).startsWith('M0 0')).toBe(true);
  });
});

describe('놓기', () => {
  it('정답 자리 근처(snap 안)면 쏙, 정확한 자리로', () => {
    const { s } = make();
    const gid = s.tray[0];
    const h = homeOf(s, gid);
    const r = dropOnBoard(s, gid, h.x + 0.3 / s.cols, h.y - 0.1 / s.rows, rules());
    expect(r.outcome).toBe('placed');
    const g = r.state.groups.find(x => x.id === gid)!;
    expect([g.x, g.y, g.placed, g.inTray]).toEqual([h.x, h.y, true, false]);
    expect(r.state.firstPick).toBe(true);
  });

  it('엉뚱한 곳이면 쟁반으로 돌아가고 오답 1회', () => {
    const { s } = make();
    const gid = s.tray[0];
    const h = homeOf(s, gid);
    const r = dropOnBoard(s, gid, h.x > 0.5 ? 0.1 : 0.9, h.y, rules());
    expect(r.outcome).toBe('wrong');
    expect(r.state.wrong).toBe(1);
    expect(r.state.groups.find(x => x.id === gid)!.inTray).toBe(true);
    expect(r.state.firstPick).toBe(false);
  });

  it('흩뿌림(scattered)이면 판 위에 그대로 둔다(오답 아님)', () => {
    const { s } = make(12, rules({ tray: 'scattered' }));
    const gid = s.tray[0];
    const r = dropOnBoard(s, gid, 0.02, 0.02, rules({ tray: 'scattered' }));
    expect(r.outcome === 'loose' || r.outcome === 'placed').toBe(true);
    if (r.outcome === 'loose') expect(r.state.wrong).toBe(0);
  });

  it('모두 놓으면 완성', () => {
    let { s } = make(6);
    for (const gid of [...s.tray]) { const h = homeOf(s, gid); s = dropOnBoard(s, gid, h.x, h.y, rules()).state; }
    expect(placedCount(s)).toBe(6);
    expect(isComplete(s)).toBe(true);
  });

  it('쟁반으로 내려놓기는 오답이 아니다', () => {
    const { s } = make();
    const t = returnToTray(pick(s, s.tray[0]), s.tray[0]);
    expect(t.wrong).toBe(0);
    expect(t.groups.find(g => g.id === s.tray[0])!.z).toBe(1);
  });
});

describe('회전(엔진은 지원, 1차 프리셋에서는 꺼 둠)', () => {
  const R = rules({ rotation: 'tap90' });
  it('회전이 틀리면 자리에 맞아도 안 들어가고, 바로 돌리면 들어간다', () => {
    const { s } = make(12, R);
    const gid = s.tray[0];
    let st = s;
    st = { ...st, groups: st.groups.map(g => (g.id === gid ? { ...g, rot: 90 } : g)) };
    const h = homeOf(st, gid);
    expect(dropOnBoard(st, gid, h.x, h.y, R).outcome).toBe('wrong');
    st = rotate(rotate(rotate(st, gid, R), gid, R), gid, R);
    expect(st.groups.find(g => g.id === gid)!.rot).toBe(0);
    expect(dropOnBoard(st, gid, h.x, h.y, R).outcome).toBe('placed');
  });
  it('회전 없음 규칙이면 돌지 않는다', () => {
    const { s } = make();
    expect(rotate(s, s.tray[0], rules())).toBe(s);
    expect(s.groups.every(g => g.rot === 0)).toBe(true);
  });
  it('회전한 묶음 안 조각의 위치는 기준 조각을 중심으로 돈다', () => {
    const { s } = make(12);
    const g = { ...s.groups[0], pieces: [0, 1], x: 0.5, y: 0.5, rot: 90 };
    const p = piecePos(s, g, 1);
    // 오른쪽 이웃(칸 너비 1/4 = 정사각 비율 1/3)이 90° 돌면 아래로(칸 높이 1/3)
    expect(p.x).toBeCloseTo(0.5, 6);
    expect(p.y).toBeCloseTo(0.5 + 1 / 3, 6);
  });
});

describe('조각끼리 붙기(엔진은 지원, 숲 단계에서 켬)', () => {
  const R = rules({ tray: 'scattered', join: true });
  it('이웃 조각을 맞는 자리 근처에 놓으면 한 묶음이 된다', () => {
    const { s } = make(12, R);
    // 조각 5(가운데)를 판 밖 쪽 아무 데나, 조각 6(오른쪽 이웃)을 그 옆에
    let st = dropOnBoard(s, 5, 0.1, 0.9, R).state;
    expect(st.groups.find(g => g.id === 5)!.placed).toBe(false);
    const want = piecePos(st, st.groups.find(g => g.id === 5)!, 6);
    const r = dropOnBoard(st, 6, want.x + 0.05 / st.cols, want.y, R);
    expect(r.outcome).toBe('joined');
    st = r.state;
    const merged = st.groups.find(g => g.id === 5)!;
    expect(merged.pieces).toEqual([5, 6]);
    expect(st.groups).toHaveLength(11);
    // 합친 묶음을 정답 자리로 → 두 조각 모두 놓임
    const h = homeOf(st, 5);
    st = dropOnBoard(st, 5, h.x, h.y, R).state;
    expect(placedCount(st)).toBe(2);
  });
});

describe('쟁반', () => {
  it('테두리 먼저(edgeFirst)', () => {
    const { pz, s } = make(20, rules({ edgeFirst: true }));
    const border = pz.pieces.filter(p => p.border).length;
    expect(s.tray.slice(0, border).every(id => pz.pieces[id].border)).toBe(true);
  });
  it('trayShow만큼만 보이고, 놓으면 다음 조각이 채워진다', () => {
    const R = rules({ trayShow: 3 });
    let { s } = make(12, R);
    expect(visibleTray(s, R)).toEqual(s.tray.slice(0, 3));
    const gid = s.tray[0], h = homeOf(s, gid);
    s = dropOnBoard(s, gid, h.x, h.y, R).state;
    expect(visibleTray(s, R)).toEqual(s.tray.slice(1, 4));
    expect(hintGroup(s, R)).toBe(s.tray[1]);
  });
  it('같은 씨앗이면 쟁반 순서도 같다(이어서 하기 전제)', () => {
    expect(make().s.tray).toEqual(make().s.tray);
  });
});

describe('직소 자동 조절', () => {
  const round = (size: number, step: number, over: Partial<RoundResult> = {}): RoundResult =>
    ({ mode: 'jigsaw', items: ['a'], size, step, timeMs: 30_000, wrongDrops: 0, hintLevel: 0, listens: 0, firstPickCorrect: true, at: Date.now(), ...over });

  it('추천 단계에서 3판 순조로우면 한 칸 올린다', () => {
    let s = newAdaptive(1);
    for (let i = 0; i < 3; i++) s = updateAdaptive(s, round(12, 1), jigsawAdaptive());
    expect(s.step).toBe(2);
  });

  it('아이 나이 상한(35조각) 위로는 올리지 않는다', () => {
    let s = newAdaptive(4);
    for (let i = 0; i < 5; i++) s = updateAdaptive(s, round(35, 4, { timeMs: 60_000 }), jigsawAdaptive());
    expect(s.step).toBe(4);
  });

  it('조각 수만큼 시간·오답을 봐준다: 12조각 1분 50초·오답 1이면 순조로움, 2분 지나면 아님', () => {
    const o = jigsawAdaptive();
    expect(isSmooth(round(12, 1, { timeMs: 110_000, wrongDrops: 1 }), o)).toBe(true);
    expect(isSmooth(round(12, 1, { timeMs: 125_000 }), o)).toBe(false);
  });

  it('쉬운 조각 수를 고른 판은 추천을 움직이지 않는다', () => {
    let s = newAdaptive(2);
    for (let i = 0; i < 4; i++) s = updateAdaptive(s, round(6, 0), jigsawAdaptive());
    expect(s.step).toBe(2);
  });
});

describe('이어서 하기', () => {
  const pz = cutPuzzle(4, 3, 'classic', 7);
  const fresh = createBoard(pz, DEFAULT_RULES, 7);
  const oneIn = dropOnBoard(fresh, 0, homeOf(fresh, 0).x, homeOf(fresh, 0).y, DEFAULT_RULES).state;
  const snap = (over: Partial<JigsawSnapshot> = {}): JigsawSnapshot =>
    ({ v: 1, picId: 'p', pieces: 12, cutStyle: 'classic', board: oneIn, elapsedMs: 5000, eyes: 0, hintLevel: 0, at: 1, ...over });
  const ok = () => true;

  it('JSON으로 저장했다 읽어도 같은 판으로 되살아난다', () => {
    const back = validSnapshot(JSON.parse(JSON.stringify(snap())), 'p', 'classic', ok);
    expect(back).not.toBeNull();
    expect(placedCount(back!.board)).toBe(1);
    expect(progressKey('p')).toBe('jigsaw:p');
  });

  it('그림·자르기 모양·허락된 조각 수가 다르면 버린다', () => {
    expect(validSnapshot(snap(), 'q', 'classic', ok)).toBeNull();
    expect(validSnapshot(snap(), 'p', 'soft', ok)).toBeNull();
    expect(validSnapshot(snap(), 'p', 'classic', n => n <= 6)).toBeNull();
  });

  it('조각이 빠지거나 겹친 판, 하나도 안 놓은 판, 다 맞춘 판은 버린다', () => {
    const broken = { ...oneIn, groups: oneIn.groups.map((g, i) => (i === 1 ? { ...g, pieces: [0] } : g)) };
    expect(validSnapshot(snap({ board: broken }), 'p', 'classic', ok)).toBeNull();
    expect(validSnapshot(snap({ board: fresh }), 'p', 'classic', ok)).toBeNull();
    let all = fresh;
    for (const g of fresh.groups) { const h = homeOf(all, g.pieces[0]); all = dropOnBoard(all, g.id, h.x, h.y, DEFAULT_RULES).state; }
    expect(isComplete(all)).toBe(true);
    expect(validSnapshot(snap({ board: all }), 'p', 'classic', ok)).toBeNull();
    expect(validSnapshot('garbage', 'p', 'classic', ok)).toBeNull();
  });
});
