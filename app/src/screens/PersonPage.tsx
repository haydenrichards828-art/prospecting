// The person page (Hayden, 17 Dec, board A: "the information about a lead is separated"): on a computer, opening someone
// from Leads, Appraisals, Listings or Sold fills the screen. Their side (the same panel as before) on the left, the house
// on the right (the dial screen's house side: photo, rooms, calls, sales, their street). The top bar steps through the
// list with the arrows or J and K, so the list is never more than a key away.
import * as stylex from '@stylexjs/stylex';
import { createContext, useEffect, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { isDemo, send, type Raw } from '../live';
import { Home, roomsOf } from './Calls';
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
// History goes on the right under the house (Hayden, 17 Dec); the person's side puts it here
export const HistSlot = createContext<HTMLElement | null>(null);
export function PersonPage({ pid, where, children }: { pid?: number | null; where?: Raw; children: ReactNode }) {
  const row = useHome(pid, where), [slot, setSlot] = useState<HTMLElement | null>(null);
  return <HistSlot.Provider value={slot}><div {...stylex.props(s.page)}>
    <div {...stylex.props(s.left)}>{children}</div>
    <div {...stylex.props(s.right)}>
      <div {...stylex.props(s.house)}>{row ? <Home r={row} rooms={roomsOf(row)} page /> : row === null ? <div {...stylex.props(s.none)}><Icon name="house" px={32} /><span>No house linked</span></div> : <div {...stylex.props(s.wait)} />}</div>
      <div ref={setSlot} {...stylex.props(s.hist)} />
    </div>
  </div></HistSlot.Provider>;
}

// "3 of 12" with up and down in the top bar; J and K do the same (Linear's keys)
export function Stepper({ i, n, onGo }: { i: number; n: number; onGo: (to: number) => void }) {
  useEffect(() => { const k = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (e.metaKey || e.ctrlKey || e.altKey || t.closest?.('input,textarea,select,[contenteditable=true],[role=dialog]')) return;
      if (e.key === 'j' && i < n - 1) { e.preventDefault(); onGo(i + 1); } else if (e.key === 'k' && i > 0) { e.preventDefault(); onGo(i - 1); } };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [i, n, onGo]);
  if (i < 0 || n < 2) return null;
  return <div {...stylex.props(s.step)}><span {...stylex.props(s.of)}>{i + 1} of {n}</span>
    <button {...stylex.props(s.arrow)} disabled={i <= 0} aria-label="Previous person" data-tip="Previous (K)" onClick={() => onGo(i - 1)}><Icon name="upc" px={16} /></button>
    <button {...stylex.props(s.arrow)} disabled={i >= n - 1} aria-label="Next person" data-tip="Next (J)" onClick={() => onGo(i + 1)}><Icon name="down" px={16} /></button></div>;
}

const s = stylex.create({
  page: { display: 'grid', gridTemplateColumns: 'minmax(0,1fr) clamp(340px, 34%, 440px)', height: '100%', minHeight: 0 },
  left: { minWidth: 0, minHeight: 0, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' },
  right: { minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', borderLeftWidth: '1px', borderLeftStyle: 'solid', borderLeftColor: color.line },
  house: { flexShrink: 0, height: '40%', minHeight: '220px', display: 'flex', flexDirection: 'column' },
  hist: { flexGrow: 1, minHeight: 0, overflow: 'auto' },   // the history list scrolls inside, like chat
  none: { flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: space.s3, color: color.text3, fontSize: size.sm, borderLeftWidth: '1px', borderLeftStyle: 'solid', borderLeftColor: color.line },
  wait: { flexGrow: 1, backgroundColor: color.surface, borderLeftWidth: '1px', borderLeftStyle: 'solid', borderLeftColor: color.line },
  step: { display: 'flex', alignItems: 'center', gap: '2px', marginRight: space.s3 },
  of: { fontSize: size.sm, color: color.text2, fontVariantNumeric: 'tabular-nums', paddingInline: space.s3, whiteSpace: 'nowrap' },
  arrow: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2, ':disabled': color.raised }, color: { default: color.text1, ':disabled': color.text3 }, cursor: { default: 'pointer', ':disabled': 'default' } },
});
