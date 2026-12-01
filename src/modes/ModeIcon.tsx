// 놀이 아이콘(글자 없이 알아보게): 퍼즐 조각 · 돋보기 · 나란한 두 그림
import type { PlayMode } from './modes';

export function ModeIcon({ mode, size = 64 }: { mode: PlayMode; size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      {mode === 'jigsaw' && (
        <path d="M10 14 H19 A5 5 0 1 1 28 14 H37 V23 A5 5 0 1 0 37 32 V40 H10 Z" fill="var(--coral)" stroke="var(--ink)" strokeWidth="3.5" strokeLinejoin="round" />
      )}
      {mode === 'seek' && (
        <>
          <circle cx="20" cy="20" r="12" fill="#fff" stroke="var(--ink)" strokeWidth="4" />
          <circle cx="20" cy="20" r="5" fill="var(--sun)" />
          <path d="M29 29 L41 41" stroke="var(--ink)" strokeWidth="6.5" strokeLinecap="round" />
        </>
      )}
      {mode === 'spotdiff' && (
        <>
          <rect x="4" y="11" width="18" height="24" rx="3" fill="var(--sky)" stroke="var(--ink)" strokeWidth="3" />
          <rect x="26" y="11" width="18" height="24" rx="3" fill="var(--sky)" stroke="var(--ink)" strokeWidth="3" />
          <circle cx="13" cy="21" r="4" fill="var(--sun)" />
          <circle cx="35" cy="21" r="4" fill="var(--coral)" />
          <path d="M8 31 L18 31 M30 31 L40 31" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
