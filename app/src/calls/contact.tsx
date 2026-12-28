// Names and phones (js/04 editContact2, saveContact2): fix a name or number from the call screen. The change is kept
// even when new data comes in. Two owners: both names and both numbers.
import * as stylex from '@stylexjs/stylex';
import { isNext } from '../next/look';
import { Pair, In, B, Foot, Two, Bit } from '../next/pop';
import { useEffect, useState, useRef } from 'react';
import { numberFromId4me } from './id4me';
import { color, size, space } from '../tokens.stylex';
import { Sheet, Icon } from '../ui/parts';
import { isDemo, send, toast, type Raw } from '../live';
import { phoneProblem } from '../ui/addperson';
import { toBox } from '../ui/missed';
import { fmtPh } from './logic';
import { useCalls, tell } from './store';
import { telTyped } from '../phone';

export function EditContact({ r, onClose, focusPhone, onSaved }: { r: Raw; onClose: () => void; focusPhone?: boolean; onSaved?: (phone: string, name: string) => void }) {
  const c = useCalls(), [v, setV] = useState({ n: r.owner_name || '', p: fmtPh(r.owner_phone || r.phone || ''), n2: r.owner2_name || '', p2: fmtPh(r.phone2 || '') }), [bad, setBad] = useState<{ k: string; m: string } | null>(null), [busy, setBusy] = useState(false), miss = (k: string, m: string) => { setBad({ k, m }); toBox(({ n: 'Name', p: 'Phone', n2: 'Second owner', p2: 'Their phone' } as Record<string, string>)[k]); };
  // back from iD4me with a number copied: it goes straight into the phone box (js/50)
  useEffect(() => { const back = () => setTimeout(async () => { const d = await numberFromId4me(); if (d && v.p.replace(/\D/g, '') !== d) { setV(x => ({ ...x, p: fmtPh(d) })); toast('Number filled in from iD4me. Tap Save'); } }, 150);
    addEventListener('focus', back); document.addEventListener('visibilitychange', back); return () => { removeEventListener('focus', back); document.removeEventListener('visibilitychange', back); }; });
  const f = (k: keyof typeof v, ph: string, tel?: boolean) => <In bad={bad?.k === k} {...stylex.props(s.in, bad?.k === k && s.bad)} placeholder={ph} aria-label={ph} inputMode={tel ? 'tel' : undefined} autoComplete="off" autoFocus={focusPhone ? k === 'p' : k === 'n'} value={v[k]}
    onChange={e => { setBad(null); const nv = tel ? telTyped(e) : e.target.value; setV(x => ({ ...x, [k]: nv })); }} onBlur={() => tel && v[k] && !phoneProblem(v[k]) && setV(x => ({ ...x, [k]: fmtPh(x[k]) }))} />;
  // new screens: the second pair stays a plus until asked for
  const pop = isNext(), got = useRef(false), [two2, setTwo2] = useState({ n: v.n2 || null as string | null, p: v.p2 || null as string | null });
  const put = (k: keyof typeof v, x: string) => { setBad(null); setV(o => ({ ...o, [k]: x })); }, flip = (k: 'n' | 'p', x: string | null) => { setTwo2(o => ({ ...o, [k]: x })); put((k + '2') as 'n2' | 'p2', x || ''); }, tidy = (k: 'p' | 'p2') => { if (v[k] && !phoneProblem(v[k])) { const x = fmtPh(v[k]); setV(o => ({ ...o, [k]: x })); if (k === 'p2') setTwo2(o => ({ ...o, p: x })); } };
  const save = async () => { const prev = { owner_name: r.owner_name || '', phone: r.owner_phone || r.phone || '', owner2_name: r.owner2_name || '', phone2: r.phone2 || '' }, n = v.n.trim(), p = v.p.trim(), n2 = v.n2.trim(), p2 = v.p2.trim(), e = phoneProblem(p), e2 = phoneProblem(p2);
    if (e) return miss('p', e); if (e2) return miss('p2', e2); if (!n && !p) return miss('n', 'Add a name or a phone number.');
    setBusy(true); try { if (!isDemo()) await send('save_contact', { property_id: r.property_id, owner_name: n, phone: p, owner2_name: n2, phone2: p2 }); }
    catch (err) { setBusy(false); return miss(/second/i.test((err as Error).message) ? 'p2' : 'p', (err as Error).message); }
    const nz = (x: string) => x.replace(/\D/g, '').replace(/^61(\d{9})$/, '0$1'), ph = nz(p), ph2 = nz(p2);
    [...c.rows, ...c.callbacks].filter(x => x.property_id === r.property_id).forEach(x => { x.owner_name = n || null; x.phone = ph || null; x.owner_phone = ph || null; x.owner2_name = n2 || null; x.phone2 = ph2 && ph2 !== ph ? ph2 : null; });
    tell(); onClose(); onSaved?.(ph, n);
    // Undo saves the old ones back, unless a number was added to someone with none (that moves them onto today's list, which can't be taken back)
    if (!prev.phone && ph) { toast('Saved'); return; }
    toast('Saved', { label: 'Undo', run: async () => { try { if (!isDemo()) await send('save_contact', { property_id: r.property_id, ...prev }); } catch (e2) { return toast((e2 as Error).message); }
      [...c.rows, ...c.callbacks].filter(x => x.property_id === r.property_id).forEach(x => { x.owner_name = prev.owner_name || null; x.phone = prev.phone || null; if ('owner_phone' in x) x.owner_phone = prev.phone || null; x.owner2_name = prev.owner2_name || null; x.phone2 = prev.phone2 || null; }); tell(); toast('Undone'); } }); };
  return <Sheet title="Names and phones" onClose={onClose}>
    {pop ? <div className="np-g"><Pair a={{ label: 'Name', kind: 'owner', one: v.n, setOne: e => put('n', e.target.value), two: two2.n, setTwo: x => flip('n', x), bad: bad?.k === 'n', ref: el => { if (el && !focusPhone && !got.current) { got.current = true; setTimeout(() => el.focus(), 80); } } }}
      b={{ label: 'Phone', kind: 'number', one: v.p, setOne: e => put('p', telTyped(e)), two: two2.p, setTwo: x => flip('p', x), typed: telTyped, tidy: () => tidy('p'), tidy2: () => tidy('p2'), tel: true, bad: bad?.k === 'p', ref: el => { if (el && focusPhone && !got.current) { got.current = true; setTimeout(() => el.focus(), 80); } } }} /></div> : <Two {...stylex.props(s.g)}>{f('n', 'Name')}{f('p', 'Phone', true)}{f('n2', 'Second owner')}{f('p2', 'Their phone', true)}</Two>}
    {bad && <Bit c="np-err" {...stylex.props(s.err)} role="alert"><Icon name="warn" />{bad.m}</Bit>}
    <Foot {...stylex.props(s.pair)}><B k="no" {...stylex.props(s.btn)} onClick={onClose}>Cancel</B><B k="go" {...stylex.props(s.btn, s.blue)} disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save'}</B></Foot>
  </Sheet>;
}
const s = stylex.create({
  g: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px' },
  in: { height: '44px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', minWidth: 0 },
  bad: { boxShadow: `inset 3px 0 0 ${color.badText}` },
  err: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '40px', paddingInline: space.s4, backgroundColor: color.bad, color: color.onColour, fontSize: size.sm, fontWeight: 600 },
  pair: { display: 'flex', gap: '2px' },
  btn: { flex: '1 1 0', height: '44px', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});
