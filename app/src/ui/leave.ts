// 14 Dec: the delete and undo animation for people and deals, on every list and the board.
// Rows carry data-row="lead-<id> deal-<property_id>"; a delete plays on every row that shows that person, in three beats
// (about one second, so it reads as a real moment): the row turns red and dips slightly, then slides away left and fades,
// then the gap closes so the rows below glide up into its place. Undo plays it backwards in green.
// Reduced motion: a plain fade, no sliding or closing up.
const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const OUT = 'cubic-bezier(0.23, 1, 0.32, 1)', INOUT = 'cubic-bezier(0.65, 0, 0.35, 1)', IN = 'cubic-bezier(0.55, 0, 1, 0.45)';
// the theme's own red, green and blue (theme.ts), faded. Read from the page at the moment the animation starts, so the
// animation itself holds plain colours (Safari does not resolve var() inside element.animate()).
const tv = (n: string) => getComputedStyle(document.documentElement).getPropertyValue('--p-' + n).trim();
const fade = (n: string, a: number) => `color-mix(in srgb, ${tv(n)} ${a}%, transparent)`;
const RED = () => fade('late', 28), CLEAR_RED = () => fade('late', 0), GREEN = () => fade('done', 24), CLEAR_GREEN = () => fade('done', 0), BLUE = (a: number) => fade('accent', a);
export const OUT_MS = 950;

function rows(keys: (string | false | null | undefined)[]) {
  const seen = new Set<HTMLElement>();
  for (const k of keys) if (k) document.querySelectorAll<HTMLElement>(`[data-row~="${k}"]`).forEach(el => seen.add(el));
  return [...seen];
}
const tint = (c: string) => `inset 0 0 0 999px ${c}`;
const box = (h: string, cs: CSSStyleDeclaration | null) => cs
  ? { height: h, minHeight: h, maxHeight: h, marginTop: cs.marginTop, marginBottom: cs.marginBottom, paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom }
  : { height: h, minHeight: h, maxHeight: h, marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px' };

export async function animateOut(keys: (string | false | null | undefined)[]) {
  const els = rows(keys); if (!els.length) return;
  await Promise.all(els.map(el => {
    el.style.pointerEvents = 'none';
    if (reduce()) return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.catch(() => {});
    const h = el.offsetHeight + 'px', cs = getComputedStyle(el);
    el.style.overflow = 'hidden'; el.style.transformOrigin = 'left center';
    return el.animate([
      // beat 1: turns red and dips a touch (0 to 220ms)
      { offset: 0, opacity: 1, transform: 'translateX(0) scale(1)', boxShadow: tint(CLEAR_RED()), ...box(h, cs), easing: OUT },
      { offset: 0.23, opacity: 1, transform: 'translateX(0) scale(0.985)', boxShadow: tint(RED()), ...box(h, cs), easing: IN },
      // beat 2: slides away left and fades (220 to 560ms)
      { offset: 0.59, opacity: 0, transform: 'translateX(-72px) scale(0.985)', boxShadow: tint(RED()), ...box(h, cs), easing: INOUT },
      // beat 3: the gap closes and the rows below glide up (560 to 950ms)
      { offset: 1, opacity: 0, transform: 'translateX(-72px) scale(0.985)', boxShadow: tint(RED()), ...box('0px', null) },
    ], { duration: OUT_MS, fill: 'forwards' }).finished.catch(() => {});
  }));
}

// after Undo the rows come back with the next refresh: wait for them (up to 4s), then play the way in
export function animateIn(keys: (string | false | null | undefined)[]) {
  const t0 = Date.now();
  const tick = () => {
    const els = rows(keys);
    if (!els.length) { if (Date.now() - t0 < 4000) setTimeout(tick, 60); return; }
    els.forEach(el => {
      if (reduce()) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); return; }
      const h = el.offsetHeight + 'px', cs = getComputedStyle(el), prev = el.style.overflow;
      el.style.overflow = 'hidden';
      const a = el.animate([
        // the gap opens (0 to 300ms), the row slides back in (300 to 620ms), the green glow fades (620 to 1000ms)
        { offset: 0, opacity: 0, transform: 'translateX(-72px)', boxShadow: tint(GREEN()), ...box('0px', null), easing: INOUT },
        { offset: 0.3, opacity: 0, transform: 'translateX(-72px)', boxShadow: tint(GREEN()), ...box(h, cs), easing: OUT },
        { offset: 0.62, opacity: 1, transform: 'translateX(0)', boxShadow: tint(GREEN()), ...box(h, cs), easing: 'ease-out' },
        { offset: 1, opacity: 1, transform: 'translateX(0)', boxShadow: tint(CLEAR_GREEN()), ...box(h, cs) },
      ], { duration: 1000 });
      a.finished.then(() => { el.style.overflow = prev; }, () => { el.style.overflow = prev; });
    });
  };
  setTimeout(tick, 30);
}

// a card or row arriving somewhere new (moved to another stage): a soft blue glow that fades, with a tiny settle.
// It waits (up to 3s) for the row to show up, and if a column is named, for it to show up in that column.
export function land(keys: (string | false | null | undefined)[], col?: string) {
  const t0 = Date.now();
  const tick = () => {
    const els = rows(keys).filter(el => !col || el.closest('[data-col]')?.getAttribute('data-col') === col);
    if (!els.length) { if (Date.now() - t0 < 3000) setTimeout(tick, 80); return; }
    els.forEach(el => {
      if (reduce()) return;
      el.animate([
        { transform: 'scale(0.97)', boxShadow: `inset 0 0 0 999px ${BLUE(30)}`, easing: OUT },
        { offset: 0.22, transform: 'scale(1)', boxShadow: `inset 0 0 0 999px ${BLUE(26)}`, easing: 'ease-out' },
        { transform: 'scale(1)', boxShadow: `inset 0 0 0 999px ${BLUE(0)}` },
      ], { duration: 900 });
    });
  };
  setTimeout(tick, 40);
}

// 14 Dec, deletes are instant: the row leaves straight away while the server is asked at the same time. If the server
// says no, the row slides back in (and the caller says why); the answer is what comes back when it says yes.
export async function departing<T>(keys: (string | false | null | undefined)[], req: Promise<T>): Promise<T> {
  const settled = req.then(v => ({ ok: true as const, v }), (e: unknown) => ({ ok: false as const, e }));
  await animateOut(keys);
  const s = await settled;
  if (!s.ok) { comeBack(keys); throw s.e; }
  return s.v;
}
export function comeBack(keys: (string | false | null | undefined)[]) {
  rows(keys).forEach(el => { el.getAnimations().forEach(a => a.cancel()); el.style.pointerEvents = ''; el.style.overflow = ''; });
  animateIn(keys);
}
