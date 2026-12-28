// What it sold for and when, typed by hand (29 Dec): asked once a home is moved to Sold, and opened from Price or Sold on the
// person. What is typed here wins over Dignam's list and the government's record. One box, so both ways look the same.
import { useEffect, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { color, size, space } from '../tokens.stylex';
import { In, B, Foot, Two } from '../next/pop';
import { DateField } from './datefield';
import { Sheet } from './parts';
import { readMoney, showMoney } from './factedit';
import { isDemo, send, toast, type Raw } from '../live';
import { patchPipe, pipeCache } from '../pipe';
import { soldOf } from '../sold';
import { toBox } from './missed';

let at: number | null = null; const hosts = new Set<() => void>();
export function openSold(pid: number) { at = pid; hosts.forEach(f => f()); }
export function SoldHost() { const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(n => n + 1), g = (e: Event) => openSold((e as CustomEvent).detail); hosts.add(f); addEventListener('v2sold', g); return () => { hosts.delete(f); removeEventListener('v2sold', g); }; }, []);
  const x = at == null ? undefined : pipeCache()?.find(r => r.property_id === at); if (!x) return null;
  return <SoldSheet key={at} x={x} onClose={() => { at = null; tick(n => n + 1); }} />; }
function SoldSheet({ x, onClose }: { x: Raw; onClose: () => void }) {
  const so = soldOf(x), today = new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
  const [price, setPrice] = useState(so.price ? showMoney(so.price) : ''), [on, setOn] = useState<string>(so.d || today), [bad, setBad] = useState(false), [busy, setBusy] = useState(false);
  async function save() { const n = price.trim() ? readMoney(price.trim()) : null;
    if (price.trim() && (n == null || isNaN(n) || n < 50000 || n > 1e8)) { setBad(true); toBox('Sold for'); return toast('Type the price like 1.76m or 950k'); }
    const was = { sold_price: x.sold_price ?? null, sold_on: x.sold_on ?? null }, now = { sold_price: n || null, sold_on: on || null }; setBusy(true); patchPipe(x.property_id, now);
    const put = async (v: Raw) => { if (!isDemo() && !x.demo) await send('set_sale', { property_id: x.property_id, ...v }); };
    try { await put(now); onClose(); toast('Saved', { label: 'Undo', run: async () => { patchPipe(x.property_id, was); try { await put(was); } catch (e) { patchPipe(x.property_id, now); toast("Couldn't undo. " + (e as Error).message); } } }); }
    catch (e) { patchPipe(x.property_id, was); setBusy(false); toast("Didn't save. " + (e as Error).message); } }
  return <Sheet title={`Sold ${x.street_address || ''}`.trim()} onClose={onClose}>
    <Two {...stylex.props(s.two)}><In bad={bad} autoFocus {...stylex.props(s.in)} inputMode="text" autoComplete="off" placeholder="Sold for" aria-label="Sold for" value={price} onChange={e => { setBad(false); setPrice(e.target.value); }} onKeyDown={e => { if (e.key === 'Enter') save(); }} />
      <DateField sx={s.in} label="Sold on" past value={on} onChange={v => setOn(v > today ? today : v)} /></Two>
    <Foot {...stylex.props(s.two)}><B k="no" {...stylex.props(s.b)} onClick={onClose}>Skip</B><B k="go" {...stylex.props(s.b, s.go)} disabled={busy} onClick={save}>Save</B></Foot>
  </Sheet>; }
const s = stylex.create({
  two: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px' },
  in: { height: '44px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark', width: '100%', minWidth: 0 },
  b: { height: '44px', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  go: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour } });
