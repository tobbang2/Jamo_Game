// 명화 이야기 팝업(2026-12-02): 위 막대의 펼친 책 단추 → 완성 그림을 크게 띄우고 해설을 들려준다.
// 아이가 듣기 싫으면 바로 멈출 수 있게: ✕ 단추든 그림이든 바깥이든 어디를 눌러도 그 자리에서 말이 멈추고 닫힌다.
// 말은 부르는 화면이 연다/멈춘다(useScopedVoice — 탭 처리 안에서 바로, 타이머·비동기 아님).
import { BookIcon } from './icons';
import './story.css';

export function StoryPopup({ src, onClose }: { src: string; onClose: () => void }) {
  return (
    <div className="story-pop" role="dialog" aria-label="그림 이야기" onPointerDown={e => { e.preventDefault(); e.stopPropagation(); onClose(); }}>
      <div className="story-card">
        <img src={src} alt="" draggable={false} />
        <span className="story-badge" aria-hidden="true"><BookIcon /></span>
        <button type="button" className="toy story-x" aria-label="그만 듣기">
          <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 14 L34 34 M34 14 L14 34" stroke="currentColor" strokeWidth="7" strokeLinecap="round" /></svg>
        </button>
      </div>
    </div>
  );
}
