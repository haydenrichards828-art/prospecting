// 14 Dec: the delete and undo animation for people and deals, on every list and the board.
// Rows carry data-row="lead-<id> deal-<property_id>"; a delete plays on every row that shows that person:
// a short red flash, the row slides away left and fades, then it closes up so the rows below glide into its place.
// Undo plays it backwards with a green flash. Reduced motion: a plain fade, no sliding or closing up.
const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const RED = 'rgba(239, 68, 68, 0.22)', GREEN = 'rgba(34, 197, 94, 0.20)';

function rows(keys: (string | false | null | undefined)[]) {
  const seen = new Set<HTMLElement>();
  for (const k of keys) if (k) document.querySelectorAll<HTMLElement>(`[data-row~="${k}"]`).forEach(el => seen.add(el));
  return [...seen];
}

export async function animateOut(keys: (string | false | null | undefined)[]) {
  const els = rows(keys); if (!els.length) return;
  await Promise.all(els.map(el => {
    el.style.pointerEvents = 'none';
    if (reduce()) return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.catch(() => {});
    const h = el.offsetHeight, cs = getComputedStyle(el);
    el.style.overflow = 'hidden';
    return el.animate([
      { offset: 0, opacity: 1, transform: 'translateX(0)', height: h + 'px', minHeight: h + 'px', maxHeight: h + 'px', marginTop: cs.marginTop, marginBottom: cs.marginBottom, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, boxShadow: `inset 0 0 0 999px ${RED}` },
      { offset: 0.3, opacity: 1, transform: 'translateX(0)', height: h + 'px', minHeight: h + 'px', maxHeight: h + 'px', marginTop: cs.marginTop, marginBottom: cs.marginBottom, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, boxShadow: `inset 0 0 0 999px ${RED}` },
      { offset: 0.65, opacity: 0, transform: 'translateX(-28px)', height: h + 'px', minHeight: h + 'px', maxHeight: h + 'px', marginTop: cs.marginTop, marginBottom: cs.marginBottom, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, boxShadow: `inset 0 0 0 999px ${RED}` },
      { offset: 1, opacity: 0, transform: 'translateX(-28px)', height: '0px', minHeight: '0px', maxHeight: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px', boxShadow: `inset 0 0 0 999px ${RED}` },
    ], { duration: 460, easing: EASE, fill: 'forwards' }).finished.catch(() => {});
  }));
}

// after Undo the rows come back with the next refresh: wait for them (up to 4s), then play the way in
export function animateIn(keys: (string | false | null | undefined)[]) {
  const t0 = Date.now();
  const tick = () => {
    const els = rows(keys);
    if (!els.length) { if (Date.now() - t0 < 4000) setTimeout(tick, 60); return; }
    els.forEach(el => {
      if (reduce()) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); return; }
      const h = el.offsetHeight, cs = getComputedStyle(el), prev = el.style.overflow;
      el.style.overflow = 'hidden';
      const a = el.animate([
        { offset: 0, opacity: 0, transform: 'translateX(-28px)', height: '0px', minHeight: '0px', maxHeight: '0px', paddingTop: '0px', paddingBottom: '0px', boxShadow: `inset 0 0 0 999px ${GREEN}` },
        { offset: 0.4, opacity: 0, transform: 'translateX(-28px)', height: h + 'px', minHeight: h + 'px', maxHeight: h + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, boxShadow: `inset 0 0 0 999px ${GREEN}` },
        { offset: 0.75, opacity: 1, transform: 'translateX(0)', height: h + 'px', minHeight: h + 'px', maxHeight: h + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, boxShadow: `inset 0 0 0 999px ${GREEN}` },
        { offset: 1, opacity: 1, transform: 'translateX(0)', height: h + 'px', minHeight: h + 'px', maxHeight: h + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, boxShadow: 'inset 0 0 0 999px rgba(34, 197, 94, 0)' },
      ], { duration: 620, easing: EASE });
      a.finished.then(() => { el.style.overflow = prev; }, () => { el.style.overflow = prev; });
    });
  };
  setTimeout(tick, 30);
}
