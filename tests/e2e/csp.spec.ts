// 외부 접속 차단(00-plan 3.2): 배포본에 CSP가 들어 있고, 앱 자신은 정책을 어기지 않는다(시험 도구의 CSP 우회 없이)
import { openFirstTheme } from './helpers';
import { expect, test } from '@playwright/test';

test.use({ bypassCSP: false });

test('CSP가 있고 놀이 흐름에서 위반·오류가 없다', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener('securitypolicyviolation', e => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
  await page.goto('/');
  const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("connect-src 'self'");
  await page.locator('.start-btn').click({ force: true });
  await openFirstTheme(page);
  await page.locator('.pic-card').first().click({ force: true });
  await page.locator('.choice[aria-label="6조각"]').click({ force: true });
  await expect(page.locator('.grp').first()).toBeAttached();
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
  expect(errors).toEqual([]);
});
