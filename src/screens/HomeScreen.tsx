// 홈: 테마 카드(그림이 있는 테마만). 카드 그림은 그 테마의 대표 그림 썸네일 — 글자를 몰라도 고를 수 있게.
import { Dog, Cat } from '../character/Dog';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { L } from '../audio/lines';
import { ParentGate } from '../parent/ParentGate';
import { tapProps } from '../ui/tap';
import { artUrl } from '../content/art';
import { playableThemes, themeIcon, type Content } from '../content/load';
import type { Theme } from '../content/types';
import './home.css';

export function HomeScreen({ content, onTheme, onOpenParent, onStickers }: { content: Content; onTheme: (t: Theme) => void; onOpenParent: () => void; onStickers: () => void }) {
  const themes = playableThemes(content);
  return (
    <section className="screen home">
      <header className="home-bar">
        <ParentGate onOpen={onOpenParent} />
        <button type="button" className="toy sticker-btn" aria-label={L.stickers} {...tapProps(() => { Sfx.pop(); void Voice.say(L.stickers); onStickers(); })}>
          {/* 스티커북: 별 스티커가 붙은 책 */}
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <rect x="8" y="7" width="32" height="36" rx="5" fill="var(--paper)" stroke="currentColor" strokeWidth="4" />
            <path d="M14 7 V43" stroke="currentColor" strokeWidth="4" />
            <path d="M27 15 L29.6 20.4 L35.5 21.2 L31.2 25.3 L32.3 31.2 L27 28.4 L21.7 31.2 L22.8 25.3 L18.5 21.2 L24.4 20.4 Z" fill="var(--sun)" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
          </svg>
        </button>
      </header>
      <div className={`home-cards n${themes.length}`}>
        {themes.map((t, i) => {
          const icon = themeIcon(t);
          return (
            <button key={t.id} type="button" className="toy theme-card" style={{ '--tilt': `${i % 2 ? 1.5 : -1.5}deg` } as React.CSSProperties}
              aria-label={t.name} {...tapProps(() => { void Voice.say(t.say); onTheme(t); })}>
              <span className="theme-art">{icon && <img src={artUrl(icon.thumb)} alt="" draggable={false} />}</span>
              <span className="theme-name">{t.name}</span>
            </button>
          );
        })}
      </div>
      <div className="home-pets" aria-hidden="true">
        <Dog mood="idle" talkWithVoice className="home-dog" />
        <Cat mood="idle" className="home-dog home-cat" />
      </div>
    </section>
  );
}
