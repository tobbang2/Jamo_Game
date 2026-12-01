import { describe, expect, it } from 'vitest';
import { emptyBag, nextTalk, validBag, type TalkBag } from './bag';
import { DOG_TALK, CAT_TALK, L, norm } from '../../audio/lines';

/** 결정적 난수(시험용) */
const lcg = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

describe('혼잣말 주머니', () => {
  it('한 바퀴 안에서는 모든 줄이 한 번씩, 겹치지 않는다', () => {
    let bag: TalkBag = emptyBag();
    const rand = lcg(7);
    for (let round = 0; round < 5; round++) {
      const got: number[] = [];
      for (let i = 0; i < 12; i++) { const r = nextTalk(bag, 12, rand); got.push(r.index); bag = r.bag; }
      expect(new Set(got).size).toBe(12);
    }
  });
  it('바퀴가 바뀌는 자리에서도 같은 말을 연달아 하지 않는다', () => {
    for (let seed = 1; seed < 300; seed++) {
      let bag: TalkBag = emptyBag(), prev = -1;
      const rand = lcg(seed);
      for (let i = 0; i < 40; i++) { const r = nextTalk(bag, 5, rand); expect(r.index).not.toBe(prev); prev = r.index; bag = r.bag; }
    }
  });
  it('줄이 하나면 그 줄만', () => {
    const r = nextTalk(emptyBag(), 1);
    expect(r.index).toBe(0);
    expect(nextTalk(r.bag, 1).index).toBe(0);
  });
  it('저장된 주머니가 지금 줄 수와 안 맞으면 새로 섞는다', () => {
    expect(validBag({ left: [0, 1, 11], last: 2 }, 12)).toBe(true);
    expect(validBag({ left: [0, 12], last: 2 }, 12)).toBe(false);
    expect(validBag({ left: [1, 1], last: 0 }, 12)).toBe(false);
    expect(validBag(null, 12)).toBe(false);
    const r = nextTalk({ left: [20, 21], last: 30 }, 4, lcg(3));
    expect(r.index).toBeLessThan(4);
    expect(r.bag.left.length).toBe(3);
  });
  it('멍이·냥이·안내 문장이 서로 겹치지 않는다(녹음 열쇠가 문장)', () => {
    const all = [...DOG_TALK, ...CAT_TALK, ...Object.values(L).filter((v): v is string => typeof v === 'string')].map(norm);
    expect(new Set(all).size).toBe(all.length);
    expect(DOG_TALK.length).toBeGreaterThanOrEqual(8);
    expect(CAT_TALK.length).toBeGreaterThanOrEqual(8);
  });
});
