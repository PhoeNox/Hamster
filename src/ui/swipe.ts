import type { Attachment } from 'svelte/attachments';

const minDistance = 60;

export function swipe(onSwipe: (direction: -1 | 1) => void): Attachment<HTMLElement> {
  return (element) => {
    let start: Touch | undefined;

    function touchStart(event: TouchEvent) {
      start = event.touches.length === 1 ? event.touches[0] : undefined;
    }

    function touchEnd(event: TouchEvent) {
      if (!start) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      start = undefined;
      const clearlyHorizontal = Math.abs(dx) >= minDistance && Math.abs(dx) > 2 * Math.abs(dy);
      if (clearlyHorizontal) onSwipe(dx < 0 ? 1 : -1);
    }

    function touchCancel() {
      start = undefined;
    }

    // Without it the browser may claim a horizontal pan and cancel the touch instead of ending it.
    element.style.touchAction = 'pan-y pinch-zoom';
    element.addEventListener('touchstart', touchStart, { passive: true });
    element.addEventListener('touchend', touchEnd, { passive: true });
    element.addEventListener('touchcancel', touchCancel, { passive: true });
    return () => {
      element.style.touchAction = '';
      element.removeEventListener('touchstart', touchStart);
      element.removeEventListener('touchend', touchEnd);
      element.removeEventListener('touchcancel', touchCancel);
    };
  };
}
