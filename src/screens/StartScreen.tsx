// 시작 화면: 한글게임과 같은 모양(멍이·냥이 + 글자 자석 제목 + 놀이 시작). 여기서 소리를 깨우고 그림을 받는다.
// 배경: 명화 한 점(반 고흐 「사이프러스가 있는 밀밭」, 메트로폴리탄 CC0) 위에 크림색을 얇게 덮어 글자가 잘 보이게(2026-12-01 보호자 요청).
// 오른쪽 아래: 업데이트 확인 단추와 지금 버전·최신 여부.
import { Dog, Cat } from '../character/Dog';
import { useDogMood } from '../character/useDogMood';
import { charTalk } from '../character/talk';
import { Voice } from '../audio/voice';
import { unlockAudio } from '../audio/context';
import { L } from '../audio/lines';
import { ParentGate } from '../parent/ParentGate';
import { ArtStatus } from '../ui/ArtStatus';
import { UpdateCheck } from '../ui/UpdateCheck';

/** 시작 화면 배경(미리 받기에 들어가 첫 화면부터 보인다). CSS 변수의 url()은 스타일 파일(assets/) 기준으로 풀리므로 절대 주소로 */
const BG = new URL('start-bg.webp', document.baseURI).href;
import './start.css';

const COLORS = ['#FF8A7A', '#4FD1AE', '#FFB938', '#74C0FC', '#B9A2FF', '#FF9FCB'];
/** 글자 자석을 누르면 그 글자를 읽어 준다 */
const sayChar = (ch: string) => { unlockAudio(); void Voice.say(ch); };

export function StartScreen({ onStart, onOpenParent }: { onStart: () => void; onOpenParent: () => void }) {
  let i = 0;
  const dog = useDogMood('wave'), cat = useDogMood('wave');
  return (
    <section className="screen start" style={{ '--start-bg': `url(${BG})` } as React.CSSProperties}>
      <header className="start-bar"><ParentGate onOpen={onOpenParent} /></header>
      <div className="start-in">
        <div className="start-pets">
          {/* 누르면 혼잣말(멍이 Taemin · 냥이 Aria). 안내 목소리(인사)는 여기서 하지 않으므로 입은 자기 목소리에만 */}
          <Dog mood={dog.mood === 'idle' ? 'wave' : dog.mood} talkWithVoice className="start-dog" label="강아지 친구 멍이" onTap={() => { dog.flash('happy'); charTalk('dog'); }} />
          <Cat mood={cat.mood === 'idle' ? 'wave' : cat.mood} className="start-dog start-cat" label="고양이 친구 냥이" onTap={() => { cat.flash('happy'); charTalk('cat'); }} />
        </div>
        <h1 className="title" aria-label={L.title}>
          {Array.from(L.title).map((ch, k) => ch === ' '
            ? <span key={k} className="gap" />
            : <span key={k} className="mag" role="button" onPointerDown={() => sayChar(ch)} style={{ '--c': COLORS[i % 6], '--r': `${i++ % 2 ? 3 : -3}deg` } as React.CSSProperties}>{ch}</span>)}
        </h1>
        <button type="button" className="toy start-btn" onClick={onStart}>
          <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 8 L33 20 L13 32 Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" /></svg>
          놀이 시작
        </button>
        <p className="start-note">소리를 켜 주세요 · 글자를 누르면 읽어 줘요</p>
        <ArtStatus />
      </div>
      <p className="start-credit">빈센트 반 고흐 「사이프러스가 있는 밀밭」(1889) · 메트로폴리탄 미술관</p>
      <UpdateCheck />
    </section>
  );
}
