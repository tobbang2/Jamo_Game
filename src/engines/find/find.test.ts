import { describe, expect, it } from 'vitest';
import { FINGER, foundCount, hintTarget, hitSpot, newFind, tapFind } from './find';
import type { Spot } from '../../content/types';

const ladybug: Spot = [0.2, 0.3, 0.02];
const snail: Spot = [0.7, 0.8, 0.03];

describe('찾기 엔진', () => {
  it('자리 반지름 + 손가락 여유 안이면 맞음, 밖이면 아님', () => {
    expect(hitSpot([ladybug], 0.2, 0.3)).toBe(0);
    expect(hitSpot([ladybug], 0.2 + 0.02 + FINGER - 0.001, 0.3)).toBe(0);
    expect(hitSpot([ladybug], 0.2 + 0.02 + FINGER + 0.005, 0.3)).toBe(-1);
    // 세로는 가로세로 비(4:3)를 맞춰 잰다: 높이 비율 0.06 = 너비 비율 0.045(맞음), 0.08 = 0.06(밖)
    expect(hitSpot([ladybug], 0.2, 0.3 + 0.06)).toBe(0);
    expect(hitSpot([ladybug], 0.2, 0.3 + 0.08)).toBe(-1);
    expect(hitSpot([ladybug], 0.2, 0.3 + 0.08, 0.06)).toBe(0);
  });

  it('순서와 상관없이 찾고, 다 찾으면 끝', () => {
    let st = newFind([{ say: '무당벌레', spots: [ladybug] }, { say: '달팽이', spots: [snail] }], 0);
    let r = tapFind(st, 0.7, 0.8, 10);
    expect(r.kind).toBe('found');
    st = r.state;
    expect(foundCount(st)).toBe(1);
    expect(st.doneAt).toBeNull();
    r = tapFind(st, 0.7, 0.8, 20);
    expect(r.kind).toBe('again');
    r = tapFind(st, 0.5, 0.5, 30);
    expect(r.kind).toBe('miss');
    st = r.state;
    expect(st.misses).toBe(1);
    r = tapFind(st, 0.21, 0.31, 40);
    expect(r.kind).toBe('found');
    expect(r.state.doneAt).toBe(40);
    // 끝난 뒤의 누름은 아무 일도 없다
    expect(tapFind(r.state, 0.2, 0.3).kind).toBe('miss');
  });

  it('같은 것이 여러 군데 있으면 아무 데나 찾으면 된다', () => {
    const st = newFind([{ say: '나비', spots: [[0.1, 0.1, 0.02], [0.9, 0.9, 0.02]] }]);
    expect(tapFind(st, 0.9, 0.9).state.doneAt).not.toBeNull();
  });

  it('겹친 자리에서는 아직 못 찾은 것을 먼저 고른다', () => {
    let st = newFind([{ spots: [[0.5, 0.5, 0.05]] }, { spots: [[0.52, 0.5, 0.05]] }]);
    st = tapFind(st, 0.5, 0.5).state;
    const r = tapFind(st, 0.5, 0.5);
    expect(r.kind).toBe('found');
    if (r.kind === 'found') expect(r.index).toBe(1);
  });

  it('힌트는 남은 것 중 가장 큰 자리', () => {
    let st = newFind([{ spots: [ladybug] }, { spots: [snail] }]);
    expect(hintTarget(st)?.index).toBe(1);
    st = tapFind(st, 0.7, 0.8).state;
    expect(hintTarget(st)?.index).toBe(0);
    st = tapFind(st, 0.2, 0.3).state;
    expect(hintTarget(st)).toBeNull();
  });
});
