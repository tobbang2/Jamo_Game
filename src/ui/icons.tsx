// 위 막대 아이콘(2026-12-02 보호자 결정): 미리보기 = 그림(액자), 명화 이야기 = 펼친 책.
export function PictureIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect x="5" y="9" width="38" height="30" rx="4" fill="#fff" stroke="currentColor" strokeWidth="4.5" />
      <path d="M9 35 L19 24 L26 31 L31 26 L39 35 Z" fill="#7BC67E" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="33" cy="17" r="4" fill="#FFCF4D" stroke="currentColor" strokeWidth="3" />
    </svg>
  );
}
export function BookIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <path d="M24 13 C18 9 11 9 5 11 V38 C11 36 18 36 24 40 Z" fill="#fff" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <path d="M24 13 C30 9 37 9 43 11 V38 C37 36 30 36 24 40 Z" fill="#fff" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" />
      <path d="M10 18 C13 17 16 17 19 18 M10 24 C13 23 16 23 19 24 M29 18 C32 17 35 17 38 18 M29 24 C32 23 35 23 38 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
