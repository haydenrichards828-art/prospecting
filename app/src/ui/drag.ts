// The list keeps going while you drag (Hayden, 25 Dec: picked from Linear's list). Hold a card near the top or bottom of a
// column and it scrolls, faster the nearer the edge; near the side of the board on a phone, it moves to the next column.
//   const go = edgeScroll(() => again()); go.at(x, y) on every move, go.stop() when it's let go.
const EDGE = 64, SIDE = 40, FAST = 1100;   // px from the edge where it starts, and px a second right at the edge
type Way = { el: HTMLElement; dx: number; dy: number };
const pull = (near: number, zone: number) => near >= zone ? 0 : Math.min(1, (zone - Math.max(0, near)) / zone) ** 1.6;
export function edgeScroll(moved?: () => void) {
  let x = 0, y = 0, raf = 0, last = 0, part = 0, snapped: HTMLElement | null = null;
  const find = (): Way | null => { let across: Way | null = null;
    // past the end of a column still counts as its edge, so look at the nearest place inside the window's lists
    for (let e = document.elementFromPoint(x, y) as HTMLElement | null; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e), r = e.getBoundingClientRect();
      const inner = e.matches('[data-col]') ? e.querySelector<HTMLElement>('[data-fit]') : /auto|scroll/.test(cs.overflowY) ? e : null;
      if (inner && inner.scrollHeight > inner.clientHeight + 1) { const q = inner.getBoundingClientRect(), up = pull(y - q.top, EDGE), down = pull(q.bottom - y, EDGE);
        if (up && inner.scrollTop > 0) return { el: inner, dx: 0, dy: -up }; if (down && inner.scrollTop < inner.scrollHeight - inner.clientHeight - 1) return { el: inner, dx: 0, dy: down }; }
      if (!across && /auto|scroll/.test(cs.overflowX) && e.scrollWidth > e.clientWidth + 1) { const l = pull(x - r.left, SIDE), g = pull(r.right - x, SIDE);
        if (l && e.scrollLeft > 0) across = { el: e, dx: -l, dy: 0 }; else if (g && e.scrollLeft < e.scrollWidth - e.clientWidth - 1) across = { el: e, dx: g, dy: 0 }; } }
    return across; };
  const step = (t: number) => { const dt = Math.min(32, t - last); last = t; const w = find(); if (!w) { raf = 0; return; }
    if (w.dx && snapped !== w.el) { snapped = w.el; w.el.style.scrollSnapType = 'none'; }   // the board on a phone clicks into place column by column, and would fight this
    part += (w.dx || w.dy) * FAST * dt / 1000; const px = Math.trunc(part); part -= px; if (px) { if (w.dx) w.el.scrollLeft += px; else w.el.scrollTop += px; moved?.(); }
    raf = requestAnimationFrame(step); };
  return { at(nx: number, ny: number) { x = nx; y = ny; if (!raf && find()) { last = performance.now(); part = 0; raf = requestAnimationFrame(step); } },
    stop() { cancelAnimationFrame(raf); raf = 0; if (snapped) { snapped.style.scrollSnapType = ''; snapped = null; } } };
}
