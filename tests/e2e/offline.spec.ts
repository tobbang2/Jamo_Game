// 오프라인(00-plan 6.3): 한 번 열어 앱 파일(서비스 워커)과 그림(앱이 받음)을 저장한 뒤 인터넷 없이 끝까지 놀 수 있다
import { expect, test } from '@playwright/test';
import { solve, startPuzzle } from './helpers';

test('비행기 모드에서도 열리고 퍼즐을 완성할 수 있다', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.active, null, { timeout: 30_000 });
  await expect(page.locator('.art-status')).toContainText('그림 준비 완료', { timeout: 30_000 });
  // 서비스 워커가 이 화면을 맡도록 한 번 새로 열기
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.start-btn')).toBeVisible();
  await startPuzzle(page, 6);
  await solve(page);
  await expect(page.locator('.jigsaw.is-done')).toBeVisible();
  await context.setOffline(false);
});
