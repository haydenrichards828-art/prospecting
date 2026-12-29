// The phone inside the Phone page (screens/PhoneView.tsx): the real app in a phone sized frame on a computer (Hayden,
// 29 Dec: "I hate working on my phone so could you make a phone in the app so I can do my testing there").
// A computer isn't a phone, so in that frame, and nowhere else, this makes it behave like one:
//   what it remembers   its own place, so looking around in it never moves the app around it
//   touch               the mouse is a finger: nothing lights up as it passes over, a drag scrolls, swipes and pulls work
//   the clock and bar   the space an iPhone keeps for them, which a frame on a computer doesn't have
//   the keyboard        the page around it is told when something is being typed, and draws one
// It has to run before anything reads storage or draws, so main.tsx imports it first.
const size = (() => { try { return self !== top ? new URLSearchParams(location.search).get('phone') : null; } catch { return null; } })();
export const framed = size != null;

if (framed) {
  const [up, down] = (size || '').split('-').map(n => (parseInt(n) || 0) + 'px');

  // its own place
  const own = new Set(['dp_visit', 'dp_visit_at', 'dp_tab', 'dp_nlist', 'dp_pshut']), P = Storage.prototype, { getItem, setItem, removeItem } = P;
  const key = (s: Storage, k: string) => s === localStorage && own.has(k) ? k + '@phone' : k;
  P.getItem = function (k) { return getItem.call(this, key(this, k)); }; P.setItem = function (k, v) { setItem.call(this, key(this, k), v); }; P.removeItem = function (k) { removeItem.call(this, key(this, k)); };

  // it says it's a touch screen, in the code and in the styles
  const mm = window.matchMedia.bind(window);
  window.matchMedia = q => mm(q.replace(/\((?:any-)?(pointer|hover)\s*:\s*(\w+)\)/g, (_, k, v) => (k === 'pointer' ? v === 'coarse' : v === 'none') ? '(min-width:0px)' : '(max-width:0px)'));
  type Rules = CSSStyleSheet | CSSGroupingRule;
  const fix = (o: Rules) => { for (let i = o.cssRules.length - 1; i >= 0; i--) { const r = o.cssRules[i];
      if (r instanceof CSSMediaRule) { const q = r.conditionText; if (/hover:\s*hover|pointer:\s*fine/.test(q)) { o.deleteRule(i); continue; } if (/hover:\s*none|pointer:\s*coarse/.test(q)) r.media.mediaText = 'all'; fix(r); }
      else if (r instanceof CSSGroupingRule && !(r instanceof CSSStyleRule)) fix(r);
      else if (r.cssText.includes('env(safe-area')) { const t = r.cssText.replace(/env\(safe-area-inset-(\w+)[^)]*\)/g, (_, s) => s === 'top' ? up : s === 'bottom' ? down : '0px'); o.deleteRule(i); o.insertRule(t, i); } } };
  const done = new WeakSet<CSSStyleSheet>(), sheets = () => { for (const s of document.styleSheets) if (!done.has(s)) try { void s.cssRules.length; done.add(s); fix(s); } catch { /* still loading, or someone else's */ } };
  sheets(); addEventListener('load', sheets); document.addEventListener('load', sheets, true);   // a screen's own styles arrive with it
  const st = document.createElement('style'); st.textContent = '*{scrollbar-width:none}*::-webkit-scrollbar{display:none}body{user-select:none;-webkit-user-select:none}input,textarea,[contenteditable=true]{user-select:text;-webkit-user-select:text}img,a{-webkit-user-drag:none}'; document.head.append(st);

  // the mouse is a finger
  const kind = Object.getOwnPropertyDescriptor(PointerEvent.prototype, 'pointerType')!.get!;
  Object.defineProperty(PointerEvent.prototype, 'pointerType', { configurable: true, get() { const v = kind.call(this); return v === 'mouse' ? 'touch' : v; } });
  for (const k of ['pointermove', 'pointerover', 'pointerout', 'pointerenter', 'pointerleave', 'mousemove', 'mouseover', 'mouseout', 'mouseenter', 'mouseleave'])
    window.addEventListener(k, e => { if (!(e as MouseEvent).buttons) e.stopImmediatePropagation(); }, true);
  type Drag = { t: Element; x: number; y: number; lx: number; ly: number; at: number; v: number; box: HTMLElement | null; how: '' | 'scroll' | 'side' };
  let d: Drag | null = null, glide = 0, eat = 0;
  const finger = (k: string, e: PointerEvent) => { if (!d || typeof TouchEvent !== 'function') return true; const t = new Touch({ identifier: 1, target: d.t, clientX: e.clientX, clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, pageX: e.pageX, pageY: e.pageY }), on = k === 'touchend' || k === 'touchcancel' ? [] : [t];
    return d.t.dispatchEvent(new TouchEvent(k, { bubbles: true, cancelable: true, composed: true, touches: on, targetTouches: on, changedTouches: [t] })); };
  const scroller = (e: Element | null, axis: 'x' | 'y') => { for (; e instanceof Element; e = e.parentElement) { const c = getComputedStyle(e); if (axis === 'y' ? e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(c.overflowY) : e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(c.overflowX)) return e as HTMLElement; } return null; };
  addEventListener('pointerdown', e => { cancelAnimationFrame(glide); const t = e.target as Element; if (e.button || !(t instanceof Element) || t.closest('.maplibregl-map,input[type=range]') || (t.matches('input,textarea') && t === document.activeElement)) return;   // a map and a slider already follow the mouse
    d = { t, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, at: e.timeStamp, v: 0, box: null, how: '' }; finger('touchstart', e); }, { passive: true });
  addEventListener('pointermove', e => { if (!d || !e.buttons) return; const X = Math.abs(e.clientX - d.x), Y = Math.abs(e.clientY - d.y), took = !finger('touchmove', e);
    if (!d.how && Math.max(X, Y) > 8) { eat = 1; const side = X > Y; d.how = side ? 'side' : 'scroll'; d.box = took ? null : scroller(d.t, side ? 'x' : 'y'); }
    if (d.box && !took) { const dt = Math.max(1, e.timeStamp - d.at), m = d.how === 'side' ? d.lx - e.clientX : d.ly - e.clientY; if (d.how === 'side') d.box.scrollLeft += m; else d.box.scrollTop += m; d.v = .7 * (m / dt) + .3 * d.v; }
    d.lx = e.clientX; d.ly = e.clientY; d.at = e.timeStamp; }, { passive: true });
  const lift = (k: string) => (e: PointerEvent) => { if (!d) return; finger(k, e); const { box, how } = d; let v = e.timeStamp - d.at > 60 ? 0 : d.v, was = performance.now(); d = null; setTimeout(() => { eat = 0; }, 0);
    if (box && Math.abs(v) > .15) { const go = (now: number) => { const ms = Math.min(40, now - was); was = now; if (how === 'side') box.scrollLeft += v * ms; else box.scrollTop += v * ms; v *= Math.pow(.997, ms); if (Math.abs(v) > .02) glide = requestAnimationFrame(go); }; glide = requestAnimationFrame(go); } };
  addEventListener('pointerup', lift('touchend')); addEventListener('pointercancel', lift('touchcancel'));
  addEventListener('click', e => { if (eat) { eat = 0; e.preventDefault(); e.stopImmediatePropagation(); } }, true);   // the end of a drag isn't a tap
  addEventListener('dragstart', e => e.preventDefault(), true);

  // the keyboard
  const typed = () => !!document.activeElement?.matches('input:not([type=checkbox],[type=radio],[type=range],[type=file],[type=date],[type=button]),textarea,[contenteditable=true]'); let kb = false;
  const tell = () => { const v = typed(); if (v !== kb) { kb = v; parent.postMessage({ phoneKeys: v }, location.origin); } };
  addEventListener('focusin', tell); addEventListener('focusout', () => setTimeout(tell, 60));
}
