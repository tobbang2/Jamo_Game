// 배포 갈래와 저장 이름 접두어(00-plan 3장).
// - stable: 아이용(/Jamo_Game/) → 'jamo-'
// - next:   보호자 확인용(/Jamo_Game/next/) → 'jamo-next-'
// - dev:    개발·시험 → 'jamo-dev-'
// 한글게임(hangul-*)과 같은 주소를 쓰므로 모든 저장 이름은 반드시 이 접두어로 시작한다.
export type Channel = 'stable' | 'next' | 'dev';

export const CHANNEL: Channel = __CHANNEL__;
export const PREFIX = CHANNEL === 'stable' ? 'jamo-' : `jamo-${CHANNEL}-`;

/** 저장 이름 만들기: key('play') → 'jamo-play' */
export const key = (name: string) => PREFIX + name;
