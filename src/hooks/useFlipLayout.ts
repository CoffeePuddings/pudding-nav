"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

interface FlipOptions {
  duration?: number;
  easing?: string;
}

/**
 * 轻量 GPU 加速 FLIP（First-Last-Invert-Play）布局动画 Hook：
 * 在列表或网格重排前调用 `capture()` 记录元素位置，
 * 当 `layoutKey` 变化导致 DOM 位置更新后，自动将发生位移的兄弟元素平滑过渡到新位置。
 */
export function useFlipLayout(
  layoutKey: string,
  options: FlipOptions = {}
) {
  const { duration = 240, easing = "cubic-bezier(0.22, 1, 0.36, 1)" } = options;
  const elementsRef = useRef<Map<string, HTMLElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());
  const pendingRef = useRef(false);

  /**
   * 为指定 `key` 生成 ref 回调，将已挂载 DOM 节点注册到元素映射表中。
   */
  const registerElement = useCallback(
    (key: string) => (node: HTMLElement | null) => {
      if (node) {
        elementsRef.current.set(key, node);
      } else {
        elementsRef.current.delete(key);
      }
    },
    []
  );

  /**
   * 在触发列表重排前快照记录所有已注册元素的屏幕矩形坐标，供下次布局后执行 FLIP 位移动画。
   */
  const capture = useCallback(() => {
    const rects = new Map<string, DOMRect>();
    elementsRef.current.forEach((node, key) => {
      rects.set(key, node.getBoundingClientRect());
    });
    prevRectsRef.current = rects;
    pendingRef.current = true;
  }, []);

  useLayoutEffect(() => {
    if (!pendingRef.current) return;
    pendingRef.current = false;

    const prevRects = prevRectsRef.current;
    if (prevRects.size === 0) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    elementsRef.current.forEach((node, key) => {
      const prev = prevRects.get(key);
      if (!prev) return;
      const next = node.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;

      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;

      node.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0)` },
          { transform: "translate3d(0, 0, 0)" },
        ],
        {
          duration,
          easing,
        }
      );
    });
  }, [layoutKey, duration, easing]);

  return { registerElement, capture };
}
