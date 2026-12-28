// The person page (Hayden, 17 Dec, board A: "the information about a lead is separated"): on a computer, opening someone
// from Leads, Appraisals, Listings or Sold fills the screen. Their side (the same panel as before) on the left, the house
// on the right (the dial screen's house side: photo, rooms, calls, sales, their street). The top bar steps through the
// list with the arrows or J and K, so the list is never more than a key away.
import * as stylex from '@stylexjs/stylex';
import { createContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { flow, mo, out, useBoth } from '../ui/motion';
const nothing = () => {};
import { isDemo, send, type Raw } from '../live';
import { Home, roomsOf } from './Calls';
import { placeKey } from '../sold';
import demo from '../calls/demo.json';

const cache = new Map<number, Raw | null>(), wait = new Map<number, Promise<Raw | null>>();
function demoRow(pid: number, x?: Raw): Raw { const rows = (demo as Raw).rows as Raw[], b = rows[pid % rows.length] || rows[0];
  return { ...b, property_id: pid, street_address: x?.street_address || b.street_address, suburb: x?.suburb || b.suburb }; }
export function loadHome(pid: number): Promise<Raw | null> {
  if (cache.has(pid)) return Promise.resolve(cache.get(pid)!);
  if (!wait.has(pid)) wait.set(pid, send('home', { id: pid }, { fn: 'edits' }).then(x => { cache.set(pid, x.row || null); return x.row || null; }).catch(() => null).finally(() => wait.delete(pid)));
  return wait.get(pid)!; }

// one home in the call list's shape; undefined while it loads, null when there's none
export function useHome(pid?: number | null, where?: Raw) {
  const [row, setRow] = useState<Raw | null | undefined>(() => !pid ? null : isDemo() ? demoRow(pid, where) : cache.get(pid));
  useEffect(() => { let gone = false; if (!pid) { setRow(null); return; } if (isDemo()) { setRow(demoRow(pid, where)); return; }
    setRow(cache.get(pid)); loadHome(pid).then(r => { if (!gone) setRow(r); }); return () => { gone = true; }; }, [pid]);   // eslint-disable-line react-hooks/exhaustive-deps
  return row; }
// Their address was changed to another home (Hayden, 29 Dec: "I want it to be instant"): the house follows the address, while
// their calls and the deal stay with the home they had. undefined while it's looked up (never the old photo), null when unknown.
const road = (k: string) => k.split('|').slice(1).join('|');
export function useNewHome(home: Raw | null | undefined, address?: string | null, suburb?: string | null) {
  const a = placeKey(address || ''), was = placeKey(home?.street_address || ''), moved = !!home && !!a && !!was && road(a) !== road(was) && !isDemo(), [row, setRow] = useState<Raw | null | undefined>();
  useEffect(() => { let gone = false; setRow(undefined); if (!moved) return;
    send('search', { q: [address, suburb].filter(Boolean).join(' ') }).then(r => { const ps = ((r.props || []) as Raw[]).filter(p => p.id && road(placeKey(p.street_address)) === road(a)), hit = ps.find(p => placeKey(p.street_address) === a && (!suburb || String(p.suburb).toLowerCase() === suburb.toLowerCase())) || ps.find(p => placeKey(p.street_address) === a) || (ps.length === 1 ? ps[0] : undefined); return hit ? loadHome(+hit.id) : null; })
      .catch(() => null).then(x => { if (!gone) setRow(x); }); return () => { gone = true; }; }, [moved, a, suburb]);   // eslint-disable-line react-hooks/exhaustive-deps
  return { moved, row }; }
// History goes on the right under the house (Hayden, 17 Dec); the person's side puts it here
export const HistSlot = createContext<HTMLElement | null>(null);
export function PersonPage({ pid, where, children, list, at = -1, onGo }: { pid?: number | null; where?: Raw; children: ReactNode; list?: StepItem[]; at?: number; onGo?: (k: number) => void }) {
  const row = useHome(pid, where), [slot, setSlot] = useState<HTMLElement | null>(null), can = !!list && list.length > 1 && !!onGo, rs = useRail(), rail = rs.on && can;
  return <HistSlot.Provider value={slot}><div ref={flow} data-scene={`${pid ?? ''}:${at}`} {...stylex.props(s.page, rail && s.pageRail)}>
    {rail ? <Rail items={list!} at={at} onGo={onGo!} /> : can && rs.peek && <Rail over items={list!} at={at} onGo={k => { setPeek(false); onGo!(k); }} />}
    <div ref={flow} {...stylex.props(s.left)}>{children}</div>
    <div {...stylex.props(s.right)}>
      <div {...stylex.props(s.house)}>{row ? <Home r={row} rooms={roomsOf(row)} page /> : row === null ? <div {...stylex.props(s.none)}><Icon name="house" px={32} /><span>No house linked</span></div> : <div {...stylex.props(s.wait)} />}</div>
      <div ref={setSlot} {...stylex.props(s.hist)} />
    </div>
  </div></HistSlot.Provider>;
}

// The list beside the person (Hayden, 17 Dec, option A): names down the left in the list's order and groups, the person
// you're on lit. The list button in the top bar, or L, shows and hides it; it stays how you left it on this device.
export type StepItem = { name: string; sub?: string; group?: string; late?: boolean };
// Where it's opened and closed (Hayden, 17 Dec: "high quality, not in the way"), after Linear and Figma: one button in the
// same spot whether the list is open or not, the top left corner right above where the list sits, and no strip when it's
// closed. Resting the pointer on the button shows the list over the page (GitLab's peek on the toggle); moving off hides it.
// Clicking keeps it open. L does the same as clicking.
let railOn = (() => { try { return localStorage.getItem('dp_rail') !== '0'; } catch { return true; } })(), peek = false;
const railSubs = new Set<() => void>(), ping = () => railSubs.forEach(f => f());
const flipRail = () => { railOn = !railOn; peek = false; try { localStorage.setItem('dp_rail', railOn ? '1' : '0'); } catch { /* private */ } ping(); };
const setPeek = (v: boolean) => { if (peek !== v) { peek = v; ping(); } };
function useRail() { const [, tick] = useState(0); useEffect(() => { const f = () => tick(t => t + 1); railSubs.add(f); return () => { railSubs.delete(f); }; }, []); return { on: railOn, peek: peek && !railOn }; }
let peekT = 0;
export function RailToggle() {
  const { on } = useRail();
  return <button {...stylex.props(s.toggle, on && s.toggleOn)} aria-pressed={on} aria-label={on ? 'Hide the list' : 'Show the list'} data-tip={on ? 'Hide the list (L)' : 'Show the list (L)'}
    onMouseEnter={() => { if (!railOn) { clearTimeout(peekT); peekT = window.setTimeout(() => setPeek(true), 200); } }}
    onMouseLeave={e => { clearTimeout(peekT); if (!(e.relatedTarget as HTMLElement | null)?.closest?.('[data-rail]')) peekT = window.setTimeout(() => setPeek(false), 250); }}
    onClick={flipRail}><Icon name="panel" px={18} /></button>;
}

// "3 of 12" with up and down in the top bar; J and K do the same (Linear's keys). Down names who's next (HAY-148)
export function Stepper({ i, n, onGo, items }: { i: number; n: number; onGo: (to: number) => void; items?: StepItem[] }) {
  useEffect(() => { const k = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (e.metaKey || e.ctrlKey || e.altKey || t.closest?.('input,textarea,select,[contenteditable=true],[role=dialog]')) return;
      if (e.key === 'j' && i < n - 1) { e.preventDefault(); onGo(i + 1); } else if (e.key === 'k' && i > 0) { e.preventDefault(); onGo(i - 1); } else if (e.key === 'l' && items) { e.preventDefault(); flipRail(); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [i, n, onGo, items]);
  if (i < 0 || n < 2) return null;
  // HAY-148: who's next is on the down button, so you know where it takes you without opening the list
  const nx = items && i < n - 1 ? items[i + 1] : undefined;
  return <div {...stylex.props(s.step)}>
    <span {...stylex.props(s.of)}>{i + 1} of {n}</span>
    <button {...stylex.props(s.arrow)} disabled={i <= 0} aria-label="Previous person" data-tip="Previous (K)" onClick={() => onGo(i - 1)}><Icon name="upc" px={16} /></button>
    <button {...stylex.props(s.arrow, !!nx && s.next)} disabled={i >= n - 1} aria-label={nx ? `Next person, ${nx.name}` : 'Next person'} data-tip="Next (J)" onClick={() => onGo(i + 1)}>{nx && <span {...stylex.props(s.nextName)}>{nx.name}</span>}<Icon name="down" px={16} /></button></div>;
}
function Rail({ items, at, onGo, over }: { items: StepItem[]; at: number; onGo: (k: number) => void; over?: boolean }) {
  const box = useRef<HTMLElement>(null), both = useBoth(box, over ? out.pop : nothing);
  useEffect(() => { box.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' }); }, [at]);
  return <nav ref={both} data-rail="" aria-label="People" {...stylex.props(s.rail, over && s.railOver, over && mo.peek)}
    onMouseEnter={() => clearTimeout(peekT)} onMouseLeave={() => { if (over) peekT = window.setTimeout(() => setPeek(false), 250); }}>
    {items.map((x, k) => <div key={k}>
    {x.group && (k === 0 || items[k - 1].group !== x.group) && <div {...stylex.props(s.rg)}>{x.group}</div>}
    <button aria-current={k === at ? 'true' : undefined} data-tip={x.sub || undefined} data-tip-side="right" {...stylex.props(s.rr, k === at && s.ron)} onClick={() => onGo(k)}>{x.name}</button></div>)}</nav>;
}

const s = stylex.create({
  page: { position: 'relative', display: 'grid', gridTemplateColumns: 'minmax(0,1fr) clamp(340px, 34%, 440px)', height: '100%', minHeight: 0 },
  left: { minWidth: 0, minHeight: 0, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' },
  right: { minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', borderLeftWidth: '1px', borderLeftStyle: 'solid', borderLeftColor: color.line },
  house: { flexShrink: 0, height: '40%', minHeight: '220px', display: 'flex', flexDirection: 'column' },
  hist: { flexGrow: 1, minHeight: 0, overflow: 'auto' },   // the history list scrolls inside, like chat
  none: { flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: space.s3, color: color.text3, fontSize: size.sm, borderLeftWidth: '1px', borderLeftStyle: 'solid', borderLeftColor: color.line },
  wait: { flexGrow: 1, backgroundColor: color.surface, borderLeftWidth: '1px', borderLeftStyle: 'solid', borderLeftColor: color.line },
  step: { display: 'flex', alignItems: 'center', gap: '2px', marginRight: space.s3 },
  pageRail: { gridTemplateColumns: '200px minmax(0,1fr) clamp(340px, 30%, 440px)' },
  toggle: { width: '32px', height: '32px', flexShrink: 0, display: 'grid', placeItems: 'center', marginRight: space.s2, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text2, cursor: 'pointer' },
  toggleOn: { color: color.text1 },
  railOver: { position: 'absolute', top: 0, left: 0, bottom: 0, width: '220px', zIndex: 40, backgroundColor: color.bg, boxShadow: `8px 0 24px ${color.shade}` },
  railOn: { backgroundColor: { default: color.selected, ':hover': color.selected }, color: color.selectedText },
  rail: { minHeight: 0, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: '2px', paddingBlock: '2px', borderRightWidth: '1px', borderRightStyle: 'solid', borderRightColor: color.line },
  rg: { fontSize: size.xs, fontWeight: 600, color: color.text3, paddingInline: space.s4, paddingTop: space.s3, paddingBottom: space.s1 },
  rr: { width: '100%', height: '34px', flexShrink: 0, paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' },
  rlate: { boxShadow: `inset 3px 0 0 ${color.late}` },
  ron: { backgroundColor: { default: color.selected, ':hover': color.selected }, color: color.selectedText, boxShadow: 'inset 2px 0 0 var(--p-selectedText)' },
  of: { fontSize: size.sm, color: color.text1, fontVariantNumeric: 'tabular-nums', paddingInline: space.s3, whiteSpace: 'nowrap' },
  next: { width: 'auto', maxWidth: '200px', gap: space.s2, paddingLeft: space.s3, paddingRight: space.s2, display: 'flex', justifyContent: 'flex-end', fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600 },
  nextName: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  arrow: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2, ':disabled': color.raised }, color: { default: color.text1, ':disabled': color.text3 }, cursor: { default: 'pointer', ':disabled': 'default' } },
});
