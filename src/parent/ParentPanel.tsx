// 보호자 화면(1차 최소판): 놀이 설정·소리·진단·앱과 저장 상태. 정식판(기록·백업)은 2차.
import { useEffect, useState } from 'react';
import type { SaveData, Settings } from '../storage/store';
import { onPwa, offlineStatus, applyUpdate, buildTime, type PwaState } from '../pwa';
import { storageInfo } from '../storage/idb';
import { errorLog } from '../ui/errorLog';
import { ArtStatus } from '../ui/ArtStatus';
import { CHANNEL, PREFIX } from '../platform/channel';
import { GRIDS } from '../engines/jigsaw/grid';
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

export function ParentPanel({ data, health, onSettings, onClose }: { data: SaveData; health: StorageHealth; onSettings: (s: Partial<Settings>) => void; onClose: () => void }) {
  const s = data.settings;
  const [pwa, setPwa] = useState<PwaState>('unsupported');
  const [prog, setProg] = useState<{ version: string; total: number; cached: number } | null>(null);
  const [store, setStore] = useState<{ persisted: boolean; usage: number; quota: number } | null>(null);
  useEffect(() => onPwa(setPwa), []);
  useEffect(() => { void offlineStatus().then(setProg); void storageInfo().then(setStore); }, [pwa]);
  const step = data.modes.jigsaw.step;
  const recent = data.modes.jigsaw.history.slice(-8).reverse();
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
          <p className="p-note">추천 조각 수: <b>{GRIDS[step]?.pieces}조각</b>. 1차에서는 자동 조절 없이 기록만 남겨요(2차부터 자동 조절).</p>
          <div className="p-row">
            쟁반 위치
            <div className="seg">
              <button type="button" className={s.traySide === 'right' ? 'on' : ''} onClick={() => onSettings({ traySide: 'right' })}>오른쪽</button>
              <button type="button" className={s.traySide === 'left' ? 'on' : ''} onClick={() => onSettings({ traySide: 'left' })}>왼쪽(왼손잡이)</button>
            </div>
          </div>
        </section>

        <section>
          <h3>소리</h3>
          <label className="p-row"><input type="checkbox" checked={s.voice} onChange={e => onSettings({ voice: e.target.checked })} /> 목소리(그림 이름·안내)</label>
          <label className="p-row"><input type="checkbox" checked={s.sfx} onChange={e => onSettings({ sfx: e.target.checked })} /> 효과음</label>
          <p className="p-note">1차는 iPad 내장 음성으로 말해요. Sujin 녹음은 2차에서 넣어요.</p>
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
                <tr key={h.at}><td>{h.items.join(', ')}</td><td className="n">{h.size}</td><td className="n">{Math.round(h.timeMs / 1000)}초</td><td className="n">{h.wrongDrops}</td><td className="n">{h.hintLevel}</td><td className="n">{h.listens}</td></tr>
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
