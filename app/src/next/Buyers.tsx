// Open home buyers on the new screens (29 Dec, Hayden: "this design is not consistent throughout all the lists and call screen"):
// the same rows as every other call list and the same page as every other call. calls/openhomes.tsx still does all the work.
import { useEffect, useState, type ReactNode, type RefObject } from 'react';
import { Icon, Menu, useNarrow, type MenuItem } from '../ui/parts';
import { useLayer } from '../ui/stack';
import { isDemo, send, toast, type Raw } from '../live';
import demoData from '../stock/demo.json';
import { smsLink } from '../matches';
import { fmtPh } from '../calls/logic';
import { nav, setNav } from '../calls/store';
import { EOUT, eName, known, ohWhen, readCrmNote, elAddr } from '../calls/openhomes';
import { Ask, FactRows, Groups, House, NoteBar, Results, Timeline, shortAddr, tint, type Ev, type FactD, type Res, type RowD, type Tone } from './parts';
import { Head, Page, Side } from './Person';

const TONES: Record<string, Tone> = { win: 'win', later: 'later', nothing: 'nothing', bad: 'bad', away: 'lead', none: 'plain' };
const called = (x: Raw) => x.dnc || (!!x.outcome && x.outcome !== 'no_answer');
const resOf = (x: Raw) => x.dnc ? { label: 'Do not call', dot: tint('bad') } : EOUT[x.outcome] ? { label: EOUT[x.outcome][0], dot: tint(TONES[EOUT[x.outcome][1]] || 'plain') } : null;
const tidy = (t: string) => t.replace(/\s*·\s*/g, ', ');   // the CRM's dots read as commas here
const day = (iso: string) => new Date(iso + 'T12:00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'short', ...(iso.slice(0, 4) === String(new Date().getFullYear()) ? {} : { year: 'numeric' }) });
const wantLine = (w: { what: string; where: string; price: string; bed: string; bath: string; car: string }) => [w.where, w.price, w.bed && `${w.bed} bed`, w.bath && `${w.bath} bath`, w.car && `${w.car} car`].filter(Boolean).join(', ');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// "3 Dec 26" from the CRM note back to a date
const dated = (k: string) => { const m = /^(\d{1,2}) (\w{3}) (\d{2})$/.exec(k), i = m ? MON.indexOf(m[2]) : -1; return m && i >= 0 ? `20${m[3]}-${String(i + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; };

let ring: number | null = null;   // the phone on a row: open them, then ring
export function BuyerRows({ rows, left, start }: { rows: Raw[]; left: number; start: () => void }) {
  const narrow = useNarrow();
  const mk = (x: Raw): RowD => { const nm = eName(x), n = readCrmNote(x.crm_note || ''), first = n.lines[0], w = n.wants[0], res = resOf(x);
    const said = x.note || (first ? [first.k && !dated(first.k) ? first.k + ' ' : '', first.t].join('') : w ? `Wants a ${w.what.toLowerCase()}, ${wantLine(w)}` : '');
    return { k: String(x.id), name: nm.name, addr: [x.phone ? fmtPh(x.phone) : 'No phone number yet', nm.extra].filter(Boolean).join(', '), chips: [...(res ? [res] : []), ...(x.lead_id ? [{ label: 'Lead', dot: tint('lead') }] : [])],
      said: (said && tidy(said)) || undefined, sub: [!x.note && first && dated(first.k) ? day(dated(first.k)!) + (first.by ? ', ' + first.by : '') : '', x.enquired_on ? 'Enquired ' + day(x.enquired_on) : '', x.attempts > 1 ? x.attempts + ' tries' : ''].filter(Boolean).join(' · ') || undefined,
      done: called(x), open: () => setNav({ ohd: x.id }), call: x.phone && !x.dnc ? { label: `Call ${nm.name}`, go: () => { ring = x.id; setNav({ ohd: x.id }); } } : undefined }; };
  return <div className="n n-list" data-nophoto="" data-foot={narrow && left > 0 ? '' : undefined} aria-label="Open home call list">{!rows.length ? <p className="n-none">Nobody on this list</p>
    : <div><Groups k="buyers:" groups={[{ name: 'To call', plain: true, rows: rows.filter(x => !called(x)).map(mk) }, { name: 'Called', rows: rows.filter(called).map(mk) }]} /></div>}
    {narrow && left > 0 && <button className="n-start" onClick={start}><Icon name="phone" px={18} />Call {left} {left === 1 ? 'person' : 'people'}</button>}</div>; }

type P = { x: Raw; l: Raw; rows: Raw[]; txt: string; results: [string, string, string, string][]; noteRef: RefObject<HTMLTextAreaElement | null>; act: (o: string) => void; skip: () => void; set: (o: string | null) => void; lead: () => void; dots: HTMLElement | null; setDots: (el: HTMLElement | null) => void; children?: ReactNode };
export function BuyerCall({ x, l, rows, txt, results, noteRef, act, skip, set, lead, dots, setDots, children }: P) {
  const narrow = useNarrow(), nm = eName(x), [note, setNote] = useState<string>(x.note || ''), can = x.phone && !x.dnc, n = readCrmNote(x.crm_note || ''), res = resOf(x);
  useEffect(() => { setNote(x.note || ''); if (ring !== x.id) return; ring = null; const t = setTimeout(() => document.querySelector<HTMLAnchorElement>('a[data-dial]')?.click(), 60); return () => clearTimeout(t); }, [x.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  useLayer(narrow, () => setNav({ ohd: null }));   // the phone's own back goes to the list
  const keep = () => { if (!isDemo()) send('econtact', { id: x.id, outcome: x.outcome || null, note }).catch(() => {}); };
  const all: Raw[] = isDemo() ? demoData.listings : known.listings, home = all.find(t => t.id === l.listing_id) || all.find(t => t.address && shortAddr(t.address) === shortAddr(l.address || '')), addr = elAddr(l) || 'Open home';
  const rooms = ([['bed', home?.beds, 'bed'], ['bath', home?.baths, 'bath'], ['car', home?.cars, 'car']] as [string, number, string][]).filter(r => r[1] > 0);
  const evs: Ev[] = [...n.lines.flatMap((o, i): Ev[] => { const iso = dated(o.k); if (!iso) return []; const na = /^no answer\b[.,:]?\s*/i.exec(o.t); return [{ key: 'n' + i, iso: iso + 'T12:00:00', tone: na ? 'nothing' : 'plain', label: na ? 'No answer' : 'Note', when: [day(iso), o.by].filter(Boolean).join(', '), text: (na ? o.t.slice(na[0].length) : o.t) || undefined }]; }),
    ...n.lines.flatMap((o, i): Ev[] => o.k ? [] : [{ key: 't' + i, iso: x.enquired_on ? x.enquired_on + 'T12:00:01' : null, tone: 'plain', label: 'Note', when: '', text: o.t }]),
    ...(x.enquired_on ? [{ key: 'enq', iso: x.enquired_on + 'T12:00:00', tone: 'lead' as const, label: 'Enquired', when: day(x.enquired_on), text: `On ${addr}` }] : [])];
  const facts: FactD[] = [...(l.open_at ? [{ k: 'open', label: 'Open home', value: ohWhen(l.open_at) }] : []), ...n.lines.flatMap((o, i) => o.k && !dated(o.k) ? [{ k: 'f' + i, label: o.k, value: tidy(o.t) }] : [])];
  const items: MenuItem[] = [{ v: 'lead', label: x.lead_id ? 'Open buyer lead' : 'Make a buyer lead', icon: 'users' }, { v: 'copy', label: 'Copy the invite', icon: 'copy' }, { v: 'bought', label: 'Bought elsewhere', icon: 'house', line: true }, { v: 'wrong_number', label: 'Wrong number', icon: 'warn' }, ...(x.outcome ? [{ v: 'clear', label: 'Clear the result', icon: 'back' }] : []), { v: 'do_not_call', label: 'Do not call', icon: 'ban', line: true }];
  const pick = (v: string) => { setDots(null); if (v === 'lead') lead(); else if (v === 'copy') navigator.clipboard?.writeText(txt).then(() => toast('Invite copied'), () => toast("Couldn't copy")); else set(v === 'clear' ? null : v); };
  const RT: Record<string, Res['tone']> = { win: 'win', later: 'later', nothing: 'nothing', away: 'lead', bad: 'bad' };
  return <><Page k={x.id} side={rows.length > 1 ? <Side rows={rows.map(r => ({ k: r.id, name: eName(r).name, end: resOf(r)?.label || '', on: r.id === x.id, done: called(r), go: () => setNav({ ohd: r.id }) }))} /> : undefined}
      head={<Head name={nm.name} addr={addr} full={addr} also={[nm.extra, x.attempts ? x.attempts + (x.attempts === 1 ? ' call so far' : ' calls so far') : ''].filter(Boolean).join(', ')}>
        {can ? <a data-dial="" className="n-tel" href={'tel:' + String(x.phone).replace(/[^\d+]/g, '')}><Icon name="phone" px={18} />{fmtPh(x.phone)}</a> : <span className="n-tel" data-no="">{x.dnc ? 'Do not call' : 'No phone number yet'}</span>}
        <button className="n-q" data-dots="" aria-label="More" data-tip="More (M)" aria-haspopup="menu" onClick={e => setDots(e.currentTarget)}><Icon name="more" px={16} /></button>
        {can && <a className="n-q" data-tip="Text them the invite" href={smsLink(x.phone, txt)}>Text</a>}<button className="n-q" data-tip="Skip (S)" onClick={skip}>Skip</button></Head>}
      asks={res ? <Ask label={x.dnc ? undefined : 'Clear'} go={() => set(null)}>Result: {res.label}</Ask> : undefined}
      body={<Timeline evs={evs} />} note={<div onBlur={e => { if ((e.target as HTMLElement).tagName === 'TEXTAREA') keep(); }}><NoteBar boxRef={noteRef} value={note} onChange={v => { setNote(v); x.note = v; }} /></div>}
      results={<Results items={results.map(([k, label, tone, icon]) => ({ label, icon, tone: RT[tone], on: () => act(k) }))} />}
      info={<House ours photo={(home?.photo || home?.src?.photos?.[0]) || undefined} rooms={rooms}><FactRows items={facts} />
        {n.wants.length > 0 && <section><h2>Buying</h2><FactRows items={n.wants.map((w, i) => ({ k: 'w' + i, label: w.what, value: wantLine(w) || 'Anywhere' }))} /></section>}
        {can && <section className="n-abt"><h2>What the text says</h2><p>{txt}</p></section>}</House>} />
    {dots && <Menu at={dots} items={items} onClose={() => setDots(null)} onPick={pick} />}{children}</>; }
