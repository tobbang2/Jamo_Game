// 서비스 워커 템플릿 채우기(의존성 없음: 빌드 플러그인과 시험이 함께 쓴다). 원본: 한글게임 scripts/sw-fill.ts(6d2184d)
// 정확한 코드 자리만 바꾼다. 주석 속 같은 글자를 바꾸면 코드 자리가 남아 서비스 워커가 실행 오류로 등록되지 않는다(한글게임 5차).
export function fillSw(tpl: string, version: string, prefix: string, list: string[]): string {
  const sw = tpl
    .replace("const VERSION = '__VERSION__';", `const VERSION = '${version}';`)
    .replace("const PREFIX = '__PREFIX__';", `const PREFIX = '${prefix}';`)
    .replace('const FILES = __FILES__;', `const FILES = ${JSON.stringify(list)};`);
  if (/'__(VERSION|PREFIX)__'|= __FILES__;/.test(sw)) throw new Error('sw-template: 채우지 못한 자리가 남았습니다');
  return sw;
}
