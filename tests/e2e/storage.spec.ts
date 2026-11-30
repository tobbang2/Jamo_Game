// 저장 경계(00-plan 3장): 한글게임(hangul-*)과 같은 주소라도 서로의 기록·캐시를 건드리지 않는다
import { expect, test } from '@playwright/test';
import { prefixOf, readKv, solve, startPuzzle } from './helpers';

test('한글게임 기록·캐시는 그대로, 이 앱의 저장 이름은 모두 접두어로 시작', async ({ page }) => {
  await page.goto('/');
  // 한글게임 데이터 흉내(같은 주소에 이미 있다고 가정)
  const hangulSave = { schema: 4, settings: { voice: true }, games: { puzzle: { step: 3 } }, words: {}, usage: { '2026-11-30': 123000 } };
  await page.evaluate(async save => {
    await new Promise<void>((res, rej) => {
      const r = indexedDB.open('hangul-play', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('artworks', { keyPath: 'id' }); };
      r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'); t.objectStore('kv').put(save, 'save'); t.oncomplete = () => { r.result.close(); res(); }; };
      r.onerror = () => rej(r.error);
    });
    localStorage.setItem('hangul-play/v1', 'legacy');
    localStorage.setItem('hangul-error-log', '[]');
    const c = await caches.open('hangul-play-abc123');
    await c.put('/Hangeul_game/index.html', new Response('hangul'));
    const v = await caches.open('hangul-voice-v9');
    await v.put('/Hangeul_game/audio/pack-words.mp3', new Response('mp3'));
  }, hangulSave);
  await page.reload();
  await startPuzzle(page, 6);
  await solve(page);
  await page.waitForTimeout(800);

  expect(await readKv(page, 'hangul-play', 'save')).toEqual(hangulSave);
  const after = await page.evaluate(async () => ({
    ls: Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])),
    caches: await caches.keys(),
    dbs: (await indexedDB.databases()).map(d => d.name),
  }));
  expect(after.ls['hangul-play/v1']).toBe('legacy');
  expect(after.caches).toEqual(expect.arrayContaining(['hangul-play-abc123', 'hangul-voice-v9']));
  const prefix = await prefixOf(page);
  // 이 앱이 만든 것은 모두 접두어로 시작
  for (const k of Object.keys(after.ls)) if (!k.startsWith('hangul-')) expect(k.startsWith(prefix)).toBe(true);
  for (const k of after.caches) if (!k.startsWith('hangul-')) expect(k.startsWith(prefix)).toBe(true);
  for (const n of after.dbs) if (n && !n.startsWith('hangul-')) expect(n.startsWith(prefix)).toBe(true);
  expect(after.dbs).toContain(`${prefix}play`);
});
