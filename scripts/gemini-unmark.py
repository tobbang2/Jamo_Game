#!/usr/bin/env python3
"""Gemini 그림 오른쪽 아래의 반짝이 로고(✦) 빼기 — 그림을 넣기 전에(`npm run images -- import` 앞) 한 번.

    python3 scripts/gemini-unmark.py <원본.png> <결과.png>
    필요: pip install --break-system-packages opencv-python-headless numpy

왜 필요한가: Gemini 설정의 워터마크 끄기 메뉴가 2026-12 현재 보이지 않는다. 로고가 퍼즐 조각 하나에 남으면
그 조각만 이상하게 보이고 위치 힌트가 된다(00-plan 6.2). 눈에 안 보이는 출처 표시(SynthID)는 그대로 남는다.

방법(2026-12-01, 고슴도치 정원 2400×1792로 맞춤):
- 로고 = 반투명 흰색 덧칠: 화소 = (1-a)·원래색 + a·흰색 → 원래색 = (화소 - a·255)/(1-a).
  주변을 뭉개 덮지 않고 덧칠만 거꾸로 계산하므로 밑에 깔린 선·질감이 살아난다.
- 모양: 변이 안으로 휜 네 꼭짓점 별 |x|^p + |y|^p ≤ r^p (p≈0.70), 안쪽 투명도 a≈0.49.
- 테두리 몇 px은 모양 식과 실제가 조금 달라, 그림에서 잰 투명도(별의 8방향 대칭으로 잡음 제거)를 함께 쓴다.
- 자리: 2K 그림(긴 변 > 1024)은 오른쪽·아래에서 64px 띄운 96px 상자, 그보다 작으면 32px 띄운 48px 상자.
- 로고가 없으면(밝아진 흔적이 없으면) 아무것도 바꾸지 않는다.
결과는 꼭 눈으로 확인한다(확대 비교 그림을 함께 만든다: <결과>.check.png).
"""
import sys
import numpy as np
import cv2

A, R_RATIO, P = 0.49, 49.41 / 96, 0.70


def unmark(img: np.ndarray) -> tuple[np.ndarray, str]:
    img = img.astype(np.float32)
    H, W = img.shape[:2]
    S, M = (96, 64) if max(H, W) > 1024 else (48, 32)
    x0, y0 = W - M - S, H - M - S
    # 측정한 투명도: 로고 상자를 주변으로 메운 배경과 비교
    pad = 6
    roi = img[y0 - pad:y0 + S + pad, x0 - pad:x0 + S + pad].copy()
    mask = np.zeros(roi.shape[:2], np.uint8)
    mask[pad:pad + S, pad:pad + S] = 255
    bg = cv2.inpaint(roi.astype(np.uint8), mask, 9, cv2.INPAINT_TELEA).astype(np.float32)
    meas = np.clip(((roi - bg) / np.maximum(255 - bg, 12)).mean(axis=2), 0, 1)[pad:pad + S, pad:pad + S]
    stack = []
    for k in range(4):
        q = np.rot90(meas, k)
        stack += [q, np.fliplr(q)]
    meas = np.median(np.stack(stack), axis=0)
    # 모양 식(8×8 부분 표본으로 부드러운 테두리)
    SS = 8
    g = (np.arange(S * SS) + 0.5) / SS
    GX, GY = np.meshgrid(g, g)
    c, r = S / 2, R_RATIO * S
    v = (np.abs(GX - c) / r) ** P + (np.abs(GY - c) / r) ** P
    m = (v <= 1).astype(np.float32).reshape(S, SS, S, SS).mean(axis=(1, 3))
    m = cv2.GaussianBlur(m, (0, 0), 0.45 * S / 96)
    inside = m > 0.98
    lift = float(np.median(meas[inside]))
    if lift < 0.25:
        return img.astype(np.uint8), f'로고 없음(안쪽 밝아짐 {lift:.2f}) — 그대로 둠'
    model = m * A
    edge = ((m > 0.02) & (m < 0.98)).astype(np.uint8)
    band = cv2.dilate(edge, np.ones((5, 5))) > 0
    alpha = np.where(band, np.maximum(model, np.minimum(meas, A)), model)[..., None]
    p = img[y0:y0 + S, x0:x0 + S]
    img[y0:y0 + S, x0:x0 + S] = np.clip((p - alpha * 255) / (1 - alpha), 0, 255)
    return img.astype(np.uint8), f'로고 뺌: {S}px 상자 ({x0},{y0}), 안쪽 밝아짐 {lift:.2f}'


def main():
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    src, out = sys.argv[1], sys.argv[2]
    img = cv2.imread(src, cv2.IMREAD_COLOR)
    if img is None:
        sys.exit(f'그림을 못 읽음: {src}')
    res, msg = unmark(img)
    cv2.imwrite(out, res)
    H, W = img.shape[:2]
    S = 96 if max(H, W) > 1024 else 48
    box = (W - 3 * S, H - 3 * S, W, H)
    before = cv2.resize(img[box[1]:box[3], box[0]:box[2]], None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)
    after = cv2.resize(res[box[1]:box[3], box[0]:box[2]], None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)
    cv2.imwrite(out + '.check.png', np.hstack([before, after]))
    print(f'{msg} → {out} (확인: {out}.check.png)')


if __name__ == '__main__':
    main()
