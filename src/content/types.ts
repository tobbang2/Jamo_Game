// 콘텐츠 형식(00-plan 6.1). theme.json(저장소 원본)과 content.json(앱이 읽는 결과)이 함께 쓴다.

/** 저장소 원본: content/themes/<id>/theme.json */
export interface ThemeSource {
  id: string;
  name: string;
  /** 누르면 읽어 주는 말 */
  say: string;
  order: number;
  /** 대표 그림 id(없으면 첫 그림) */
  icon?: string;
  season?: { from: string; to: string } | null;
  pictures: PictureSource[];
}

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
}

/** 앱이 읽는 결과: public/content.json (npm run images가 만든다) */
export interface ContentManifest {
  version: string;
  themes: Theme[];
  /** 앱이 받아 둘 그림 파일 전체(내용 해시가 이름에 들어 있음) */
  files: { path: string; bytes: number }[];
}

export interface Theme { id: string; name: string; say: string; order: number; icon: string; season: { from: string; to: string } | null; pictures: Picture[] }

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
}
