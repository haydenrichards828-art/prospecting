// 15 Dec (Linear, Behind the Product): the app's own tooltips, in place of the browser's hover text. Any element with
// data-tip="..." gets one. The first waits (quick on an icon you can't read, slower where words are already showing or
// on a sidebar you use every day); while one is showing, or just after, the next one shows at once, because you are
// looking along the row. Hover with a mouse or pen, or keyboard focus; never on touch. Escape, a click, scrolling or
// leaving hides it, and you can move onto it to read it (WCAG 1.4.13). Exits are instant; the first entrance fades in.
// Plain DOM, outside React, so hovering never re-renders a screen.
// data-tip-side="right": beside the element (the icons only sidebar). data-tip-slow: always the longer wait.
import * as stylex from '@stylexjs/stylex';
import { color, size } from '../tokens.stylex';
// stylex reads these from this file (it can't follow plain constants imported from elsewhere); same values as ui/motion.ts
const MOVE = '@media (prefers-reduced-motion: no-preference)', EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';


const fadeIn = stylex.keyframes({ from: { opacity: 0 } });
const slideIn = stylex.keyframes({ from: { opacity: 0, transform: 'translate(var(--tip-dx, 0), var(--tip-dy, -3px))' } });
const s = stylex.create({
  tip: { position: 'fixed', zIndex: 1100, left: 0, top: 0, maxWidth: '280px', paddingBlock: '5px', paddingInline: '8px', backgroundColor: color.raised2, color: color.text1,
    borderWidth: '1px', borderStyle: 'solid', borderColor: color.lineStrong, boxShadow: `0 4px 14px ${color.shade}`, fontSize: size.xs, fontWeight: 500, lineHeight: 1.35,
    whiteSpace: 'pre-line', overflowWrap: 'anywhere', display: 'none' },
  on: { display: 'block' },
  cold: { animationName: { default: fadeIn, [MOVE]: slideIn }, animationDuration: '120ms', animationTimingFunction: EASE },
});
const QUICK = 350, SLOW = 700, WARM = 500, GRACE = 100;

let el: HTMLDivElement | null = null, cur: HTMLElement | null = null, pending: HTMLElement | null = null, stuck: HTMLElement | null = null;
let showT = 0, hideT = 0, lastHide = 0, still: [number, number] | null = null;
const now = () => performance.now(), norm = (v: string | null | undefined) => (v || '').replace(/\s+/g, ' ').trim();
const tipOf = (t: EventTarget | null) => { const e = t instanceof Element ? t.closest<HTMLElement>('[data-tip]') : null; return e && norm(e.dataset.tip) ? e : null; };
const words = (e: HTMLElement) => norm(e.textContent).length > 0;
// a tip that only repeats words already showing in full adds nothing, so it shows only when they are cut short
const useful = (e: HTMLElement) => { const tip = norm(e.dataset.tip).toLowerCase(); if (!norm(e.textContent).toLowerCase().includes(tip)) return true;
  return [e, ...e.querySelectorAll<HTMLElement>('*')].some(x => x instanceof HTMLElement && (x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1)); };
const wait = (e: HTMLElement) => e.hasAttribute('data-tip-slow') || words(e) ? SLOW : QUICK;

function put(t: HTMLElement) {
  if (!el) return; const r = t.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, cl = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi));
  let left: number, top: number, dx = '0px', dy = '0px';
  if (t.dataset.tipSide === 'right' && r.right + 8 + w <= innerWidth - 8) { left = r.right + 8; top = cl(r.top + r.height / 2 - h / 2, 8, innerHeight - h - 8); dx = '-3px'; }
  else { const below = r.bottom + 6 + h <= innerHeight - 8; top = below ? r.bottom + 6 : Math.max(8, r.top - 6 - h); left = cl(r.left + r.width / 2 - w / 2, 8, Math.max(8, innerWidth - w - 8)); dy = below ? '-3px' : '3px'; }
  el.style.left = Math.round(left) + 'px'; el.style.top = Math.round(top) + 'px'; el.style.setProperty('--tip-dx', dx); el.style.setProperty('--tip-dy', dy);
}
function show(t: HTMLElement, cold: boolean) {
  if (!el || !t.isConnected) return; clearTimeout(showT); clearTimeout(hideT); pending = null; cur = t;
  el.textContent = norm(t.dataset.tip); el.className = stylex.props(s.tip, s.on).className || ''; put(t);
  if (cold) { void el.offsetWidth; el.className = stylex.props(s.tip, s.on, s.cold).className || ''; }   // a fresh class restarts the fade
}
export function hideTip() { clearTimeout(showT); clearTimeout(hideT); pending = null; if (cur) lastHide = now(); cur = null; if (el) el.className = stylex.props(s.tip).className || ''; }
const later = () => { clearTimeout(hideT); hideT = window.setTimeout(hideTip, GRACE); };

function over(e: PointerEvent) {
  if (e.pointerType === 'touch' || !el) return;
  if (still) return;                                                    // the list slid under a pointer that hasn't moved since the click (tick a task, delete a note): nobody asked about the next row
  if (el.contains(e.target as Node)) { clearTimeout(hideT); return; }   // moving onto the tooltip to read it
  const f = tipOf(e.target), t = f && useful(f) ? f : null;
  if (stuck && f === stuck) return; stuck = null;                       // just clicked: not again until the pointer leaves it
  if (t && (t === cur || t === pending)) { clearTimeout(hideT); return; }
  if (!t) { if (cur) later(); else { clearTimeout(showT); pending = null; } return; }
  if (cur || now() - lastHide < WARM) return show(t, false);            // looking along the row: at once
  clearTimeout(showT); pending = t; showT = window.setTimeout(() => show(t, true), wait(t));
}

// accessible names: a tip on a control with no name of its own becomes its name; a tip that adds to a visible name is
// read as its description; a tip that only repeats the name adds nothing (it would be read twice)
const ACT = 'button, a[href], input, select, textarea, [role="button"], [role="menuitem"], [role="tab"], [tabindex]';
function wire(e: HTMLElement) {
  if (e.dataset.tipA === 'l') e.removeAttribute('aria-label'); else if (e.dataset.tipA === 'd') e.removeAttribute('aria-description');
  delete e.dataset.tipA; const tip = norm(e.dataset.tip); if (!tip || !e.matches(ACT)) return;
  const by = e.getAttribute('aria-labelledby'), field = e as HTMLInputElement;
  const name = norm(e.getAttribute('aria-label')) || (by ? norm(by.split(/\s+/).map(id => document.getElementById(id)?.textContent || '').join(' ')) : '')
    || norm(field.labels?.[0]?.textContent) || norm(e.textContent) || norm([...e.querySelectorAll('img[alt]')].map(i => i.getAttribute('alt')).join(' ')) || norm(field.placeholder);
  if (!name) { e.setAttribute('aria-label', tip); e.dataset.tipA = 'l'; }
  else if (!name.toLowerCase().includes(tip.toLowerCase())) { e.setAttribute('aria-description', tip); e.dataset.tipA = 'd'; }
}
const wireAll = (root: Element) => { if (root instanceof HTMLElement && root.dataset.tip !== undefined) wire(root); root.querySelectorAll<HTMLElement>('[data-tip]').forEach(wire); };

export function startTips() {
  if (el || typeof document === 'undefined') return;
  el = document.createElement('div'); el.id = 'tip'; el.setAttribute('role', 'tooltip'); el.className = stylex.props(s.tip).className || ''; document.body.appendChild(el);
  el.addEventListener('pointerleave', e => { if (!cur?.contains(e.relatedTarget as Node)) later(); });
  document.addEventListener('pointerover', over, true);
  document.addEventListener('pointerdown', e => { const t = tipOf(e.target); hideTip(); stuck = t; lastHide = 0; still = [e.clientX, e.clientY]; }, true);
  document.addEventListener('pointermove', e => { if (still && Math.hypot(e.clientX - still[0], e.clientY - still[1]) > 3) { still = null; over(e); } }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && cur) hideTip(); }, true);
  document.addEventListener('focusin', e => { const t = tipOf(e.target); if (!t || t !== e.target || t === stuck || !t.matches(':focus-visible') || !useful(t)) return;
    if (cur || now() - lastHide < WARM) show(t, false); else { clearTimeout(showT); pending = t; showT = window.setTimeout(() => show(t, true), wait(t)); } });
  document.addEventListener('focusout', e => { if (e.target === cur || e.target === pending) hideTip(); });
  const gone = () => { if (cur || pending) hideTip(); };
  for (const ev of ['scroll', 'wheel']) addEventListener(ev, gone, { capture: true, passive: true });   // any list scrolling
  addEventListener('resize', gone); addEventListener('blur', gone);                                      // the window itself
  document.addEventListener('visibilitychange', hideTip);
  document.documentElement.addEventListener('pointerleave', () => { if (cur || pending) hideTip(); });
  new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(n => { if (n instanceof Element) wireAll(n); });
      else if (m.target instanceof HTMLElement) { wire(m.target); if (m.target === cur) { if (norm(cur.dataset.tip)) { el!.textContent = norm(cur.dataset.tip); put(cur); } else hideTip(); } }
    }
    if (cur && !cur.isConnected) hideTip(); if (pending && !pending.isConnected) { clearTimeout(showT); pending = null; }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-tip'] });
  wireAll(document.body);
}
