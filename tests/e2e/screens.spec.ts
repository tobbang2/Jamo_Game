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
  await expect(page.locator('.theme-card')).toHaveCount(5);
  for (const n of ['동물', '식물', '해수변', '인물', '풍경']) await expect(page.locator(`.theme-card[aria-label="${n}"]`)).toBeVisible();
  await inView(page, page.locator('.theme-card'));
  await page.locator('.back-btn').click({ force: true });
  await page.locator('.group-card.g-creative').click({ force: true });
  const cards = page.locator('.theme-card');
  expect(await cards.count()).toBeGreaterThanOrEqual(4);
  await inView(page, cards);
});

test('그림이 6장을 넘는 테마는 6장씩 쪽으로 넘긴다', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  // 그림이 가장 많은 테마를 고른다(명화 주제마다 12장)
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

test('고르기 화면에 명화 배경, 멍이·냥이를 누르면 자기 목소리로 혼잣말을 겹치지 않게 한다', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  // 홈 배경(모네) — 그림 파일이 실제로 불러와지는지
  const bg = await page.locator('.home .backdrop').evaluate(e => getComputedStyle(e).backgroundImage);
  expect(bg).toContain('select-bg.webp');
  expect((await page.request.get(bg.match(/url\("?([^")]+)"?\)/g)!.pop()!.replace(/^url\("?|"?\)$/g, ''))).ok()).toBe(true);

  // 멍이를 12번(한 바퀴) 누르면 12줄이 모두 한 번씩, 모두 멍이 목소리
  const dog = page.locator('.home-pets .dog:not(.is-cat)');
  const said: string[] = [];
  for (let i = 0; i < 12; i++) {
    await dog.click();
    await page.waitForTimeout(80);
    said.push(await page.evaluate(() => { const v = (window as unknown as { __voice: { log: { text: string }[]; speaker: string } }).__voice; return v.speaker + '|' + v.log.at(-1)!.text; }));
  }
  expect(said.every(s => s.startsWith('dog|'))).toBe(true);
  expect(new Set(said).size).toBe(12);
  // 냥이는 냥이 목소리
  await page.locator('.home-pets .dog.is-cat').click();
  await page.waitForTimeout(80);
  expect(await page.evaluate(() => (window as unknown as { __voice: { speaker: string } }).__voice.speaker)).toBe('cat');

  // 그림 고르기에도 배경
  await page.locator('.group-card').first().click();
  await page.locator('.theme-card').first().click();
  await expect(page.locator('.pictures .backdrop')).toBeVisible();
});
