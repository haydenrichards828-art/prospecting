// The delete and undo animation for people and deals, on every list and the board.
// Rows carry data-row="lead-<id> deal-<property_id>"; a delete plays on every row that shows that person: it turns red and
// slides away in one move (300ms), and the rows below glide up into its place as it goes (ui/motion.ts flow). Undo opens
// the gap again and the row glows green, so you can see where it came back. 24 Dec: this was three separate beats over a full second, which
// felt slow beside everything else, and it closed the gap by squeezing the row's height, which stutters on a phone.
// Reduced motion: a plain fade, nothing slides.
import { calm, flowNow } from './motion';
export const OUT_MS = 300;
type Keys = (string | false | null | undefined)[];
// the theme's own red, green and blue (theme.ts) over the row's own colour. Read from the page as it starts, so the
// animation itself holds plain colours (Safari does not resolve var() inside element.animate()).
const tint = (name: string, pct: number, bg: string) => `color-mix(in srgb, ${getComputedStyle(document.documentElement).getPropertyValue('--p-' + name).trim()} ${pct}%, ${bg})`;

function rows(keys: Keys) {
  const seen = new Set<HTMLElement>();
  for (const k of keys) if (k) document.querySelectorAll<HTMLElement>(`[data-row~="${k}"]`).forEach(el => seen.add(el));
  return [...seen];
}

export async function animateOut(keys: Keys) {
  const els = rows(keys); if (!els.length) return;
  await Promise.all(els.map(async el => {
    el.style.pointerEvents = 'none'; el.dataset.left = '';   // already gone as far as the list is concerned, so it isn't faded out a second time
    const bg = getComputedStyle(el).backgroundColor, red = tint('late', 34, bg);
    await el.animate(calm() ? [{ opacity: 1 }, { opacity: 0 }] : [
      { opacity: 1, translate: '0 0', backgroundColor: bg },
      { offset: 0.3, opacity: 1, translate: '-4px 0', backgroundColor: red },
      { opacity: 0, translate: '-56px 0', backgroundColor: red },
    ], { duration: calm() ? 150 : OUT_MS, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {});
    if (el.dataset.left != null) { el.style.display = 'none'; flowNow(el.parentElement); }   // the gap closes now, not when the server answers
  }));
}

// a soft glow of the theme's colour that fades: the row that just came back (green), or landed in a new stage (blue)
const glow = (el: HTMLElement, name: string, pct: number, ms: number) => { const bg = getComputedStyle(el).backgroundColor;
  el.animate([{ backgroundColor: tint(name, pct, bg) }, { offset: 0.25, backgroundColor: tint(name, pct, bg) }, { backgroundColor: bg }], { duration: ms, easing: 'ease-out' }); };
// waits (up to max) for the row to show up, then plays
function whenThere(find: () => HTMLElement[], go: (el: HTMLElement) => void, max: number) {
  const t0 = Date.now(), tick = () => { const els = find(); if (els.length) return els.forEach(go); if (Date.now() - t0 < max) setTimeout(tick, 60); }; setTimeout(tick, 30); }

// after Undo the row comes back with the next refresh and glows green, so you can see where; the list opens the gap for it by itself
export const animateIn = (keys: Keys) => whenThere(() => rows(keys), el => glow(el, 'done', 40, 800), 4000);

// a card or row arriving somewhere new (moved to another stage). If a column is named, in that column.
export const land = (keys: Keys, col?: string) => whenThere(() => rows(keys).filter(el => !col || el.closest('[data-col]')?.getAttribute('data-col') === col), el => glow(el, 'accent', 60, 700), 3000);

// 14 Dec, deletes are instant: the row leaves straight away while the server is asked at the same time. If the server
// says no, the row slides back in (and the caller says why); the answer is what comes back when it says yes.
export async function departing<T>(keys: Keys, req: Promise<T>): Promise<T> {
  const settled = req.then(v => ({ ok: true as const, v }), (e: unknown) => ({ ok: false as const, e }));
  await animateOut(keys);
  const s = await settled;
  if (!s.ok) { comeBack(keys); throw s.e; }
  return s.v;
}
export function comeBack(keys: Keys) {
  rows(keys).forEach(el => { el.getAnimations().forEach(a => a.cancel()); el.style.pointerEvents = ''; el.style.display = ''; delete el.dataset.left; flowNow(el.parentElement); });
  animateIn(keys);
}
