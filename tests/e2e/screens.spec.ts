// 화면 배치: 테마·그림이 많아져도 iPad 가로 화면(1366×1024) 안에 다 보이는지
import { expect, test, type Locator, type Page } from '@playwright/test';

const inView = async (page: Page, loc: Locator) => {
  const vp = page.viewportSize()!;
  for (const b of await loc.evaluateAll(els => els.map(e => e.getBoundingClientRect().toJSON() as DOMRect))) {
    expect(b.top).toBeGreaterThanOrEqual(0);
    expect(b.left).toBeGreaterThanOrEqual(0);
    expect(b.bottom).toBeLessThanOrEqual(vp.height);
    expect(b.right).toBeLessThanOrEqual(vp.width);
  }
};

test('홈의 테마 카드가 모두 화면 안에 보인다', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  const cards = page.locator('.theme-card');
  await expect(cards.first()).toBeVisible();
  expect(await cards.count()).toBeGreaterThanOrEqual(4);
  await inView(page, cards);
});

test('그림이 6장을 넘는 테마는 6장씩 쪽으로 넘긴다', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  // 그림이 가장 많은 테마를 고른다(명화 17장)
  const counts = await page.evaluate(async () => {
    const c = await (await fetch('content.json')).json() as { themes: { id: string; pictures: { hidden?: boolean }[] }[] };
    return c.themes.map(t => t.pictures.filter(p => !p.hidden).length);
  });
  const idx = counts.indexOf(Math.max(...counts));
  const total = counts[idx];
  test.skip(total <= 6, '그림이 6장 넘는 테마가 없음');
  await page.locator('.theme-card').nth(idx).click({ force: true });
  const pics = page.locator('.pic-card');
  await expect(pics).toHaveCount(6);
  await inView(page, pics);
  await inView(page, page.locator('.pic-turn'));
  const first = await pics.first().getAttribute('aria-label');
  await page.locator('.pic-turn.next').click({ force: true });
  await expect(pics.first()).not.toHaveAttribute('aria-label', first!);
  // 끝까지 넘기면 처음으로 돌아온다
  const pages = Math.ceil(total / 6);
  for (let i = 1; i < pages; i++) await page.locator('.pic-turn.next').click({ force: true });
  await expect(pics.first()).toHaveAttribute('aria-label', first!);
  await expect(page.locator('.pic-dots span')).toHaveCount(pages);
});
