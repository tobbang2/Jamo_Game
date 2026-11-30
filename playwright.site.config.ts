// 두 갈래 사이트 시험: scripts/build-site.sh로 만든 site/를 띄워 stable·next가 서로 방해하지 않는지 본다
import { defineConfig } from '@playwright/test';

const exe = process.env.CHROME_PATH;
export default defineConfig({
  testDir: 'tests/site',
  timeout: 90_000,
  workers: 1,
  use: {
    baseURL: 'http://localhost:4174/',
    viewport: { width: 1366, height: 1024 },
    bypassCSP: true,
    ...(exe ? { launchOptions: { executablePath: exe, args: ['--disable-background-networking', '--disable-component-update'] } } : { channel: 'chrome' }),
  },
  webServer: {
    command: 'npx vite preview --outDir site --port 4174 --strictPort',
    url: 'http://localhost:4174/next/',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
});
