// 앱 흐름: 시작 → 홈(테마) → 그림 고르기 → 직소 → (완성) → 다시/더 많이/다른 그림
// 저장 규칙(00-plan 10.1): 읽기가 끝나기 전·읽기 오류 때는 저장을 잠가 기본값이 기록을 덮지 않게 한다.
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { SafeScreen } from './ui/SafeScreen';
import { StartScreen } from './screens/StartScreen';
import { HomeScreen } from './screens/HomeScreen';
import { PicturesScreen } from './screens/PicturesScreen';
import { ParentPanel, type StorageHealth } from './parent/ParentPanel';
import { DiagOverlay } from './ui/DiagOverlay';
import { RotateHint } from './ui/RotateHint';
import { Voice } from './audio/voice';
import { Sfx, setSfxEnabled } from './audio/sfx';
import { unlockAudio } from './audio/context';
import { L } from './audio/lines';
import { setIdleScreen } from './pwa';
import { kvGet, kvSet, persist } from './storage/idb';
import { addUsage, createSaver, defaultData, loadFrom, recordJigsaw, type Kv, type SaveData, type Settings } from './storage/store';
import { loadContent, type Content } from './content/load';
import { syncArt } from './content/art';
import type { Picture, Theme } from './content/types';
import { GRIDS, maxStepFor, stepOf } from './engines/jigsaw/grid';
import { rulesFor } from './engines/jigsaw/presets';
import type { JigsawResult } from './screens/jigsaw/JigsawScreen';

const JigsawScreen = lazy(() => import('./screens/jigsaw/JigsawScreen').then(m => ({ default: m.JigsawScreen })));

const idbKv: Kv = { get: k => kvGet(k), set: (k, v) => kvSet(k, v) };
const saver = createSaver(idbKv);

type ScreenId = 'start' | 'home' | 'pictures' | 'jigsaw';
interface Play { pic: Picture; pieces: number; n: number; intro: boolean }

export default function App() {
  const [data, setData] = useState<SaveData>(defaultData);
  const [health, setHealth] = useState<StorageHealth>({ status: 'loading', locked: true, lastError: null });
  const [content, setContent] = useState<Content | null>(null);
  const [screen, setScreen] = useState<ScreenId>('start');
  const [theme, setTheme] = useState<Theme | null>(null);
  const [play, setPlay] = useState<Play | null>(null);
  const [parent, setParent] = useState(false);
  const loaded = useRef(false);
  const introSaid = useRef(false);

  // 기록 읽기: 오류면 저장을 잠근 채 몇 번 다시 읽어 본다
  useEffect(() => {
    Voice.init();
    let alive = true;
    (async () => {
      for (let attempt = 0; attempt < 4 && alive; attempt++) {
        const r = await loadFrom(idbKv);
        if (!alive) return;
        if (r.status !== 'error') {
          loaded.current = true;
          saver.unlock();
          setData(r.data);
          setHealth({ status: r.status, locked: false, lastError: null });
          return;
        }
        setHealth({ status: 'error', locked: true, lastError: null, error: r.error });
        await new Promise(res => setTimeout(res, 1500 * (attempt + 1)));
      }
    })();
    loadContent().then(c => { if (!alive) return; setContent(c); void syncArt(c); }).catch(() => setContent(null));
    const bye = () => { void saver.flush(); };
    document.addEventListener('visibilitychange', bye);
    window.addEventListener('pagehide', bye);
    return () => { alive = false; document.removeEventListener('visibilitychange', bye); window.removeEventListener('pagehide', bye); };
  }, []);

  useEffect(() => {
    const s = data.settings;
    Voice.enabled = s.voice; Voice.rate = s.voiceRate; Voice.useFiles = s.useAudioFiles;
    setSfxEnabled(s.sfx);
    if (loaded.current) saver.save(data);
  }, [data]);

  // 앱 업데이트는 놀이 전(시작 화면)에만, 보호자 화면이 닫혀 있을 때
  useEffect(() => { setIdleScreen(screen === 'start' && !parent); }, [screen, parent]);

  // 놀이 시간: 화면이 보이고 보호자 화면이 닫혀 있을 때 15초마다
  const session = useRef({ ms: 0, reminded: false });
  useEffect(() => {
    if (screen === 'start') return;
    const t = setInterval(() => {
      if (document.hidden || parent) return;
      session.current.ms += 15000;
      setData(d => ({ ...d, usage: addUsage(d.usage, 15000) }));
    }, 15000);
    return () => clearInterval(t);
  }, [screen, parent]);

  const step = data.modes.jigsaw.step;
  const onSettings = (s: Partial<Settings>) => setData(d => ({ ...d, settings: { ...d.settings, ...s } }));
  const openParent = () => { Voice.stop(); setParent(true); };

  const goHome = () => {
    setPlay(null); setScreen('home');
    const due = data.settings.playReminder > 0 && session.current.ms >= data.settings.playReminder * 60000 && !session.current.reminded;
    if (due) { session.current.reminded = true; setTimeout(() => void Voice.say(L.restAsk), 350); }
  };
  // 놀이 안내는 앱을 켠 뒤 첫 판에만(한글게임 원칙)
  const startPlay = (pic: Picture, pieces: number) => {
    const intro = !introSaid.current;
    introSaid.current = true;
    setPlay(p => ({ pic, pieces, n: (p?.n ?? 0) + 1, intro }));
    setScreen('jigsaw');
  };

  const onFinish = (pic: Picture, pieces: number, r: JigsawResult) => setData(d => {
    const st = d.modes.jigsaw;
    const round = { mode: 'jigsaw', items: [pic.id], size: pieces, step: stepOf(pieces), timeMs: r.timeMs, wrongDrops: r.wrong, hintLevel: r.hintLevel, listens: r.eyes, firstPickCorrect: r.firstPick, at: Date.now() };
    return {
      ...d,
      pictures: recordJigsaw(d.pictures, pic.id, pieces, r.timeMs),
      // 1차: 자동 조절 없이 기록만(2차에서 updateAdaptive로)
      modes: { ...d.modes, jigsaw: { ...st, history: [...st.history, round].slice(-300) } },
    };
  });

  const morePieces = (pic: Picture, pieces: number) => {
    const s = stepOf(pieces) + 1;
    return s <= maxStepFor(pic.jigsaw.maxPieces) && GRIDS[s] ? GRIDS[s].pieces : null;
  };

  return (
    <>
      {screen === 'start' && <StartScreen onOpenParent={openParent} onStart={() => {
        unlockAudio(); Sfx.woof(); void persist(); setScreen('home');
        void Voice.say(L.greet);
      }} />}
      <SafeScreen key={`${screen}-${play?.n ?? 0}`} where={screen} onHome={goHome}>
        {screen === 'home' && content && <HomeScreen content={content} onOpenParent={openParent} onTheme={t => { setTheme(t); setScreen('pictures'); }} />}
        {screen === 'home' && !content && <div className="screen center-msg">그림 목록을 불러오는 중…</div>}
        {screen === 'pictures' && theme && <PicturesScreen theme={theme} data={data} step={step} onPlay={startPlay} onHome={goHome} />}
        {screen === 'jigsaw' && play && (
          <Suspense fallback={null}>
            <JigsawScreen key={play.n} pic={play.pic} pieces={play.pieces} rules={rulesFor(play.pieces)} traySide={data.settings.traySide}
              intro={play.intro}
              morePieces={morePieces(play.pic, play.pieces)}
              onFinish={r => onFinish(play.pic, play.pieces, r)}
              onHome={goHome} onPictures={() => { setPlay(null); setScreen('pictures'); }} onPlay={n => startPlay(play.pic, n)} />
          </Suspense>
        )}
      </SafeScreen>
      {parent && <ParentPanel data={data} health={{ ...health, locked: saver.locked, lastError: saver.lastError }} onSettings={onSettings} onClose={() => setParent(false)} />}
      {data.settings.diag && <DiagOverlay />}
      <RotateHint />
    </>
  );
}
