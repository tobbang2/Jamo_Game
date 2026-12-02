// 직소 퍼즐 놀이 화면(00-plan 7장). 조각 층은 JigsawController(React 밖)가 다루고,
// 이 화면은 위 막대(집·멍이냥이·진행·완성 그림 보기)와 완성 화면만 그린다.
import { useEffect, useRef, useState } from 'react';
import { DogStrip } from '../../character/DogStrip';
import { useDogMood } from '../../character/useDogMood';
import { Sfx } from '../../audio/sfx';
import { Voice } from '../../audio/voice';
import { useScopedVoice } from '../../audio/useScopedVoice';
import { L } from '../../audio/lines';
import { MiniGrid } from '../../ui/MiniGrid';
import { runConfetti } from '../../ui/confetti';
import { artUrl } from '../../content/art';
import { StoryPopup } from '../../ui/StoryPopup';
import { storyReady } from '../../ui/storyReady';
import { BookIcon, PictureIcon } from '../../ui/icons';
import type { Picture } from '../../content/types';
import type { JigsawRules } from '../../engines/jigsaw/presets';
import type { JigsawSnapshot } from '../../engines/jigsaw/resume';
import { JigsawController, type JigsawResult } from './controller';
import type { Layout } from './layout';
import './jigsaw.css';

export type { JigsawResult };

interface Props {
  pic: Picture; pieces: number; rules: JigsawRules; traySide: 'right' | 'left'; intro: boolean;
  /** 완성 화면의 "조각 더 많이"(없으면 버튼 없음) */
  morePieces: number | null;
  onFinish: (r: JigsawResult) => void;
  /** 이어서 하기: 되살릴 판(없으면 새 판) */
  resume?: JigsawSnapshot | null;
  /** 판 위에 놓을 때마다·화면을 떠날 때 지금 판(하나도 안 놓았으면 null = 지움) */
  onProgress?: (s: JigsawSnapshot | null) => void;
  onHome: () => void; onPictures: () => void; onPlay: (pieces: number) => void;
}

export function JigsawScreen(p: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLCanvasElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const confettiRef = useRef<HTMLCanvasElement>(null);
  const ctrl = useRef<JigsawController | null>(null);
  const finishRef = useRef(p.onFinish);
  const progressRef = useRef(p.onProgress);
  const resumeRef = useRef(p.resume ?? null);
  const voice = useScopedVoice();
  const dog = useDogMood();
  const [phase, setPhase] = useState<'loading' | 'playing' | 'done' | 'error'>('loading');
  const [placed, setPlaced] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [peek, setPeek] = useState(false);
  const [story, setStory] = useState(false);
  const [showButtons, setShowButtons] = useState(false);
  const [lay, setLay] = useState<Layout | null>(null);
  useEffect(() => { finishRef.current = p.onFinish; progressRef.current = p.onProgress; });

  // 화면이 열릴 때 한 번: 조종기를 만들고 시작. 다시 하기·조각 수 바꾸기는 App이 화면을 새로 연다(key)
  const { pic, pieces, rules, traySide, intro } = p;
  const { flash } = dog;
  useEffect(() => {
    const stage = stageRef.current!, confetti = confettiRef.current, board = boardRef.current!;
    let stopConfetti = () => {};
    const timers: ReturnType<typeof setTimeout>[] = [];
    const c = new JigsawController(
      { stage, layer: layerRef.current!, board, glow: glowRef.current! },
      pic, pieces, rules, traySide,
      {
        onLayout: setLay,
        onPlaced: setPlaced,
        onDragging: setDragging,
        onCheer: () => flash('happy', 1200),
        onProgress: snap => progressRef.current?.(snap),
        onComplete: r => {
          setPhase('done');
          Sfx.fanfare();
          flash('cheer', 3000);
          if (confetti) stopConfetti = runConfetti(confetti, 2400);
          void voice.say(pic.name, { after: true });
          finishRef.current(r);
          progressRef.current?.(null);
          timers.push(setTimeout(() => { stopConfetti(); setShowButtons(true); }, 1600));
        },
      },
      resumeRef.current,
    );
    ctrl.current = c;
    (window as unknown as { __jamo?: unknown }).__jamo = c.debug();
    c.start().then(() => {
      setPhase(ph => (ph === 'loading' ? 'playing' : ph));
      if (intro) void voice.say(L.jigsawIntro, { after: true });
    }).catch(() => setPhase('error'));
    // 앱을 뒤로 보내면(홈 버튼·잠금) 지금 판을 저장해 둔다
    const onHide = () => { if (document.hidden) { const snap = c.snapshot(); if (snap) progressRef.current?.(snap); } };
    document.addEventListener('visibilitychange', onHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      const snap = c.snapshot();
      if (snap) progressRef.current?.(snap);
      c.dispose();
      stopConfetti();
      timers.forEach(clearTimeout);
      if (confetti) confetti.width = confetti.height = 0;
      delete (window as unknown as { __jamo?: unknown }).__jamo;
      ctrl.current = null;
    };
  }, [pic, pieces, rules, traySide, intro, flash, voice]);

  const onPeek = () => {
    if (phase !== 'playing' || peek) return;
    ctrl.current?.peeked();
    setPeek(true);
    setTimeout(() => setPeek(false), 3000);
  };

  return (
    <section className={`screen jigsaw side-${traySide}${phase === 'done' ? ' is-done' : ''}`}>
      <header className="bar game-bar jg-bar">
        <button type="button" className="toy home-btn" aria-label="집으로" onClick={p.onHome}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
            <rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" />
          </svg>
        </button>
        <DogStrip mood={dog.mood} paused={dragging} onTap={() => flash('happy')} />
        <div className={`jg-progress${pieces > 12 ? ' as-bar' : ''}`} role="img" aria-label={`${pieces}조각 중 ${placed}조각`}>
          {pieces <= 12
            ? [...Array(pieces)].map((_, i) => <span key={i} className={i < placed ? 'on' : ''} />)
            : <span className="jg-bar-fill" style={{ width: `${(placed / pieces) * 100}%` }} />}
        </div>
        <button type="button" className="toy peek-btn" aria-label="완성 그림 잠깐 보기" onPointerDown={onPeek}>
          <PictureIcon />
        </button>
        {storyReady(pic.story) && (
          <button type="button" className="toy story-btn" aria-label="그림 이야기 듣기"
            onClick={() => { setStory(true); void voice.say(pic.story!, { who: 'story' }); }}>
            <BookIcon />
          </button>
        )}
      </header>
      <div className="jg-stage" ref={stageRef}
        onPointerDown={e => { if (ctrl.current?.down(e.nativeEvent)) { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 무시 */ } } }}
        onPointerMove={e => ctrl.current?.move(e.nativeEvent)}
        onPointerUp={e => ctrl.current?.up(e.nativeEvent)}
        onPointerCancel={e => ctrl.current?.up(e.nativeEvent)}>
        <div className="jg-board" style={lay ? { transform: `translate(${lay.board.x}px, ${lay.board.y}px)`, width: lay.board.w, height: lay.board.h } : undefined}>
          <canvas ref={boardRef} className="jg-board-cv" style={lay ? { width: lay.board.w, height: lay.board.h } : undefined} />
          {peek && <img className="jg-peek" src={artUrl(pic.art)} alt="" />}
        </div>
        {lay && <div className="jg-tray" style={{ transform: `translate(${lay.tray.x}px, ${lay.tray.y}px)`, width: lay.tray.w, height: lay.tray.h }} />}
        <div className="jg-glow" ref={glowRef} />
        <div className="jg-layer" ref={layerRef} />
        <canvas className="jg-confetti" ref={confettiRef} />
        {phase === 'loading' && <div className="jg-loading" aria-label="준비 중"><span /><span /><span /></div>}
        {phase === 'error' && <div className="jg-loading"><button type="button" className="toy" onClick={p.onPictures}>그림을 아직 못 받았어요</button></div>}
      </div>
      {showButtons && (
        <div className="jg-done-actions">
          <button type="button" className="toy jg-act" aria-label={L.again} onClick={() => p.onPlay(pieces)}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M38 24 A14 14 0 1 1 33 13" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /><path d="M34 5 L34 15 L24 15" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          {p.morePieces && (
            <button type="button" className="toy jg-act jg-more" aria-label={L.more} onClick={() => p.onPlay(p.morePieces!)}>
              <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 40 V10 M12 22 L24 10 L36 22" fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <MiniGrid pieces={p.morePieces} />
            </button>
          )}
          <button type="button" className="toy jg-act jg-pics" aria-label={L.pictures} onClick={p.onPictures}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="7" width="15" height="15" rx="3" fill="currentColor" /><rect x="26" y="7" width="15" height="15" rx="3" fill="currentColor" /><rect x="7" y="26" width="15" height="15" rx="3" fill="currentColor" /><rect x="26" y="26" width="15" height="15" rx="3" fill="currentColor" /></svg>
          </button>
        </div>
      )}
      {story && <StoryPopup src={artUrl(pic.art)} onClose={() => { Voice.stop(); setStory(false); }} />}
    </section>
  );
}
