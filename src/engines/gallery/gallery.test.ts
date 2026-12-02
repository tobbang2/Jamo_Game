import { describe, expect, it } from 'vitest';
import { frameOf, isNew, startRoom } from './gallery';

describe('미술관', () => {
  it('액자는 가장 많이 맞춘 조각 수로 자란다', () => {
    expect(frameOf(undefined)).toBe('empty');
    expect(frameOf(0)).toBe('empty');
    expect([6, 12].map(frameOf)).toEqual(['wood', 'wood']);
    expect([20, 24].map(frameOf)).toEqual(['silver', 'silver']);
    expect([35, 48].map(frameOf)).toEqual(['gold', 'gold']);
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
