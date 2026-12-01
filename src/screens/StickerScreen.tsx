// 스티커북(2차): 지금까지 완성한 그림을 모아 보는 보상 화면. 글자 없이 그림만.
// - 완성한 그림: 색 그대로 + 기울어진 스티커 모양, 가장 많이 맞춘 조각 수를 작은 격자로.
// - 아직 안 한 그림: 흐린 흑백(무엇이 남았는지 보이게, 누르면 이름만).
// - 테마 순서대로 한 쪽에 STICKERS_PER_PAGE장. 넘치면 양옆 화살표로 넘긴다(그림 고르기 화면과 같은 방식).
// 축하 말은 하지 않는다(칭찬 문장은 자동으로 읽지 않는다): 누른 그림의 이름만 읽어 준다.
import { useState } from 'react';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { L } from '../audio/lines';
import { tapProps } from '../ui/tap';
import { artUrl } from '../content/art';
import { MiniGrid } from '../ui/MiniGrid';
import { playableThemes, type Content } from '../content/load';
import type { SaveData } from '../storage/store';
import './stickers.css';

export const STICKERS_PER_PAGE = 24;

export function StickerScreen({ content, data, onHome }: { content: Content; data: SaveData; onHome: () => void }) {
  const all = playableThemes(content).flatMap(t => t.pictures);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(all.length / STICKERS_PER_PAGE));
  const shown = all.slice(page * STICKERS_PER_PAGE, (page + 1) * STICKERS_PER_PAGE);
  const doneCount = all.filter(p => data.pictures[p.id]?.jigsaw?.done).length;
  const turn = (d: number) => { Sfx.pop(); setPage(p => (p + d + pages) % pages); };
  return (
    <section className="screen stickers">
      <header className="bar pic-bar">
        <button type="button" className="toy home-btn" aria-label="집으로" onClick={onHome}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
            <rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" />
          </svg>
        </button>
        <button type="button" className="pic-title" {...tapProps(() => void Voice.say(L.stickers))}>{L.stickers}</button>
        <span className="st-count" role="img" aria-label={`${all.length}장 중 ${doneCount}장`}>
          {/* 모은 만큼 별이 채워지는 막대(숫자를 몰라도 보이게) */}
          <span className="st-count-fill" style={{ width: `${all.length ? (doneCount / all.length) * 100 : 0}%` }} />
        </span>
      </header>
      <div className="pic-body">
        {pages > 1 && <button type="button" className="toy pic-turn prev" aria-label="앞 스티커" {...tapProps(() => turn(-1))}><Arrow dir={-1} /></button>}
        <div className="st-grid" key={page}>
          {shown.map((pic, i) => {
            const rec = data.pictures[pic.id]?.jigsaw;
            return (
              <button key={pic.id} type="button" className={`st-item${rec?.done ? ' got' : ''}`} aria-label={pic.name}
                style={{ '--tilt': `${((i * 37) % 9) - 4}deg` } as React.CSSProperties}
                {...tapProps(() => { if (rec?.done) Sfx.snap(); else Sfx.pop(); void Voice.say(pic.name); })}>
                <img src={artUrl(pic.thumb)} alt="" draggable={false} />
                {rec?.best ? <span className="st-best"><MiniGrid pieces={rec.best} size={30} /></span> : null}
              </button>
            );
          })}
        </div>
        {pages > 1 && <button type="button" className="toy pic-turn next" aria-label="다음 스티커" {...tapProps(() => turn(1))}><Arrow dir={1} /></button>}
      </div>
      {pages > 1 && <div className="pic-dots" aria-hidden="true">{[...Array(pages)].map((_, i) => <span key={i} className={i === page ? 'on' : ''} />)}</div>}
    </section>
  );
}

function Arrow({ dir }: { dir: 1 | -1 }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d={dir > 0 ? 'M18 10 L32 24 L18 38' : 'M30 10 L16 24 L30 38'} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
