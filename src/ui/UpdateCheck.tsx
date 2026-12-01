// 시작 화면 오른쪽 아래: 업데이트 확인 단추 + 지금 버전·최신인지 표시(보호자 결정 2026-12-01).
// 화면이 열리면 한 번 조용히 확인하고, 단추를 누르면 다시 확인해 결과를 읽어 준다.
// 새 버전이 있으면 받기 시작하고, 받기가 끝나면 시작 화면이므로 저절로 적용·새로 고침(pwa.ts).
import { useEffect, useState } from 'react';
import { checkForUpdate, buildTime, onPwa, type PwaState, type UpdateCheck as Result } from '../pwa';
import { Voice } from '../audio/voice';
import { L } from '../audio/lines';

const fmtBuild = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export function UpdateCheck() {
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [pwa, setPwa] = useState<PwaState>('unsupported');
  useEffect(() => onPwa(setPwa), []);
  const run = async (speak: boolean) => {
    setBusy(true);
    const r = await checkForUpdate();
    setRes(r); setBusy(false);
    if (speak) void Voice.say(r.kind === 'latest' ? L.updLatest : r.kind === 'updating' ? L.updNew : r.kind === 'offline' ? L.updOffline : L.updLatest);
  };
  useEffect(() => {
    let alive = true;
    // 서비스 워커가 준비된 뒤 한 번(처음 설치 중이면 기다린다)
    const t = setTimeout(() => { if (alive) void checkForUpdate().then(r => { if (alive) setRes(r); }); }, 1500);
    return () => { alive = false; clearTimeout(t); };
  }, []);
  const label = busy ? '확인하는 중…'
    : pwa === 'update' || res?.kind === 'updating' ? L.updNew
    : res?.kind === 'latest' ? L.updLatest
    : res?.kind === 'offline' ? L.updOffline
    : res?.kind === 'unsupported' ? '개발용 실행' : '';
  const built = fmtBuild(buildTime());
  return (
    <div className={`upd${res?.kind === 'latest' ? ' ok' : ''}${res?.kind === 'updating' || pwa === 'update' ? ' new' : ''}`}>
      <button type="button" className="toy upd-btn" aria-label={L.updCheck} disabled={busy} onClick={() => void run(true)}>
        <svg viewBox="0 0 48 48" aria-hidden="true" className={busy ? 'spin' : ''}>
          <path d="M38 24 A14 14 0 1 1 33 13" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          <path d="M34 5 L34 15 L24 15" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {L.updCheck}
      </button>
      <span className="upd-state" role="status">{label}{built && <small>버전 {built}</small>}</span>
    </div>
  );
}
