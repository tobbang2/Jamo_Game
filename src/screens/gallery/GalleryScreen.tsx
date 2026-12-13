// 연아의 미술관(2026-12-02, docs/design/06-gallery.md): 놀이(숨은 그림·퍼즐·틀린 그림)를 하나라도 끝낸 명화가 액자에 하나씩 걸린다.
// - 방 = 명화 주제 하나(동물·식물·해수변·인물·풍경) + 마지막 '스티커 방'(창작 그림, 예전 스티커북).
// - 완성한 그림: 조명 아래 액자(나무: 놀이 하나 → 은: 놀이 둘 → 금: 셋, 퍼즐은 6~12 → 20~24 → 35조각으로도 자람). 누르면 크게 + 이름, 해설 녹음이 있으면 펼친 책으로 이야기.
// - 아직 안 한 그림: 빈 액자 안에 흐릿하게. 누르면 그 그림의 놀이로 바로 간다(App이 그림 고르기를 열고 그 그림을 누른 것처럼).
// - 지난번 미술관에 온 뒤 처음 완성한 그림은 액자가 한 번 반짝(말 없음). 칭찬 말은 하지 않는다.
// - 앱을 켠 뒤 처음 들어올 때만 "연아의 미술관이야". 방 문 아이콘을 누르면 방 이름만.
import { useEffect, useMemo, useState } from 'react';
import { L } from '../../audio/lines';
import { Sfx } from '../../audio/sfx';
import { Voice } from '../../audio/voice';
import { useScopedVoice } from '../../audio/useScopedVoice';
import { artUrl } from '../../content/art';
import { playableThemes, type Content } from '../../content/load';
import type { Picture, Theme } from '../../content/types';
import { frameOf, isHung, isNew, lastAtOf, startRoom } from '../../engines/gallery/gallery';
import { key } from '../../platform/channel';
import type { SaveData } from '../../storage/store';
import { DogStrip } from '../../character/DogStrip';
import { useDogMood } from '../../character/useDogMood';
import { tapProps } from '../../ui/tap';
import { BookIcon } from '../../ui/icons';
import { storyReady } from '../../ui/storyReady';
import { StickerBook } from '../StickerScreen';
import '../../ui/story.css';
import './gallery.css';

const SEEN = key('gallery-seen');
let helloSaid = false;   // 앱을 켠 뒤 처음 한 번만 인사

interface Room { id: string; name: string; icon: string; pictures: Picture[]; stickers?: boolean }

export default function GalleryScreen({ content, data, onHome, onOpen }: {
  content: Content; data: SaveData; onHome: () => void; onOpen: (pic: Picture, theme: Theme) => void;
}) {
  const voice = useScopedVoice();
  const dog = useDogMood();
  const themes = playableThemes(content);
  const rooms: Room[] = useMemo(() => {
    const art = themes.filter(t => t.group === 'art').map(t => ({ id: t.id, name: t.name, icon: t.pictures.find(p => p.id === t.icon)?.thumb ?? t.pictures[0]?.thumb, pictures: t.pictures }));
    const creative = themes.filter(t => t.group !== 'art').flatMap(t => t.pictures);
    return [...art, ...(creative.length ? [{ id: 'stickers', name: L.stickers, icon: creative[0].thumb, pictures: creative, stickers: true }] : [])];
  }, [themes]);
  const themeOf = (pic: Picture) => themes.find(t => t.pictures.some(p => p.id === pic.id))!;

  // 지난번에 본 시각(새로 걸림 판단) — 들어올 때 한 번 읽고, 지금 시각으로 바꿔 둔다
  const [seenBefore] = useState(() => { try { return Number(localStorage.getItem(SEEN) ?? 0) || 0; } catch { return 0; } });
  const [room, setRoom] = useState(() => startRoom(rooms.map(r => r.pictures.map(p => p.id)), id => lastAtOf(data.pictures[id])));
  useEffect(() => {
    try { localStorage.setItem(SEEN, String(Date.now())); } catch { /* 저장 못 해도 놀이는 계속 */ }
    if (!helloSaid) { helloSaid = true; void voice.say(L.galleryHello, { after: true }); }
  }, [voice]);

  const [view, setView] = useState<Picture | null>(null);
  const go = (i: number) => { if (i === room) return; Sfx.step(); setRoom(i); };
  const r = rooms[room] ?? rooms[0];

  const tapFrame = (pic: Picture) => {
    if (isHung(data.pictures[pic.id])) { Sfx.snap(); setView(pic); void voice.say(pic.name); return; }
    Sfx.pop();
    onOpen(pic, themeOf(pic));   // 그림 고르기에서 그 그림을 누른 것처럼(이름도 거기서 읽는다)
  };

  return (
    <section className={`screen gallery room-${room % 6}`}>
      <header className="bar game-bar gl-bar">
        <button type="button" className="toy home-btn" aria-label="집으로" onClick={onHome}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
            <rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" />
          </svg>
        </button>
        {/* 방 문: 주제 대표 그림이 든 아치 문, 지금 방은 열려 있다 */}
        <nav className="gl-doors" aria-label="방">
          {rooms.map((rm, i) => (
            <button key={rm.id} type="button" className={`toy gl-door${i === room ? ' on' : ''}${rm.stickers ? ' st' : ''}`} aria-label={rm.name}
              {...tapProps(() => { void voice.say(rm.name); go(i); })}>
              {rm.icon && <img src={artUrl(rm.icon)} alt="" draggable={false} />}
            </button>
          ))}
        </nav>
        <span className="gl-side" />
      </header>

      {r.stickers ? (
        <div className="gl-room gl-sticker-room"><StickerBook pictures={r.pictures} data={data} /></div>
      ) : (
        <div className="gl-room" key={r.id}>
          <div className={`gl-wall n${Math.min(r.pictures.length, 12)}`}>
            {r.pictures.map((pic, i) => {
              const rec = data.pictures[pic.id];
              const fr = frameOf(rec);
              const fresh = fr !== 'empty' && isNew(lastAtOf(rec), seenBefore);
              return (
                <button key={pic.id} type="button" className={`gl-frame f-${fr}${fresh ? ' fresh' : ''} v${i % 4}`} aria-label={pic.name} {...tapProps(() => tapFrame(pic))}>
                  {fr !== 'empty' && <span className="gl-light" aria-hidden="true" />}
                  <span className="gl-canvas"><img src={artUrl(pic.thumb)} alt="" draggable={false} /></span>
                  {rec?.seek?.done ? (
                    <span className="gl-seek" aria-hidden="true">
                      <svg viewBox="0 0 48 48"><circle cx="20" cy="20" r="12" fill="#fff" stroke="currentColor" strokeWidth="5" /><path d="M29 29 L41 41" stroke="currentColor" strokeWidth="7" strokeLinecap="round" /></svg>
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          <button type="button" className="toy gl-turn prev" aria-label="앞 방" {...tapProps(() => go((room - 1 + rooms.length) % rooms.length))}><Chevron dir={-1} /></button>
          <button type="button" className="toy gl-turn next" aria-label="다음 방" {...tapProps(() => go((room + 1) % rooms.length))}><Chevron dir={1} /></button>
        </div>
      )}

      {/* 바닥: 멍이·냥이가 관람객처럼 걷는다(누르면 혼잣말) */}
      <div className="gl-floor">
        <span className="gl-bench" aria-hidden="true" />
        <DogStrip mood={dog.mood} onTap={() => dog.flash('happy')} />
      </div>

      {view && <FrameView pic={view} onStory={() => void voice.say(view.story!, { who: 'story' })} onClose={() => { Voice.stop(); setView(null); }} />}
    </section>
  );
}

/** 걸린 그림 크게 보기: 어디를 눌러도 닫히고 말이 멈춘다. 해설 녹음이 있으면 펼친 책 단추(이 단추만 닫지 않고 이야기를 들려줌) */
function FrameView({ pic, onStory, onClose }: { pic: Picture; onStory: () => void; onClose: () => void }) {
  return (
    <div className="story-pop gl-view" role="dialog" aria-label={pic.name} onPointerDown={e => { e.preventDefault(); onClose(); }}>
      <div className="story-card">
        <img src={artUrl(pic.art)} alt="" draggable={false} />
        {storyReady(pic.story) && (
          <button type="button" className="toy story-btn gl-view-story" aria-label="그림 이야기 듣기"
            onPointerDown={e => { e.preventDefault(); e.stopPropagation(); onStory(); }}>
            <BookIcon />
          </button>
        )}
        <button type="button" className="toy story-x" aria-label="닫기">
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 14 L34 34 M34 14 L14 34" stroke="currentColor" strokeWidth="7" strokeLinecap="round" /></svg>
        </button>
      </div>
    </div>
  );
}

function Chevron({ dir }: { dir: 1 | -1 }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d={dir > 0 ? 'M18 10 L32 24 L18 38' : 'M30 10 L16 24 L30 38'} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
