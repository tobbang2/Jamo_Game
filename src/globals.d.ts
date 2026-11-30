// 빌드 때 vite.config.ts의 define으로 채워지는 값
declare const __BUILD_TIME__: string;
/** 배포 갈래: 'stable' | 'next' | 'dev' (JAMO_CHANNEL 환경 변수) */
declare const __CHANNEL__: 'stable' | 'next' | 'dev';
