// 홈: 처음엔 큰 갈래 두 개(명화 · 창작), 갈래를 누르면 그 안의 테마 카드(명화 = 동물·식물·해수변·인물·풍경, 창작 = 동물·동네·동화·여행…).
// 카드 그림은 대표 그림 썸네일(갈래 카드는 안의 테마 대표 그림 4장 모음) — 글자를 몰라도 고를 수 있게.
import { Dog, Cat } from '../character/Dog';
import { useDogMood } from '../character/useDogMood';
import { charTalk } from '../character/talk';
import { SelectBackdrop } from '../ui/Backdrop';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { L } from '../audio/lines';
import { ParentGate } from '../parent/ParentGate';
import { tapProps } from '../ui/tap';
import { artUrl } from '../content/art';
import { playableThemes, themeIcon, type Content } from '../content/load';
import type { Theme, ThemeGroup } from '../content/types';
import './home.css';

const GROUPS: { id: ThemeGroup; name: string }[] = [{ id: 'art', name: L.groupArt }, { id: 'creative', name: L.groupCreative }];

export function HomeScreen({ content, group, onGroup, onTheme, onOpenParent, onStickers }: {
  content: Content; group: ThemeGroup | null; onGroup: (g: ThemeGroup | null) => void;
  onTheme: (t: Theme) => void; onOpenParent: () => void; onStickers: () => void;
}) {
  const all = playableThemes(content);
  const groups = GROUPS.filter(g => all.some(t => t.group === g.id));
  // 갈래가 하나뿐이면(그림을 숨겨서 등) 바로 그 테마들
  const cur = group ?? (groups.length === 1 ? groups[0].id : null);
  const themes = cur ? all.filter(t => t.group === cur) : [];
  const dog = useDogMood(), cat = useDogMood();
  return (
    <section className="screen home has-backdrop">
      <SelectBackdrop />
      <header className="home-bar">
        <ParentGate onOpen={onOpenParent} />
        {cur && groups.length > 1 && (
          <button type="button" className="toy back-btn" aria-label="뒤로" {...tapProps(() => { Sfx.pop(); onGroup(null); })}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M29 10 L15 24 L29 38" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        )}
        <button type="button" className="toy sticker-btn" aria-label={L.stickers} {...tapProps(() => { Sfx.pop(); void Voice.say(L.stickers); onStickers(); })}>
          {/* 스티커북: 별 스티커가 붙은 책 */}
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <rect x="8" y="7" width="32" height="36" rx="5" fill="var(--paper)" stroke="currentColor" strokeWidth="4" />
            <path d="M14 7 V43" stroke="currentColor" strokeWidth="4" />
            <path d="M27 15 L29.6 20.4 L35.5 21.2 L31.2 25.3 L32.3 31.2 L27 28.4 L21.7 31.2 L22.8 25.3 L18.5 21.2 L24.4 20.4 Z" fill="var(--sun)" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
          </svg>
        </button>
      </header>
      {!cur && (
        <div className={`home-cards n${groups.length} groups`}>
          {groups.map((g, i) => {
            const icons = all.filter(t => t.group === g.id).map(themeIcon).filter(Boolean).slice(0, 4);
            return (
              <button key={g.id} type="button" className={`toy theme-card group-card g-${g.id}`} style={{ '--tilt': `${i % 2 ? 1.5 : -1.5}deg` } as React.CSSProperties}
                aria-label={g.name} {...tapProps(() => { void Voice.say(g.name); onGroup(g.id); })}>
                <span className={`theme-art collage c${icons.length}`}>{icons.map(p => <img key={p!.id} src={artUrl(p!.thumb)} alt="" draggable={false} />)}</span>
                <span className="theme-name">{g.name}</span>
              </button>
            );
          })}
        </div>
      )}
      {cur && <div className={`home-cards n${themes.length}`}>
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
      </div>}
      {/* 누르면 혼잣말(멍이 Taemin · 냥이 Aria 목소리) */}
      <div className="home-pets">
        <Dog mood={dog.mood} talkWithVoice className="home-dog" label="강아지 친구 멍이" onTap={() => { dog.flash('happy'); charTalk('dog'); }} />
        <Cat mood={cat.mood} className="home-dog home-cat" label="고양이 친구 냥이" onTap={() => { cat.flash('happy'); charTalk('cat'); }} />
      </div>
    </section>
  );
}
