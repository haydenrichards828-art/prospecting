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
const MOVE = '@media (prefers-reduced-motion: no-preference)', POP = 'linear(0, .003 0.6%, .016 1.4%, .055 2.8%, .117 4.4%, .305 8.9%, .413 11.7%, .508 14.4%, .596 17.5%, .675 20.8%, .744 24.4%, .802 28.3%, .85 32.5%, .89 37.2%, .922 42.5%, .947 48.3%, .966 55%, .979 62.5%, .989 71.4%, 1)', POP_FADE = 'linear(0, .006 3.3%, .032 8.3%, .074 13.3%, .128 18.3%, .19 23.3%, .257 28.3%, .563 50%, .721 61.7%, .866 73.3%, .998 85%, 1)';


const fadeIn = stylex.keyframes({ from: { opacity: 0 } });
const grow = stylex.keyframes({ from: { transform: 'scale(0.98)' } });   // out of the thing it names, on the same spring as a menu (Linear)
const s = stylex.create({
  tip: { position: 'fixed', zIndex: 1100, left: 0, top: 0, maxWidth: '280px', paddingBlock: '5px', paddingInline: '8px', backgroundColor: color.raised2, color: color.text1,
    borderWidth: '1px', borderStyle: 'solid', borderColor: color.lineStrong, boxShadow: `0 4px 14px ${color.shade}`, fontSize: size.xs, fontWeight: 500, lineHeight: 1.35,
    whiteSpace: 'pre-line', overflowWrap: 'anywhere', display: 'none' },
  on: { display: 'block' },
  cold: { animationName: { default: fadeIn, [MOVE]: `${fadeIn}, ${grow}` }, animationDuration: { default: '60ms', [MOVE]: '60ms, 360ms' }, animationTimingFunction: { default: POP_FADE, [MOVE]: `${POP_FADE}, ${POP}` } },
});
const QUICK = 350, SLOW = 700, WARM = 500, GRACE = 100;

let el: HTMLDivElement | null = null, cur: HTMLElement | null = null, pending: HTMLElement | null = null, stuck: HTMLElement | null = null;
let ptr: [number, number] = [-1, -1];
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
  let left: number, top: number, from: string;
  if (t.dataset.tipSide === 'right' && r.right + 8 + w <= innerWidth - 8) { left = r.right + 8; top = cl(r.top + r.height / 2 - h / 2, 8, innerHeight - h - 8); from = '0 50%'; }
  else { const below = r.bottom + 6 + h <= innerHeight - 8; top = below ? r.bottom + 6 : Math.max(8, r.top - 6 - h); left = cl(r.left + r.width / 2 - w / 2, 8, Math.max(8, innerWidth - w - 8)); from = `${Math.round(r.left + r.width / 2 - left)}px ${below ? '0' : '100%'}`; }
  el.style.left = Math.round(left) + 'px'; el.style.top = Math.round(top) + 'px'; el.style.transformOrigin = from;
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
  document.addEventListener('pointermove', e => { ptr = [e.clientX, e.clientY]; if (still && Math.hypot(e.clientX - still[0], e.clientY - still[1]) > 3) { still = null; over(e); } }, true);
  // it gets out of the way when you type, and stays away until the pointer moves (Hayden, 25 Dec, from Linear's list)
  document.addEventListener('keydown', e => { if (!cur && !pending) return; if (e.key === 'Escape') return hideTip();
    if (e.metaKey || e.ctrlKey || e.altKey || !(e.key.length === 1 || /^(Backspace|Delete|Enter)$/.test(e.key))) return; hideTip(); lastHide = 0; still = ptr; }, true);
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
