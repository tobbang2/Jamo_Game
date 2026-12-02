// 앱 흐름: 시작 → 홈(테마·스티커북) → 그림 고르기 → 직소 → (완성) → 다시/더 많이/다른 그림
// 저장 규칙(00-plan 10.1): 읽기가 끝나기 전·읽기 오류 때는 저장을 잠가 기본값이 기록을 덮지 않게 한다.
// 2차: 자동 조절(완성할 때마다), 이어서 하기(IndexedDB 'progress'), 그림 숨기기, 백업.
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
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
import { kvGet, kvSet, persist, progClear, progDel, progEntries, progSet } from './storage/idb';
import { addUsage, createSaver, defaultData, loadFrom, recordFind, recordJigsaw, type Kv, type SaveData, type Settings } from './storage/store';
import { makeBackup, parseBackup, shareOrDownload } from './storage/backup';
import { loadContent, withoutHidden, type Content } from './content/load';
import { syncArt } from './content/art';
import type { Picture, ThemeGroup } from './content/types';
import { GRIDS, maxStepFor, stepOf } from './engines/jigsaw/grid';
import { jigsawAdaptive, rulesFor } from './engines/jigsaw/presets';
import { progressKey, validSnapshot, type JigsawSnapshot } from './engines/jigsaw/resume';
import { updateAdaptive } from './engines/adaptive';
import { CHANNEL } from './platform/channel';
import { logError } from './ui/errorLog';
import type { JigsawResult } from './screens/jigsaw/JigsawScreen';

const JigsawScreen = lazy(() => import('./screens/jigsaw/JigsawScreen').then(m => ({ default: m.JigsawScreen })));
// 3차 찾기 놀이(숨은 그림·틀린 그림)도 따로 싣는다
const FindScreen = lazy(() => import('./screens/find/FindScreen'));
const GalleryScreen = lazy(() => import('./screens/gallery/GalleryScreen'));

const idbKv: Kv = { get: k => kvGet(k), set: (k, v) => kvSet(k, v) };
const saver = createSaver(idbKv);

type ScreenId = 'start' | 'home' | 'pictures' | 'jigsaw' | 'gallery' | 'find';
interface FindPlay { pic: Picture; mode: 'seek' | 'spotdiff'; n: number; intro: boolean }
interface Play { pic: Picture; pieces: number; n: number; intro: boolean; resume: JigsawSnapshot | null }

/** 이 그림에서 지금 낼 수 있는 조각 수인가(그림 maxPieces·아이 나이 상한) */
const allowedFor = (pic: Picture) => (pieces: number) => { const s = stepOf(pieces); return s >= 0 && s <= maxStepFor(pic.jigsaw.maxPieces); };

export default function App() {
  const [data, setData] = useState<SaveData>(defaultData);
  const [health, setHealth] = useState<StorageHealth>({ status: 'loading', locked: true, lastError: null });
  const [content, setContent] = useState<Content | null>(null);
  const [screen, setScreen] = useState<ScreenId>('start');
  const [themeId, setThemeId] = useState<string | null>(null);
  /** 미술관 빈 액자에서 온 그림: 그림 고르기가 열리면 그 그림을 누른 것처럼 한 번 */
  const [focusPic, setFocusPic] = useState<string | null>(null);
  /** 홈의 큰 갈래(명화·창작). 그림 고르기에서 집으로 오면 그 갈래의 테마들로 돌아온다 */
  const [group, setGroup] = useState<ThemeGroup | null>(null);
  /** 이어서 하기 판: 그림 id → 판 */
  const [resumes, setResumes] = useState<Record<string, JigsawSnapshot>>({});
  const [play, setPlay] = useState<Play | null>(null);
  const [parent, setParent] = useState(false);
  const loaded = useRef(false);
  const introSaid = useRef(false);
  const findIntroSaid = useRef<Set<string>>(new Set());
  const [find, setFind] = useState<FindPlay | null>(null);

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

  // 이어서 하기 판 읽기: 그림·조각 수가 지금도 맞는 것만 남기고 나머지는 지운다
  useEffect(() => {
    if (!content) return;
    let alive = true;
    progEntries().then(entries => {
      if (!alive) return;
      const ok: Record<string, JigsawSnapshot> = {};
      for (const [k, v] of entries) {
        const picId = k.startsWith('jigsaw:') ? k.slice(7) : '';
        const pic = content.byId.get(picId);
        const snap = pic ? validSnapshot(v, pic.id, rulesFor((v as { pieces?: number })?.pieces ?? 0).cutStyle, allowedFor(pic)) : null;
        if (snap) ok[pic!.id] = snap; else void progDel(k).catch(() => {});
      }
      setResumes(ok);
    }).catch(e => logError('progress', String(e)));
    return () => { alive = false; };
  }, [content]);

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
  // 아이 화면에는 보호자가 숨긴 그림을 빼고 보여 준다(기록은 그대로)
  const visible = useMemo(() => (content ? withoutHidden(content, data.settings.hiddenPictures) : null), [content, data.settings.hiddenPictures]);
  const theme = visible?.themes.find(t => t.id === themeId) ?? null;
  const onSettings = (s: Partial<Settings>) => setData(d => ({ ...d, settings: { ...d.settings, ...s } }));
  const openParent = () => { Voice.stop(); setParent(true); };

  const goHome = () => {
    setPlay(null); setScreen('home');
    const due = data.settings.playReminder > 0 && session.current.ms >= data.settings.playReminder * 60000 && !session.current.reminded;
    if (due) { session.current.reminded = true; setTimeout(() => void Voice.say(L.restAsk), 350); }
  };
  // 놀이 안내는 앱을 켠 뒤 첫 판에만(한글게임 원칙)
  const startPlay = (pic: Picture, pieces: number, resume: JigsawSnapshot | null = null) => {
    const intro = !introSaid.current;
    introSaid.current = true;
    setPlay(p => ({ pic, pieces, n: (p?.n ?? 0) + 1, intro, resume }));
    setScreen('jigsaw');
  };

  /** 찾기 놀이 시작(놀이 안내는 앱을 켠 뒤 놀이마다 처음 한 번) */
  const startFind = (pic: Picture, mode: 'seek' | 'spotdiff') => {
    const intro = !findIntroSaid.current.has(mode);
    findIntroSaid.current.add(mode);
    setFind(f => ({ pic, mode, n: (f?.n ?? 0) + 1, intro }));
    setScreen('find');
  };

  /** 판 위에 놓을 때마다·떠날 때 저장, 완성하면 지움(저장 실패해도 놀이는 계속) */
  const onProgress = (pic: Picture, snap: JigsawSnapshot | null) => {
    const k = progressKey(pic.id);
    if (snap) {
      setResumes(r => ({ ...r, [pic.id]: snap }));
      progSet(k, snap).catch(e => logError('progress', String(e)));
    } else {
      setResumes(r => { if (!(pic.id in r)) return r; const n = { ...r }; delete n[pic.id]; return n; });
      progDel(k).catch(e => logError('progress', String(e)));
    }
  };

  const onFinish = (pic: Picture, pieces: number, r: JigsawResult) => setData(d => {
    const st = d.modes.jigsaw;
    const round = { mode: 'jigsaw', items: [pic.id], size: pieces, step: stepOf(pieces), timeMs: r.timeMs, wrongDrops: r.wrong, hintLevel: r.hintLevel, listens: r.eyes, firstPickCorrect: r.firstPick, at: Date.now() };
    return {
      ...d,
      pictures: recordJigsaw(d.pictures, pic.id, pieces, r.timeMs),
      // 자동 조절: 추천 단계에서 3판 순조로우면 올리고, 어려워하면 내린다(presets.ts jigsawAdaptive)
      modes: { ...d.modes, jigsaw: updateAdaptive(st, round, jigsawAdaptive()) },
    };
  });

  /* ---------- 보호자 화면 ---------- */
  const setStep = (pieces: number) => setData(d => {
    const st = d.modes.jigsaw, to = stepOf(pieces);
    if (to < 0 || to === st.step) return d;
    return { ...d, modes: { ...d.modes, jigsaw: { ...st, step: to, sinceChange: 0, changes: [...st.changes, { at: Date.now(), from: st.step, to, why: '보호자가 정함' }].slice(-50) } } };
  });
  const exportBackup = async () => {
    await saver.flush();
    const progress = Object.fromEntries(Object.values(resumes).map(r => [progressKey(r.picId), r]));
    return shareOrDownload(makeBackup(data, progress, CHANNEL));
  };
  /** 불러오기: 지금 기록을 먼저 보관하고 바꾼다. 실패하면 이유 문장 */
  const importBackup = async (text: string): Promise<string | null> => {
    const r = parseBackup(text);
    if (!r.ok) return r.why;
    if (saver.locked) return '저장이 잠겨 있어서 불러올 수 없어요. 앱을 다시 연 뒤 해 주세요';
    try {
      await saver.flush();
      await kvSet(`save-before-import-${Date.now()}`, data);
      await progClear();
      for (const [k, v] of Object.entries(r.progress)) await progSet(k, v);
    } catch (e) { return `기기 저장에 실패했어요: ${String((e as Error)?.message ?? e)}`; }
    setData(r.save);
    setResumes(Object.fromEntries(Object.values(r.progress).map(v => [v.picId, v])));
    return null;
  };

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
      <SafeScreen key={`${screen}-${screen === 'find' ? find?.n ?? 0 : play?.n ?? 0}`} where={screen} onHome={goHome}>
        {screen === 'home' && visible && <HomeScreen content={visible} group={group} onGroup={setGroup} onOpenParent={openParent} onTheme={t => { setThemeId(t.id); setScreen('pictures'); }} onGallery={() => setScreen('gallery')} />}
        {screen === 'home' && !visible && <div className="screen center-msg">그림 목록을 불러오는 중…</div>}
        {screen === 'pictures' && theme && <PicturesScreen theme={theme} data={data} step={step} resumes={resumes} onPlay={startPlay} onFind={startFind} onHome={goHome} focus={focusPic} onFocused={() => setFocusPic(null)} />}
        {screen === 'gallery' && visible && (
          <Suspense fallback={null}>
            <GalleryScreen content={visible} data={data} onHome={goHome} onOpen={(pic, t) => { setThemeId(t.id); setGroup(t.group); setFocusPic(pic.id); setScreen('pictures'); }} />
          </Suspense>
        )}
        {screen === 'jigsaw' && play && (
          <Suspense fallback={null}>
            <JigsawScreen key={play.n} pic={play.pic} pieces={play.pieces} rules={rulesFor(play.pieces)} traySide={data.settings.traySide}
              intro={play.intro}
              morePieces={morePieces(play.pic, play.pieces)}
              resume={play.resume}
              onProgress={snap => onProgress(play.pic, snap)}
              onFinish={r => onFinish(play.pic, play.pieces, r)}
              onHome={goHome} onPictures={() => { setPlay(null); setScreen('pictures'); }} onPlay={n => startPlay(play.pic, n)} />
          </Suspense>
        )}
        {screen === 'find' && find && (
          <Suspense fallback={null}>
            <FindScreen key={find.n} pic={find.pic} mode={find.mode} intro={find.intro}
              onFinish={r => setData(d => ({ ...d, pictures: recordFind(d.pictures, find.pic.id, find.mode, r.ms) }))}
              onHome={goHome} onPictures={() => { setFind(null); setScreen('pictures'); }} onAgain={() => startFind(find.pic, find.mode)} />
          </Suspense>
        )}
      </SafeScreen>
      {parent && <ParentPanel data={data} content={content} health={{ ...health, locked: saver.locked, lastError: saver.lastError }} onSettings={onSettings}
        onStep={setStep} onExport={exportBackup} onImport={importBackup} onClose={() => setParent(false)} />}
      {data.settings.diag && <DiagOverlay />}
      <RotateHint />
    </>
  );
}
