// Send a template now or later (index.html openMessage): after an Appraisal is logged, or from Text them on a call.
// Pick a template, fill its dates, edit the words for this person only, then Now, Tomorrow, Next week or a set time.
// Now inside texting hours with a number opens Messages straight away; otherwise it is scheduled (schedule_message).
import { cachedRead, readNow } from '../reads';
import { sendSms } from './qr';
import * as stylex from '@stylexjs/stylex';
import { In, Area, Sel, B, Foot, Bit } from '../next/pop';
import { DateField } from './datefield';
import { useEffect, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Sheet } from './parts';
import { isDemo, send, toast, type Raw } from '../live';
import { sydInput, sydToISO } from '../pipe';
import { smsLink } from '../matches';
import { useCalls } from '../calls/store';

const TZ = 'Australia/Sydney';
const WHEN: [string, string, string][] = [['now', 'Now', ''], ['tomorrow_8am', 'Tomorrow', 'tomorrow 8am'], ['1w', 'Next week', 'next week'], ['custom', 'Pick a time', '']];
const DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const nice = (v: string, withTime?: boolean) => { const m = String(v || '').match(/^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/); if (!m) return '';
  const d = new Date(+m[1], +m[2] - 1, +m[3]); let t = `${DN[d.getDay()]} ${+m[3]} ${MN[+m[2] - 1]}`;
  if (withTime && m[4]) { const h = +m[4], mi = m[5]; t += `, ${h % 12 || 12}${mi === '00' ? '' : ':' + mi}${h < 12 ? 'am' : 'pm'}`; } return t; };
const fmt = (d: string) => new Date(d).toLocaleString('en-AU', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
let templates: Raw[] | null = null;

let req: { pid: number; ctx?: string; appt?: string | null } | null = null; const hosts = new Set<() => void>();
export async function openLater(pid: number, ctx?: string, appt?: string | null) {
  if (!templates && !isDemo()) { templates = readNow<Raw>('templates')?.rows || null; if (templates) cachedRead<Raw>('templates', () => send('templates', {})).then(t => { templates = t.rows || []; }).catch(() => {}); }
  if (!templates) { try { templates = isDemo() ? [{ id: 1, name: 'Appraisal confirmation', body: 'Hi {first_name}, thanks for your time today. Your appraisal is booked for {appt_date}. Marlowe, Dignam', default_delay: 'now' }] : ((await cachedRead<Raw>('templates', () => send('templates', {}))).rows || []); } catch { templates = []; } }
  if (!templates!.length) { toast('Add a message template in Settings first'); return; }
  req = { pid, ctx, appt }; hosts.forEach(f => f()); }
export function LaterHost() { const [, tick] = useState(0);
  useEffect(() => { const f = () => tick(t => t + 1); hosts.add(f); return () => { hosts.delete(f); }; }, []);
  if (!req) return null; const r = req; return <LaterSheet key={r.pid + (r.ctx || '')} {...r} onClose={() => { req = null; tick(t => t + 1); }} />; }

function LaterSheet({ pid, ctx, appt, onClose }: { pid: number; ctx?: string; appt?: string | null; onClose: () => void }) {
  const T = templates || [], c = useCalls();
  const t0 = (ctx === 'appraisal' ? T.find(t => /apprais/i.test(t.name)) : ctx === 'call_back' ? T.find(t => /call ?back/i.test(t.name)) : null) || T[0];
  const ok = (k: string) => WHEN.some(w => w[0] === k) ? k : 'now';
  const tmr = sydInput(new Date(Date.now() + 864e5)).slice(0, 10);
  const [tid, setTid] = useState<number>(t0.id), [when, setWhen] = useState(ok(t0.default_delay || 'now')), [custom, setCustom] = useState(sydInput(new Date(Date.now() + 864e5)));
  const [apptV, setApptV] = useState(appt ? sydInput(new Date(appt)).slice(0, 16) : tmr + 'T10:00'), [cbV, setCbV] = useState(tmr);
  const [body, setBody] = useState('Loading'), [edited, setEdited] = useState(false), [pv, setPv] = useState<Raw>({});
  const tm = T.find(t => t.id === tid) || t0, hasA = String(tm.body).includes('{appt_date}'), hasC = String(tm.body).includes('{callback_date}');
  const args = () => ({ property_id: pid, template_id: +tid, appt_date: hasA ? nice(apptV, true) : '{appt_date}', callback_date: hasC ? nice(cbV) : '{callback_date}' });
  useEffect(() => { let gone = false; (isDemo() ? Promise.resolve({ body: String(tm.body).replace('{appt_date}', nice(apptV, true)).replace('{first_name}', 'there'), phone: '0491 570 159' }) : send('preview_message', args()))
      .then(r => { if (gone) return; setPv(r); if (!edited) setBody(r.body); }).catch(e => { if (!gone && !edited) setBody((e as Error).message); });
    return () => { gone = true; }; }, [tid, apptV, cbV]);   // eslint-disable-line react-hooks/exhaustive-deps
  // sending now inside texting hours: open Messages straight away instead of queueing it
  const direct = () => { const st = (c.ov?.settings?.quiet_start || '08:00').slice(0, 5), en = (c.ov?.settings?.quiet_end || '20:00').slice(0, 5);
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const hm = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
    return when === 'now' && p.weekday !== 'Sun' && !c.holidays.has(`${p.year}-${p.month}-${p.day}`) && hm >= st && hm < en; };
  const label = direct() ? 'Open in Messages' : when === 'now' ? 'Send when texting hours open' : when === 'custom' ? 'Schedule message' : 'Send ' + (WHEN.find(w => w[0] === when) || [])[2];
  async function go() { const b = body.trim(); if (!b) return toast('Write a message first'); if (when === 'custom' && !custom) return toast('Pick a send time');
    if (direct() && pv.phone) { sendSms(smsLink(pv.phone, b)); onClose(); if (!isDemo()) send('schedule_message', { ...args(), body: b, when, consent: false, sent_now: true }).catch(() => {}); return; }
    try { const r = isDemo() ? { send_at: new Date().toISOString() } : await send('schedule_message', { ...args(), body: b, when, custom_at: when === 'custom' ? sydToISO(custom) : null, consent: false }); onClose(); toast('Scheduled for ' + fmt(r.send_at)); } catch (e) { toast((e as Error).message); } }
  return <Sheet title="Send a message" onClose={onClose}>
    <Sel {...stylex.props(l.input)} aria-label="Template" value={tid} onChange={e => { const n = T.find(t => t.id == +e.target.value); setTid(+e.target.value); setEdited(false); setWhen(ok(n?.default_delay || 'now')); }}>{T.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</Sel>
    {hasA && <In type="datetime-local" step={900} {...stylex.props(l.input)} aria-label="Appraisal date and time" value={apptV} onChange={e => setApptV(e.target.value)} />}
    {hasC && <DateField sx={l.input} label="Call back date" value={cbV} onChange={setCbV} />}
    <Area {...stylex.props(l.body)} aria-label="Message" value={body} onChange={e => { setBody(e.target.value); setEdited(true); }} />
    {!pv.phone && pv.body !== undefined && <span {...stylex.props(l.dim)}>No phone number yet</span>}
    <Bit c="np-s" role="group" aria-label="When" {...stylex.props(l.chips)}>{WHEN.map(([k, lb]) => <button key={k} type="button" aria-pressed={when === k} {...stylex.props(l.chip, when === k && l.on)} onClick={() => setWhen(k)}>{lb}</button>)}</Bit>
    {when === 'custom' && <In type="datetime-local" {...stylex.props(l.input)} aria-label="Send at" value={custom} onChange={e => setCustom(e.target.value)} />}
    <Foot {...stylex.props(l.pair)}><B k="no" {...stylex.props(l.btn)} onClick={onClose}>Cancel</B><B k="go" {...stylex.props(l.btn, l.main)} onClick={go}>{label}</B></Foot>
  </Sheet>;
}

const l = stylex.create({
  input: { height: '44px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark' },
  body: { minHeight: '110px', padding: space.s4, borderWidth: 0, outline: 'none', resize: 'none', fieldSizing: 'content', maxHeight: '260px', backgroundColor: color.surface, color: color.text1, fontSize: size.md, lineHeight: 1.45, fontFamily: 'inherit' },
  dim: { color: color.warnText, fontSize: size.sm, paddingInline: space.s4 },
  chips: { display: 'flex', gap: '2px' },
  chip: { flex: '1 1 0', height: '40px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  on: { backgroundColor: { default: color.accent, ':hover': color.accent }, color: color.onColour },
  pair: { display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2px' },
  btn: { height: '44px', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  main: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});
