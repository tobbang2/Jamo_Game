/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { pwa } from './scripts/vite-pwa.ts';

// 배포 갈래(00-plan 3.1): JAMO_CHANNEL=stable|next, 없으면 dev. 저장 이름 접두어가 갈래마다 다르다.
const channel = (process.env.JAMO_CHANNEL ?? 'dev') as 'stable' | 'next' | 'dev';
if (!['stable', 'next', 'dev'].includes(channel)) throw new Error(`JAMO_CHANNEL이 이상합니다: ${channel}`);
const prefix = channel === 'stable' ? 'jamo-' : `jamo-${channel}-`;

// base './' : GitHub Pages 하위 경로(/Jamo_Game/, /Jamo_Game/next/) 어디서든 상대 경로로 동작
export default defineConfig({
  base: './',
  plugins: [react(), pwa(prefix)],
  define: {
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __CHANNEL__: JSON.stringify(channel),
  },
  build: { chunkSizeWarningLimit: 600 },
  test: { include: ['src/**/*.test.ts'] },
});
