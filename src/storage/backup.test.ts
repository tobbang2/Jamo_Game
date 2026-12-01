import { describe, expect, it } from 'vitest';
import { APP_ID, FORMAT, backupName, makeBackup, parseBackup } from './backup';
import { defaultData } from './store';
import { cutPuzzle } from '../engines/jigsaw/cut';
import { createBoard, dropOnBoard, homeOf } from '../engines/jigsaw/board';
import { DEFAULT_RULES } from '../engines/jigsaw/presets';
import type { JigsawSnapshot } from '../engines/jigsaw/resume';

const save = () => ({ ...defaultData(), pictures: { a: { jigsaw: { done: 3, best: 12, lastAt: 1 } } } });
const snap = (): JigsawSnapshot => {
  const b0 = createBoard(cutPuzzle(3, 2, 'classic', 1), DEFAULT_RULES, 1);
  const h = homeOf(b0, 0);
  const board = dropOnBoard(b0, 0, h.x, h.y, DEFAULT_RULES).state;
  return { v: 1, picId: 'a', pieces: 6, cutStyle: 'classic', board, elapsedMs: 1, eyes: 0, hintLevel: 0, at: 1 };
};

describe('백업', () => {
  it('내보낸 것을 그대로 다시 읽는다(기록·이어서 하기 판)', () => {
    const f = makeBackup(save(), { 'jigsaw:a': snap() }, 'next', new Date('2026-12-01T09:05:00'));
    expect(f.app).toBe(APP_ID);
    expect(f.format).toBe(FORMAT);
    const r = parseBackup(JSON.stringify(f));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.save.pictures.a.jigsaw?.done).toBe(3);
      expect(Object.keys(r.progress)).toEqual(['jigsaw:a']);
    }
    expect(backupName(new Date('2026-12-01T09:05:00'))).toBe('jamo-backup-20261201-0905.json');
  });

  it('예전 저장 형식(schema 1)의 백업도 지금 형식으로 읽는다', () => {
    const f = { ...makeBackup(save(), {}, 'stable'), save: { ...save(), schema: 1, settings: { voice: false } } };
    const r = parseBackup(JSON.stringify(f));
    expect(r.ok && r.save.schema === 3 && r.save.settings.voice === false && r.save.settings.hiddenPictures.length === 0).toBe(true);
  });

  it('다른 앱·더 새 형식·깨진 파일은 거절하고 이유를 알려 준다', () => {
    expect(parseBackup('{').ok).toBe(false);
    const hangul = parseBackup(JSON.stringify({ app: 'hangul-play', format: 1, save: save() }));
    expect(hangul.ok).toBe(false);
    expect(parseBackup(JSON.stringify({ ...makeBackup(save(), {}, 'x'), format: FORMAT + 1 })).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ ...makeBackup(save(), {}, 'x'), save: { schema: 99 } })).ok).toBe(false);
  });

  it('깨진 이어서 하기 판은 빼고 나머지는 들여온다', () => {
    const f = makeBackup(save(), { 'jigsaw:a': snap(), 'jigsaw:b': { v: 1, picId: 'b' } as unknown as JigsawSnapshot }, 'x');
    const r = parseBackup(JSON.stringify(f));
    expect(r.ok && Object.keys(r.progress)).toEqual(['jigsaw:a']);
  });
});
