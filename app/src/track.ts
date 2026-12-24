// Silent workflow tracking (24 Dec): the old app's tracking, brought to this one. It was left behind when the new version
// replaced the old (it was hidden code, not a screen), so nothing was recorded after 14 Dec. Nothing shows on screen.
// It keeps what was pressed (by its label, never names or numbers off a card), how long since the last press, how far the
// mouse travelled, what the mouse rested on first, presses that did nothing, repeated angry presses, screens and pop ups
// opened and for how long, typing time (never what was typed), slow responses, server timings and jobs left unfinished.
// Sent every 15 seconds to the ux function, the same table (ux_events) as before. Off in demo.
import { isDemo, API } from './live';

type Ev = { k: string; t: number; s: string; g?: string | null; p?: number | null; dt?: number; tr?: number; x?: number; y?: number; d?: string; m?: Record<string, unknown> };
const READ = /^(list|callbacks|overview|today|work_stats|leads|search|list_health|upcoming_callbacks|removed_list|elists|elist|pipeline|recent_sales|area_preview|area_list|drops|templates|boards|status|recent|get|load)/;
const INTER = 'button,a,input,select,textarea,summary,label,[role=button],[role=menuitem],[role=menuitemradio],[role=menuitemcheckbox],[role=option],[role=tab],[role=switch],[onclick]';
const U = {
  sid: Math.random().toString(36).slice(2) + Date.now().toString(36), q: [] as Ev[], lastAct: Date.now(), lastMove: Date.now(), travel: 0,
  mx: null as number | null, my: null as number | null, hov: null as Element | null, hovAt: 0, hovs: [] as [string, number][],
  rage: [] as [string, number][], screen: '', screenAt: Date.now(), job: null as null | { name: string; at: number; taps: number; saved: boolean },
  resp: [] as number[], focus: null as null | { el: HTMLInputElement; at: number; v: unknown },
};
export const uxStats = () => ({ queued: U.q.length, sid: U.sid });

const dialogs = () => [...document.querySelectorAll('[role=dialog],[role=alertdialog]')].filter(d => (d as HTMLElement).offsetParent !== null || getComputedStyle(d).position === 'fixed');
const topDialog = () => { const d = dialogs().pop(); return d ? clean(d.getAttribute('aria-label') || 'pop up') : null; };
function screen() {
  if (!localStorage.getItem('dp_token') && !isDemo()) return 'login';
  let s = new URLSearchParams(location.search).get('tab') || localStorage.getItem('dp_tab') || '?';
  const d = topDialog(); if (d) s += '>' + d;
  return s.slice(0, 80);
}
// labels must never carry a person's name, a phone number or an address
const clean = (t: string) => t.trim().replace(/\s+/g, ' ').replace(/\d[\d\s/-]*/g, '#').replace(/\b[A-Z][a-z'’-]+(?:\s+(?:&\s+)?[A-Z][a-z'’-]+)+/g, '…').slice(0, 40);
function where(el: Element) {
  return el.closest('[role=dialog],[role=alertdialog]') ? 'pop' : el.closest('[role=menu],[role=listbox]') ? 'menu' : el.closest('aside') ? 'panel'
    : el.closest('nav') ? 'nav' : el.closest('header') ? 'header' : 'main';
}
function label(el: Element | null): string | null {
  if (!el) return null; const tag = el.tagName.toLowerCase(), href = el.getAttribute('href') || '';
  let n: string;
  if (/^tel:/.test(href)) n = 'call'; else if (/^sms:/.test(href)) n = 'text'; else if (/^mailto:/.test(href)) n = 'email';
  else if (el.closest('[role=row],li,[data-row],[data-id]') && !el.getAttribute('aria-label') && !el.getAttribute('data-tip')) n = 'row ' + tag;
  else n = clean(el.getAttribute('aria-label') || el.getAttribute('data-tip') || el.getAttribute('title') || (el as HTMLInputElement).placeholder || el.textContent || tag) || tag;
  return where(el) + ':' + n;
}
const deadLabel = (el: Element) => where(el) + ':' + el.tagName.toLowerCase() + ([...el.classList].slice(0, 1).map(() => '').join(''));
const device = (e?: PointerEvent | MouseEvent) => (e && 'pointerType' in e && e.pointerType) ? (e.pointerType === 'mouse' ? 'mouse' : 'touch') : (matchMedia('(pointer:fine)').matches ? 'mouse' : 'touch');
function push(k: string, o: Omit<Ev, 'k' | 't' | 's'> = {}) { if (U.q.length > 3000) U.q.splice(0, 500); U.q.push({ k, t: Date.now(), s: screen(), ...o }); }
function idleCheck(now: number) { const gap = now - Math.max(U.lastAct, U.lastMove); if (gap >= 60e3 && document.visibilityState === 'visible') push('idle', { dt: gap }); }
function hoverDone(now: number) { if (U.hov && now - U.hovAt >= 400) { const l = label(U.hov); if (l) { U.hovs.push([l, now - U.hovAt]); if (U.hovs.length > 6) U.hovs.shift(); } } }

// every server call: how long it took, and whether a job in a pop up saved something
let dialAt = 0;   // a number tapped and no call result logged before the next one: a call with no result
let srch: null | { at: number; len: number; opened: boolean } = null;
export function uxApi(action: string, ms: number, ok: boolean) {
  if (U.job && !READ.test(action)) U.job.saved = true;
  if (action === 'outcome' || action === 'econtact') dialAt = 0;
  push('api', { g: action.slice(0, 40), dt: Math.round(ms), m: ok ? undefined : { failed: true } });
}

async function flush() {
  if (!U.q.length) return; const ev = U.q.splice(0, 400), tok = localStorage.getItem('dp_token');
  if (isDemo() || !tok) { if (isDemo()) ((window as unknown as { __ux: Ev[] }).__ux ||= []).push(...ev); return; }
  try { const r = await fetch(API.replace(/\/api$/, '/ux'), { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'x-session': tok }, body: JSON.stringify({ sid: U.sid, ev }) });
    if (!r.ok && r.status !== 401) throw 0; }
  catch { U.q.unshift(...ev.slice(0, 2000)); }
}

let started = false;
export function startTracking() {
  if (started) return; started = true;
  document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const now = Date.now();
    if (U.mx != null) U.travel += Math.hypot(e.clientX - U.mx, e.clientY - (U.my as number)); U.mx = e.clientX; U.my = e.clientY; U.lastMove = now; idleCheck(now);
    const el = (e.target as Element).closest?.(INTER) || null; if (el !== U.hov) { hoverDone(now); U.hov = el; U.hovAt = now; } }, { passive: true, capture: true });
  document.addEventListener('click', e => {
    const now = Date.now(), t = e.target as Element, el = t.closest?.(INTER) || null, lbl = el ? label(el) as string : deadLabel(t);
    idleCheck(now); if (U.job) U.job.taps++;
    const m: Record<string, unknown> = {}; const hv = U.hovs.filter(h => h[0] !== lbl); if (hv.length) m.hov = hv;
    if (U.mx != null && device(e) === 'mouse') m.still = now - U.lastMove;
    const sel = e.detail > 1 && /^(INPUT|TEXTAREA)$/.test(t.tagName);   // double clicking a word in a box isn't an angry repeat
    if (!sel) { U.rage = U.rage.filter(r => now - r[1] < 900 && r[0] === lbl); U.rage.push([lbl, now]); }
    const ev = { g: lbl, dt: now - U.lastAct, tr: Math.round(U.travel), x: +(e.clientX / innerWidth).toFixed(3), y: +(e.clientY / innerHeight).toFixed(3), d: device(e), m: Object.keys(m).length ? m : undefined };
    if (el && /^\s*undo\s*$/i.test(el.textContent || '')) push('undo', { g: 'undo' });
    if (el && /^tel:/.test(el.getAttribute('href') || '')) { if (dialAt) push('nooutcome', { dt: now - dialAt }); dialAt = now; }
    if (srch && el && !srch.opened && now - srch.at < 1500) srch.opened = true;
    if (el) push('click', ev);
    else { let moved = false; const mo = new MutationObserver(() => { moved = true; }), y = scrollY; mo.observe(document.body, { subtree: true, childList: true, attributes: true });
      setTimeout(() => { mo.disconnect(); push(moved || scrollY !== y ? 'click' : 'dead', ev); }, 600); }   // only dead if nothing changed
    if (!sel && U.rage.length === 3) push('rage', { g: lbl });
    U.lastAct = now; U.travel = 0; U.hovs = []; }, true);
  document.addEventListener('keydown', e => { const now = Date.now(); idleCheck(now);
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '') || (document.activeElement as HTMLElement)?.isContentEditable) { U.lastAct = now; return; }
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (!/^([0-9a-z/]|Enter|Escape|Tab|Arrow\w+)$/.test(k)) return;
    push('key', { g: 'key:' + (e.ctrlKey || e.metaKey ? 'mod+' : '') + k, dt: now - U.lastAct, d: 'mouse' }); U.lastAct = now; }, true);
  document.addEventListener('focusin', e => { const el = e.target as HTMLInputElement; if (/INPUT|TEXTAREA|SELECT/.test(el.tagName)) U.focus = { el, at: Date.now(), v: el.type === 'checkbox' ? el.checked : el.value }; }, true);
  // search: how long it took and whether a result got opened (only the length of what was typed is kept)
  document.addEventListener('focusout', e => { const el = e.target as HTMLInputElement;
    if (el.tagName === 'INPUT' && (el.type === 'search' || /search/i.test(el.placeholder + (el.getAttribute('aria-label') || ''))) && el.value.trim()) {
      const at = Date.now(), s = { at, len: el.value.trim().length, opened: false }; srch = s; const start = U.focus?.el === el ? U.focus.at : at;
      setTimeout(() => { push('search', { g: 'search', dt: at - start, m: { len: s.len, opened: s.opened } }); if (srch === s) srch = null; }, 1600); } }, true);
  document.addEventListener('focusout', e => { const f = U.focus; if (!f || f.el !== e.target) return; U.focus = null; const el = f.el, now = Date.now();
    const changed = (el.type === 'checkbox' ? el.checked : el.value) !== f.v; if (!changed && now - f.at < 1500) return;
    push('type', { g: label(el), dt: now - f.at, m: { chars: el.tagName === 'SELECT' ? undefined : String(el.value || '').length, changed } }); U.lastAct = now; }, true);
  // screens and pop ups: time on each; a pop up is a job, done if something was saved while it was open
  let scroll = 0; document.addEventListener('scroll', e => { const t = e.target as HTMLElement & { _sy?: number }; const y = t === (document as unknown) ? scrollY : t.scrollTop || 0; scroll += Math.abs(y - (t._sy || 0)); t._sy = y; }, { passive: true, capture: true });
  setInterval(() => { const s = screen(), now = Date.now(); if (s === U.screen) return;
    if (U.screen) push('view', { g: s, dt: now - U.screenAt, m: { from: U.screen, scroll: Math.round(scroll) } });
    const was = U.screen.includes('>'), is = s.includes('>');
    if (is && !was) U.job = { name: s, at: now, taps: 0, saved: false };
    if (!is && was && U.job) { const j = U.job; U.job = null; push(j.saved ? 'task' : 'abandon', { g: j.name.slice(0, 80), dt: now - j.at, m: { taps: j.taps, done: j.saved } }); }
    U.screen = s; U.screenAt = now; scroll = 0; }, 400);
  document.addEventListener('visibilitychange', () => { const now = Date.now(); push(document.visibilityState === 'hidden' ? 'hide' : 'show', { dt: now - U.lastAct });
    if (document.visibilityState === 'visible') U.lastAct = now; else { sum(); flush(); } });
  addEventListener('offline', () => push('offline')); addEventListener('online', () => push('online'));
  // how fast a press shows on screen; anything over 200ms is logged with what was pressed
  try { new PerformanceObserver(list => { type PT = PerformanceEventTiming & { interactionId?: number }; const seen = new Map<number, PT>();
      for (const e of list.getEntries() as PT[]) { if (!e.interactionId) continue; const p = seen.get(e.interactionId); if (!p || e.duration > p.duration) seen.set(e.interactionId, e); }
      for (const e of seen.values()) { U.resp.push(Math.round(e.duration)); if (e.duration >= 200) { const t = e.target as Element | null, el = t?.closest?.(INTER) || null;
        push('slow', { g: el ? label(el) : t ? deadLabel(t) : 'main:?', dt: Math.round(e.duration), m: { wait: Math.round(e.processingStart - e.startTime), code: Math.round(e.processingEnd - e.processingStart) } }); } }
    }).observe({ type: 'event', durationThreshold: 16, buffered: true } as PerformanceObserverInit); } catch { /* older browser */ }
  const sum = () => { if (!U.resp.length) return; const r = U.resp.splice(0).sort((a, b) => a - b), q = (f: number) => r[Math.min(r.length - 1, Math.floor(f * r.length))];
    push('resp', { dt: q(.75), m: { n: r.length, p50: q(.5), p75: q(.75), max: r[r.length - 1] } }); };
  setInterval(sum, 14000); setInterval(flush, 15000);
  push('show', { m: { start: true, w: innerWidth, h: innerHeight, d: device() } });
}
