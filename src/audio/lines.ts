// 앱이 말하는 모든 문장. 화면 코드는 문장을 직접 쓰지 않고 여기서 가져온다(녹음 목록의 원천).
// 대사 원칙(한글게임에서): 짧고 따뜻하게, 한 번에 한 가지. 안내는 첫 판에만, 칭찬 문장은 자동으로 읽지 않는다.
// 그림·테마 이름은 content.json에서 온다(allLines가 함께 모은다).
import type { ContentManifest } from '../content/types.ts';

export const NAME = '연아';
export const DOG = '멍이';
export const CAT = '냥이';

export const norm = (t: string) => t.replace(/\s+/g, ' ').trim();

export const L = {
  title: `${NAME}의 그림 놀이집`,
  greet: `${NAME}야, 안녕! ${DOG}랑 ${CAT}랑 그림 놀이 하자!`,
  /** 직소 첫 판에만(설정과 무관하게 앱을 처음 켠 뒤 한 번) */
  jigsawIntro: '조각을 그림 자리에 쏙 맞춰 보자!',
  /** 놀이 시간 알림: 집 화면으로 돌아왔을 때 한 번 */
  restAsk: `${NAME}야, 이제 눈도 쉬어 볼까?`,
  /** 버튼 이름(누르면 읽어 줌) */
  again: '다시 하기',
  more: '조각 더 많이',
  pictures: '다른 그림',
  /** 스티커북 화면 제목(누르면 읽어 줌) */
  stickers: '스티커북',
  /** 연아의 미술관(2026-12-02): 홈 단추·처음 들어올 때 한 번 */
  gallery: `${NAME}의 미술관`,
  galleryHello: `${NAME}의 미술관이야`,
  /** 시작 화면 업데이트 확인(누르면 결과를 읽어 줌) */
  updCheck: '업데이트 확인',
  updLatest: '최신 버전이에요',
  updNew: '새 버전을 받고 있어요',
  updOffline: '인터넷에 연결되지 않았어요',
  /** 홈의 큰 갈래(누르면 읽어 줌) */
  groupArt: '명화',
  groupCreative: '창작',
  /** 놀이 이름(놀이 고르기 단추를 누르면 읽어 줌, 3차) */
  modeJigsaw: '퍼즐 맞추기',
  modeSeek: '숨은 그림 찾기',
  modeSpot: '틀린 그림 찾기',
  /** 찾기 놀이 첫 판에만 */
  seekIntro: '그림 속에 숨어 있는 것을 찾아 볼까?',
  spotIntro: '두 그림에서 다른 곳을 찾아 볼까?',
  /** 가로로 돌려 달라는 말(화면이 세로일 때 한 번) */
  rotate: '아이패드를 옆으로 눕혀 줄래?',
};

/**
 * 멍이·냥이 혼잣말(2026-12-01 보호자 요청): 캐릭터를 누르면 하나씩, 한 바퀴 다 말하기 전에는 같은 말을 되풀이하지 않는다
 * (`src/engines/talk/bag.ts`). 목소리가 따로다 — 멍이 Taemin, 냥이 Aria(direction.ts VOICES).
 * 같은 문장이 두 캐릭터·안내에 겹치면 안 된다(녹음 열쇠가 문장이므로, 시험이 확인).
 */
export const DOG_TALK = [
  `멍멍! 나는 ${DOG}야!`,
  `${NAME}야, 같이 놀자!`,
  '히히, 간지러워!',
  '나는 공놀이가 제일 좋아!',
  '꼬리가 저절로 살랑살랑 흔들려!',
  '오늘은 어떤 그림을 맞춰 볼까?',
  '킁킁, 맛있는 냄새가 나는 것 같아.',
  `${NAME}야, 우리 하이파이브 할까?`,
  `${CAT}야, 같이 산책 가자!`,
  '나는 뼈다귀 간식이 좋아!',
  '조각 맞추기, 내가 옆에서 응원할게!',
  `${NAME}는 내 제일 좋은 친구야!`,
];
export const CAT_TALK = [
  `야옹! 나는 ${CAT}야.`,
  '골골골, 기분 좋아.',
  '쉿! 나는 숨바꼭질을 잘해.',
  '나는 낮잠 자는 게 제일 좋아.',
  '내 수염 멋지지?',
  `${NAME}야, 나랑 같이 그림 보자!`,
  '털 고르기 하는 중이야. 반질반질!',
  `${DOG}랑 나는 단짝 친구야!`,
  '생선 냄새가 솔솔 나는 것 같아.',
  '내 꼬리는 물음표 모양이야!',
  `${NAME}야, 오늘 기분은 어때?`,
  '높은 곳에 올라가는 건 자신 있어!',
];

/** 녹음 묶음 종류: 대사(앱 고정 문장) · 이름(테마·그림 이름과 말 — 그림을 더할 때마다 늘어난다) · 멍이·냥이(캐릭터 목소리) */
export type Kind = '대사' | '이름' | '멍이' | '냥이' | '해설';
export interface Line { kind: Kind; text: string }

/** 녹음 목록(종류 포함): 고정 대사 + 테마·그림 이름과 말. 같은 문장은 한 번만(먼저 나온 종류) */
export function allLineItems(content?: ContentManifest): Line[] {
  const out: Line[] = [];
  const seen = new Set<string>();
  const add = (kind: Kind, t: string) => { const n = norm(t); if (n && !seen.has(n)) { seen.add(n); out.push({ kind, text: n }); } };
  for (const v of Object.values(L)) if (typeof v === 'string') add('대사', v);
  for (const t of DOG_TALK) add('멍이', t);
  for (const t of CAT_TALK) add('냥이', t);
  if (content) for (const t of content.themes) { add('이름', t.name); add('이름', t.say); for (const p of t.pictures) { add('이름', p.name); add('이름', p.say); for (const s of p.seek ?? []) add('이름', s.say); if (p.story) add('해설', p.story); } }
  return out;
}

/** 녹음 목록(문장만) */
export const allLines = (content?: ContentManifest): string[] => allLineItems(content).map(l => l.text);
