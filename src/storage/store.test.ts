// 저장 안전 규칙(00-plan 10.1) 시험: 읽기 오류·모르는 형식·잠금이 기록을 지키는지
import { describe, expect, it } from 'vitest';
import { createSaver, defaultData, loadFrom, migrate, recordFind, recordJigsaw, addUsage, type Kv } from './store';

const memKv = (init: Record<string, unknown> = {}) => {
  const m = new Map(Object.entries(init));
  const kv: Kv & { m: Map<string, unknown>; failGet: boolean; failSet: boolean } = {
    m, failGet: false, failSet: false,
    async get(k) { if (kv.failGet) throw new Error('Connection to Indexed Database server lost'); return m.get(k); },
    async set(k, v) { if (kv.failSet) throw new Error('write failed'); m.set(k, structuredClone(v)); },
  };
  return kv;
};
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

describe('불러오기', () => {
  it('기록이 없으면 empty + 기본값', async () => {
    const r = await loadFrom(memKv());
    expect(r.status).toBe('empty');
    expect(r.data).toEqual(defaultData());
  });

  it('읽기 오류는 기록 없음과 다르다(error)', async () => {
    const kv = memKv({ save: { ...defaultData(), pictures: { a: { jigsaw: { done: 3, best: 12, lastAt: 1 } } } } });
    kv.failGet = true;
    const r = await loadFrom(kv);
    expect(r.status).toBe('error');
  });

  it('모르는 schema는 원본을 따로 보관하고 unreadable', async () => {
    const future = { schema: 9, secret: 'keep me' };
    const kv = memKv({ save: future });
    const r = await loadFrom(kv, 1234);
    expect(r.status).toBe('unreadable');
    expect(kv.m.get('save-unreadable-1234')).toEqual(future);
    expect(kv.m.get('save')).toEqual(future);   // 아직 덮어쓰지 않음
  });

  it('원본 보관에 실패하면 error(덮어쓰지 않게)', async () => {
    const kv = memKv({ save: 'garbage' });
    kv.failSet = true;
    const r = await loadFrom(kv);
    expect(r.status).toBe('error');
  });

  it('schema 1의 빠진 칸은 기본값으로 채운다', () => {
    const d = migrate({ schema: 1, settings: { voice: false } });
    expect(d?.settings.voice).toBe(false);
    expect(d?.settings.traySide).toBe('right');
    expect(d?.modes.jigsaw.step).toBe(defaultData().modes.jigsaw.step);
    expect(d?.pictures).toEqual({});
  });

  it('schema 1 → 3: 기록은 그대로, 숨긴 그림 목록이 생긴다', () => {
    const v1 = { schema: 1, settings: { voice: true }, modes: { jigsaw: { step: 3, sinceChange: 1, history: [], changes: [] } }, pictures: { a: { jigsaw: { done: 2, best: 12, lastAt: 5 } } }, usage: { '2026-12-01': 60000 } };
    const d = migrate(v1)!;
    expect(d.schema).toBe(3);
    expect(d.settings.hiddenPictures).toEqual([]);
    expect(d.modes.jigsaw.step).toBe(3);
    expect(d.pictures.a.jigsaw?.done).toBe(2);
    expect(d.usage['2026-12-01']).toBe(60000);
  });

  it('숨긴 그림 목록이 깨져 있으면 문자열만 남긴다', () => {
    expect(migrate({ schema: 2, settings: { hiddenPictures: 'x' } })!.settings.hiddenPictures).toEqual([]);
    expect(migrate({ schema: 2, settings: { hiddenPictures: ['a', 3, null, 'b'] } })!.settings.hiddenPictures).toEqual(['a', 'b']);
  });
});

describe('저장 잠금', () => {
  it('잠겨 있으면 저장하지 않는다(읽기 오류 뒤 기본값이 기록을 덮는 일 방지)', async () => {
    const real = { ...defaultData(), pictures: { a: { jigsaw: { done: 5, best: 12, lastAt: 1 } } } };
    const kv = memKv({ save: real });
    const s = createSaver(kv, 5);
    s.save(defaultData());
    await wait(20); await s.flush();
    expect(kv.m.get('save')).toEqual(real);
  });

  it('풀면 저장한다', async () => {
    const kv = memKv();
    const s = createSaver(kv, 5);
    s.unlock();
    const d = { ...defaultData(), usage: { '2026-11-30': 1000 } };
    s.save(d);
    await wait(20);
    expect(kv.m.get('save')).toEqual(d);
  });

  it('쓰기 실패는 기억하고 다음 flush에서 다시 시도', async () => {
    const kv = memKv();
    const s = createSaver(kv, 1000);
    s.unlock();
    kv.failSet = true;
    s.save(defaultData());
    await s.flush();
    expect(s.lastError).toMatch(/write failed/);
    kv.failSet = false;
    await s.flush();
    expect(kv.m.get('save')).toEqual(defaultData());
    expect(s.lastError).toBeNull();
  });
});

describe('기록', () => {
  it('직소 기록: 횟수·최대 조각·가장 큰 조각 수에서의 최단 시간', () => {
    let p = recordJigsaw({}, 'bunny', 6, 50000, 1);
    p = recordJigsaw(p, 'bunny', 12, 90000, 2);
    p = recordJigsaw(p, 'bunny', 12, 80000, 3);
    p = recordJigsaw(p, 'bunny', 6, 20000, 4);
    expect(p.bunny.jigsaw).toEqual({ done: 4, best: 12, lastAt: 4, bestMs: 80000 });
  });

  it('놀이 시간은 날짜별, 120일만', () => {
    let u: Record<string, number> = {};
    const t0 = new Date(2026, 0, 1).getTime();
    for (let i = 0; i < 130; i++) u = addUsage(u, 1000, t0 + i * 86400000);
    expect(Object.keys(u)).toHaveLength(120);
  });

  it('schema 2 → 3: 직소 기록은 그대로, 찾기 놀이 기록을 더할 수 있다', () => {
    const v2 = { schema: 2, settings: { hiddenPictures: ['x'] }, pictures: { a: { jigsaw: { done: 1, best: 6, lastAt: 1 } } } };
    const d = migrate(v2)!;
    expect(d.schema).toBe(3);
    expect(d.settings.hiddenPictures).toEqual(['x']);
    let p = recordFind(d.pictures, 'a', 'spotdiff', 30_000, 5);
    p = recordFind(p, 'a', 'spotdiff', 20_000, 6);
    expect(p.a.jigsaw?.best).toBe(6);
    expect(p.a.spotdiff).toEqual({ done: 2, lastAt: 6, bestMs: 20_000 });
    expect(p.a.seek).toBeUndefined();
  });
});
