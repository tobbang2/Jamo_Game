// stable(/)의 서비스 워커 범위는 /next/를 품는다. stable이 next 주소의 화면 요청에 답하면 next에 stable 앱이 나온다.
// 서비스 워커가 자기 첫 화면 주소에만 답하는지, 두 갈래의 저장 이름이 섞이지 않는지 확인한다.
import { expect, test } from '@playwright/test';

const swReady = () => navigator.serviceWorker.getRegistration().then(r => !!r?.active);

test('stable을 먼저 연 뒤에도 /next/는 next 앱이 열리고, 저장 이름이 섞이지 않는다', async ({ page }) => {
  const stable = await (await page.request.get('/version.json')).json().catch(() => null);
  test.skip(!stable, 'stable 빌드가 없는 사이트(안내 페이지)');
  await page.goto('/');
  await page.waitForFunction(swReady, null, { timeout: 30_000 });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);

  await page.goto('/next/');
  await expect(page.locator('.start-btn')).toBeVisible();
  // 이 화면이 실제로 next 빌드인지: 같은 폴더의 version.json과, 화면이 쓰는 스크립트가 /next/ 아래인지
  const info = await page.evaluate(async () => ({
    version: await (await fetch('./version.json')).json(),
    scripts: [...document.querySelectorAll('script[src]')].map(s => (s as HTMLScriptElement).src),
  }));
  expect(info.version.prefix).toBe('jamo-next-');
  expect(info.scripts.every(s => s.includes('/next/'))).toBe(true);
  await page.waitForFunction(swReady, null, { timeout: 30_000 });
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/next/sw.js'));

  // 두 갈래를 다 연 뒤 저장 이름
  await page.locator('.start-btn').click({ force: true });
  await page.waitForTimeout(800);
  const names = await page.evaluate(async () => ({ caches: await caches.keys(), dbs: (await indexedDB.databases()).map(d => d.name) }));
  const nextCaches = names.caches.filter(n => n.startsWith('jamo-next-'));
  const stableCaches = names.caches.filter(n => n.startsWith('jamo-') && !n.startsWith('jamo-next-'));
  expect(nextCaches.some(n => n.startsWith('jamo-next-app-'))).toBe(true);
  expect(stableCaches.some(n => n.startsWith('jamo-app-'))).toBe(true);
  expect(names.dbs).toContain('jamo-next-play');

  // stable로 돌아가도 stable
  await page.goto('/');
  expect((await page.evaluate(async () => (await (await fetch('./version.json')).json()).prefix))).toBe('jamo-');
});
