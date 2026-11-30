// 빌드가 끝나면 dist의 앱 파일 목록과 내용 해시로 서비스 워커(dist/sw.js)를 만든다(외부 플러그인 없이).
// 원본: 한글게임 scripts/vite-pwa.ts(6d2184d). 바뀐 점: 그림(art/)·녹음 묶음은 미리 받기에서 뺀다(00-plan 6.3),
// 캐시 이름에 갈래 접두어를 넣는다, index.html에 CSP를 넣는다(00-plan 3.2).
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Plugin } from 'vite';
import { fillSw } from './sw-fill.ts';

/** 서비스 워커가 설치 때 미리 받을 파일: 앱 코드·글꼴·아이콘·content.json. 그림과 녹음은 앱이 따로 받는다. */
export const precacheList = (files: string[]) =>
  files.filter(f => f !== 'sw.js' && !f.startsWith('art/') && !/^audio\/pack-.*\.mp3$/.test(f));

/** 외부 주소 접속 차단(빌드에만: 개발 서버는 인라인 스크립트를 쓴다). 그림 SVG 안 <style> 때문에 style은 inline 허용. */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "media-src 'self' blob: data:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
}

export function pwa(prefix: string): Plugin {
  let outDir = 'dist';
  return {
    name: 'jamo-play-pwa',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir; },
    transformIndexHtml(html) {
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    },
    closeBundle() {
      const files = precacheList(walk(outDir).map(p => relative(outDir, p).split('\\').join('/'))).sort();
      const h = createHash('sha1');
      h.update(prefix);
      for (const f of files) { h.update(f); h.update(readFileSync(join(outDir, f))); }
      const version = h.digest('hex').slice(0, 10);
      const list = ['./', ...files.map(f => `./${f}`)];
      const tpl = readFileSync('scripts/sw-template.js', 'utf8');
      writeFileSync(join(outDir, 'sw.js'), fillSw(tpl, version, prefix, list));
      writeFileSync(join(outDir, 'version.json'), JSON.stringify({ version, files: list.length, prefix }));
      const mb = files.reduce((a, f) => a + statSync(join(outDir, f)).size, 0) / 1024 / 1024;
      console.log(`서비스 워커: 버전 ${version}, 접두어 ${prefix}, 파일 ${list.length}개, 약 ${mb.toFixed(1)}MB 미리 받기(그림·녹음은 앱이 따로 받음)`);
    },
  };
}
