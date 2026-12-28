// Text them and Refer (js/05-messages-sidebar.js sendInfo and referSheet, js/18 WhatsApp): one place for every text.
// Pick something to send or write your own, then Text, WhatsApp, Email or Copy; each send is noted on their record
// (log_send). Refer them to a broker, conveyancer or agent you work with (referrals, save_partner, save_referral).
import { cachedRead, readNow } from '../reads';
import { sendSms } from './qr';
import * as stylex from '@stylexjs/stylex';
import { In, Area, Sel, B, Foot, Two, Bit } from '../next/pop';
import { useEffect, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Sheet, SheetRow } from './parts';
import { isDemo, send, toast, type Raw } from '../live';
import { matchesFor, smsLink } from '../matches';
import { callingAllowed, firstName, fmtPh, telOf } from '../calls/logic';
import { phoneProblem } from './addperson';
import { toBox } from './missed';
import { telTyped } from '../phone';

export type Who = { name: string; phone?: string; email?: string; lead_id?: number | null; property_id?: number | null; lead?: Raw; call?: boolean };
const ME = 'Marlowe from Dignam';
const money2 = (n: number) => n >= 1e6 ? '$' + (Math.round(n / 1e4) / 100) + 'm' : '$' + Math.round(n / 1e3) + 'k';
const canText = () => /Android|iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);   // a computer without a Messages app shows an error instead
const intl = (p: string) => { let d = String(p || '').replace(/[^\d+]/g, ''); if (d.startsWith('+')) return d.slice(1); if (d.startsWith('0')) return '61' + d.slice(1); return d; };
const open = (u: string) => { if (/^sms:/i.test(u)) return sendSms(u); if (/^https?:/.test(u)) { const w = window.open(u, '_blank', 'noopener'); if (!w) location.href = u; } else location.href = u; };
let templates: Raw[] | null = null;

let req: { kind: 'text' | 'refer'; who: Who } | null = null; const hosts = new Set<() => void>();
export function openText(who: Who) { req = { kind: 'text', who }; hosts.forEach(f => f()); }
export function openRefer(who: Who) { req = { kind: 'refer', who }; hosts.forEach(f => f()); }
export function TextHost({ listings, onLater }: { listings: Raw[]; onLater?: (pid: number) => void }) {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(t => t + 1); hosts.add(f); return () => { hosts.delete(f); }; }, []);
  if (!req) return null; const r = req, close = () => { req = null; tick(t => t + 1); };
  return r.kind === 'text' ? <TextSheet key={JSON.stringify(r.who)} who={r.who} listings={listings} onClose={close} onRefer={() => openRefer(r.who)} onLater={onLater} /> : <ReferSheet key={JSON.stringify(r.who)} who={r.who} onClose={close} />;
}

function TextSheet({ who, listings, onClose, onRefer, onLater }: { who: Who; listings: Raw[]; onClose: () => void; onRefer: () => void; onLater?: (pid: number) => void }) {
  const fn = firstName(who.name || ''), hi = `Hi ${fn !== 'them' ? fn : 'there'}, it's ${ME}.`;
  if (!templates) templates = readNow<Raw>('templates')?.rows || null;
  const [tpl, setTpl] = useState<Raw[]>(templates || []), [on, setOn] = useState(-1), [body, setBody] = useState(''), [pickListing, setPickListing] = useState(false);
  useEffect(() => { if (!isDemo()) cachedRead<Raw>('templates', () => send('templates', {})).then(t => { templates = t.rows || []; setTpl(templates!); }).catch(() => {}); }, []);   // the saved copy now, the latest behind it
  const opts: [string, string, string | null][] = [];
  if (who.lead) { const ms = matchesFor(who.lead, listings).slice(0, 3); if (ms.length) opts.push(['homes', 'Homes that suit them', `${hi} A few homes that look like a good fit:\n${ms.map(x => `${x.t.address}, ${x.t.suburb}${x.t.price_text ? ' (' + x.t.price_text + ')' : ''}${x.t.url ? ' ' + x.t.url : ''}`).join('\n')}\nHappy to arrange a look at any of them.`]); }
  if (who.property_id) opts.push(['street', 'Recent sales on their street', null]);
  opts.push(['listing', 'One of our listings', null]);
  opts.push(['checkin', 'Just checking in', `${hi} Just checking in to see how things are going. If you'd like an update on what homes near you are selling for, I'm happy to send one through.`]);
  opts.push(['appraisal', 'Offer a free appraisal', `${hi} If you're curious what your home would sell for in today's market, I can arrange a free, no obligation appraisal at a time that suits you.`]);
  tpl.slice(0, 4).forEach(t => opts.push(['tpl' + t.id, t.name, String(t.body || '').replace(/\{first_name\}/g, fn !== 'them' ? fn : 'there')]));
  async function pick(i: number) { const o = opts[i]; setOn(i); setPickListing(false);
    if (o[0] === 'street') { setBody('Looking up recent sales…'); try { const r = isDemo() ? [{ d: '2026-08-12', price: 1250000, addr: '14 Example St' }] : ((await send('street_update', { property_id: who.property_id })).rows || []);
        setBody(r.length ? `${hi} Thought you might like to know what's sold near you lately:\n${r.slice(0, 4).map((s: Raw) => `${s.addr}, ${money2(s.price)} (${new Date(s.d + 'T00:00').toLocaleDateString('en-AU', { month: 'short', year: 'numeric' })})`).join('\n')}\nIf you ever want to know what yours is worth, just let me know.`
          : `${hi} There haven't been many sales on your street lately, which can mean buyers are waiting for the right home to come up. Happy to chat about what yours might be worth.`); } catch (e) { setBody(''); toast((e as Error).message); } }
    else if (o[0] === 'listing') { setPickListing(true); setBody(''); }
    else setBody(o[2] || ''); }
  const listing = (t: Raw) => { setBody(`Hi ${fn !== 'them' ? fn : 'there'}, it's ${ME}. Thought this one might interest you: ${t.address}, ${t.suburb}${t.beds ? `, ${t.beds} bed` : ''}${t.price_text ? ` (${t.price_text})` : ''}.${t.url ? ' ' + t.url : ''} Happy to arrange a look.`); setPickListing(false); };
  async function go(ch: 'text' | 'whatsapp' | 'email' | 'copy') { const b = body.trim(); if (!b) return toast('Write a message first');
    if (ch === 'text') { if (!callingAllowed()) return toast('Outside calling hours, so texts wait too. Copy it and send later.'); open(smsLink(who.phone || '', b)); }
    else if (ch === 'whatsapp') { if (!callingAllowed()) return toast('Outside calling hours, so messages wait too. Copy it and send later.'); open(`https://wa.me/${intl(who.phone || '')}?text=${encodeURIComponent(b)}`); }
    else if (ch === 'email') open(`mailto:${encodeURIComponent(who.email || '')}?subject=${encodeURIComponent('From ' + ME)}&body=${encodeURIComponent(b)}`);
    else { try { await navigator.clipboard.writeText(b); } catch { /* old browsers */ } toast('Copied'); }
    if (!isDemo()) send('log_send', { channel: ch, kind: 'info', body: b, person_name: who.name, phone: who.phone, email: who.email, lead_id: who.lead_id, property_id: who.property_id }).catch(() => {});
    // a text sent from here also goes into the conversation, so replies line up with it (js/19 phone_sent)
    if ((ch === 'text' || ch === 'whatsapp') && who.phone && !isDemo()) send('phone_sent', { phone: who.phone, text: b, channel: ch, name: who.name }, { fn: 'inbox' }).catch(() => {});
    if (ch !== 'copy') { onClose(); toast(ch === 'whatsapp' ? 'Opened WhatsApp. It’s noted on their record.' : 'Opened your messages. It’s noted on their record.'); } }
  const txt = !!who.phone && canText();
  return <Sheet title={`Text ${who.name || 'them'}`} onClose={onClose}>
    <Two {...stylex.props(t.opts)}>{opts.map((o, i) => <B k="row" key={o[0]} type="button" aria-pressed={on === i} {...stylex.props(t.opt, on === i && t.optOn)} onClick={() => pick(i)}>{o[1]}</B>)}</Two>
    {pickListing && (listings.length ? listings.slice(0, 12).map(x => <SheetRow key={x.id} icon="house" tone="accent" title={x.address} sub={[x.suburb, x.price_text].filter(Boolean).join(' · ')} onClick={() => listing(x)} />) : <span {...stylex.props(t.dim)}>No listings loaded</span>)}
    <Area {...stylex.props(t.body)} rows={4} placeholder="Message" aria-label="Message" value={body} onChange={e => setBody(e.target.value)} />
    <Foot {...stylex.props(t.row)}>
      <B k="no" {...stylex.props(t.btn)} onClick={() => go('copy')}>Copy</B>
      {who.email && <B k="no" {...stylex.props(t.btn)} onClick={() => go('email')}>Email</B>}
      {who.phone && <B k="no" {...stylex.props(t.btn)} onClick={() => go('whatsapp')}>WhatsApp</B>}
      {txt && <B k="go" {...stylex.props(t.btn, t.main)} onClick={() => go('text')}>Text</B>}</Foot>
    {who.call && who.property_id && onLater && <SheetRow icon="clock" tone="accent" title="Send a template later" chev onClick={() => { onClose(); onLater(who.property_id!); }} />}
    <SheetRow icon="users" tone="lead" title="Refer them" chev onClick={onRefer} />
  </Sheet>;
}

const RKINDS: [string, string][] = [['finance', 'Finance'], ['conveyancing', 'Conveyancing'], ['agent', 'Agent elsewhere'], ['buyers_agent', "Buyer's agent"], ['property_management', 'Property management'], ['trades', 'Trades'], ['other', 'Other']];
function ReferSheet({ who, onClose }: { who: Who; onClose: () => void }) {
  const [d, setD] = useState<Raw | null>(null), [pick, setPick] = useState<number | null>(null), [note, setNote] = useState(''), [ok, setOk] = useState(false), [adding, setAdding] = useState(false), [done, setDone] = useState<{ p: Raw; msg: string } | null>(null);
  const load = () => (isDemo() ? Promise.resolve({ partners: [{ id: 1, name: 'Sarah Lee', business: 'Coast Mortgage Co', kind: 'finance', phone: '0400222333' }], referrals: [] }) : send('referrals', {})).then(setD).catch(e => { toast((e as Error).message); onClose(); });
  useEffect(() => { load(); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const fn = firstName(who.name || '');
  async function save() { if (!pick) return toast('Pick who you’re referring them to'); if (!ok) return toast('Tick that they agreed to be passed on first');
    const p = (d?.partners || []).find((x: Raw) => x.id === pick) || {};
    try { if (!isDemo()) await send('save_referral', { referral: { partner_id: p.id, partner_label: [p.name, p.business].filter(Boolean).join(', '), person_name: who.name, person_phone: who.phone, lead_id: who.lead_id, property_id: who.property_id, kind: p.kind, note: note.trim(), consent: true } }); }
    catch (e) { return toast((e as Error).message); }
    setDone({ p, msg: `Hi ${firstName(p.name) !== 'them' ? firstName(p.name) : 'there'}, it's ${ME}. I'd like to refer ${who.name || 'a client'}${who.phone ? ' (' + fmtPh(who.phone) + ')' : ''} to you.${note.trim() ? ' ' + note.trim() : ''} They're happy for you to get in touch.` }); }
  if (adding) return <PartnerSheet onBack={() => setAdding(false)} onClose={onClose} onSaved={() => { setAdding(false); load(); }} />;
  if (done) return <Sheet title="Referral saved" onClose={onClose}>
    {done.p.phone && <SheetRow icon="msg" tone="accent" title={`Text ${done.p.name} the details`} chev onClick={() => { open(smsLink(done.p.phone, done.msg)); onClose(); }} />}
    {done.p.email && <SheetRow icon="mail" title={`Email ${done.p.name}`} chev onClick={() => { open(`mailto:${done.p.email}?subject=${encodeURIComponent('Referral from ' + ME)}&body=${encodeURIComponent(done.msg)}`); onClose(); }} />}
    {!done.p.phone && !done.p.email && <span {...stylex.props(t.dim)}>Saved</span>}</Sheet>;
  return <Sheet title={`Refer ${who.name || 'them'}`} onClose={onClose}>
    {d === null ? <span {...stylex.props(t.dim)}>…</span> : <>
      {(d.partners || []).map((p: Raw) => <B k="row" key={p.id} type="button" aria-pressed={pick === p.id} {...stylex.props(t.partner, pick === p.id && t.optOn)} onClick={() => setPick(p.id)}>
        <b>{p.name}</b><span className="np-sub" {...stylex.props(t.dim)}>{[p.business, (RKINDS.find(k => k[0] === p.kind) || [])[1]].filter(Boolean).join(' · ')}</span></B>)}
      <SheetRow icon="plus" title="Add someone new" chev onClick={() => setAdding(true)} /></>}
    <Area {...stylex.props(t.body)} rows={2} placeholder="Note for them" aria-label="Note for them" value={note} onChange={e => setNote(e.target.value)} />
    <Bit as="label" c="np-k" {...stylex.props(t.check)}><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} />{fn !== 'them' ? fn : 'They'} agreed to be passed on</Bit>
    <Foot only cancel={onClose}><B k="go" {...stylex.props(t.btn, t.main)} onClick={save}>Save referral</B></Foot>
  </Sheet>;
}
function PartnerSheet({ onBack, onClose, onSaved }: { onBack: () => void; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ name: '', business: '', phone: '', email: '', kind: 'finance' }), set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  async function save() { const e = phoneProblem(f.phone); if (e) { toBox('phone'); return toast(e); }
    try { if (!isDemo()) await send('save_partner', { partner: { id: null, ...f } }); } catch (err) { return toast((err as Error).message); } toast('Saved'); onSaved(); }
  return <Sheet title="Someone you refer to" onClose={onClose} onBack={onBack}>
    {(['name', 'business', 'phone', 'email'] as const).map(k => <In key={k} {...stylex.props(t.input)} placeholder={k === 'name' ? 'Name' : k === 'business' ? 'Business' : k === 'phone' ? 'Phone' : 'Email'} aria-label={k[0].toUpperCase() + k.slice(1)} value={f[k]} onChange={k === 'phone' ? e => setF({ ...f, phone: telTyped(e) }) : set(k)} onBlur={k === 'phone' ? () => setF(x => ({ ...x, phone: fmtPh(x.phone) || x.phone })) : undefined} inputMode={k === 'phone' ? 'tel' : k === 'email' ? 'email' : undefined} />)}
    <Sel {...stylex.props(t.input)} aria-label="What they do" value={f.kind} onChange={set('kind')}>{RKINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Sel>
    <Foot only cancel={onBack}><B k="go" {...stylex.props(t.btn, t.main)} onClick={save}>Save</B></Foot></Sheet>;
}
void telOf;

const t = stylex.create({
  opts: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px' },
  opt: { minHeight: '44px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontWeight: 600, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' },
  optOn: { backgroundColor: { default: color.selected, ':hover': color.selected }, color: color.selectedText, boxShadow: `inset 3px 0 0 ${color.accent}` },
  body: { minHeight: '96px', padding: space.s4, borderWidth: 0, outline: 'none', resize: 'none', fieldSizing: 'content', maxHeight: '260px', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, lineHeight: 1.45, fontFamily: 'inherit' },
  row: { display: 'flex', gap: '2px' },
  btn: { flex: '1 1 0', height: '44px', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  main: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  dim: { color: color.text3, fontSize: size.sm, paddingInline: space.s4, minHeight: '36px', display: 'flex', alignItems: 'center' },
  partner: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', gap: space.s1, minHeight: '56px', paddingInline: space.s5, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: size.md },
  check: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '44px', paddingInline: space.s4, backgroundColor: color.surface, fontSize: size.sm, cursor: 'pointer' },
  input: { height: '44px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark' },
});
