// Integrations (js/76), inside Settings and in the same look: each thing is a row with its tile, and a switch beside the
// row for things that are on or off. Tapping the row opens its sheet. Calendar, Work email, Website enquiries, Phone
// contacts, Texts from your phone, iMessage on your Mac, Slack, Notion, Evernote, Zapier, Xero and MYOB.
import * as stylex from '@stylexjs/stylex';
import { In, Area, Foot, Switch, Tile, Bit, useInPop, B as PB, Two } from '../next/pop';
import { useEffect, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Back, Sheet } from '../ui/parts';
import { isDemo, toast, type Raw } from '../live';
import { INT, intDo, intLoad, onInt } from '../integrations';
import { box } from '../messages/store';
import { pipeNow, loadPipe } from '../pipe';
import { k as sk, Sec } from './Settings';
import { isNext } from '../next/look';

type Hue = 'later' | 'bad' | 'win' | 'accent' | 'lead' | 'done' | 'grey' | 'warn';
const ago = (t?: string | null) => { if (!t) return 'Never'; const m = Math.round((Date.now() - Date.parse(t)) / 60e3); return m < 2 ? 'Just now' : m < 60 ? m + ' min ago' : m < 60 * 36 ? Math.round(m / 60) + (Math.round(m / 60) === 1 ? ' hour ago' : ' hours ago') : Math.round(m / 1440) + ' days ago'; };
const copy = async (v: string, set?: (s: string) => void) => { try { await navigator.clipboard.writeText(v); set?.('Copied'); setTimeout(() => set?.(''), 1400); } catch { toast("Couldn't copy. Press and hold the link to copy it"); } };
const run = async (f: () => Promise<unknown>, set: (b: boolean) => void) => { set(true); try { await f(); } catch (e) { toast((e as Error).message); } finally { set(false); } };

function IntRow({ hue, icon, label, value, on, onFlip, onClick }: { hue: Hue; icon: string; label: string; value?: string; on?: boolean; onFlip?: () => void; onClick: () => void }) {
  if (isNext()) return <div className="se-r se-i"><button onClick={onClick}><b>{label}</b><span>{value}</span>{!onFlip && <Icon name="chev" px={16} />}</button>{onFlip && <button role="switch" aria-checked={!!on} aria-label={label} onClick={onFlip}><i className="np-sw" /></button>}</div>;
  return <div {...stylex.props(s.pair)}><button {...stylex.props(sk.row, s.grow, s.fit)} onClick={onClick}><span {...stylex.props(sk.tile, sk[hue])}><Icon name={icon} /></span><b {...stylex.props(sk.label)}>{label}</b><span {...stylex.props(sk.val)}>{value}<Icon name="chev" /></span></button>
    {onFlip && <button {...stylex.props(s.flip)} role="switch" aria-checked={!!on} aria-label={label} onClick={onFlip}><span {...stylex.props(sk.sw, on && sk.swOn)}><i {...stylex.props(sk.knob, on && sk.knobOn)} /></span></button>}</div>; }

type Open = '' | 'calendar' | 'workmail' | 'leadform' | 'vcf' | 'slack' | 'zapier' | 'notion' | 'Xero' | 'MYOB' | 'Evernote';
export function IntegrationsPage({ onBack, onPhone, onMac, leads, bare }: { bare?: boolean; onBack: () => void; onPhone: () => void; onMac: () => void; leads: () => Raw[] }) {
  const [, t] = useState(0), [open, setOpen] = useState<Open>('');
  useEffect(() => { const off = onInt(() => t(n => n + 1)); if (!INT.x || INT.x.error || Date.now() - INT.at > 60e3) intLoad(); return off; }, []);
  const x = INT.x || {}, cal = x.calendar || {}, lf = x.leadform || {}, wm = x.workmail || {}, srv = box.srv, ph = srv?.phone;
  const flip = async (kind: string, on: boolean) => { try { if (kind === 'workmail') { await intDo('off', { kind }); try { localStorage.removeItem('workmail41'); } catch { /* private */ } return toast('Work email removed'); }
    await intDo(on ? 'on' : 'off', { kind }); if (on) setOpen(kind as Open); else toast(kind === 'calendar' ? 'Calendar turned off' : 'Website enquiries turned off'); } catch (e) { toast((e as Error).message); } };
  const close = () => setOpen('');
  return <div {...(isNext() ? {} : stylex.props(sk.page))}>
    {!bare && <div {...stylex.props(s.head)}><b {...stylex.props(s.h)}><Back onClick={onBack} label="Back to Settings">Integrations</Back></b></div>}
    {x.error ? <div {...stylex.props(s.err)}><b>Couldn't load integrations</b><span {...stylex.props(sk.dim)}>{x.error}</span><PB k="go" {...stylex.props(sk.btn, sk.btnBlue)} onClick={() => intLoad()}>Try again</PB></div>
      : !INT.x ? <div {...stylex.props(s.err)}><span {...stylex.props(sk.dim)}>Loading</span></div> : <>
      <Sec title="Calendar and email">
        <IntRow hue="bad" icon="cal" label="Calendar" on={!!cal.on} onFlip={() => flip('calendar', !cal.on)} onClick={() => setOpen('calendar')} />
        <IntRow hue="accent" icon="mail" label="Work email" value={wm.addr || ''} on={!!wm.addr} onFlip={() => wm.addr ? flip('workmail', false) : setOpen('workmail')} onClick={() => setOpen('workmail')} /></Sec>
      <Sec title="Getting leads in">
        <IntRow hue="done" icon="send" label="Website enquiries" on={!!lf.on} onFlip={() => flip('leadform', !lf.on)} onClick={() => setOpen('leadform')} /></Sec>
      <Sec title="Phone">
        <IntRow hue="lead" icon="user" label="Phone contacts" onClick={() => setOpen('vcf')} />
        {!!ph && <IntRow hue="accent" icon="phone" label="Texts from your phone" on={!!ph} onFlip={onPhone} onClick={onPhone} />}
        {srv?.mode === 'mac' && <IntRow hue="lead" icon="msg" label="iMessage on your Mac" on={!!srv?.connected} onFlip={onMac} onClick={onMac} />}</Sec>
      <Sec title="Team and notes">
        <IntRow hue="lead" icon="msg" label="Slack" on={!!x.slack?.on} onFlip={() => setOpen('slack')} onClick={() => setOpen('slack')} />
        <IntRow hue="grey" icon="tag" label="Notion" on={!!x.notion?.on} onFlip={() => setOpen('notion')} onClick={() => setOpen('notion')} />
        <IntRow hue="win" icon="tag" label="Evernote" onClick={() => setOpen('Evernote')} /></Sec>
      <Sec title="Accounts and automation">
        <IntRow hue="later" icon="send" label="Zapier" on={!!x.zapier?.on} onFlip={() => setOpen('zapier')} onClick={() => setOpen('zapier')} />
        <IntRow hue="accent" icon="chart" label="Xero" onClick={() => setOpen('Xero')} />
        <IntRow hue="lead" icon="chart" label="MYOB" onClick={() => setOpen('MYOB')} /></Sec>
    </>}
    {open === 'calendar' && <CalendarSheet onClose={close} />}
    {open === 'workmail' && <WorkmailSheet onClose={close} />}
    {open === 'leadform' && <LeadformSheet onClose={close} />}
    {open === 'vcf' && <ContactsSheet leads={leads} onClose={close} />}
    {(open === 'slack' || open === 'zapier') && <HookSheet kind={open} onClose={close} />}
    {open === 'notion' && <NotionSheet onClose={close} />}
    {(open === 'Xero' || open === 'MYOB' || open === 'Evernote') && <ViaSheet app={open} onClose={close} onZapier={() => setOpen('zapier')} />}
  </div>; }
type SheetP = { onClose: () => void };

// a two button row: the quiet or negative one on the left, the main one on the right
const Btns = ({ children, links }: { children: ReactNode; links?: boolean }) => links ? <Bit c="np-act" {...stylex.props(sk.pair)}>{children}</Bit> : <Foot {...stylex.props(sk.pair)}>{children}</Foot>;
const B = ({ label, main, bad, busy, onClick, href }: { label: string; main?: boolean; bad?: boolean; busy?: boolean; onClick?: () => void; href?: string }) => href
  ? <Bit as="a" c={'np-b ' + (main ? 'np-go' : 'np-no')} {...stylex.props(sk.btn, sk.flex, s.a, main && sk.btnBlue)} href={href} target={/^https/.test(href) ? '_blank' : undefined} rel="noopener">{label}</Bit>
  : <PB k={main ? 'go' : bad ? 'del' : 'no'} {...stylex.props(sk.btn, sk.flex, main && sk.btnBlue, bad && sk.btnRed)} disabled={busy} onClick={onClick}>{label}</PB>;
const Link = ({ url, label }: { url: string; label: string }) => { const [c, setC] = useState('');
  return <Bit c="np-cp" {...stylex.props(sk.pair)}><In {...stylex.props(sk.in, s.grow)} readOnly value={url} aria-label={label} onFocus={e => e.target.select()} /><PB k="no" {...stylex.props(sk.btn)} onClick={() => copy(url, setC)}>{c || 'Copy'}</PB></Bit>; };
const Steps = ({ items }: { items: ReactNode[] }) => <Bit as="ol" c="np-ul" {...stylex.props(sk.ul)}>{items.map((x, i) => <li key={i}>{x}</li>)}</Bit>;
const Sw = ({ hue, icon, label, on, onClick }: { hue: Hue; icon: string; label: string; on: boolean; onClick: () => void }) =>
  useInPop() ? <Switch label={label} on={on} onClick={onClick} /> : <button {...stylex.props(sk.row)} role="switch" aria-checked={on} onClick={onClick}><span {...stylex.props(sk.tile, sk[hue])}><Icon name={icon} /></span><b {...stylex.props(sk.label)}>{label}</b><span {...stylex.props(sk.sw, on && sk.swOn)}><i {...stylex.props(sk.knob, on && sk.knobOn)} /></span></button>;
function useInt() { const [, t] = useState(0); useEffect(() => onInt(() => t(n => n + 1)), []); return INT.x || {}; }

const WHAT: [string, string, string][] = [['appraisals', 'Appraisals', 'house'], ['callbacks', 'Booked call backs', 'phone'], ['followups', 'Lead follow ups', 'clock']];
function CalendarSheet({ onClose }: SheetP) { const c = useInt().calendar || {}, [busy, setBusy] = useState(false);
  if (!c.on) return <Sheet title="Calendar" onClose={onClose}>{WHAT.map(([, l, ic]) => <Bit c="np-r np-still" key={l} {...stylex.props(sk.row, s.static)}><Tile {...stylex.props(sk.tile, sk.bad)}><Icon name={ic} /></Tile><b {...stylex.props(sk.label)}>{l}</b></Bit>)}
    <Btns><B label="Cancel" onClick={onClose} /><B label="Turn on" main busy={busy} onClick={() => run(() => intDo('on', { kind: 'calendar' }), setBusy)} /></Btns></Sheet>;
  const url: string = c.url || '', wc = url.replace(/^https?:/, 'webcal:'), what: string[] = c.what || [];
  const pick = (w: string) => { const n = new Set(what); n.has(w) ? n.delete(w) : n.add(w); c.what = [...n]; intDo('save', { kind: 'calendar', settings: { what: c.what } }).catch(e => toast("Couldn't save. " + (e as Error).message)); };
  return <Sheet title="Calendar" onClose={onClose}>
    <Btns links><B label="Apple Calendar" main href={wc} /><B label="Google Calendar" href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(wc)}`} /><B label="Outlook" href={`https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(url)}&name=Prospect`} /></Btns>
    <Two n={1} {...stylex.props(sk.sec)}>{WHAT.map(([w, l, ic]) => <Sw key={w} hue="bad" icon={ic} label={l} on={what.includes(w)} onClick={() => pick(w)} />)}</Two>
    <Link url={url} label="Calendar link" />
    <span {...stylex.props(sk.dim)}>Keep this link private. Reset it if it gets shared.</span>
    <Btns><B label="Turn off" bad busy={busy} onClick={() => run(async () => { await intDo('off', { kind: 'calendar' }); onClose(); toast('Calendar turned off'); }, setBusy)} /><B label="Reset link" busy={busy} onClick={() => run(async () => { await intDo('reset', { kind: 'calendar' }); toast('New link made. Add it to your calendar again'); }, setBusy)} /></Btns>
  </Sheet>; }

// Hand over asks for the work email the first time (js/41 workSetup41), then carries on
export function WorkmailHost() { const [done, setDone] = useState<(() => void) | null | undefined>(undefined);
  useEffect(() => { const f = (e: Event) => setDone(() => (e as CustomEvent).detail || null); addEventListener('v2workmail', f); return () => removeEventListener('v2workmail', f); }, []);
  return done === undefined ? null : <WorkmailSheet onClose={() => setDone(undefined)} onSaved={done || undefined} />; }
function WorkmailSheet({ onClose, onSaved }: SheetP & { onSaved?: () => void }) { const w = useInt().workmail || {}, [addr, setAddr] = useState<string>(w.addr || ''), [kind, setKind] = useState<string>(w.kind || 'outlook'), [busy, setBusy] = useState(false);
  const save = () => { const a = addr.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(a)) return toast("That email address doesn't look right");
    run(async () => { await intDo('save', { kind: 'workmail', settings: { addr: a, kind } }); try { localStorage.setItem('workmail41', JSON.stringify({ addr: a, kind })); } catch { /* private */ } onClose(); if (onSaved) onSaved(); else toast('Saved. Handovers open in ' + a); }, setBusy); };
  return <Sheet title="Work email" onClose={onClose}>
    <In {...stylex.props(sk.in)} type="email" inputMode="email" autoComplete="email" placeholder="you@dignam.com.au" aria-label="Work email" autoFocus value={addr} onChange={e => setAddr(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') save(); }} />
    <Bit c="np-s" {...stylex.props(sk.pair)} role="radiogroup" aria-label="Work email runs on">{[['outlook', 'Outlook (Microsoft 365)'], ['gmail', 'Gmail (Google)']].map(([v, l]) => <button key={v} role="radio" aria-checked={kind === v} {...stylex.props(sk.btn, sk.flex, kind === v && sk.btnBlue)} onClick={() => setKind(v)}>{l}</button>)}</Bit>
    <Btns>{w.addr ? <B label="Remove" busy={busy} onClick={() => run(async () => { await intDo('off', { kind: 'workmail' }); try { localStorage.removeItem('workmail41'); } catch { /* private */ } onClose(); toast('Work email removed'); }, setBusy)} /> : <B label="Cancel" onClick={onClose} />}<B label="Save" main busy={busy} onClick={save} /></Btns>
  </Sheet>; }

const formCode = (url: string) => `<form action="${url}" method="POST">
  <In name="name" placeholder="Your name" required>
  <In name="phone" type="tel" placeholder="Mobile" required>
  <In name="email" type="email" placeholder="Email">
  <In name="address" placeholder="Property address">
  <Area name="message" placeholder="How can we help?"></Area>
  <In name="website" style="display:none" tabindex="-1" autocomplete="off">
  <button>Send</button>
</form>`;
function LeadformSheet({ onClose }: SheetP) { const f = useInt().leadform || {}, [busy, setBusy] = useState(false), [src, setSrc] = useState<string>(f.source || 'Website'), [res, setRes] = useState(''), [c1, setC1] = useState(''), [c2, setC2] = useState('');
  if (!f.on) return <Sheet title="Website enquiries" onClose={onClose}>{[['house', 'Your website'], ['send', 'Facebook lead ads, Zapier or Make'], ['pencil', 'Any form tool']].map(([ic, l]) => <Bit c="np-r np-still" key={l} {...stylex.props(sk.row, s.static)}><Tile {...stylex.props(sk.tile, sk.done)}><Icon name={ic} /></Tile><b {...stylex.props(sk.label)}>{l}</b></Bit>)}
    <Btns><B label="Cancel" onClick={onClose} /><B label="Turn on" main busy={busy} onClick={() => run(() => intDo('on', { kind: 'leadform' }), setBusy)} /></Btns></Sheet>;
  const url: string = f.url || '';
  const test = () => run(async () => { let j: Raw;
    if (isDemo()) { await new Promise(r => setTimeout(r, 300)); j = { ok: true, would: 'make a new lead' }; }
    else { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Test enquiry', phone: '0400 000 000', message: 'A test from Prospect, nothing is saved', test: true }) }); j = await r.json().catch(() => ({ error: 'No answer' })); if (!r.ok) throw new Error(j.error || 'It did not work'); }
    setRes(`It works. A real enquiry would ${j.would}. Nothing was saved.`); }, setBusy);
  return <Sheet title="Website enquiries" onClose={onClose}>
    {f.week ? <span {...stylex.props(sk.dim)}>{f.week} this week</span> : null}
    <Link url={url} label="Enquiry address" />
    <Two n={1} {...stylex.props(sk.sec)}>
      <PB k="row" {...stylex.props(sk.row)} onClick={() => copy(formCode(url), setC1)}><Tile {...stylex.props(sk.tile, sk.done)}><Icon name="house" /></Tile><b {...stylex.props(sk.label)}>{c1 || 'Copy the website form'}</b><Icon name="copy" /></PB>
      <PB k="row" {...stylex.props(sk.row)} onClick={() => copy(url, setC2)}><Tile {...stylex.props(sk.tile, sk.accent)}><Icon name="send" /></Tile><b {...stylex.props(sk.label)}>{c2 || 'Zapier, Make or Facebook'}</b><Icon name="copy" /></PB></Two>
    <Bit as="span" c="np-ro" {...stylex.props(sk.field)}><Tile {...stylex.props(sk.dim)}>Source name</Tile><In aria-label="Source name" {...stylex.props(sk.in)} value={src} maxLength={40} onChange={e => setSrc(e.target.value)}
      onBlur={() => { if (src.trim() === (f.source || 'Website')) return; intDo('save', { kind: 'leadform', settings: { source: src.trim() || 'Website' } }).then(() => toast('Saved')).catch(e => toast((e as Error).message)); }} /></Bit>
    {res && <div {...stylex.props(sk.hs, sk.hsOk)}><Icon name="check" />{res}</div>}
    <Btns><B label="Turn off" bad busy={busy} onClick={() => run(async () => { await intDo('off', { kind: 'leadform' }); onClose(); toast('Website enquiries turned off'); }, setBusy)} /><B label="Reset" busy={busy} onClick={() => run(async () => { await intDo('reset', { kind: 'leadform' }); toast('New address made. Update your website form'); }, setBusy)} /><B label="Send a test" main busy={busy} onClick={test} /></Btns>
  </Sheet>; }

// leads and owners into the phone's contacts, as one .vcf file
const vEsc = (s: unknown) => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
function save(text: string, name: string, type: string) { const u = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
function ContactsSheet({ leads, onClose }: SheetP & { leads: () => Raw[] }) { const [L, setL] = useState(true), [P, setP] = useState(true), [busy, setBusy] = useState(false), ls = leads(), pipe = pipeNow();
  const go = () => run(async () => { if (P && !pipeNow()) await loadPipe(); const seen = new Set<string>(), cards: string[] = [];
    const add = (name: string, phone: string, addr: string, note: string) => { const d = String(phone || '').replace(/\D/g, ''); if (d.length < 8 || seen.has(d.slice(-9))) return; seen.add(d.slice(-9));
      const nm = (name || addr || 'Prospect contact').trim(), parts = nm.split(/\s+/), last = parts.length > 1 ? parts.pop() : '', first = parts.join(' ');
      cards.push(['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(last)};${vEsc(first)};;;`, `FN:${vEsc(nm)}`, 'ORG:Prospect', `TEL;TYPE=CELL:${d}`, addr ? `ADR;TYPE=HOME:;;${vEsc(addr)};;;;` : '', note ? `NOTE:${vEsc(note)}` : '', 'END:VCARD'].filter(Boolean).join('\r\n')); };
    if (L) ls.forEach(l => add(l.name, l.phone, [l.address, l.suburb].filter(Boolean).join(', '), ['Prospect lead', l.status && l.status !== 'Lead' ? l.status : '', l.next_action].filter(Boolean).join(', ')));
    if (P) (pipeNow() || []).forEach(p => add(p.owner_name, p.phone, [p.street_address, p.suburb].filter(Boolean).join(', '), 'Owner, ' + (p.stage || 'appraisal')));
    if (!cards.length) return toast('Nothing to download. Turn on Leads or Owners');
    save(cards.join('\r\n') + '\r\n', 'Prospect contacts.vcf', 'text/vcard'); toast(cards.length + ' contacts ready'); }, setBusy);
  return <Sheet title="Phone contacts" onClose={onClose}>
    <Two n={1} {...stylex.props(sk.sec)}><Sw hue="lead" icon="users" label={`Leads, ${ls.filter(l => l.phone).length}`} on={L} onClick={() => setL(!L)} />
      <Sw hue="warn" icon="house" label={pipe ? `Owners, ${pipe.filter(p => p.phone).length}` : 'Owners in Appraisals and Listings'} on={P} onClick={() => setP(!P)} /></Two>
    <span {...stylex.props(sk.dim)}>Doing it again adds them again.</span>
    <Btns><B label="Cancel" onClick={onClose} /><B label="Download contacts" main busy={busy} onClick={go} /></Btns>
  </Sheet>; }

const EV: [string, string][] = [['lead_added', 'A new lead comes in'], ['appraisal_booked', 'An appraisal is booked'], ['listing_won', 'A listing is won'], ['sold', 'A home sells'], ['note_added', 'A note is written on a lead']];
const Events = ({ on, set }: { on: string[]; set: (v: string[]) => void }) => <Two n={1} {...stylex.props(sk.sec)}>{EV.map(([k, l]) => <Sw key={k} hue="accent" icon="send" label={l} on={on.includes(k)} onClick={() => set(on.includes(k) ? on.filter(x => x !== k) : [...on, k])} />)}</Two>;
const HOW: Record<string, [string, ReactNode[], string, string[]]> = {
  slack: ['Slack', [<>In Slack, open <b>Apps</b> and add <b>Incoming Webhooks</b></>, 'Pick the channel', 'Copy the webhook address and paste it here'], 'https://hooks.slack.com/services/…', ['lead_added', 'appraisal_booked', 'listing_won', 'sold']],
  zapier: ['Zapier', [<>In Zapier, make a Zap that starts with <b>Webhooks by Zapier</b></>, <>Choose <b>Catch Hook</b></>, 'Copy the address and paste it here'], 'https://hooks.zapier.com/hooks/catch/…', EV.map(e => e[0])] };
const test = (kind: string, set: (b: boolean) => void) => run(async () => { const j = await intDo('test', { kind }); toast(j.ok ? 'Test sent. Check ' + ({ slack: 'the Slack channel', zapier: 'your Zap', notion: 'the Notion database' } as Raw)[kind] : "The test didn't go through. Check the address."); }, set);
function HookSheet({ kind, onClose }: SheetP & { kind: 'slack' | 'zapier' }) { const h = useInt()[kind] || {}, [name, how, ph, def] = HOW[kind], [url, setUrl] = useState(''), [ev, setEv] = useState<string[]>(h.on ? (h.events || def) : def), [busy, setBusy] = useState(false);
  const go = () => { if (!url.trim() && !h.on) return toast('Paste the webhook address'); run(async () => { await intDo('save', { kind, settings: { url: url.trim() || undefined, events: ev } }); onClose(); toast(name + ' connected'); }, setBusy); };
  return <Sheet title={name} onClose={onClose}>
    {!h.on && <Steps items={how} />}
    <In {...stylex.props(sk.in)} type="url" autoComplete="off" placeholder={h.on ? 'Paste a new address to change it' : ph} aria-label="Webhook address" value={url} onChange={e => setUrl(e.target.value)} />
    {h.on && (h.error ? <div {...stylex.props(sk.hs, sk.hsStop)}><Icon name="warn" />Last send failed: {h.error}</div> : <span {...stylex.props(sk.dim)}>Connected{h.url ? ` to ${h.url}` : ''}. {h.last ? 'Last sent ' + ago(h.last).toLowerCase() : ''}</span>)}
    <Bit as="span" c="np-l" {...stylex.props(sk.sh)}>Send when</Bit><Events on={ev} set={setEv} />
    <Btns>{h.on ? <><B label="Turn off" bad busy={busy} onClick={() => run(async () => { await intDo('off', { kind }); onClose(); toast(name + ' turned off'); }, setBusy)} /><B label="Send a test" busy={busy} onClick={() => test(kind, setBusy)} /></> : <B label="Cancel" onClick={onClose} />}<B label={h.on ? 'Save' : 'Connect'} main busy={busy} onClick={go} /></Btns>
  </Sheet>; }
function NotionSheet({ onClose }: SheetP) { const n = useInt().notion || {}, [tok, setTok] = useState(''), [db, setDb] = useState(''), [ev, setEv] = useState<string[]>(n.on ? (n.events || ['note_added']) : ['note_added']), [busy, setBusy] = useState(false);
  const go = () => { if (!n.on && (!tok.trim() || !db.trim())) return toast('Paste the secret and the database link'); run(async () => { await intDo('save', { kind: 'notion', settings: { token: tok.trim() || undefined, db: db.trim() || undefined, events: ev } }); onClose(); toast('Notion connected'); }, setBusy); };
  return <Sheet title="Notion" onClose={onClose}>
    {!n.on && <Steps items={[<>In Notion, open <b>Settings</b>, <b>Connections</b>, <b>Develop or manage integrations</b></>, 'Make a new connection called Prospect and copy its secret', <>Open the database for notes, tap <b>⋯</b>, <b>Connections</b> and add Prospect</>]} />}
    <In {...stylex.props(sk.in)} type="password" autoComplete="off" placeholder={n.on ? 'Saved. Paste a new one to change it' : 'Secret, ntn_…'} aria-label="Secret" value={tok} onChange={e => setTok(e.target.value)} />
    <In {...stylex.props(sk.in)} type="url" autoComplete="off" placeholder="Link to the database, https://www.notion.so/…" aria-label="Link to the database" value={db} onChange={e => setDb(e.target.value)} />
    {n.on && (n.error ? <div {...stylex.props(sk.hs, sk.hsStop)}><Icon name="warn" />Last save failed: {n.error}</div> : n.last ? <span {...stylex.props(sk.dim)}>Last saved {ago(n.last).toLowerCase()}</span> : null)}
    <Bit as="span" c="np-l" {...stylex.props(sk.sh)}>Save to Notion when</Bit><Events on={ev} set={setEv} />
    <Btns>{n.on ? <><B label="Turn off" bad busy={busy} onClick={() => run(async () => { await intDo('off', { kind: 'notion' }); onClose(); toast('Notion turned off'); }, setBusy)} /><B label="Send a test" busy={busy} onClick={() => test('notion', setBusy)} /></> : <B label="Cancel" onClick={onClose} />}<B label={n.on ? 'Save' : 'Connect'} main busy={busy} onClick={go} /></Btns>
  </Sheet>; }
const VIA: Record<string, [string, string, string, string]> = { Xero: ['sold', 'Xero', 'Create Invoice (draft)', 'the vendor name and the address'], MYOB: ['sold', 'MYOB Business', 'Create Sale Invoice', 'the vendor name and the address'], Evernote: ['a note is written on a lead', 'Evernote', 'Create Note', 'the note, the lead and their phone'] };
function ViaSheet({ app, onClose, onZapier }: SheetP & { app: string; onZapier: () => void }) { const [ev, zapApp, act, what] = VIA[app], z = useInt().zapier || {};
  return <Sheet title={app} onClose={onClose}>
    <Steps items={[z.on ? 'Zapier is connected' : <>Turn on <b>Zapier</b> first</>, <>In Zapier, open the Zap that starts with Prospect's webhook and add <b>{zapApp}</b>, <b>{act}</b></>, <>Add a filter so it only runs when the event is <b>{ev}</b></>, `Fill the fields from ${what}, then turn the Zap on`]} />
    <Btns><B label="Cancel" onClick={onClose} /><B label={z.on ? 'Zapier settings' : 'Set up Zapier'} main onClick={onZapier} /></Btns>
  </Sheet>; }

const s = stylex.create({
  pair: { display: 'flex', gap: { default: '2px', '@media (max-width: 700px)': 0 } }, grow: { flexGrow: 1, minWidth: 0 }, fit: { width: 'auto', flexShrink: 1, flexBasis: '0%' },
  flip: { width: { default: '68px', '@media (max-width: 700px)': '76px' }, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': { default: 'transparent', ':hover': color.hover } }, boxShadow: { default: 'none', '@media (max-width: 700px)': `inset 0 -1px 0 ${color.line}` }, cursor: 'pointer', flexShrink: 0 },
  head: { display: 'flex', alignItems: 'center', gap: space.s3, height: '48px', paddingInline: space.s5, flexShrink: 0 },   // HAY-108: the arrow lost its box, so the header keeps the page edge
  h: { fontSize: size.xl, fontWeight: 600, letterSpacing: '-0.02em' },
  err: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: space.s3, padding: space.s5, backgroundColor: color.surface },
  static: { cursor: 'default' }, a: { textDecoration: 'none' },
});
