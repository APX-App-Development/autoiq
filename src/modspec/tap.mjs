// OrbitControls owns pointer capture. Observe gestures without consuming them.
export function tapTracker() {
  let start = null;
  function move(e) {
    if (start && (start.id !== e.pointerId ||
      Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6)) start = null;
  }
  return {
    down(e) {
      start = !start && e.isPrimary && e.button === 0
        ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
    },
    move,
    cancel() { start = null; },
    up(e) {
      move(e);
      const tap = !!start && e.button === 0;
      start = null;
      return tap;
    },
  };
}
