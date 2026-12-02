// 찾기 놀이 화면(3차): 숨은 그림 찾기(seek) · 틀린 그림 찾기(spotdiff). 규칙은 engines/find/find.ts.
// - 숨은 그림: 그림 한 장 + 위 막대에 찾을 것들의 동그란 미리보기(그림에서 오려 냄 — 글자 없이 무엇을 찾을지 보임).
//   찾으면 그 이름을 읽어 준다. 미리보기를 눌러도 이름을 읽어 준다.
// - 틀린 그림: 판 그림과 바꾼 그림을 나란히. 어느 쪽을 눌러도 되고, 찾으면 양쪽에 동그라미.
// - 엉뚱한 곳을 눌러도 벌 없음(작은 소리만). 15초 가만히 있으면 남은 것 하나 근처가 살짝 반짝인다.
// - 다 찾으면 색종이 + 그림 이름만 한 번(칭찬 문장은 읽지 않는다).
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Picture, Spot } from '../../content/types';
import { artUrl } from '../../content/art';
import { StoryPopup } from '../../ui/StoryPopup';
import { storyReady } from '../../ui/storyReady';
import { BookIcon } from '../../ui/icons';
import { L } from '../../audio/lines';
import { Sfx } from '../../audio/sfx';
import { Voice } from '../../audio/voice';
import { useScopedVoice } from '../../audio/useScopedVoice';
import { DogStrip } from '../../character/DogStrip';
import { useDogMood } from '../../character/useDogMood';
import { runConfetti } from '../../ui/confetti';
import { HINT_IDLE_MS, foundCount, hintTarget, newFind, tapFind, type FindItem, type FindState } from '../../engines/find/find';
import './find.css';

export interface FindResult { ms: number; misses: number; hints: number }

interface Props {
  pic: Picture;
  mode: 'seek' | 'spotdiff';
  intro: boolean;
  onHome: () => void;
  onPictures: () => void;
  onAgain: () => void;
  onFinish: (r: FindResult) => void;
}

/** 이미 찾은 자리의 동그라미 */
interface Mark { key: string; spot: Spot }

export default function FindScreen(p: Props) {
  const { pic, mode } = p;
  const voice = useScopedVoice();
  const dog = useDogMood();
  const items: FindItem[] = useMemo(
    () => (mode === 'seek' ? (pic.seek ?? []).map(t => ({ say: t.say, spots: t.spots })) : (pic.spotDiff?.spots ?? []).map(s => ({ spots: [s] }))),
    [pic, mode],
  );
  const [st, setSt] = useState<FindState>(() => newFind(items));
  const [marks, setMarks] = useState<Mark[]>([]);
  const [hint, setHint] = useState<Spot | null>(null);
  const [lastTap, setLastTap] = useState(() => Date.now());
  const [story, setStory] = useState(false);
  const confettiRef = useRef<HTMLCanvasElement>(null);
  const finishRef = useRef(p.onFinish);
  useEffect(() => { finishRef.current = p.onFinish; });
  const done = st.doneAt !== null;

  // 첫 판 안내(앱을 켠 뒤 그 놀이 처음 한 번)
  const introRef = useRef(p.intro);
  useEffect(() => {
    if (introRef.current) void voice.say(mode === 'seek' ? L.seekIntro : L.spotIntro, { after: true });
  }, [voice, mode]);

  // 힌트: 마지막 누름 뒤 15초 가만히 있으면 남은 것 하나를 2.5초 반짝
  useEffect(() => {
    if (done || story) return;   // 이야기를 듣는 동안은 힌트도 쉰다
    const t = setTimeout(() => {
      const h = hintTarget(st);
      if (!h) return;
      setHint(h.spot);
      setSt(s => ({ ...s, hints: s.hints + 1 }));
      Sfx.sparkle();
    }, HINT_IDLE_MS);
    const off = setTimeout(() => setHint(null), HINT_IDLE_MS + 2500);
    return () => { clearTimeout(t); clearTimeout(off); };
  }, [lastTap, done, st, story]);

  // 다 찾으면: 색종이 + 이름 + 기록
  useEffect(() => {
    if (!done) return;
    Sfx.fanfare();
    dog.flash('happy', 2500);
    void voice.say(pic.name, { after: true });
    finishRef.current({ ms: st.doneAt! - st.startedAt, misses: st.misses, hints: st.hints });
    const cv = confettiRef.current;
    const stop = cv ? runConfetti(cv, 2600) : () => {};
    return stop;
    // 끝난 순간 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  const onTap = (e: React.PointerEvent<HTMLDivElement>) => {
    if (done) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const res = tapFind(st, x, y);
    setLastTap(Date.now());
    setHint(null);
    if (res.kind === 'found') {
      const it = items[res.index];
      const spot = it.spots.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a));
      setMarks(m => [...m, { key: `${res.index}`, spot }]);
      Sfx.found();
      dog.flash('happy', 900);
      if (it.say) void voice.say(it.say);
    } else if (res.kind === 'again') {
      Sfx.pop();
    } else {
      Sfx.softNo();
    }
    setSt(res.state);
  };

  const ring = (s: Spot, cls: string, key: string) => (
    <span key={key} className={cls} style={{ left: `${s[0] * 100}%`, top: `${s[1] * 100}%`, width: `${s[2] * 200}%`, aspectRatio: '1' }} />
  );
  const overlay = (
    <>
      {marks.map(m => ring(m.spot, 'fd-mark', m.key))}
      {hint && ring(hint, 'fd-hint', 'hint')}
    </>
  );

  return (
    <section className={`screen find mode-${mode}${done ? ' is-done' : ''}`}>
      <header className="bar game-bar fd-bar">
        <button type="button" className="toy home-btn" aria-label="집으로" onClick={p.onHome}>
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M8 23 L24 9 L40 23" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13 21 V38 H35 V21" fill="#FFF5E1" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
            <rect x="20" y="27" width="8" height="11" rx="2" fill="currentColor" />
          </svg>
        </button>
        <DogStrip mood={dog.mood} onTap={() => dog.flash('happy')} />
        {/* 찾을 것: 위 막대 가운데에 크게(2026-12-02 보호자 요청) */}
        {mode === 'seek' ? (
          <div className="fd-targets" role="group" aria-label="찾을 것">
            <span className="fd-glass" aria-hidden="true">
              <svg viewBox="0 0 48 48"><circle cx="20" cy="20" r="12" fill="#fff" stroke="currentColor" strokeWidth="5" /><path d="M29 29 L41 41" stroke="currentColor" strokeWidth="7" strokeLinecap="round" /></svg>
            </span>
            {(pic.seek ?? []).map((t, i) => {
              const s = t.spots[0];
              // 그림에서 그 자리를 동그랗게 오려 보여 준다: 배경을 (1/지름)배로 키워 자리 가운데를 맞춤
              const zoom = 1 / Math.max(0.06, s[2] * 2.4);
              return (
                <button key={i} type="button" className={`fd-target${st.found[i] ? ' got' : ''}`} aria-label={t.say}
                  onClick={() => { Sfx.pop(); void voice.say(t.say); }}
                  style={{
                    backgroundImage: `url(${artUrl(pic.art)})`,
                    backgroundSize: `${zoom * 100}% ${zoom * 100}%`,
                    backgroundPosition: `${clamp01((s[0] * zoom - 0.5) / (zoom - 1)) * 100}% ${clamp01((s[1] * zoom - 0.5) / (zoom - 1)) * 100}%`,
                  }} />
              );
            })}
          </div>
        ) : (
          <div className="fd-dots" role="img" aria-label={`${items.length}군데 중 ${foundCount(st)}군데`}>
            {items.map((_, i) => <span key={i} className={st.found[i] ? 'on' : ''} />)}
          </div>
        )}
        <span className="fd-gap" />
        {storyReady(pic.story) ? (
          <button type="button" className="toy story-btn" aria-label="그림 이야기 듣기"
            onClick={() => { setStory(true); setHint(null); void voice.say(pic.story!, { who: 'story' }); }}>
            <BookIcon />
          </button>
        ) : <span className="fd-side" />}
      </header>
      <div className="fd-stage">
        {mode === 'seek' ? (
          <div className="fd-pic one" onPointerDown={onTap}>
            <img src={artUrl(pic.art)} alt={pic.name} draggable={false} />
            {overlay}
          </div>
        ) : (
          <div className="fd-pair">
            <div className="fd-pic" onPointerDown={onTap}>
              <img src={artUrl(pic.art)} alt={pic.name} draggable={false} />
              {overlay}
            </div>
            <div className="fd-pic" onPointerDown={onTap}>
              <img src={artUrl(pic.spotDiff!.art)} alt="" draggable={false} />
              {overlay}
            </div>
          </div>
        )}
        <canvas className="fd-confetti" ref={confettiRef} />
      </div>
      {done && (
        <div className="fd-done-actions">
          <button type="button" className="toy fd-act" aria-label={L.again} onClick={p.onAgain}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M38 24 A14 14 0 1 1 33 13" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" /><path d="M34 5 L34 15 L24 15" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <button type="button" className="toy fd-act fd-pics" aria-label={L.pictures} onClick={p.onPictures}>
            <svg viewBox="0 0 48 48" aria-hidden="true"><rect x="7" y="7" width="15" height="15" rx="3" fill="currentColor" /><rect x="26" y="7" width="15" height="15" rx="3" fill="currentColor" /><rect x="7" y="26" width="15" height="15" rx="3" fill="currentColor" /><rect x="26" y="26" width="15" height="15" rx="3" fill="currentColor" /></svg>
          </button>
        </div>
      )}
      {story && <StoryPopup src={artUrl(pic.art)} onClose={() => { Voice.stop(); setStory(false); setLastTap(Date.now()); }} />}
    </section>
  );
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
