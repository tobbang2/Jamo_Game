// 화면 배치: 테마·그림이 많아져도 iPad 가로 화면(1366×1024) 안에 다 보이는지
import { expect, test, type Locator, type Page } from '@playwright/test';
import { openTheme } from './helpers';

const inView = async (page: Page, loc: Locator) => {
  const vp = page.viewportSize()!;
  for (const b of await loc.evaluateAll(els => els.map(e => e.getBoundingClientRect().toJSON() as DOMRect))) {
    expect(b.top).toBeGreaterThanOrEqual(0);
    expect(b.left).toBeGreaterThanOrEqual(0);
    expect(b.bottom).toBeLessThanOrEqual(vp.height);
    expect(b.right).toBeLessThanOrEqual(vp.width);
  }
};

test('홈은 큰 갈래(명화·창작) → 테마 카드, 모두 화면 안에 보이고 뒤로 돌아온다', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  const groups = page.locator('.group-card');
  await expect(groups).toHaveCount(2);
  await inView(page, groups);
  await page.locator('.group-card.g-art').click({ force: true });
  await expect(page.locator('.theme-card')).toHaveCount(2);
  await expect(page.locator('.theme-card[aria-label="서양미술"]')).toBeVisible();
  await expect(page.locator('.theme-card[aria-label="동양미술"]')).toBeVisible();
  await page.locator('.back-btn').click({ force: true });
  await page.locator('.group-card.g-creative').click({ force: true });
  const cards = page.locator('.theme-card');
  expect(await cards.count()).toBeGreaterThanOrEqual(4);
  await inView(page, cards);
});

test('그림이 6장을 넘는 테마는 6장씩 쪽으로 넘긴다', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  // 그림이 가장 많은 테마를 고른다(서양미술 15장)
  const counts = await page.evaluate(async () => {
    const c = await (await fetch('content.json')).json() as { themes: { id: string; name: string; group: string; pictures: { hidden?: boolean }[] }[] };
    return c.themes.map(t => ({ name: t.name, group: t.group, n: t.pictures.filter(p => !p.hidden).length }));
  });
  const top = counts.reduce((a, b) => (b.n > a.n ? b : a));
  const total = top.n;
  test.skip(total <= 6, '그림이 6장 넘는 테마가 없음');
  await openTheme(page, top);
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

test('시작 화면: 명화 배경이 보이고, 오른쪽 아래 업데이트 확인이 최신 버전임을 알려 준다', async ({ page }) => {
  const bg = page.waitForResponse(r => r.url().endsWith('/start-bg.webp') && r.ok());
  await page.goto('/');
  await bg;
  await page.waitForFunction(() => navigator.serviceWorker.getRegistration().then(r => !!r?.active), null, { timeout: 30_000 });
  const btn = page.locator('.upd-btn');
  await expect(btn).toBeVisible();
  const b = (await btn.boundingBox())!;
  expect(b.x + b.width).toBeGreaterThan(1366 - 400);
  expect(b.y + b.height).toBeGreaterThan(1024 - 120);
  await btn.click();
  await expect(page.locator('.upd-state')).toContainText('최신 버전이에요', { timeout: 15_000 });
  await expect(page.locator('.upd-state small')).toContainText('버전');
});
