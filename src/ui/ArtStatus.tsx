// 그림 받기 상태(시작 화면·보호자 화면). 한글게임 VoicePackStatus와 같은 자리·모양.
import { useEffect, useState } from 'react';
import { onArt, type ArtState } from '../content/art';

export function ArtStatus({ compact = false }: { compact?: boolean }) {
  const [s, setS] = useState<ArtState | null>(null);
  useEffect(() => onArt(setS), []);
  if (!s || s.status === 'idle') return null;
  const pct = s.totalBytes ? Math.round((s.bytes / s.totalBytes) * 100) : 0;
  const text =
    s.status === 'checking' ? '그림 확인 중…'
    : s.status === 'downloading' ? `그림 받는 중 ${s.done}/${s.total}`
    : s.status === 'ready' ? (compact ? `그림 ${s.total}개 모두 기기에 저장됨(인터넷 없이 놀 수 있어요)` : '그림 준비 완료')
    : s.status === 'partial' ? `그림 ${s.done}/${s.total}개만 받았어요. 인터넷이 될 때 다시 열어 주세요`
    : '이 화면에서는 그림을 기기에 저장할 수 없어요(홈 화면 앱으로 열면 돼요)';
  return (
    <div className="art-status" role="status">
      {s.status === 'downloading' && <span className="bar-out"><span className="bar-in" style={{ width: `${pct}%` }} /></span>}
      <span>{text}</span>
    </div>
  );
}
