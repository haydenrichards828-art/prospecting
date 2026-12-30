// Add a person (js/18-add-person.js): one form for every kind. Pick what they are (To call, Lead, Appraisal, Listing,
// Sold), then only the details that matter for that show. The same requests as the current app: add_person for To call,
// save_lead (then lead_note and set_tags) for a lead, add_pipeline (then set_stage for Sold, set_appt for a time).
import * as stylex from '@stylexjs/stylex';
import { isNext } from '../next/look';
import { In, Area, Sel, B, Foot, Two, Bit } from '../next/pop';
import { DateField } from './datefield';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Sheet, Tag } from './parts';
import { TimeWheel } from './wheel';
import { isDemo, send, toast, todayKey, type Raw } from '../live';
import { INT } from '../integrations';
import { apptTxt } from '../pipe';
import { readMoney } from './factedit';
import { LATER, monthsAhead, longLab, people, fmtPh } from '../calls/logic';
import { sydToISO } from '../pipe';
import { telTyped } from '../phone';
import { toBox } from './missed';
import { toLead } from '../live';

export type AddKind = 'callback' | 'lead' | 'appraisal' | 'listed' | 'sold';
const KINDS: [AddKind, string, string][] = [['callback', 'To call', 'phone'], ['lead', 'Lead', 'lead'], ['appraisal', 'Appraisal', 'appr'], ['listed', 'Listing', 'star'], ['sold', 'Sold', 'tag']];
// someone else already on that home stays themselves: only the same person is updated, anyone new gets their own page
const theirs = (pid: number, name: string, phone: string) => { const x = INT.leads().find(l => +l.property_id === +pid); if (!x || (!name && !phone)) return pid;
  const t = (p: unknown) => String(p || '').split(/[,/;]/).map(s => s.replace(/\D/g, '').slice(-9)).filter(s => s.length > 7), first = (n: unknown) => String(n || '').trim().toLowerCase().split(/\s+/);
  return t(phone).some(p => t(x.phone).includes(p)) || (first(name)[0] && first(x.name).includes(first(name)[0])) ? pid : undefined; };
export const SUBURBS = ['Austinmer', 'Balgownie', 'Bellambi', 'Bulli', 'Coledale', 'Coniston', 'Corrimal', 'East Corrimal', 'Fairy Meadow', 'Fernhill', 'Gwynneville', 'Keiraville', 'Mangerton', 'Mount Keira', 'Mount Ousley', 'Mount Pleasant', 'Mount Saint Thomas', 'North Wollongong', 'Russell Vale', 'Spring Hill', 'Tarrawanna', 'Thirroul', 'Towradgi', 'West Wollongong', 'Wollongong', 'Wombarra', 'Woonona'];
const SOURCES: [string, string][] = [['card_drop', 'Card drop'], ['crm', 'Database'], ['referral', 'Referral'], ['open_home', 'Open home'], ['door_knock', 'Door knock'], ['just_listed', 'Just listed'], ['just_sold', 'Just sold'], ['social', 'Social media'], ['website', 'Website'], ['previous_buyer', 'Previous buyer'], ['previous_seller', 'Previous seller'], ['other', 'Other']];
const LEADSRC: Record<string, string> = { referral: 'Referral', card_drop: 'Card Drop', open_home: 'Open Home', crm: 'Database', previous_buyer: 'Previous Buyer', previous_seller: 'Previous Seller' };
const FU: [string, number][] = [['Tomorrow', 1], ['3 days', 3], ['1 week', 7], ['1 month', 30]];
const TF = ['Now', '0–1 month', '1–3 months', '3–6 months', '6–12 months', '12+ months'];
export function phoneProblem(p: string) { const v = String(p || '').trim(); if (!v) return null;
  if (!/\d/.test(v)) return `The phone box has no number in it. If "${v.slice(0, 40)}" is part of their name, put it in the name box.`;
  if (/[A-Za-z]{2}/.test(v)) return 'The phone box has words in it. Names go in the name box.';
  const d = v.replace(/\D/g, '').length; if (d < 8) return 'That phone number is too short. It needs at least 8 digits.'; if (d > 24) return 'That phone number is too long.'; return null; }
const addDaysKey = (n: number) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
const nice = (t: string) => String(t).toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
const subOf = (t: string) => { const l = t.toLowerCase().replace(/[,\s]+$/, ''); return SUBURBS.filter(x => l.endsWith(' ' + x.toLowerCase()) || l.endsWith(',' + x.toLowerCase())).sort((x, y) => y.length - x.length)[0] || null; };

const Field = ({ f, err, children }: { f: string; err: { f: string; m: string } | null; children: React.ReactNode }) => <Bit c="np-ro" data-f={f} {...stylex.props(a.field)}>{children}{err?.f === f && <Bit as="span" c="np-err" role="alert" {...stylex.props(a.err)}>{err.m}</Bit>}</Bit>;
function Chips<T>({ items, on, pick, label: lb }: { items: [T, string][]; on: T | null; pick: (v: T) => void; label: string }) {
  return <Bit c="np-s" role="group" aria-label={lb} {...stylex.props(a.chips)}>{items.map(([v, l]) => <button key={String(v)} type="button" {...stylex.props(a.chip, on === v && a.chipOn)} aria-pressed={on === v} onClick={() => pick(v)}>{l}</button>)}</Bit>; }

// the demo has no server to hand the new person back, so it makes the row itself
function demoLead(lead: Raw, _side: string, note: string, tags: string[], fu: string): Raw { const id = Date.now(), at = new Date().toISOString(); return { id, demo: toLead({ ...lead, id, status: 'Lead', tags, follow_up: fu, last_contact: todayKey(), notes: note ? [{ id: id + 1, at, body: note }] : [] }) }; }
export function AddPerson({ kind: k0, side: s0 = 'seller', fill, allTags = [], onClose, onDone, onOpenLead }: { kind: AddKind; side?: 'seller' | 'buyer' | 'both'; fill?: Raw; allTags?: string[];
  onClose: () => void; onDone: (what: AddKind, r: Raw) => void; onOpenLead: (id: number) => void }) {
  const pop = isNext(), [kind, setKind] = useState<AddKind>(k0), [side, setSide] = useState(s0), [busy, setBusy] = useState(false), [err, setErr] = useState<{ f: string; m: string } | null>(null);
  const [name, setName] = useState(fill?.name || ''), [phone, setPhone] = useState(fill?.phone || ''), [addr, setAddr] = useState(fill?.addr || ''), [note, setNote] = useState('');
  const [pid, setPid] = useState<number | null>(null), [sub, setSub] = useState<string>(fill?.suburb || ''), [hits, setHits] = useState<{ props: Raw[]; leads: Raw[] }>({ props: [], leads: [] }), [hi, setHi] = useState(-1), [dupe, setDupe] = useState<Raw | null>(null);
  const [when, setWhen] = useState<string | null>(null), [whenM, setWhenM] = useState<number | null>(null), [date, setDate] = useState('');
  const [fu, setFu] = useState(3), [tf, setTf] = useState(''), [src, setSrc] = useState<string>(fill?.src || ''), [tags, setTags] = useState<string[]>([]), [tag, setTag] = useState('');
  const [max, setMax] = useState(''), [beds, setBeds] = useState<number | null>(null), [subs, setSubs] = useState<string[]>([]), [subQ, setSubQ] = useState('');
  const [appt, setAppt] = useState<string | null>(null), [wheel, setWheel] = useState<HTMLElement | null>(null), nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => { setTimeout(() => nameRef.current?.focus(), 60); }, []);
  // the address finds the house in the property register as you type; picking it links them and fills the suburb
  const ft = useRef(0);
  const find = (v: string) => { setAddr(v); setPid(null); setSub(''); setHi(-1); clearTimeout(ft.current); const q0 = v.trim(); if (q0.length < 4 || isDemo()) { setHits({ props: [], leads: [] }); return; }
    const s = subOf(q0), q = s ? q0.slice(0, q0.toLowerCase().lastIndexOf(s.toLowerCase())).replace(/[,\s]+$/, '') : q0;
    ft.current = window.setTimeout(async () => { let r: Raw; try { r = await send('search', { q: q.length >= 3 ? q : q0 }); } catch { return; }
      const same = (p: Raw) => !s || String(p.suburb || '').toLowerCase() === s.toLowerCase(); setHits({ props: (r.props || []).filter(same).slice(0, 6), leads: (r.leads || []).slice(0, 2) }); }, 250); };
  const link = (p: Raw) => { setPid(p.id); setSub(p.suburb || ''); setAddr(String(p.street_address || '').trim() + (p.suburb ? ', ' + nice(p.suburb) : '')); setHits({ props: [], leads: [] });
    if (!name.trim() && p.owner_name) setName(people(p.owner_name)[0] || p.owner_name); if (!phone.trim() && p.phone) setPhone(fmtPh(p.phone)); };
  const checkDupe = async () => { const v = phone.replace(/\D/g, ''); if (v.length < 8 || isDemo()) { setDupe(null); return; } try { const r = await send('search', { q: v }); setDupe((r.leads || [])[0] || null); } catch { /* none */ } };
  const tagAdd = () => { const v = tag.trim().replace(/\s+/g, ' ').slice(0, 30); setTag(''); if (v && tags.length < 12 && !tags.some(t => t.toLowerCase() === v.toLowerCase())) setTags([...tags, v]); return v; };
  // the message shows under the box that's missing and the cursor goes there, ready to type (Hayden, 25 Dec, from Linear's list)
  const bodyRef = useRef<HTMLDivElement>(null), bad = (f: string, m: string) => { setErr({ f, m }); toBox(bodyRef.current?.querySelector(`[data-f="${f}"] input`)); };
  const fixed = (f: string) => setErr(e => e?.f === f || e?.f === 'name' ? null : e);
  const label = fill?.lead_id && (kind === 'appraisal' || kind === 'listed') ? (kind === 'listed' ? 'Move to Listings' : 'Move to Appraisals') : { callback: 'Add to call backs', lead: side === 'buyer' ? 'Add buyer lead' : side === 'both' ? 'Add lead' : 'Add seller lead', appraisal: 'Add to Appraisals', listed: 'Add to Listings', sold: 'Add to Sold' }[kind];

  async function save() { setErr(null);
    let a = addr.trim(), s = sub || ''; const typed = subOf(a); if (!s && typed) s = typed;
    if (s) { const i = a.toLowerCase().lastIndexOf(String(s).toLowerCase()); if (i > 0) a = a.slice(0, i).replace(/[,\s]+$/, ''); }
    const pe = phone.trim() && phoneProblem(phone); if (pe) return bad('phone', pe);
    const hasNo = /^\s*(\w+\s*\/\s*)?\d+\w?\s+\S/.test(a), nm = name.trim(), ph = phone.trim(), nt = note.trim();
    if (kind === 'callback') {
      if (!nm && !ph) return bad('name', 'Add their name or phone number.');
      if (!hasNo) return bad('addr', 'Start with the house number, like 12 Smith Street.');
      if (!s) return bad('addr', 'Pick the address from the list, or add the suburb at the end.');
      if (!when) return toast('Pick when to call them back');
      setBusy(true); try { if (!isDemo()) await send('add_person', { name: nm, phone: ph, address: a, suburb: s, callback_at: when, notes: nt }); } catch (e) { setBusy(false); return toast((e as Error).message); }
      onDone('callback', {}); return toast(`${nm || 'They'} will come up as a call back on ${longLab(when)}`); }
    if (kind === 'lead') {
      if (!nm && !ph && !a) return bad('name', 'Add a name, phone or address.');
      const sr = SOURCES.find(x => x[0] === src), lt = tagAdd(), allT = lt && !tags.includes(lt) ? [...tags, lt] : tags;
      const lead: Raw = { name: nm || null, phone: ph ? ph.replace(/[^\d+]/g, '') : null, address: a || null, suburb: s || null, lead_type: side === 'buyer' ? 'Buyer' : side === 'both' ? 'Buyer/Vendor' : 'Potential Vendor', source: sr ? (LEADSRC[sr[0]] || sr[1]) : null, temperature: 'Warm', follow_up: addDaysKey(fu || 3) };
      if (tf) lead.timeframe = tf;
      if (side !== 'seller') { const buy: Raw = {}, mx = readMoney(max); if (mx) buy.max = mx; if (beds) buy.beds = beds; if (subs.length) buy.suburbs = subs; if (Object.keys(buy).length) lead.buy = buy; }
      setBusy(true); try { const r: Raw = isDemo() ? demoLead(lead, side, nt, allT, addDaysKey(fu || 3)) : await send('save_lead', { lead, property_id: (pid && theirs(pid, nm, ph)) || undefined });
        if (nt && !isDemo()) await send('lead_note', { id: r.id, body: nt, follow_up: lead.follow_up });
        if (allT.length && !isDemo()) try { await send('set_tags', { id: r.id, tags: allT }); } catch { /* the lead is saved */ }
        onDone('lead', r); toast(r.existing ? 'Already a lead, updated' : `Added ${nm || a || 'lead'}`, { label: 'Open', run: () => onOpenLead(r.id) }); }
      catch (e) { setBusy(false); toast((e as Error).message); } return; }
    // appraisal, listing or sold (a sold home is added as a listing, then marked sold)
    const m = a.match(/^\s*((?:\w+\s*\/\s*)?\d+[a-z]?(?:-\d+[a-z]?)?)\s+(.+)$/i);
    if (!m) return bad('addr', 'Start with the house number, like 12 Smith Street.');
    if (!s) return bad('addr', 'Pick the address from the list, or add the suburb at the end.');
    const body = { house_number: m[1].replace(/\s+/g, ''), street: m[2], suburb: s, owner_name: nm, phone: ph, stage: kind === 'appraisal' ? 'appraisal' : 'listed', source: src || 'other', lead_id: fill?.lead_id || undefined };
    setBusy(true); try { const r = isDemo() ? { property_id: Date.now() } : await send('add_pipeline', body);
      if (/^previous_/.test(src || '') && r && r.property_id && !isDemo()) await send('set_source', { property_id: r.property_id, source: src });   // add_pipeline only knows the older ones
      const after = kind === 'sold' ? 'sold' : fill?.after; if (after && r && r.property_id && !isDemo()) await send('set_stage', { property_id: r.property_id, stage: after });
      if (kind === 'appraisal' && appt && r && r.property_id && !isDemo()) try { await send('set_appt', { property_id: r.property_id, appt_at: appt }); } catch { /* added; the time can be set later */ }
      onDone(kind, r); toast({ listed: 'Added to Listings', sold: 'Added to Sold' }[kind as 'listed'] || 'Added to Appraisals'); }
    catch (e) { setBusy(false); toast((e as Error).message); } }

  const fuC = <div {...pop ? {} : stylex.props(a.lab)}><Bit as="span" c="np-l np-bl" {...stylex.props(a.labT)}>Follow up</Bit><Chips items={FU.map(([l, d]) => [d, l] as [number, string])} on={fu} pick={setFu} label="Follow up" /></div>;
  const tfC = <Sel {...stylex.props(a.input, a.select)} value={tf} onChange={e => setTf(e.target.value)} aria-label="Timeframe"><option value="">Timeframe</option>{TF.map(x => <option key={x} value={x}>{x}</option>)}</Sel>;
  const srcC = <Sel {...stylex.props(a.input, a.select)} value={src} onChange={e => setSrc(e.target.value)} aria-label="Source"><option value="">Source</option>{SOURCES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Sel>;
  const noteC = <Area {...stylex.props(a.input, a.note)} rows={1} placeholder="Notes" aria-label="Notes" value={note} onChange={e => setNote(e.target.value)} />;
  const tagsC = <div {...stylex.props(a.field)}><In {...stylex.props(a.input)} list="ad_tl" maxLength={30} autoComplete="off" placeholder="Tags, press Enter" aria-label="Tags" value={tag} onChange={e => setTag(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); tagAdd(); } else if (e.key === 'Backspace' && !tag && tags.length) setTags(tags.slice(0, -1)); }} />
    <datalist id="ad_tl">{allTags.map(t => <option key={t} value={t} />)}</datalist>
    {tags.length > 0 && <Bit c="np-chips" {...stylex.props(a.chips, a.wrap)}>{tags.map((t, i) => <button key={t} type="button" {...stylex.props(a.tagX)} aria-label={'Remove tag ' + t} onClick={() => setTags(tags.filter((_, j) => j !== i))}><Tag kind="buyer">{t} ×</Tag></button>)}</Bit>}</div>;
  return <Sheet title="Add a person" onClose={onClose}>
    <Bit c="np-s" role="tablist" aria-label="What are they" {...stylex.props(a.kinds)}>{KINDS.map(([k, l, ic]) => <button key={k} role="tab" type="button" aria-selected={k === kind} {...stylex.props(a.kind, k === kind && a.kindOn)} onClick={() => setKind(k)}>{!pop && <Icon name={ic} px={16} />}<span>{l}</span></button>)}</Bit>
    {kind === 'lead' && <Chips items={[['seller', 'Selling'], ['buyer', 'Buying'], ['both', 'Both']] as ['seller' | 'buyer' | 'both', string][]} on={side} pick={setSide} label="Selling or buying" />}
    <div ref={bodyRef} {...pop ? { className: 'np-in np-form' } : stylex.props(a.body)}>
      <Two only>
      <Field f="name" err={err}><In ref={nameRef} {...stylex.props(a.input)} autoComplete="off" placeholder="Name" aria-label="Name" value={name} onChange={e => { setName(e.target.value); fixed('name'); }} /></Field>
      <Field f="phone" err={err}><In {...stylex.props(a.input)} inputMode="tel" placeholder="Phone" aria-label="Phone" autoComplete="off" value={phone} onChange={e => { setPhone(telTyped(e)); fixed('phone'); }} onBlur={() => { const d = phone.replace(/\D/g, ''); if (/^0\d{9}$/.test(d)) setPhone(fmtPh(d)); checkDupe(); }} />
        {dupe && <B k="row" type="button" {...stylex.props(a.hit, a.warn)} onClick={() => { onClose(); onOpenLead(dupe.id); }}><Icon name="warn" /><span>{dupe.name || dupe.address || 'A lead'} already has this number. Open them</span></B>}</Field>
      </Two>
      <Field f="addr" err={err}><In {...stylex.props(a.input, !!pid && a.linked)} autoComplete="off" placeholder={kind === 'lead' && side === 'buyer' ? 'Address (optional)' : 'Address'} aria-label="Address" role="combobox" aria-expanded={!!(hits.props.length || hits.leads.length)} aria-controls="ad_hits" value={addr}
          data-tip={pid ? 'Linked to the home on file' : ''} onChange={e => { find(e.target.value); fixed('addr'); }}
          onKeyDown={e => { const n = hits.leads.length + hits.props.length; if (!n) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setHi((hi + (e.key === 'ArrowDown' ? 1 : -1) + n) % n); }
            else if (e.key === 'Enter' && hi >= 0) { e.preventDefault(); if (hi < hits.leads.length) { onClose(); onOpenLead(hits.leads[hi].id); } else link(hits.props[hi - hits.leads.length]); } else if (e.key === 'Escape') { e.stopPropagation(); setHits({ props: [], leads: [] }); } }} />
        <div id="ad_hits" role="listbox">{hits.leads.map((l, i) => <button key={'l' + l.id} type="button" {...stylex.props(a.hit, hi === i && a.hitOn)} onClick={() => { onClose(); onOpenLead(l.id); }}><Icon name="lead" /><span>Already a lead: {l.name || l.address}. Open them</span></button>)}
          {hits.props.map((p, i) => <button key={p.id} role="option" type="button" {...stylex.props(a.hit, hi === hits.leads.length + i && a.hitOn)} onClick={() => link(p)}><Icon name="house" /><span><b>{String(p.street_address || '').trim()}, {nice(p.suburb || '')}</b> {p.owner_name || 'Owner not known'}{p.is_lead ? ', already a lead' : ''}</span></button>)}</div></Field>
      {kind === 'callback' && <><div {...pop ? {} : stylex.props(a.lab)}><Bit as="span" c="np-l np-bl" {...stylex.props(a.labT)}>Call them back in</Bit><Chips items={LATER.map(([l, m]) => [m, l] as [number, string])} on={whenM} pick={m => { setWhenM(m); setWhen(monthsAhead(m)); setDate(''); }} label="Call them back in" /></div>
        <DateField sx={a.input} onSx={a.linked} future label="Or pick a date" value={date} onChange={v => { setDate(v); setWhen(v ? sydToISO(v + 'T10:00') : null); setWhenM(null); }} />{noteC}</>}
      {kind === 'lead' && side === 'seller' && <>{fuC}<Two {...stylex.props(a.two)}>{tfC}{srcC}</Two>{tagsC}{noteC}</>}
      {kind === 'lead' && side !== 'seller' && <><Two {...stylex.props(a.two)}><In {...stylex.props(a.input)} inputMode="decimal" placeholder="Budget up to" aria-label="Budget up to, like 900k" value={max} onChange={e => setMax(e.target.value)} />
          <div {...stylex.props(a.field)}><In {...stylex.props(a.input)} placeholder="Suburbs they want" aria-label="Suburbs they want" autoComplete="off" value={subQ} onChange={e => setSubQ(e.target.value)} />
            {subQ.trim() && <div>{SUBURBS.filter(x => x.toLowerCase().includes(subQ.trim().toLowerCase()) && !subs.includes(x)).slice(0, 5).map(x => <button key={x} type="button" {...stylex.props(a.hit)} onClick={() => { setSubs([...subs, x]); setSubQ(''); }}>{x}</button>)}</div>}
            {subs.length > 0 && <Bit c="np-chips" {...stylex.props(a.chips, a.wrap)}>{subs.map(x => <button key={x} type="button" {...stylex.props(a.tagX)} onClick={() => setSubs(subs.filter(y => y !== x))}><Tag kind="buyer">{x} ×</Tag></button>)}</Bit>}</div></Two>
        <div {...pop ? {} : stylex.props(a.lab)}><Bit as="span" c="np-l np-bl" {...stylex.props(a.labT)}>Bedrooms</Bit><Chips items={[[1, '1+'], [2, '2+'], [3, '3+'], [4, '4+']] as [number, string][]} on={beds} pick={v => setBeds(beds === v ? null : v)} label="Bedrooms" /></div>
        {fuC}<Two {...stylex.props(a.two)}>{tfC}{srcC}</Two>{tagsC}{noteC}</>}
      {kind === 'appraisal' && <>{pop ? <button type="button" className={'np-c np-pick' + (appt ? '' : ' np-none')} aria-haspopup="dialog" onClick={e => setWheel(e.currentTarget)}><small>When</small>{appt && <span>{apptTxt(appt)}</span>}<Icon name="down" px={16} /></button> : <button type="button" {...stylex.props(a.input, a.whenBtn)} onClick={e => setWheel(e.currentTarget)}><Icon name="cal" /><span>{appt ? apptTxt(appt) : 'When'}</span></button>}{srcC}</>}
      {(kind === 'listed' || kind === 'sold') && srcC}
      <Foot only cancel={onClose}><B k="go" type="button" {...stylex.props(a.go)} disabled={busy} onClick={save}>{busy ? 'Adding…' : label}</B></Foot>
    </div>
    {wheel && <TimeWheel at={wheel} title="Appraisal" iso={appt || undefined} label="Set" onClose={() => setWheel(null)} onGo={v => { setAppt(v); setWheel(null); }} onSkip={() => { setAppt(null); setWheel(null); }} />}
  </Sheet>;
}

const a = stylex.create({
  kinds: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '2px' },
  kind: { height: '56px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: space.s1, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text2, fontSize: size.xs, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  kindOn: { backgroundColor: { default: color.accent, ':hover': color.accent, '@media (max-width: 700px)': color.accentSoft }, color: { default: color.onColour, '@media (max-width: 700px)': color.selectedText } },
  body: { display: 'flex', flexDirection: 'column', gap: '2px' },
  field: { display: 'flex', flexDirection: 'column', gap: '2px' },
  input: { height: '44px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark', width: '100%' },
  linked: { boxShadow: `inset 3px 0 0 ${color.win}` },
  select: { cursor: 'pointer' },
  note: { height: 'auto', minHeight: '44px', paddingBlock: space.s3, resize: 'none', fieldSizing: 'content', maxHeight: '160px', lineHeight: 1.45 },
  two: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px' },
  lab: { display: 'flex', flexDirection: 'column', gap: '2px' },
  labT: { fontSize: size.xs, color: color.text3, paddingInline: space.s4, paddingTop: space.s3 },
  chips: { display: 'flex', gap: '2px' }, wrap: { flexWrap: 'wrap' },
  chip: { flex: '1 1 0', height: '40px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap', paddingInline: space.s2 },
  chipOn: { backgroundColor: { default: color.accent, ':hover': color.accent, '@media (max-width: 700px)': color.accentSoft }, color: { default: color.onColour, '@media (max-width: 700px)': color.selectedText } },
  tagX: { padding: 0, borderWidth: 0, backgroundColor: 'transparent', cursor: 'pointer' },
  hit: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '40px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontSize: size.sm, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', width: '100%' },
  hitOn: { backgroundColor: color.selected }, warn: { color: color.warnText },
  err: { fontSize: size.sm, color: color.onColour, backgroundColor: color.bad, paddingInline: space.s4, paddingBlock: space.s2 },
  whenBtn: { display: 'flex', alignItems: 'center', gap: space.s3, cursor: 'pointer', textAlign: 'left', color: color.text2 },
  go: { height: '48px', marginTop: space.s2, borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover, ':disabled': color.raised2 }, color: color.onColour, fontSize: size.md, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
});

// every Add button opens the one form with the matching choice picked (js/18: addPerson2, quickAdd2, openAddPipe, leadMove6)
type AddReq = { kind: AddKind; side?: 'seller' | 'buyer' | 'both'; fill?: Raw };
let req: AddReq | null = null; const hosts = new Set<() => void>();
export function openAdd(r: AddReq) { req = r; hosts.forEach(f => f()); }
export function AddHost({ allTags, onDone, onOpenLead }: { allTags: string[]; onDone: (what: AddKind, r: Raw) => void; onOpenLead: (id: number) => void }) {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(t => t + 1); hosts.add(f); return () => { hosts.delete(f); }; }, []);
  if (!req) return null; const r = req, close = () => { req = null; tick(t => t + 1); };
  return <AddPerson key={JSON.stringify(r)} kind={r.kind} side={r.side} fill={r.fill} allTags={allTags} onClose={close} onDone={(w, x) => { close(); onDone(w, x); }} onOpenLead={id => { close(); onOpenLead(id); }} />;
}

// a lead moves into Appraisals or Listings (js/09 leadMove6, js/18 the form when the address can't be read, js/90 one stage)
export function addrParts(l: Raw): Raw { let a = String(l.address || '').trim(), sub = String(l.suburb || '').trim();
  if (a.includes(',')) { const ps = a.split(','); a = ps[0].trim(); if (!sub) sub = ps.slice(1).join(',').trim(); }
  const u = a.match(/^(?:unit\s*|u\s*)?(\d+[a-z]?)\s*\/\s*(\d+[a-z]?(?:-\d+[a-z]?)?)\s+(.+)$/i); if (u) return { unit: u[1], house_number: u[2], street: u[3], suburb: sub };
  const n = a.match(/^(\d+[a-z]?(?:-\d+[a-z]?)?)\s+(.+)$/i); return n ? { house_number: n[1], street: n[2], suburb: sub } : { house_number: '', street: a, suburb: sub }; }
export const LSRC: Record<string, string> = { 'Card Drop': 'card_drop', 'Cold Call': 'calls', 'Just Listed': 'just_listed', 'Just Sold': 'just_sold', 'Open Home': 'open_home', Database: 'crm', Referral: 'referral', 'Door Knock': 'door_knock', 'Letterbox Drop': 'card_drop', 'Social Media': 'social', Website: 'website', 'Previous Buyer': 'previous_buyer', 'Previous Seller': 'previous_seller' };
export async function leadToDeal(id: number, l: Raw, stage: string, after: () => void): Promise<boolean> {
  const a = addrParts(l), first = stage === 'appraisal' ? 'appraisal' : 'listed', then = first === stage ? null : stage;
  const where = ({ appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold', listed_other: 'Listed elsewhere' } as Record<string, string>)[stage] || 'Listings';
  if (a.house_number && a.street && a.suburb) { if (isDemo()) { toast('Moved to ' + where); return true; }
    try { const r = await send('add_pipeline', { ...a, owner_name: l.name || '', phone: l.phone || '', stage: first, source: LSRC[l.source] || 'other', lead_id: id });
      if (then && r && r.property_id) await send('set_stage', { property_id: r.property_id, stage: then }); toast('Moved to ' + where); after(); return true; }
    catch (e) { toast((e as Error).message); return false; } }
  openAdd({ kind: first as AddKind, fill: { name: l.name, phone: l.phone, addr: [[a.house_number, a.street].filter(Boolean).join(' '), a.suburb && nice(a.suburb)].filter(Boolean).join(', '), suburb: a.suburb, lead_id: id, after: then, src: LSRC[l.source] || '' } });
  return false; }
