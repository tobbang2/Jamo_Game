// 누르는 순간 소리 내기(2026-11 iPad: 손을 뗄 때 나는 click 소리는 아이에게 '느리게' 느껴진다).
// 손가락이 닿는 pointerdown에서 바로 실행하고, 이어서 오는 click은 무시한다(키보드·접근성 click은 그대로).
import type React from 'react';

const downAt = new WeakMap<EventTarget, number>();

export function tapProps(fn: () => void): { onPointerDown: (e: React.PointerEvent) => void; onClick: (e: React.MouseEvent) => void } {
  return {
    onPointerDown: e => {
      if (e.button > 0 || !e.isPrimary) return;
      downAt.set(e.currentTarget, performance.now());
      fn();
    },
    onClick: e => {
      const t = downAt.get(e.currentTarget);
      if (t != null && performance.now() - t < 1500) { downAt.delete(e.currentTarget); return; }
      fn();
    },
  };
}
