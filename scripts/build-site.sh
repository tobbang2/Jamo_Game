#!/usr/bin/env bash
# 두 갈래 배포 사이트 만들기(00-plan 3.1): stable → site/, next → site/next/
#   scripts/build-site.sh <next 소스 폴더> [stable 소스 폴더]
# stable 소스가 없으면(아직 stable 브랜치가 없을 때) 첫 화면에 안내 페이지만 둔다.
set -euo pipefail
NEXT_SRC=${1:?next 소스 폴더}
STABLE_SRC=${2:-}
ROOT=$(pwd)
rm -rf "$ROOT/site" && mkdir -p "$ROOT/site"
( cd "$NEXT_SRC" && JAMO_CHANNEL=next npm run build >/dev/null && cp -r dist "$ROOT/site/next" )
if [ -n "$STABLE_SRC" ] && [ -d "$STABLE_SRC" ]; then
  ( cd "$STABLE_SRC" && JAMO_CHANNEL=stable npm run build >/dev/null && cp -r dist/. "$ROOT/site/" )
else
  cat > "$ROOT/site/index.html" <<'HTML'
<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>연아의 그림 놀이집</title></head><body style="font-family:system-ui;padding:40px;line-height:1.7">
<h1>연아의 그림 놀이집</h1><p>아직 아이용 버전이 없어요. 보호자 확인용은 <a href="./next/">next</a>에서 열어 주세요.</p></body></html>
HTML
fi
test -f "$ROOT/site/next/sw.js"
echo "사이트: site/ (stable: $([ -f "$ROOT/site/sw.js" ] && echo 있음 || echo 안내 페이지)), site/next/"
