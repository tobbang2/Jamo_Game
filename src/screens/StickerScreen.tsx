// 스티커북(2차): 지금까지 완성한 그림을 모아 보는 보상 화면. 글자 없이 그림만.
// 2026-12-02: 연아의 미술관(screens/gallery)의 마지막 '스티커 방'으로 들어감(창작 그림만).
// - 완성한 그림: 색 그대로 + 기울어진 스티커 모양, 가장 많이 맞춘 조각 수를 작은 격자로.
// - 아직 안 한 그림: 흐린 흑백(무엇이 남았는지 보이게, 누르면 이름만).
// - 테마 순서대로 한 쪽에 STICKERS_PER_PAGE장. 넘치면 양옆 화살표로 넘긴다(그림 고르기 화면과 같은 방식).
// 축하 말은 하지 않는다(칭찬 문장은 자동으로 읽지 않는다): 누른 그림의 이름만 읽어 준다.
import { isHung } from '../engines/gallery/gallery';
import { useState } from 'react';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { tapProps } from '../ui/tap';
import { artUrl } from '../content/art';
import { MiniGrid } from '../ui/MiniGrid';
import type { Picture } from '../content/types';
import type { SaveData } from '../storage/store';
import './stickers.css';

export const STICKERS_PER_PAGE = 24;

/** 스티커 방(미술관 마지막 방, 2026-12-02): 창작 그림을 모은 스티커북 본문. 위 막대는 미술관이 그린다. */
export function StickerBook({ pictures: all, data }: { pictures: Picture[]; data: SaveData }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(all.length / STICKERS_PER_PAGE));
  const shown = all.slice(page * STICKERS_PER_PAGE, (page + 1) * STICKERS_PER_PAGE);
  const turn = (d: number) => { Sfx.pop(); setPage(p => (p + d + pages) % pages); };
  return (
    <>
      <div className="pic-body st-body">
        {pages > 1 && <button type="button" className="toy pic-turn prev" aria-label="앞 스티커" {...tapProps(() => turn(-1))}><Arrow dir={-1} /></button>}
        <div className="st-grid" key={page}>
          {shown.map((pic, i) => {
            const rec = data.pictures[pic.id]?.jigsaw, got = isHung(data.pictures[pic.id]);
            return (
              <button key={pic.id} type="button" className={`st-item${got ? ' got' : ''}`} aria-label={pic.name}
                style={{ '--tilt': `${((i * 37) % 9) - 4}deg` } as React.CSSProperties}
                {...tapProps(() => { if (got) Sfx.snap(); else Sfx.pop(); void Voice.say(pic.name); })}>
                <img src={artUrl(pic.thumb)} alt="" draggable={false} />
                {rec?.best ? <span className="st-best"><MiniGrid pieces={rec.best} size={30} /></span> : null}
              </button>
            );
          })}
        </div>
        {pages > 1 && <button type="button" className="toy pic-turn next" aria-label="다음 스티커" {...tapProps(() => turn(1))}><Arrow dir={1} /></button>}
      </div>
      {pages > 1 && <div className="pic-dots" aria-hidden="true">{[...Array(pages)].map((_, i) => <span key={i} className={i === page ? 'on' : ''} />)}</div>}
    </>
  );
}

function Arrow({ dir }: { dir: 1 | -1 }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d={dir > 0 ? 'M18 10 L32 24 L18 38' : 'M30 10 L16 24 L30 38'} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
