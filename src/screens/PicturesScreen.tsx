// 그림 고르기 + 조각 수 고르기(00-plan 7.7).
// - 그림을 누르면 이름을 읽어 준다.
// - 보호자 설정 '아이가 고르기'면 선택지 3개(한 칸 쉬운 것 · 추천 · 한 칸 어려운 것)를 그림 위 격자로 보여 준다. '자동'이면 바로 시작.
import { useState } from 'react';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { tapProps } from '../ui/tap';
import { artUrl } from '../content/art';
import type { Picture, Theme } from '../content/types';
import type { SaveData } from '../storage/store';
import { choicesAround, gridFor } from '../engines/jigsaw/grid';
import { MiniGrid } from '../ui/MiniGrid';
import './pictures.css';

export function PicturesScreen({ theme, data, step, onPlay, onHome }:
  { theme: Theme; data: SaveData; step: number; onPlay: (pic: Picture, pieces: number) => void; onHome: () => void }) {
  const [choosing, setChoosing] = useState<Picture | null>(null);
  const tapPicture = (pic: Picture) => {
    void Voice.say(pic.name);
    const { recommended } = choicesAround(step, pic.jigsaw.maxPieces);
    if (data.settings.pieceChoice === 'auto') onPlay(pic, recommended);
    else { Sfx.pop(); setChoosing(pic); }
  };
  return (
    <section className="screen pictures">
      <header className="bar pic-bar">
        <button type="button" className="toy home-btn" aria-label="집으로" onClick={onHome}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
            <rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" />
          </svg>
        </button>
        <button type="button" className="pic-title" {...tapProps(() => void Voice.say(theme.say))}>{theme.name}</button>
      </header>
      <div className={`pic-grid n${Math.min(theme.pictures.length, 6)}`}>
        {theme.pictures.map(pic => {
          const best = data.pictures[pic.id]?.jigsaw?.best;
          return (
            <button key={pic.id} type="button" className="toy pic-card" aria-label={pic.name} {...tapProps(() => tapPicture(pic))}>
              <img src={artUrl(pic.thumb)} alt="" draggable={false} />
              {best ? <span className="pic-badge" aria-label={`${best}조각 완성`}><MiniGrid pieces={best} size={40} /></span> : null}
            </button>
          );
        })}
      </div>
      {choosing && <PieceChooser pic={choosing} step={step} onPick={n => { setChoosing(null); onPlay(choosing, n); }} onClose={() => setChoosing(null)} />}
    </section>
  );
}

function PieceChooser({ pic, step, onPick, onClose }: { pic: Picture; step: number; onPick: (n: number) => void; onClose: () => void }) {
  const { pieces, recommended } = choicesAround(step, pic.jigsaw.maxPieces);
  return (
    <div className="chooser" onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="chooser-row">
        {pieces.map(n => {
          const { cols, rows } = gridFor(n);
          return (
            <button key={n} type="button" className={`toy choice${n === recommended ? ' rec' : ''}`} aria-label={`${n}조각`} onClick={() => onPick(n)}>
              <span className="choice-art">
                <img src={artUrl(pic.thumb)} alt="" draggable={false} />
                <svg viewBox={`0 0 ${cols} ${rows}`} preserveAspectRatio="none" aria-hidden="true">
                  {[...Array(cols - 1)].map((_, i) => <line key={`c${i}`} x1={i + 1} y1="0" x2={i + 1} y2={rows} />)}
                  {[...Array(rows - 1)].map((_, i) => <line key={`r${i}`} x1="0" y1={i + 1} x2={cols} y2={i + 1} />)}
                </svg>
              </span>
              <span className="choice-dots" aria-hidden="true">{n}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
