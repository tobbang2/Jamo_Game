// 콘텐츠 형식(00-plan 6.1). theme.json(저장소 원본)과 content.json(앱이 읽는 결과)이 함께 쓴다.

/** 저장소 원본: content/themes/<id>/theme.json */
export interface ThemeSource {
  id: string;
  name: string;
  /** 누르면 읽어 주는 말 */
  say: string;
  order: number;
  /** 홈의 큰 갈래: art = 명화(주제 5개: 동물·식물·해수변·인물·풍경), creative = 창작(Gemini 그림 테마들) */
  group: ThemeGroup;
  /** 대표 그림 id(없으면 첫 그림) */
  icon?: string;
  season?: { from: string; to: string } | null;
  pictures: PictureSource[];
}
export type ThemeGroup = 'art' | 'creative';

export interface PictureSource {
  /** 영구 키: 바꾸거나 지우지 않는다 */
  id: string;
  name: string;
  say: string;
  /** content/themes/<theme>/src/ 안의 원본(4:3 JPEG) */
  file: string;
  credit: string;
  addedAt: string;
  hidden?: boolean;
  jigsaw: { maxPieces: number };
  /** 숨은 그림 찾기(3차): 찾을 것마다 이름(읽어 줌)과 자리. 없으면 이 그림은 숨은 그림 놀이에 안 나온다 */
  seek?: SeekTarget[];
  /** 명화 이야기(해설 내레이션, 2026-12-02): 위 막대의 펼친 책 단추로 듣는다. 명화에만. docs/design/05-story.md */
  story?: string;
  /** 틀린 그림 찾기(3차): 바꾼 그림 원본(src 안)과 다른 곳. 없으면 이 놀이에 안 나온다 */
  spotDiff?: { file: string; spots: Spot[] };
}

/** 그림 위의 자리: [x, y, 반지름] — 모두 그림 너비·높이에 대한 비율(0~1), 반지름은 너비 기준 */
export type Spot = [number, number, number];
export interface SeekTarget {
  /** 찾을 것의 이름(누르면·찾으면 읽어 줌, 녹음 목록에 들어감) */
  say: string;
  /** 같은 것이 여러 군데 있으면 아무 데나 찾으면 된다 */
  spots: Spot[];
}

/** 앱이 읽는 결과: public/content.json (npm run images가 만든다) */
export interface ContentManifest {
  version: string;
  themes: Theme[];
  /** 앱이 받아 둘 그림 파일 전체(내용 해시가 이름에 들어 있음) */
  files: { path: string; bytes: number }[];
}

export interface Theme { id: string; name: string; say: string; order: number; group: ThemeGroup; icon: string; season: { from: string; to: string } | null; pictures: Picture[] }

export interface Picture {
  /** 출처를 붙인 전체 id. 저장소 그림은 그대로, 기기 그림은 'local:…'(00-plan 6.4) */
  id: string;
  source: 'builtin' | 'local';
  name: string;
  say: string;
  credit: string;
  /** 판 그림(2048×1536 WebP) */
  art: string;
  /** 썸네일(480×360 WebP) */
  thumb: string;
  w: number; h: number;
  jigsaw: { maxPieces: number };
  seek?: SeekTarget[];
  /** 명화 이야기(해설 내레이션, 2026-12-02): 위 막대의 펼친 책 단추로 듣는다. 명화에만. docs/design/05-story.md */
  story?: string;
  /** art = 바꾼 그림(2048×1536 WebP, 판 그림과 같은 자르기라 자리가 맞는다) */
  spotDiff?: { art: string; spots: Spot[] };
}
