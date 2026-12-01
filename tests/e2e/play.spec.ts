// 놀이 흐름: 처음부터 완성까지, 엉뚱한 곳에 놓기, 기록 저장
import { expect, test } from '@playwright/test';
import { drag, homeOf, prefixOf, readKv, solve, startPuzzle, state } from './helpers';

test('6조각을 끝까지 맞추면 완성 화면이 나오고 기록이 남는다', async ({ page }) => {
  await page.goto('/');
  await startPuzzle(page, 6);
  await expect(page.locator('.jg-progress span')).toHaveCount(6);
  await solve(page);
  await expect(page.locator('.jigsaw.is-done')).toBeVisible();
  await expect(page.locator('.jg-done-actions')).toBeVisible({ timeout: 5000 });
  await expect(page.locator('.jg-progress span.on')).toHaveCount(6);
  // 기록(0.3초 모아서 저장)
  const prefix = await prefixOf(page);
  await expect.poll(async () => {
    const save = await readKv(page, `${prefix}play`, 'save') as { pictures?: Record<string, { jigsaw?: { done: number; best: number } }> } | undefined;
    // 첫 테마의 첫 그림을 했다(그림 목록이 바뀌어도 시험이 깨지지 않게 id는 묻지 않는다)
    const done = Object.values(save?.pictures ?? {}).map(p => p.jigsaw).filter(j => j && j.done > 0);
    return done.length === 1 ? done[0] : undefined;
  }).toMatchObject({ done: 1, best: 6 });
});

test('판 위 엉뚱한 곳에 놓으면 쟁반으로 돌아가고 오답 1회, 쟁반에 놓으면 오답 아님', async ({ page }) => {
  await page.goto('/');
  await startPuzzle(page, 12);
  const s0 = await state(page);
  const gid = s0.tray[0];
  const home = await homeOf(page, gid);
  const lay = await page.evaluate(() => (window as unknown as { __jamo: { layout: () => { board: { x: number; y: number; w: number; h: number } } } }).__jamo.layout());
  // 정답과 판 반대쪽 끝
  const wrong = { x: home.x < lay.board.x + lay.board.w / 2 ? lay.board.x + lay.board.w - 60 : lay.board.x + 60, y: home.y };
  await drag(page, gid, wrong);
  let s = await state(page);
  expect(s.wrong).toBe(1);
  expect(s.groups.find(g => g.id === gid)!.inTray).toBe(true);
  // 위 막대 쪽(판 밖)에 놓기: 오답 아님
  await drag(page, gid, { x: 700, y: 40 });
  s = await state(page);
  expect(s.wrong).toBe(1);
  // 정답 자리
  await drag(page, gid, home);
  s = await state(page);
  expect(s.groups.find(g => g.id === gid)!.placed).toBe(true);
  await expect(page.locator('.jg-progress span.on')).toHaveCount(1);
});

test('다시 하기·조각 더 많이 버튼', async ({ page }) => {
  await page.goto('/');
  await startPuzzle(page, 6);
  await solve(page);
  await page.locator('.jg-act.jg-more').click();
  await page.waitForFunction(() => (window as unknown as { __jamo?: { state: () => { groups: unknown[] } } }).__jamo?.state()?.groups.length === 12);
  await expect(page.locator('.jg-progress span')).toHaveCount(12);
});
