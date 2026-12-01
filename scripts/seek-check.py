#!/usr/bin/env python3
"""숨은 그림 자리 확인 그림(명화 확장 4단계): theme.json `seek`의 자리를 판 그림 위에 번호 동그라미로 그린다.
   python3 scripts/seek-check.py [그림id ...]   → generated/seek-check/<id>.png (+ 모아 보기 all.png)
   그림id를 안 주면 seek가 있는 그림 전부. 동그라미 = 자리 반지름(굵은 선) + 손가락 여유(가는 선, find.ts FINGER).
   번호는 theme.json 순서(1부터), 같은 것이 여러 군데면 같은 번호. 눈으로 보고 자리를 맞춘다."""
import glob, json, os, sys
from PIL import Image, ImageDraw

FINGER = 0.035
COLORS = [(255, 40, 40), (40, 120, 255), (255, 200, 0), (0, 200, 90), (220, 60, 220), (0, 220, 220)]
want = set(sys.argv[1:])
lock = json.load(open('content/art-lock.json'))
os.makedirs('generated/seek-check', exist_ok=True)
tiles = []
for f in sorted(glob.glob('content/themes/*/theme.json')):
    for p in json.load(open(f))['pictures']:
        if not p.get('seek') or (want and p['id'] not in want):
            continue
        im = Image.open('public/art/' + lock[p['id']]['art']).convert('RGB').resize((1200, 900))
        d = ImageDraw.Draw(im)
        for n, t in enumerate(p['seek']):
            c = COLORS[n % len(COLORS)]
            for x, y, r in t['spots']:
                cx, cy, R = x * 1200, y * 900, r * 1200
                F = (r + FINGER) * 1200
                d.ellipse([cx - F, cy - F, cx + F, cy + F], outline=c, width=1)
                d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=c, width=4)
                d.rectangle([cx - 9, cy - R - 22, cx + 9, cy - R - 4], fill=c)
                d.text((cx - 4, cy - R - 20), str(n + 1), fill='black')
        out = f"generated/seek-check/{p['id']}.png"
        im.save(out)
        tiles.append(im.resize((600, 450)))
        print(out, ' / '.join(f"{n + 1}.{t['say']}" for n, t in enumerate(p['seek'])))
if tiles:
    cols = 3
    sheet = Image.new('RGB', (600 * cols, 450 * ((len(tiles) + cols - 1) // cols)), 'white')
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % cols) * 600, (i // cols) * 450))
    sheet.save('generated/seek-check/all.png')
