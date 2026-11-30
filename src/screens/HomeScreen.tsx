// 홈: 테마 카드(그림이 있는 테마만). 카드 그림은 그 테마의 대표 그림 썸네일 — 글자를 몰라도 고를 수 있게.
import { Dog, Cat } from '../character/Dog';
import { Voice } from '../audio/voice';
import { ParentGate } from '../parent/ParentGate';
import { tapProps } from '../ui/tap';
import { artUrl } from '../content/art';
import { playableThemes, themeIcon, type Content } from '../content/load';
import type { Theme } from '../content/types';
import './home.css';

export function HomeScreen({ content, onTheme, onOpenParent }: { content: Content; onTheme: (t: Theme) => void; onOpenParent: () => void }) {
  const themes = playableThemes(content);
  return (
    <section className="screen home">
      <header className="home-bar"><ParentGate onOpen={onOpenParent} /></header>
      <div className={`home-cards n${themes.length}`}>
        {themes.map((t, i) => {
          const icon = themeIcon(content, t);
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
