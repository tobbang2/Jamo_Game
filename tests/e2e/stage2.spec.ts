// 2차 기능: 이어서 하기, 스티커북, 그림 숨기기, 백업 내보내기·불러오기
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { openFirstTheme, drag, homeOf, solve, startPuzzle, state } from './helpers';

const placedOf = async (page: Page) => (await state(page)).groups.filter(g => g.placed).length;

async function placeTwo(page: Page) {
  for (let i = 0; i < 2; i++) {
    const s = await state(page);
    const gid = s.tray.find(id => s.groups.some(g => g.id === id && g.inTray))!;
    await drag(page, gid, await homeOf(page, gid));
  }
  expect(await placedOf(page)).toBe(2);
}

async function openParent(page: Page) {
  const gate = page.locator('.gate');
  const b = (await gate.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(2200);
  await page.mouse.up();
  await expect(page.locator('.panel')).toBeVisible();
}

test('하다 만 퍼즐은 그림에 고리가 달리고, 누르면 고르기 없이 그 자리에서 잇는다(새로 고쳐도)', async ({ page }) => {
  await page.goto('/');
  await startPuzzle(page, 12);
  await placeTwo(page);
  await page.locator('.jg-bar .home-btn').click({ force: true });
  await openFirstTheme(page);
  const ring = page.locator('.pic-card').first().locator('.pic-resume');
  await expect(ring).toBeVisible();
  // 앱을 새로 열어도 남아 있다
  await page.reload();
  await page.locator('.start-btn').click({ force: true });
  await openFirstTheme(page);
  await expect(ring).toBeVisible();
  await page.locator('.pic-card').first().click({ force: true });
  await expect(page.locator('.choice')).toHaveCount(0);
  await page.waitForFunction(() => !!(window as unknown as { __jamo?: { state: () => unknown } }).__jamo?.state());
  expect(await placedOf(page)).toBe(2);
  await expect(page.locator('.jg-progress span')).toHaveCount(12);
  // 다 맞추면 이어서 할 것이 없어진다
  await solve(page);
  await expect(page.locator('.jg-done-actions')).toBeVisible({ timeout: 5000 });
  await page.locator('.jg-pics').click({ force: true });
  await expect(page.locator('.pic-card').first().locator('.pic-resume')).toHaveCount(0);
});

test('연아의 미술관: 완성한 명화는 액자에 걸리고(새로 걸리면 반짝), 빈 액자는 그 그림 놀이로, 창작은 스티커 방', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  await page.locator('.gallery-btn').click({ force: true });
  // 아직 아무것도 안 했으면 첫 방, 액자 12개(주제마다 12장: 2026-12-13 숨은 그림용 명화 20장 더함) 모두 빈 액자
  await expect(page.locator('.gl-frame')).toHaveCount(12);
  await expect(page.locator('.gl-frame.f-empty')).toHaveCount(12);
  await page.screenshot({ path: 'generated/gallery-12.png' });
  // 액자·바닥이 화면 안에, 화살표에 가리지 않게
  for (const b of await page.locator('.gl-frame').evaluateAll(els => els.map(e => e.getBoundingClientRect()))) {
    expect(b.bottom).toBeLessThanOrEqual(1024 - 140);
    expect(b.left).toBeGreaterThan(100); expect(b.right).toBeLessThan(1366 - 100);
  }
  // 마지막 문 = 스티커 방(창작 그림)
  await page.locator('.gl-door').last().click({ force: true });
  await expect(page.locator('.st-item').first()).toBeVisible();
  await expect(page.locator('.st-item.got')).toHaveCount(0);
  await page.locator('.gallery .home-btn').click({ force: true });
  // 첫 명화 하나 완성
  await openFirstTheme(page);
  const name = await page.locator('.pic-card').first().getAttribute('aria-label');
  await page.locator('.pic-card').first().click({ force: true });
  if (await page.locator('.mode-choice.m-jigsaw').count()) await page.locator('.mode-choice.m-jigsaw').click({ force: true });
  await page.locator('.choice[aria-label="6조각"]').click({ force: true });
  await page.waitForFunction(() => !!(window as unknown as { __jamo?: { state: () => unknown } }).__jamo?.state());
  await solve(page);
  await expect(page.locator('.jg-done-actions')).toBeVisible({ timeout: 5000 });
  await page.locator('.jg-bar .home-btn').click({ force: true });
  await page.locator('.gallery-btn').click({ force: true });
  // 그 방부터, 나무 액자로 걸리고 한 번 반짝
  const hung = page.locator(`.gl-frame[aria-label="${name}"]`);
  await expect(hung).toHaveClass(/f-wood/);
  await expect(hung).toHaveClass(/fresh/);
  await hung.click({ force: true });
  await expect(page.locator('.gl-view')).toBeVisible();
  await page.mouse.click(40, 1000);
  await expect(page.locator('.gl-view')).toHaveCount(0);
  // 빈 액자 → 그 그림의 놀이(놀이 고르기 또는 조각 고르기 또는 바로 퍼즐)
  const empty = page.locator('.gl-frame.f-empty').first();
  const target = await empty.getAttribute('aria-label');
  await empty.click({ force: true });
  await expect(page.locator('.mode-choice, .choice, .jg-stage').first()).toBeVisible();
  if (await page.locator('.pic-card').count()) await expect(page.locator(`.pic-card[aria-label="${target}"]`)).toBeVisible();
});

test('보호자가 숨긴 그림은 아이 화면에 나오지 않고, 다시 켜면 돌아온다', async ({ page }) => {
  await page.goto('/');
  await page.locator('.start-btn').click({ force: true });
  await openFirstTheme(page);
  const first = await page.locator('.pic-card').first().getAttribute('aria-label');
  await page.locator('.pictures .home-btn').click({ force: true });
  await openParent(page);
  const item = page.locator('.p-hide-item').first();
  await item.locator('input').uncheck();
  await page.locator('.panel .p-btn.primary', { hasText: '닫기' }).click();
  await openFirstTheme(page);
  await expect(page.locator('.pic-card').first()).not.toHaveAttribute('aria-label', first!);
  await page.locator('.pictures .home-btn').click({ force: true });
  await openParent(page);
  await item.locator('input').check();
  await page.locator('.panel .p-btn.primary', { hasText: '닫기' }).click();
  await openFirstTheme(page);
  await expect(page.locator('.pic-card').first()).toHaveAttribute('aria-label', first!);
});

test('백업을 내보내고, 기록을 바꾼 뒤 불러오면 되돌아온다', async ({ page }) => {
  // 파일 경로는 영문 임시 폴더(시험 이름의 한글이 든 경로는 브라우저가 파일을 못 읽는 일이 있음)
  const dir = mkdtempSync(join(tmpdir(), 'jamo-backup-'));
  await page.goto('/');
  await startPuzzle(page, 6);
  await solve(page);
  await expect(page.locator('.jg-done-actions')).toBeVisible({ timeout: 5000 });
  await page.locator('.jg-bar .home-btn').click({ force: true });
  await openParent(page);
  await expect(page.locator('.panel')).toContainText('완성한 그림 1 /');
  // 내보내기(이 브라우저는 파일 공유를 못 해서 내려받기로)
  const dl = page.waitForEvent('download');
  await page.locator('.p-btn', { hasText: '백업 내보내기' }).click();
  const file = join(dir, 'backup.json');
  await (await dl).saveAs(file);
  const json = JSON.parse(readFileSync(file, 'utf8'));
  expect(json.app).toBe('jamo-play');
  expect(Object.values(json.save.pictures as Record<string, { jigsaw?: { done: number } }>).some(p => p.jigsaw?.done === 1)).toBe(true);
  // 다른 앱의 백업은 거절
  const bad = join(dir, 'bad.json');
  writeFileSync(bad, JSON.stringify({ app: 'hangul-play', format: 1 }));
  await page.locator('.panel input[type=file]').setInputFiles(bad);
  await expect(page.locator('.panel')).toContainText('이 앱의 백업이 아니에요');
  // 불러오기: 요약을 보여 주고, 누르면 바꾼다
  await page.locator('.panel input[type=file]').setInputFiles(file);
  await expect(page.locator('.p-confirm')).toContainText('완성한 그림 1장');
  await page.locator('.p-btn', { hasText: '이 백업으로 바꾸기' }).click();
  await expect(page.locator('.panel')).toContainText('불러왔어요.');
  await expect(page.locator('.panel')).toContainText('완성한 그림 1 /');
});
