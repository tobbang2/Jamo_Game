import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { Voice } from './audio/voice';
import { resumeAudio } from './audio/context';
import { registerPwa } from './pwa';

/* 놀이 화면의 확대·스크롤·길게 누르기 방지(한글게임과 같음). 보호자 패널(.scrollable)은 스크롤 허용 */
document.addEventListener('touchmove', e => { if (!(e.target as Element).closest?.('.scrollable')) e.preventDefault(); }, { passive: false });
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener('contextmenu', e => { if (!(e.target as Element).closest?.('.scrollable')) e.preventDefault(); });
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
document.addEventListener('pointerdown', resumeAudio, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) Voice.stop(); else resumeAudio(); });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// 오프라인 저장(PWA): 배포 빌드에서만. 놀이 중에는 업데이트를 적용하지 않는다(pwa.ts)
if (import.meta.env.PROD) void registerPwa();
