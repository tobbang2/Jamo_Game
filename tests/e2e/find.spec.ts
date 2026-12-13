// 3차 찾기 놀이: 놀이 고르기 → 숨은 그림 찾기(엉뚱한 곳·다 찾기·기록)
import { expect, test } from '@playwright/test';
import { openTheme, prefixOf, readKv } from './helpers';

test('재료가 있는 그림은 놀이 고르기가 뜨고, 숨은 그림을 다 찾으면 끝나고 기록이 남는다', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  const c = await page.evaluate(async () => (await (await fetch('content.json')).json()) as { themes: { id: string; name: string; group: string; pictures: { id: string; seek?: { say: string; spots: number[][] }[] }[] }[] });
  const ti = c.themes.findIndex(t => t.pictures.some(p => p.seek?.length));
  expect(ti).toBeGreaterThanOrEqual(0);
  const theme = c.themes[ti];
  const pi = theme.pictures.findIndex(p => p.seek?.length);
  const pic = theme.pictures[pi];
  await openTheme(page, theme);
  // 6장 넘으면 쪽을 넘긴다
  for (let i = 0; i < Math.floor(pi / 6); i++) await page.locator('.pic-turn.next').click({ force: true });
  const card = page.locator('.pic-card').nth(pi % 6);
  await expect(card.locator('.pic-modes')).toBeVisible();
  await card.click({ force: true });
  await expect(page.locator('.mode-choice')).toHaveCount(2);
  // 숨은 그림 찾기가 메인(2026-12-13): 맨 앞, 퍼즐보다 크다
  await expect(page.locator('.mode-choice').first()).toHaveClass(/m-seek/);
  const seekBox = (await page.locator('.mode-choice.m-seek').boundingBox())!;
  const jigBox = (await page.locator('.mode-choice.m-jigsaw').boundingBox())!;
  expect(seekBox.width).toBeGreaterThan(jigBox.width * 1.15);
  expect(seekBox.x).toBeLessThan(jigBox.x);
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
  // 기록(갈래마다 저장 이름이 다르다: dev/next/stable)
  const prefix = await prefixOf(page);
  await expect.poll(async () => {
    const save = await readKv(page, `${prefix}play`, 'save') as { pictures?: Record<string, { seek?: { done: number } }> } | undefined;
    return save?.pictures?.[pic.id]?.seek?.done ?? 0;
  }, { timeout: 5000 }).toBe(1);
  // 다시 하기 → 새 판(아무것도 안 찾은 상태)
  await page.locator('.fd-act').first().click({ force: true });
  await expect(page.locator('.fd-target.got')).toHaveCount(0);
});

test('명화는 위 막대의 펼친 책 단추로 이야기를 듣고, 어디를 눌러도 바로 멈춘다. 찾을 것은 위 가운데', async ({ page }) => {
  await page.goto('/');
  // 해설 녹음이 아직 없으므로 녹음 없는 해설도 보이게(보호자 미리 듣기 스위치)
  await page.evaluate(async () => { const v = (await (await fetch('version.json')).json()) as { prefix: string }; localStorage.setItem(`${v.prefix}story-all`, '1'); });
  await page.reload();
  await page.locator('.start-btn').click({ force: true });
  const c = await page.evaluate(async () => (await (await fetch('content.json')).json()) as { themes: { id: string; name: string; group: string; pictures: { id: string; story?: string; seek?: unknown[] }[] }[] });
  const theme = c.themes.find(t => t.group === 'art' && t.pictures.some(p => p.seek?.length && p.story))!;
  const pi = theme.pictures.findIndex(p => p.seek?.length && p.story);
  const pic = theme.pictures[pi];
  await openTheme(page, theme);
  for (let i = 0; i < Math.floor(pi / 6); i++) await page.locator('.pic-turn.next').click({ force: true });
  await page.locator('.pic-card').nth(pi % 6).click({ force: true });
  await page.locator('.mode-choice.m-seek').click({ force: true });
  await expect(page.locator('.fd-pic')).toBeVisible();
  // 찾을 것 띠는 화면 가운데(±60px)
  const tb = (await page.locator('.fd-targets').boundingBox())!;
  expect(Math.abs(tb.x + tb.width / 2 - 1366 / 2)).toBeLessThan(60);
  // 이야기
  await page.locator('.story-btn').click();
  await expect(page.locator('.story-pop')).toBeVisible();
  // 녹음 묶음(해설 8MB)을 읽어 오는 동안 기록이 조금 늦게 남을 수 있어 기다린다
  await expect.poll(() => page.evaluate(() => { const v = (window as unknown as { __voice: { log: { text: string }[]; speaker: string } }).__voice; return { text: v.log.at(-1)?.text, who: v.speaker }; }), { timeout: 8000 })
    .toEqual({ text: pic.story, who: 'story' });
  // 아무 데나 누르면 닫힌다(그 뒤 그림 터치가 다시 된다)
  await page.mouse.click(60, 980);
  await expect(page.locator('.story-pop')).toHaveCount(0);
});

test('녹음이 없는 해설은 이야기 단추를 숨긴다', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  const c = await page.evaluate(async () => (await (await fetch('content.json')).json()) as { themes: { id: string; name: string; group: string; pictures: { id: string; story?: string; seek?: unknown[] }[] }[] });
  const theme = c.themes.find(t => t.group === 'art' && t.pictures.some(p => p.seek?.length && p.story))!;
  const pi = theme.pictures.findIndex(p => p.seek?.length && p.story);
  const recorded = await page.evaluate(s => (window as unknown as { __voice: { recorded: (t: string) => boolean } }).__voice.recorded(s), theme.pictures[pi].story!);
  await openTheme(page, theme);
  for (let i = 0; i < Math.floor(pi / 6); i++) await page.locator('.pic-turn.next').click({ force: true });
  await page.locator('.pic-card').nth(pi % 6).click({ force: true });
  await page.locator('.mode-choice.m-seek').click({ force: true });
  await expect(page.locator('.fd-pic')).toBeVisible();
  await expect(page.locator('.story-btn')).toHaveCount(recorded ? 1 : 0);
});

test('창작 그림에는 이야기 단추가 없다', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  const c = await page.evaluate(async () => (await (await fetch('content.json')).json()) as { themes: { id: string; name: string; group: string; pictures: { id: string; seek?: unknown[] }[] }[] });
  const theme = c.themes.find(t => t.group === 'creative' && t.pictures.some(p => p.seek?.length))!;
  const pi = theme.pictures.findIndex(p => p.seek?.length);
  await openTheme(page, theme);
  for (let i = 0; i < Math.floor(pi / 6); i++) await page.locator('.pic-turn.next').click({ force: true });
  await page.locator('.pic-card').nth(pi % 6).click({ force: true });
  await page.locator('.mode-choice.m-seek').click({ force: true });
  await expect(page.locator('.fd-pic')).toBeVisible();
  await expect(page.locator('.story-btn')).toHaveCount(0);
});
