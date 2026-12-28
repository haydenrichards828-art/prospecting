// The iD4me check (16 Dec 2026). Two halves, with the add on in tools/id4me-addon between them:
//   1 Download today's list: the call list's people as a file the add on loads (address, owner, numbers, dates).
//   2 Load results: the add on's file back. Same (number confirmed) and New number (same owner, newer number) are ticked;
//     Different person and Unsure are shown for you to tick; Not found and Keep Prospect change nothing.
// Saving goes through save_contact like the call screen (it checks the Do Not Call list), the old number is kept as the
// second number, and Undo puts every one back. Nothing leaves this device except those saves.
import * as stylex from '@stylexjs/stylex';
import { B, Bit, Foot } from '../next/pop';
import { useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Sheet } from '../ui/parts';
import { isDemo, send, toast, type Raw } from '../live';
import { refreshCalls, useCalls } from '../calls/store';

type Res = { id: string; rank: string; address: string; owner: string; phone: string; verdict: string; new_name: string; new_phone: string; date: string; extra: string };
const PER = 6, ASK = ['Same', 'New number', 'Different person', 'Unsure', 'Same, but someone newer'], ON = new Set(['Same', 'New number']);
const HUE: Record<string, string> = { Same: color.win, 'New number': color.lead, 'Different person': color.later, Unsure: color.bad, 'Same, but someone newer': color.later };

function parse(t: string): Res[] {
  const rows: string[][] = []; let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) { const ch = t[i];
    if (q) { if (ch === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(cell); cell = ''; } else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (ch !== '\r') cell += ch; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [h, ...body] = rows; if (!h || !h.includes('verdict')) throw new Error("That isn't an iD4me results file.");
  return body.filter(r => r.length > 1).map(r => Object.fromEntries(h.map((k, i) => [k, r[i] ?? ''])) as Res);
}
const spaced = (p: string) => { const d = p.replace(/\D/g, ''); return d.length === 10 ? d.startsWith('04') ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : `${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}` : p; };

export function Id4meSheet({ onClose }: { onClose: () => void }) {
  const c = useCalls(), [res, setRes] = useState<Res[] | null>(null), [tick, setTick] = useState<Set<string>>(new Set()), [pg, setPg] = useState(0), [busy, setBusy] = useState(false);
  function download() {
    const people = c.rows.filter(r => r.street_address && r.suburb).map((r: Raw, i) => ({ id: r.property_id, rank: r.rank ?? i + 1, address: r.street_address, suburb: r.suburb, owner: r.owner_name || '',
      owner2: r.owner2_name || '', phone: r.phone || '', phone2: r.phone2 || '', phone3: r.phone3 || '', email: r.owner_email || '', contact_as_of: r.contact_as_of || '', last_sale_date: r.last_sale_date || '' }));
    if (!people.length) return toast('The call list is empty');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ made: new Date().toISOString(), people })], { type: 'application/json' }));
    a.download = `prospect-id4me-list-${new Date().toISOString().slice(0, 10)}.json`; a.click(); toast(`${people.length} people saved to Downloads`); }
  async function load(f: File) {
    try { const r = parse(await f.text()); setRes(r); setTick(new Set(r.filter(x => ON.has(x.verdict)).map(x => x.id))); setPg(0); }
    catch (e) { toast((e as Error).message); } }
  async function apply() {
    const go = (res || []).filter(x => tick.has(x.id) && ASK.includes(x.verdict)), back: Raw[] = []; let n = 0, fail = '';
    setBusy(true);
    for (const x of go) { const r = c.rows.find(y => String(y.property_id) === x.id); if (!r) continue;
      const prev = { property_id: r.property_id, owner_name: r.owner_name || '', phone: r.phone || '', owner2_name: r.owner2_name || '', phone2: r.phone2 || '' };
      const body = x.verdict === 'Same' ? { property_id: r.property_id, owner_name: prev.owner_name, phone: prev.phone }   // the same number: saved again so Prospect knows it was checked today
        : x.verdict === 'New number' ? { ...prev, phone: x.new_phone, phone2: prev.phone }   // the old number kept as the second
        : { property_id: r.property_id, owner_name: x.new_name, phone: x.new_phone, owner2_name: '', phone2: '' };   // someone new lives there
      try { if (!isDemo()) await send('save_contact', body); back.push(prev); n++; } catch (e) { fail = fail || `${x.address}: ${(e as Error).message}`; } }
    setBusy(false); refreshCalls();
    if (fail) toast(`${n} saved. Didn't save ${fail}`);
    else toast(`${n} saved`, { label: 'Undo', run: async () => { for (const p of back) { try { if (!isDemo()) await send('save_contact', p); } catch { /* the rest still go back */ } } refreshCalls(); toast('Put back'); } });
    onClose(); }

  if (!res) return <Sheet title="iD4me check" onClose={onClose}>
    <B k="row" {...stylex.props(s.big)} onClick={download}><Icon name="down" /><span>Download today's list</span></B>
    <Bit as="label" c="np-r" {...stylex.props(s.big)}><Icon name="plus" /><span>Load results</span><input type="file" accept=".csv" hidden onChange={e => e.target.files?.[0] && load(e.target.files[0])} /></Bit>
  </Sheet>;
  const shown = res.filter(x => ASK.includes(x.verdict)), pages = Math.max(1, Math.ceil(shown.length / PER)), page = shown.slice(pg * PER, pg * PER + PER);
  const count = (v: string) => res.filter(x => x.verdict === v).length, ticked = shown.filter(x => tick.has(x.id)).length;
  return <Sheet title="iD4me check" onClose={onClose} onBack={() => setRes(null)}>
    <Bit c="np-n np-line np-wr" {...stylex.props(s.counts)}>{[...ASK, 'Keep Prospect', 'Not found'].map(v => <span key={v} {...stylex.props(s.count)}><i {...stylex.props(s.dot)} style={{ background: HUE[v] || color.text4 }} />{v} {count(v)}</span>)}</Bit>
    <div {...stylex.props(s.list)}>{page.map(x => { const on = tick.has(x.id);
      return <button key={x.id} {...stylex.props(s.row)} aria-pressed={on} onClick={() => setTick(t => { const n = new Set(t); if (on) n.delete(x.id); else n.add(x.id); return n; })}>
        <span {...stylex.props(s.ck, on && s.ckOn)}>{on && <Icon name="check" px={14} />}</span>
        <span {...stylex.props(s.words)}><b>{x.address}</b>
          <span {...stylex.props(s.sub)}>{x.verdict === 'Same' ? `${x.owner} ${spaced(x.phone)}` : `${x.owner || 'No name'} ${spaced(x.phone)} → ${x.verdict === 'New number' ? '' : x.new_name + ' '}${spaced(x.new_phone)}`}</span></span>
        <span {...stylex.props(s.tag)} style={{ background: HUE[x.verdict] }}>{x.verdict}</span></button>; })}</div>
    <Foot {...stylex.props(s.foot)}>
      <B k="no" {...stylex.props(s.nav)} disabled={pg === 0} aria-label="Previous" onClick={() => setPg(p => p - 1)}><Icon name="left" /></B>
      <span {...stylex.props(s.sub)}>{pg + 1} / {pages}</span>
      <B k="no" {...stylex.props(s.nav)} disabled={pg >= pages - 1} aria-label="Next" onClick={() => setPg(p => p + 1)}><Icon name="right" /></B>
      <B k="go" {...stylex.props(s.save)} disabled={busy || !ticked} onClick={apply}>{busy ? 'Saving…' : `Save ${ticked}`}</B></Foot>
  </Sheet>;
}

const s = stylex.create({
  big: { display: 'flex', alignItems: 'center', gap: space.s3, height: '48px', paddingInline: space.s4, backgroundColor: color.raised, color: color.text1, borderWidth: 0, fontSize: size.md, fontWeight: 600, cursor: 'pointer', marginBottom: '2px' },
  counts: { display: 'flex', flexWrap: 'wrap', gap: space.s2, marginBottom: space.s3 },
  count: { display: 'inline-flex', alignItems: 'center', gap: space.s1, fontSize: size.xs, color: color.text2, backgroundColor: color.raised, paddingBlock: '4px', paddingInline: space.s2 },
  dot: { width: '8px', height: '8px', display: 'inline-block' },
  list: { display: 'flex', flexDirection: 'column', gap: '2px' },
  row: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '52px', paddingInline: space.s3, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, borderWidth: 0, textAlign: 'left', cursor: 'pointer' },
  ck: { width: '20px', height: '20px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: '1.5px', borderStyle: 'solid', borderColor: color.text3 },
  ckOn: { backgroundColor: color.accent, borderColor: color.accent, color: color.onColour },
  words: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flex: '1 1 auto', fontSize: size.sm },
  sub: { color: color.text3, fontSize: size.xs, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  tag: { flexShrink: 0, color: color.onColour, fontSize: size.xs, fontWeight: 600, paddingBlock: '3px', paddingInline: space.s2 },
  foot: { display: 'flex', alignItems: 'center', gap: space.s2, marginTop: space.s3 },
  nav: { width: '40px', height: '40px', display: 'grid', placeItems: 'center', backgroundColor: color.raised, color: color.text1, borderWidth: 0, cursor: 'pointer', ':disabled': { opacity: 0.4, cursor: 'default' } },
  save: { marginLeft: 'auto', height: '40px', paddingInline: space.s4, backgroundColor: color.accent, color: color.onColour, borderWidth: 0, fontWeight: 600, cursor: 'pointer', ':disabled': { opacity: 0.5, cursor: 'default' } },
});
