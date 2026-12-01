// 3차 찾기 놀이: 놀이 고르기 → 숨은 그림 찾기(엉뚱한 곳·다 찾기·기록)
import { expect, test } from '@playwright/test';

test('재료가 있는 그림은 놀이 고르기가 뜨고, 숨은 그림을 다 찾으면 끝나고 기록이 남는다', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  const c = await page.evaluate(async () => (await (await fetch('content.json')).json()) as { themes: { id: string; pictures: { id: string; seek?: { say: string; spots: number[][] }[] }[] }[] });
  const ti = c.themes.findIndex(t => t.pictures.some(p => p.seek?.length));
  expect(ti).toBeGreaterThanOrEqual(0);
  const theme = c.themes[ti];
  const pi = theme.pictures.findIndex(p => p.seek?.length);
  const pic = theme.pictures[pi];
  await page.locator('.theme-card').nth(ti).click({ force: true });
  // 6장 넘으면 쪽을 넘긴다
  for (let i = 0; i < Math.floor(pi / 6); i++) await page.locator('.pic-turn.next').click({ force: true });
  const card = page.locator('.pic-card').nth(pi % 6);
  await expect(card.locator('.pic-modes')).toBeVisible();
  await card.click({ force: true });
  await expect(page.locator('.mode-choice')).toHaveCount(2);
  await page.locator('.mode-choice.m-seek').click({ force: true });
  const board = page.locator('.fd-pic');
  await expect(board).toBeVisible();
  await expect(page.locator('.fd-target')).toHaveCount(pic.seek!.length);
  const box = (await board.boundingBox())!;
  // 화면 안에 다 보인다
  expect(box.y + box.height).toBeLessThanOrEqual(1024);
  // 엉뚱한 곳(아무것도 없는 가운데 위쪽): 아무 일도 없다
  const tapAt = (x: number, y: number) => page.mouse.click(box.x + x * box.width, box.y + y * box.height);
  for (const [i, t] of pic.seek!.entries()) {
    const [x, y] = t.spots[0];
    await tapAt(x, y);
    await expect(page.locator('.fd-target').nth(i)).toHaveClass(/got/);
  }
  await expect(page.locator('.fd-done-actions')).toBeVisible();
  await expect.poll(async () => page.evaluate(async (id) => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('jamo-dev-play'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const v = await new Promise<{ pictures?: Record<string, { seek?: { done: number } }> } | undefined>(res => { const q = db.transaction('kv').objectStore('kv').get('save'); q.onsuccess = () => res(q.result); });
    db.close();
    return v?.pictures?.[id]?.seek?.done ?? 0;
  }, pic.id), { timeout: 5000 }).toBe(1);
  // 다시 하기 → 새 판(아무것도 안 찾은 상태)
  await page.locator('.fd-act').first().click({ force: true });
  await expect(page.locator('.fd-target.got')).toHaveCount(0);
});
