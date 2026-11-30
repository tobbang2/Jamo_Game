// 브라우저 시험(00-plan 12장): 빌드한 앱(dist)을 미리보기 서버로 띄우고 iPad 12.9형 가로 크기로 돌린다.
// 크롬: CI(우분투)는 설치된 Google Chrome(channel 'chrome'), 개발 환경은 CHROME_PATH로 지정.
import { defineConfig } from '@playwright/test';

const exe = process.env.CHROME_PATH;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173/',
    viewport: { width: 1366, height: 1024 },
    // 시험 도구가 페이지 안에서 코드를 실행할 수 있게(앱의 CSP는 csp.spec.ts가 따로 확인)
    bypassCSP: true,
    ...(exe ? { launchOptions: { executablePath: exe, args: ['--disable-background-networking', '--disable-component-update'] } } : { channel: 'chrome' }),
  },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
