"use client";

import { useRef } from "react";

// Detects a horizontal drag/swipe gesture (mouse or touch) past a threshold
// and fires onSwipeLeft / onSwipeRight. Meant for slide-index navigation.
export function useSwipe(onSwipeLeft: () => void, onSwipeRight: () => void, threshold = 40) {
  const state = useRef({ startX: 0, dragging: false });

  function onPointerDown(e: React.PointerEvent) {
    state.current.dragging = true;
    state.current.startX = e.clientX;
  }

  function onPointerUp(e: React.PointerEvent) {
    if (!state.current.dragging) return;
    state.current.dragging = false;
    const delta = e.clientX - state.current.startX;
    if (delta <= -threshold) onSwipeLeft();
    else if (delta >= threshold) onSwipeRight();
  }

  function onPointerLeave() {
    state.current.dragging = false;
  }

  return { onPointerDown, onPointerUp, onPointerLeave };
}
