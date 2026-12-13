// Needs a number (js/12): the best 50 homes each day with no phone yet. Find on iD4me copies the address and opens
// iD4me; Add number opens the phone box; a number saved moves them into today's calls. No number rests a home for six
// months (report_issue no_number, sent after the Undo window like the current app).
import * as stylex from '@stylexjs/stylex';
import { useEffect, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { isDemo, send, toast, type Raw } from '../live';
import { EditContact } from './contact';
import { openId4me } from './id4me';
import { people, price2, whyRows, aerialUrl } from './logic';
import { refreshCalls } from './store';

const NN: { rows: Raw[] | null; at: number } = { rows: null, at: 0 };
const subs = new Set<() => void>(), tellNN = () => subs.forEach(f => f());
export async function loadNN(force = false) { if (!force && Date.now() - NN.at < 60e3) return; NN.at = Date.now();
  if (isDemo()) { NN.rows = NN.rows || [{ property_id: 900001, street_address: '4 Demo Pl', suburb: 'Thirroul', owner_name: 'J Citizen', last_sale_date: '2009-03-01', last_sale_price: 610000, signals: [] }, { property_id: 900002, street_address: '18 Sample Rd', suburb: 'Austinmer', owner_name: null, last_sale_date: null, signals: [] }]; return tellNN(); }
  try { const r = await send('nophone', {}, { fn: 'boot' }); NN.rows = r.rows || []; tellNN(); } catch { NN.at = 0; } }
export function useNN() { const [, t] = useState(0); useEffect(() => { const f = () => t(n => n + 1); subs.add(f); loadNN(); return () => { subs.delete(f); }; }, []); return NN.rows || []; }
const addrOf = (r: Raw) => [r.street_address, r.suburb].filter(Boolean).join(', ');

export function NNPane() {
  const rows = useNN(), [edit, setEdit] = useState<Raw | null>(null);
  const none = (r: Raw) => { const at = (NN.rows || []).indexOf(r); NN.rows = (NN.rows || []).filter(x => x !== r); tellNN(); let undone = false;
    const t = setTimeout(() => { if (!undone && !isDemo()) send('report_issue', { property_id: r.property_id, kind: 'no_number' }).catch(e => toast((e as Error).message)); }, 5200);
    toast('Skipped for 6 months', { label: 'Undo', run: () => { undone = true; clearTimeout(t); NN.rows!.splice(at, 0, r); tellNN(); } }); };
  const saved = (r: Raw, ph: string, n: string) => { if (!ph) { r.owner_name = n || null; tellNN(); return toast("Saved. Add a number to move them into today's calls"); }
    NN.rows = (NN.rows || []).filter(x => x !== r); tellNN(); toast(`Added to today's calls${r.suburb ? ' in ' + r.suburb : ''}`); refreshCalls(); };
  return <div {...stylex.props(s.pane)}>
    <div {...stylex.props(s.rows)} aria-label="Needs a number">
      {rows.map(r => { const who = people(r.owner_name || '')[0], why = whyRows(r).slice(0, 3).map(w => w.text).join(', '), u = aerialUrl(r, 240, 240);
        const bought = r.last_sale_date ? 'Bought ' + String(r.last_sale_date).slice(0, 4) + (r.last_sale_price ? ' for ' + price2(r.last_sale_price) : '') : 'No sale on record';
        return <div key={r.property_id} {...stylex.props(s.row)}>
          <span {...stylex.props(s.thumb)}>{u && <img src={u} alt="" loading="lazy" {...stylex.props(s.img)} onError={e => { (e.target as HTMLElement).style.display = 'none'; }} />}</span>
          <span {...stylex.props(s.stack)}><b {...stylex.props(s.ellip)}>{r.street_address || 'Address unknown'}</b><span {...stylex.props(s.dim, s.ellip)}>{[r.suburb, who || 'Owner unknown'].filter(Boolean).join(' · ')}</span></span>
          <span {...stylex.props(s.stack)}><b {...stylex.props(s.ellip)}>{why}</b><span {...stylex.props(s.dim, s.ellip)}>{bought}</span></span>
          <span {...stylex.props(s.acts)}>
            <button {...stylex.props(s.btn, s.grey)} title="Couldn't find a number: skip it for 6 months" onClick={() => none(r)}><Icon name="x" px={14} />No number</button>
            <button {...stylex.props(s.btn, s.grey)} title="Copy the address, open iD4me, then copy the number there" onClick={() => { openId4me(addrOf(r)); setEdit(r); }}><Icon name="search" px={14} />iD4me</button>
            <button {...stylex.props(s.btn, s.blue)} onClick={() => setEdit(r)}><Icon name="phone" px={14} />Add number</button>
          </span></div>; })}
      {!rows.length && <div {...stylex.props(s.empty)}><Icon name="check" px={28} /><b>All looked up</b></div>}
    </div>
    {edit && <EditContact r={edit} focusPhone onClose={() => setEdit(null)} onSaved={(ph, n) => saved(edit, ph, n)} />}
  </div>;
}
const s = stylex.create({
  pane: { display: 'flex', flexDirection: 'column', minHeight: 0, minWidth: 0 },
  rows: { flexGrow: 1, minHeight: 0, overflowY: 'auto' },
  row: { display: 'grid', gridTemplateColumns: '48px minmax(160px,1fr) minmax(160px,1.2fr) auto', alignItems: 'center', columnGap: space.s4, minHeight: '64px', marginTop: '2px', paddingInline: space.s5, backgroundColor: color.surface },
  thumb: { width: '48px', height: '48px', backgroundColor: color.raised, overflow: 'hidden' },
  img: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  stack: { display: 'flex', flexDirection: 'column', gap: space.s1, minWidth: 0 },
  ellip: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  dim: { color: color.text3, fontSize: size.sm, fontWeight: 400 },
  acts: { display: 'flex', gap: '2px' },
  btn: { display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '36px', paddingInline: space.s4, borderWidth: 0, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', whiteSpace: 'nowrap' },
  grey: { backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.text1 },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  empty: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s5, color: color.winText },
});
