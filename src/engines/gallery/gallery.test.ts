import { describe, expect, it } from 'vitest';
import { frameOf, isHung, isNew, jigsawFrame, kindsDone, lastAtOf, startRoom } from './gallery';

describe('미술관', () => {
  it('퍼즐 액자는 가장 많이 맞춘 조각 수로 자란다', () => {
    expect(jigsawFrame(undefined)).toBe('empty');
    expect(jigsawFrame(0)).toBe('empty');
    expect([6, 12].map(jigsawFrame)).toEqual(['wood', 'wood']);
    expect([20, 24].map(jigsawFrame)).toEqual(['silver', 'silver']);
    expect([35, 48].map(jigsawFrame)).toEqual(['gold', 'gold']);
  });
  it('아무 놀이든 하나 끝내면 걸리고, 다른 놀이를 더 하면 자란다', () => {
    expect(frameOf(undefined)).toBe('empty');
    expect(isHung({})).toBe(false);
    expect(frameOf({ seek: { done: 1, lastAt: 5 } })).toBe('wood');
    expect(isHung({ spotdiff: { done: 1 } })).toBe(true);
    expect(frameOf({ seek: { done: 2 }, spotdiff: { done: 1 } })).toBe('silver');
    expect(frameOf({ jigsaw: { done: 1, best: 6 }, seek: { done: 1 }, spotdiff: { done: 1 } })).toBe('gold');
    expect(kindsDone({ jigsaw: { done: 1, best: 6 }, seek: { done: 0 } })).toBe(1);
  });
  it('퍼즐을 많이 맞추면 놀이 가짓수와 상관없이 그 액자 이상', () => {
    expect(frameOf({ jigsaw: { done: 1, best: 35 } })).toBe('gold');
    expect(frameOf({ jigsaw: { done: 1, best: 20 }, seek: { done: 1 } })).toBe('silver');
  });
  it('가장 최근에 끝낸 시각은 놀이 어느 것이든', () => {
    expect(lastAtOf({ jigsaw: { lastAt: 3 }, seek: { lastAt: 9 } })).toBe(9);
    expect(lastAtOf({})).toBeUndefined();
  });
  it('지난번에 본 뒤 완성한 그림만 새로 걸림, 처음 오는 날은 반짝이지 않음', () => {
    expect(isNew(200, 100)).toBe(true);
    expect(isNew(50, 100)).toBe(false);
    expect(isNew(undefined, 100)).toBe(false);
    expect(isNew(200, 0)).toBe(false);
  });
  it('가장 최근에 완성한 그림이 있는 방부터', () => {
    const at: Record<string, number> = { a: 10, d: 30, e: 20 };
    expect(startRoom([['a', 'b'], ['c', 'd'], ['e']], id => at[id])).toBe(1);
    expect(startRoom([['x'], ['y']], () => undefined)).toBe(0);
  });
});
