import React, { useCallback, useRef } from 'react';

export function useDragToScroll<T extends HTMLElement = HTMLDivElement>() {
  const scrollRef = useRef<T | null>(null);
  const dragState = useRef<{
    isDragging: boolean;
    startX: number;
    scrollLeft: number;
    didDrag: boolean;
  }>({
    isDragging: false,
    startX: 0,
    scrollLeft: 0,
    didDrag: false,
  });

  const onPointerDown = useCallback((e: React.PointerEvent<T>) => {
    // Let native touch inertia handle touch pointers; enable click-drag for mouse/pen
    if (e.pointerType === 'touch') return;
    const el = scrollRef.current;
    if (!el) return;

    dragState.current = {
      isDragging: true,
      startX: e.clientX,
      scrollLeft: el.scrollLeft,
      didDrag: false,
    };
  }, []);

  const onPointerMove = useCallback((e: React.PointerEvent<T>) => {
    if (!dragState.current.isDragging) return;
    const el = scrollRef.current;
    if (!el) return;

    const dx = e.clientX - dragState.current.startX;
    if (Math.abs(dx) > 6) {
      dragState.current.didDrag = true;
    }
    el.scrollLeft = dragState.current.scrollLeft - dx;
  }, []);

  const endDrag = useCallback(() => {
    dragState.current.isDragging = false;
  }, []);

  const onClickCapture = useCallback((e: React.MouseEvent<T>) => {
    if (dragState.current.didDrag) {
      e.preventDefault();
      e.stopPropagation();
      dragState.current.didDrag = false;
    }
  }, []);

  return {
    scrollRef,
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onPointerLeave: endDrag,
      onClickCapture,
    },
  };
}
