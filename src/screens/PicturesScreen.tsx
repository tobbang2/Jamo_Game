// 그림 고르기 + 조각 수 고르기(00-plan 7.7).
// - 그림을 누르면 이름을 읽어 준다.
// - 그림이 6장을 넘으면 6장씩 쪽으로 나누고 양옆 큰 화살표로 넘긴다(끌어 올리기는 누르는 순간 고르는 tapProps와 부딪혀서 쓰지 않음).
// - 놀이가 둘 이상인 그림(3차: 숨은 그림·틀린 그림 재료가 있는 그림)은 누르면 놀이 고르기가 먼저 뜨고, 카드 아래에 작은 놀이 표시가 붙는다.
// - 하다 만 판이 있는 그림은 왼쪽 위에 조각 고리(맞춘 만큼 채워짐)를 달고, 누르면 고르기 없이 그 판을 잇는다(2차 이어서 하기).
// - 보호자 설정 '아이가 고르기'면 선택지 3개(한 칸 쉬운 것 · 추천 · 한 칸 어려운 것)를 그림 위 격자로 보여 준다. '자동'이면 바로 시작.
import { useEffect, useRef, useState } from 'react';
import { Voice } from '../audio/voice';
import { Sfx } from '../audio/sfx';
import { tapProps } from '../ui/tap';
import { artUrl } from '../content/art';
import type { Picture, Theme } from '../content/types';
import type { SaveData } from '../storage/store';
import { choicesAround, gridFor } from '../engines/jigsaw/grid';
import { MiniGrid } from '../ui/MiniGrid';
import { placedCount } from '../engines/jigsaw/board';
import type { JigsawSnapshot } from '../engines/jigsaw/resume';
import { modesFor, type PlayMode } from '../modes/modes';
import { ModeIcon } from '../modes/ModeIcon';
import { SelectBackdrop } from '../ui/Backdrop';
import './pictures.css';

/** 한 쪽에 보이는 그림 수(3×2, iPad 가로에서 끌어 올리지 않고 다 보이는 크기) */
export const PAGE_SIZE = 6;

export function PicturesScreen({ theme, data, step, resumes, onPlay, onFind, onHome, focus, onFocused }:
  { theme: Theme; data: SaveData; step: number; resumes: Record<string, JigsawSnapshot>; onPlay: (pic: Picture, pieces: number, resume?: JigsawSnapshot | null) => void;
    onFind: (pic: Picture, mode: 'seek' | 'spotdiff') => void; onHome: () => void; focus?: string | null; onFocused?: () => void }) {
  const [choosing, setChoosing] = useState<Picture | null>(null);
  const [modeFor, setModeFor] = useState<Picture | null>(null);
  const focusIdx = focus ? theme.pictures.findIndex(p => p.id === focus) : -1;
  const [page, setPage] = useState(() => (focusIdx >= 0 ? Math.floor(focusIdx / PAGE_SIZE) : 0));
  const pages = Math.max(1, Math.ceil(theme.pictures.length / PAGE_SIZE));
  const shown = theme.pictures.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);
  const turn = (d: number) => { Sfx.pop(); setPage(p => (p + d + pages) % pages); };
  const tapPicture = (pic: Picture) => {
    void Voice.say(pic.name);
    if (modesFor(pic).length > 1) { Sfx.pop(); setModeFor(pic); return; }
    startJigsaw(pic);
  };
  const pickMode = (pic: Picture, m: PlayMode, line: string) => {
    setModeFor(null);
    void Voice.say(line);
    if (m === 'jigsaw') startJigsaw(pic); else onFind(pic, m);
  };
  const startJigsaw = (pic: Picture) => {
    const r = resumes[pic.id];
    if (r) { Sfx.pop(); onPlay(pic, r.pieces, r); return; }
    const { recommended } = choicesAround(step, pic.jigsaw.maxPieces);
    if (data.settings.pieceChoice === 'auto') onPlay(pic, recommended);
    else { Sfx.pop(); setChoosing(pic); }
  };
  // 미술관의 빈 액자에서 왔으면: 열리자마자 그 그림을 누른 것처럼(이름 읽기 → 놀이 고르기 또는 바로 퍼즐) 한 번
  const focusDone = useRef(false);
  useEffect(() => {
    if (focusDone.current || focusIdx < 0) return;
    focusDone.current = true;
    onFocused?.();
    tapPicture(theme.pictures[focusIdx]);
    // 열릴 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <section className="screen pictures has-backdrop">
      <SelectBackdrop />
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
      <div className="pic-body">
      {pages > 1 && <button type="button" className="toy pic-turn prev" aria-label="앞 그림들" {...tapProps(() => turn(-1))}><Chevron dir={-1} /></button>}
      <div className={`pic-grid n${Math.min(theme.pictures.length, PAGE_SIZE)}`} key={page}>
        {shown.map(pic => {
          const best = data.pictures[pic.id]?.jigsaw?.best;
          const r = resumes[pic.id];
          return (
            <button key={pic.id} type="button" className="toy pic-card" aria-label={pic.name} {...tapProps(() => tapPicture(pic))}>
              <img src={artUrl(pic.thumb)} alt="" draggable={false} />
              {best ? <span className="pic-badge" aria-label={`${best}조각 완성`}><MiniGrid pieces={best} size={40} /></span> : null}
              {modesFor(pic).length > 1 && <span className="pic-modes" aria-hidden="true">{modesFor(pic).filter(m => m.id !== 'jigsaw').map(m => <ModeIcon key={m.id} mode={m.id} size={34} />)}</span>}
              {r && <span className="pic-resume" style={{ '--p': `${Math.round((placedCount(r.board) / r.pieces) * 100)}%` } as React.CSSProperties} aria-label="하던 퍼즐 이어서"><PieceIcon /></span>}
            </button>
          );
        })}
      </div>
      {pages > 1 && <button type="button" className="toy pic-turn next" aria-label="다음 그림들" {...tapProps(() => turn(1))}><Chevron dir={1} /></button>}
      </div>
      {pages > 1 && <div className="pic-dots" aria-hidden="true">{[...Array(pages)].map((_, i) => <span key={i} className={i === page ? 'on' : ''} />)}</div>}
      {modeFor && (
        <div className="chooser" onPointerDown={e => { if (e.target === e.currentTarget) setModeFor(null); }}>
          <div className="chooser-row">
            {modesFor(modeFor).map(m => (
              <button key={m.id} type="button" className={`toy mode-choice m-${m.id}`} aria-label={m.line} onClick={() => pickMode(modeFor, m.id, m.line)}>
                <ModeIcon mode={m.id} size={120} />
                {m.id === 'jigsaw' && resumes[modeFor.id] && <span className="mode-resume" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
      )}
      {choosing && <PieceChooser pic={choosing} step={step} onPick={n => { setChoosing(null); onPlay(choosing, n); }} onClose={() => setChoosing(null)} />}
    </section>
  );
}

/** 퍼즐 조각 모양(이어서 하기 표시) */
function PieceIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M12 16 H20 A5 5 0 1 1 28 16 H36 V24 A5 5 0 1 0 36 32 V38 H12 Z" fill="var(--paper)" stroke="var(--ink)" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

function Chevron({ dir }: { dir: 1 | -1 }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d={dir > 0 ? 'M18 10 L32 24 L18 38' : 'M30 10 L16 24 L30 38'} fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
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
