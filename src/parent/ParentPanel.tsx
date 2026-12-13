// 보호자 화면(2차): 퍼즐 설정·추천 조각 수·기록·그림 숨기기·백업·소리·진단·앱과 저장 상태.
import { isHung } from '../engines/gallery/gallery';
import { useEffect, useRef, useState } from 'react';
import type { SaveData, Settings } from '../storage/store';
import { onPwa, offlineStatus, applyUpdate, buildTime, type PwaState } from '../pwa';
import { storageInfo } from '../storage/idb';
import { errorLog } from '../ui/errorLog';
import { ArtStatus } from '../ui/ArtStatus';
import { CHANNEL, PREFIX, key } from '../platform/channel';
import { CHILD_MAX_PIECES, GRIDS } from '../engines/jigsaw/grid';
import { parseBackup } from '../storage/backup';
import { artUrl } from '../content/art';
import type { Content } from '../content/load';
import './parent.css';

export interface StorageHealth { status: 'ok' | 'empty' | 'unreadable' | 'error' | 'loading'; locked: boolean; lastError: string | null; error?: string }

const PWA_TEXT: Record<PwaState, string> = {
  unsupported: '이 화면에서는 오프라인 저장을 쓸 수 없어요(미리보기 등). 홈 화면 앱으로 열면 돼요.',
  installing: '앱 파일을 기기에 저장하는 중이에요.',
  ready: '앱 파일 오프라인 준비 완료.',
  update: '새 버전을 받아 두었어요. 놀이 중에는 바꾸지 않고, 시작 화면에서 적용돼요.',
  error: '오프라인 저장에 실패했어요. 인터넷 연결을 확인한 뒤 다시 열어 주세요.',
};

const mb = (n: number) => `${(n / 1048576).toFixed(1)}MB`;

interface Props {
  data: SaveData; content: Content | null; health: StorageHealth;
  onSettings: (s: Partial<Settings>) => void;
  /** 추천 조각 수를 보호자가 정함(자동 조절은 여기서부터 다시) */
  onStep: (pieces: number) => void;
  onExport: () => Promise<'shared' | 'downloaded' | 'cancelled'>;
  /** 불러오기. 실패하면 이유 문장, 성공하면 null */
  onImport: (text: string) => Promise<string | null>;
  onClose: () => void;
}

const fmtMin = (ms: number) => (ms < 60000 ? `${Math.round(ms / 1000)}초` : `${Math.round(ms / 60000)}분`);
const dayKey = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function ParentPanel({ data, content, health, onSettings, onStep, onExport, onImport, onClose }: Props) {
  const s = data.settings;
  const [pwa, setPwa] = useState<PwaState>('unsupported');
  const [prog, setProg] = useState<{ version: string; total: number; cached: number } | null>(null);
  const [store, setStore] = useState<{ persisted: boolean; usage: number; quota: number } | null>(null);
  useEffect(() => onPwa(setPwa), []);
  useEffect(() => { void offlineStatus().then(setProg); void storageInfo().then(setStore); }, [pwa]);
  const step = data.modes.jigsaw.step;
  const recent = data.modes.jigsaw.history.slice(-8).reverse();
  const lastChange = data.modes.jigsaw.changes.at(-1);
  const nameOf = (id: string) => content?.byId.get(id)?.name ?? id;
  const hidden = new Set(s.hiddenPictures);
  const toggleHidden = (id: string) => onSettings({ hiddenPictures: hidden.has(id) ? s.hiddenPictures.filter(x => x !== id) : [...s.hiddenPictures, id] });
  const allPics = content ? content.themes.flatMap(t => t.pictures) : [];
  const done = allPics.filter(p => isHung(data.pictures[p.id])).length;
  const artPics = content ? content.themes.filter(t => t.group === 'art').flatMap(t => t.pictures) : [];
  const artDone = artPics.filter(p => isHung(data.pictures[p.id])).length;
  const rounds = data.modes.jigsaw.history.length;
  const [openedAt] = useState(() => Date.now());
  const week = [...Array(7)].map((_, i) => data.usage[dayKey(openedAt - i * 86400000)] ?? 0);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const [pending, setPending] = useState<{ text: string; summary: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pickFile = async (f: File | undefined) => {
    if (!f) return;
    let text: string;
    try { text = await f.text(); } catch (e) { setBackupMsg(`파일을 읽지 못했어요: ${String((e as Error)?.message ?? e)}`); return; }
    const r = parseBackup(text);
    if (!r.ok) { setBackupMsg(`불러올 수 없어요: ${r.why}`); return; }
    const n = Object.values(r.save.pictures).filter(p => p.jigsaw?.done).length;
    const when = r.exportedAt ? new Date(r.exportedAt).toLocaleString('ko-KR') : '날짜 모름';
    setPending({ text, summary: `${when}에 만든 백업 · 완성한 그림 ${n}장 · 퍼즐 ${r.save.modes.jigsaw.history.length}판` });
  };
  const errs = errorLog();
  const built = buildTime() ? new Date(buildTime()).toLocaleString('ko-KR') : '개발';

  return (
    <div className="panel-wrap" onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="panel scrollable">
        <div className="panel-head">
          <h2>보호자 설정 <small>{CHANNEL === 'stable' ? '' : `(${CHANNEL === 'next' ? '확인용' : '개발'})`}</small></h2>
          <button type="button" className="p-btn primary" onClick={onClose}>닫기</button>
        </div>

        {(health.status === 'error' || health.locked) && health.status !== 'loading' && (
          <section>
            <h3>⚠️ 저장 잠김</h3>
            <p className="p-note">기기 저장소를 읽지 못해서, 기존 기록을 덮어쓰지 않도록 저장을 잠갔어요. 앱을 완전히 닫았다가 다시 열어 주세요. 그래도 계속되면 이 화면을 찍어 보내 주세요.</p>
            {health.error && <p className="p-note">오류: {health.error}</p>}
          </section>
        )}
        {health.status === 'unreadable' && (
          <section>
            <h3>⚠️ 알 수 없는 저장 형식</h3>
            <p className="p-note">저장된 기록을 이 버전이 읽지 못해서, 원본을 따로 보관하고 새로 시작했어요(지워지지 않았어요).</p>
          </section>
        )}

        <section>
          <h3>퍼즐</h3>
          <div className="p-row">
            조각 수 정하기
            <div className="seg">
              <button type="button" className={s.pieceChoice === 'choose' ? 'on' : ''} onClick={() => onSettings({ pieceChoice: 'choose' })}>아이가 고르기(3개 중)</button>
              <button type="button" className={s.pieceChoice === 'auto' ? 'on' : ''} onClick={() => onSettings({ pieceChoice: 'auto' })}>바로 시작(추천 조각 수)</button>
            </div>
          </div>
          <div className="p-row">
            추천 조각 수
            <div className="seg">
              {GRIDS.filter(g => g.pieces <= CHILD_MAX_PIECES).map((g, i) => (
                <button key={g.pieces} type="button" className={i === step ? 'on' : ''} onClick={() => onStep(g.pieces)}>{g.pieces}</button>
              ))}
            </div>
          </div>
          <p className="p-note">추천 조각 수는 저절로 바뀌어요: 추천 조각 수로 3판 연속 순조롭게(조각당 8초 + 20초 안, 엉뚱한 곳 10% 이하, 힌트 거의 없이) 맞추면 한 칸 올리고, 최근 3판 중 2판을 어려워하면 내려요. 가장 많은 것은 {CHILD_MAX_PIECES}조각(만 4세 전후 기준).
            {lastChange && <> 마지막 변화: {new Date(lastChange.at).toLocaleDateString('ko-KR')} {GRIDS[lastChange.from]?.pieces}→{GRIDS[lastChange.to]?.pieces}조각({lastChange.why}).</>}</p>
          <div className="p-row">
            쟁반 위치
            <div className="seg">
              <button type="button" className={s.traySide === 'right' ? 'on' : ''} onClick={() => onSettings({ traySide: 'right' })}>오른쪽</button>
              <button type="button" className={s.traySide === 'left' ? 'on' : ''} onClick={() => onSettings({ traySide: 'left' })}>왼쪽(왼손잡이)</button>
            </div>
          </div>
        </section>

        <section>
          <h3>기록</h3>
          <p className="p-note">완성한 그림 <b>{done}</b> / {allPics.length}장(미술관 명화 <b>{artDone}</b> / {artPics.length}) · 지금까지 퍼즐 {rounds}판 · 최근 7일 놀이 {fmtMin(week.reduce((a, b) => a + b, 0))}(오늘 {fmtMin(week[0])})</p>
        </section>

        {content && (
          <section>
            <h3>그림 숨기기</h3>
            <p className="p-note">끄면 아이 화면(그림 고르기·미술관)에 나오지 않아요. 기록은 그대로 남고, 다시 켜면 돌아와요.</p>
            {content.themes.filter(t => t.pictures.length).map(t => (
              <div key={t.id} className="p-hide">
                <h4>{t.name}</h4>
                <div className="p-hide-grid">
                  {t.pictures.map(pic => (
                    <label key={pic.id} className={`p-hide-item${hidden.has(pic.id) ? ' off' : ''}`}>
                      <input type="checkbox" checked={!hidden.has(pic.id)} onChange={() => toggleHidden(pic.id)} />
                      <img src={artUrl(pic.thumb)} alt="" />
                      <span>{pic.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        <section>
          <h3>백업</h3>
          <p className="p-note">기록(완성한 그림·추천 조각 수·하던 퍼즐·설정)을 파일 하나로 내보내요. iPad를 바꾸거나 앱 데이터가 지워졌을 때 불러오면 돼요. 그림 파일은 들어가지 않아요(앱이 다시 받아요).</p>
          <div className="p-row">
            <button type="button" className="p-btn primary" onClick={() => { void onExport().then(r => setBackupMsg(r === 'shared' ? '공유했어요. 파일 앱 등에 저장해 두세요.' : r === 'downloaded' ? '내려받기로 저장했어요.' : null)); }}>백업 내보내기</button>
            <button type="button" className="p-btn" onClick={() => fileRef.current?.click()}>백업 불러오기</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={e => { void pickFile(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
          {pending && (
            <div className="p-confirm">
              <p>{pending.summary}</p>
              <p className="p-note">지금 기록은 기기 안에 따로 보관한 뒤 이 백업으로 바꿔요.</p>
              <div className="p-row">
                <button type="button" className="p-btn primary" onClick={() => { const t = pending.text; setPending(null); void onImport(t).then(err => setBackupMsg(err ? `불러오지 못했어요: ${err}` : '불러왔어요.')); }}>이 백업으로 바꾸기</button>
                <button type="button" className="p-btn" onClick={() => setPending(null)}>취소</button>
              </div>
            </div>
          )}
          {backupMsg && <p className="p-note">{backupMsg}</p>}
        </section>

        <section>
          <h3>소리</h3>
          <label className="p-row"><input type="checkbox" checked={s.voice} onChange={e => onSettings({ voice: e.target.checked })} /> 목소리(그림 이름·안내)</label>
          <label className="p-row"><input type="checkbox" checked={s.sfx} onChange={e => onSettings({ sfx: e.target.checked })} /> 효과음</label>
          <label className="p-row"><input type="checkbox" checked={s.useAudioFiles} onChange={e => onSettings({ useAudioFiles: e.target.checked })} /> 녹음 목소리 쓰기(끄면 iPad 음성만)</label>
          <p className="p-note">녹음이 있는 말은 녹음 목소리로, 아직 없는 말(새로 넣은 그림 이름 등)은 iPad 음성으로 말해요.</p>
          <StoryAllToggle />
        </section>

        <section>
          <h3>진단</h3>
          <label className="p-row"><input type="checkbox" checked={s.diag} onChange={e => onSettings({ diag: e.target.checked })} /> 화면 아래에 프레임·자르기 시간 표시</label>
          <p className="p-note">"좀 버벅여요" 같은 느낌을 숫자로 바꿔 줘요. 조각을 몇 번 끌어 본 뒤 화면을 찍어 보내 주세요.</p>
        </section>

        {recent.length > 0 && (
          <section>
            <h3>최근 퍼즐</h3>
            <table className="p-table">
              <thead><tr><th>그림</th><th>조각</th><th>시간</th><th>엉뚱한 곳</th><th>힌트</th><th>그림 보기</th></tr></thead>
              <tbody>{recent.map(h => (
                <tr key={h.at}><td>{h.items.map(nameOf).join(', ')}</td><td className="n">{h.size}</td><td className="n">{Math.round(h.timeMs / 1000)}초</td><td className="n">{h.wrongDrops}</td><td className="n">{h.hintLevel}</td><td className="n">{h.listens}</td></tr>
              ))}</tbody>
            </table>
          </section>
        )}

        <section>
          <h3>앱·저장</h3>
          <p className="p-note">{PWA_TEXT[pwa]}</p>
          {prog && <p className="p-note">앱 파일 {prog.cached}/{prog.total} · 버전 {prog.version} · 만든 때 {built}</p>}
          <ArtStatus compact />
          {store && <p className="p-note">기기 저장 {mb(store.usage)}{store.quota ? ` / ${mb(store.quota)}` : ''} · {store.persisted ? '지워지지 않게 보호됨' : '보호 요청 안 됨(홈 화면 앱에서 다시 시도해요)'} · 저장 이름 {PREFIX}*</p>}
          {health.lastError && <p className="p-note">마지막 저장 오류: {health.lastError}</p>}
          {pwa === 'update' && <div className="p-row"><button type="button" className="p-btn primary" onClick={applyUpdate}>지금 새 버전 적용</button><span className="p-note">화면이 새로 고쳐져요. 기록은 그대로예요.</span></div>}
          {errs.length > 0 && <><h4>최근 오류</h4><ul className="p-list">{errs.map(e => <li key={e.at}>{new Date(e.at).toLocaleString('ko-KR')} · {e.where} · {e.msg}</li>)}</ul></>}
        </section>
      </div>
    </div>
  );
}

/** 명화 이야기: 녹음이 들어온 해설만 단추가 보인다. 녹음 전에 보호자가 미리 들어 보려면 켠다(iPad 음성으로 나옴). */
function StoryAllToggle() {
  const k = key('story-all');
  const [on, setOn] = useState(() => { try { return localStorage.getItem(k) === '1'; } catch { return false; } });
  return (
    <>
      <label className="p-row"><input type="checkbox" checked={on} onChange={e => { const v = e.target.checked; setOn(v); try { if (v) localStorage.setItem(k, '1'); else localStorage.removeItem(k); } catch { /* 저장 못 하면 이번만 */ } }} /> 녹음 없는 명화 이야기도 보이기(미리 듣기)</label>
      <p className="p-note">명화 이야기(펼친 책 단추)는 해설 녹음이 들어온 그림에만 보여요. 켜면 녹음 전 해설도 iPad 음성으로 들을 수 있어요.</p>
    </>
  );
}
