// 고르기 화면(홈의 명화·창작·테마, 그림 고르기·놀이 고르기) 배경: 명화 한 점 위에 크림색을 덮어 카드가 잘 보이게(2026-12-01 보호자 요청).
// 모네 「수련 연못」(1900, 시카고 미술관 CC0) — 시작 화면(반 고흐)과 다른 그림, 잔잔해서 카드를 방해하지 않는다.
// public/select-bg.webp(1366×1024, 미리 받기에 들어감). url()은 절대 주소로(StartScreen과 같은 이유).
import './backdrop.css';

const BG = new URL('select-bg.webp', document.baseURI).href;

export function SelectBackdrop() {
  return (
    <>
      <div className="backdrop" aria-hidden="true" style={{ backgroundImage: `linear-gradient(rgb(255 248 235 / .38), rgb(255 248 235 / .5)), url(${BG})` }} />
      <p className="backdrop-credit" aria-hidden="true">클로드 모네 「수련 연못」(1900) · 시카고 미술관</p>
    </>
  );
}
