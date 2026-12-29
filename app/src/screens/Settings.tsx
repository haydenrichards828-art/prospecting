// Settings (js/03 viewSettings plus js/06, js/15, js/19, js/76 additions). Hayden's favourite screen (13 Dec): kept as
// it is, grouped rows with a small dark tile and a coloured icon, the value and a chevron on the right. One column, as
// now (Hayden, 13 Dec: "no one column"), so Settings scrolls like the Leads list. Integrations opens its own page
// (screens/Integrations.tsx) and Import a file its sheet (import/ImportFile.tsx).
import { isNext, setNext, useNext } from '../next/look';
import { NextSettings } from './SettingsNext';
import { cachedRead, readNow } from '../reads';
import { wipe } from '../sync';

import { PhonePage } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import * as stylex from '@stylexjs/stylex';
import { In, Area, B, Foot, Two, Tile, Bit, useInPop, Switch } from '../next/pop';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Sheet, useAsk } from '../ui/parts';
import { isDemo, send, toast, type Raw } from '../live';
import { useCalls, refreshCalls, autodial } from '../calls/store';
import { people } from '../calls/logic';
import { box, ib, whenTxt } from '../messages/store';
import { WhenSheet, GroupsSheet } from '../messages/settings';
import { stopLive } from '../realtime';
import { PhoneSetup, MacSetup } from './Messages';
import { IntegrationsPage } from './Integrations';
import { ImportFile } from '../import/ImportFile';
import { Id4meSheet } from '../import/Id4me';
import { CallHistorySheet, useCallHistory } from '../import/CallHistory';
import { INT, intLoad, onInt, intOnCount } from '../integrations';

type Hue = 'later' | 'bad' | 'win' | 'accent' | 'lead' | 'done' | 'grey' | 'warn';
export const RET: [string, string, number][] = [['noanswer_gap_days', 'Missed call', 3], ['noanswer_rest_days', '6 missed calls in a row', 90], ['not_interested_days', 'Not selling', 365], ['lead_closed_days', 'Lead closed or lost', 180], ['appraisal_days', 'After an appraisal', 365], ['sold_days', 'After it sells', 1095], ['recent_call_days', 'Any answered call', 7]];
export const t12 = (v?: string) => { const [h, m] = String(v || '').slice(0, 5).split(':').map(Number); if (isNaN(h)) return ''; return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`; };
export const dayMon = (d: string) => new Date(d.length === 10 ? d + 'T00:00:00' : d).toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
export const weightsPlain = (v: Raw) => { const m = String(v.notes || '').match(/current weights ([\d.]+) per 100.*?proposed ([\d.]+)/i); return m ? `Tested on past calls, the new order finds about ${m[2]} appraisals per 100 answered calls, against ${m[1]} now.` : 'Tested on past calls, the new order should find more appraisals.'; };

function Row({ hue, icon, label, value, on, onClick }: { hue: Hue; icon: string; label: string; value?: ReactNode; on?: boolean; onClick: () => void }) {
  const sw = on !== undefined;
  return <button {...stylex.props(k.row)} onClick={onClick} {...(sw ? { role: 'switch', 'aria-checked': on } : {})}>
    <span {...stylex.props(k.tile, k[hue])}><Icon name={icon} /></span><b {...stylex.props(k.label)}>{label}</b>
    {sw ? <span {...stylex.props(k.sw, on && k.swOn)}><i {...stylex.props(k.knob, on && k.knobOn)} /></span>
      : <span {...stylex.props(k.val)}>{value}<Icon name="chev" /></span>}</button>;
}
export const Sec = ({ title, children }: { title: string; children: ReactNode }) => isNext() ? <>{children}</> : <section {...stylex.props(k.sec)}><h3 {...stylex.props(k.sh)}>{title}</h3>{children}</section>;

export type Open = '' | 'import' | 'targets' | 'return' | 'health' | 'removed' | 'tpl' | 'sheets' | 'pw' | 'phone' | 'mac' | 'when' | 'groups' | 'id4me' | 'calls';
export function SettingsScreen({ onGo }: { onGo: (to: 'booked' | 'scheduled') => void }) {
  const narrow = useNarrow(), ch = useCallHistory(), c = useCalls(), [open, setOpen] = useState<Open>(''), [tplEd, setTplEd] = useState<Raw | undefined>(), [ad, setAd] = useState(autodial()), [askNode, ask] = useAsk();
  const [pg, setPg] = useState(''), [ov, setOv] = useState<Raw | null>(() => readNow<Raw>('overview') || null), [tpl, setTpl] = useState<Raw[] | null>(() => readNow<Raw>('templates')?.rows || null), [srv, setSrv] = useState<Raw | null>(box.srv), [int, setInt] = useState<Raw | null>(INT.x);
  const loadTpl = () => (isDemo() ? Promise.resolve({ rows: DEMO_TPL }) : cachedRead<Raw>('templates', () => send('templates', {}))).then(t => setTpl(t.rows || [])).catch(() => setTpl(x => x || []));
  useEffect(() => { refreshCalls(); loadTpl();
    if (isDemo()) return;
    cachedRead<Raw>('overview', () => send('overview', {})).then(setOv).catch(() => {});
    ib('load').then(d => { box.srv = d; setSrv(d); }).catch(() => {});
    intLoad(); }, []);
  useEffect(() => onInt(() => setInt(INT.x)), []);
  const s: Raw = { ...(c.ov?.settings || {}), ...(ov?.settings || {}) };   // today's summary has only some settings; the overview has them all
  const pend = ((ov?.versions || []) as Raw[]).filter(v => !v.approved)[0];
  const next = useNext();
  const flip = () => { const v = !ad; setAd(v); try { localStorage.setItem('dp_autodial', v ? '1' : '0'); } catch { /* private */ } toast(v ? 'Auto dial is on' : 'Auto dial is off'); };
  const regen = async () => { if (!(await ask("Rebuild today's list now? It takes about a minute.", 'Rebuild'))) return; toast('Building list');
    try { const r = isDemo() ? { rows: 0 } : await send('regenerate', {}); toast(r.rows >= 0 ? `List rebuilt (${r.rows} new)` : 'Build failed, see Insights'); refreshCalls(); } catch (e) { toast((e as Error).message); } };
  const signOut = async () => { stopLive(); await wipe(); try { if (!isDemo()) await send('logout', {}); } catch { /* signed out anyway */ }
    try { Object.keys(localStorage).filter(x => x === 'dp_token' || x === 'dp_calls' || x === 'dp_live' || x.startsWith('dp_c6_')).forEach(x => localStorage.removeItem(x)); } catch { /* private */ }
    location.href = '../index.html'; };
  const vote = async (yes: boolean) => { try { await (yes ? send('approve_version', { version: pend.version }) : send('reject_version', { version: pend.version })); } catch (e) { return toast((e as Error).message); }
    toast(yes ? `Version ${pend.version} is live from tomorrow's list` : 'Proposal rejected'); setOv(o => ({ ...o, versions: (o?.versions || []).map((v: Raw) => v.version === pend.version ? { ...v, approved: true } : v) })); };
  const ph = srv?.phone, phTxt = ph ? (ph.kind === 'android' ? 'Android' : 'iPhone') + (ph.last ? ', working' : ', waiting') : 'Not set up';
  const intOn = intOnCount(int, srv);
  // only the ones Settings lists; before they're read, what's in there
  const nOn = !int || int.error ? -1 : [int.calendar?.on, int.workmail?.addr, int.leadform?.on, srv?.phone, srv?.mode === 'mac' && srv?.connected, int.slack?.on, int.notion?.on, int.zapier?.on].filter(Boolean).length, onNow = nOn < 0 ? 'Calendar, email, Slack' : nOn ? `${nOn} on` : 'None on';
  const close = () => { setOpen(''); setTplEd(undefined); };
  const sheets = <>
    {open === 'phone' && <PhoneSetup onClose={() => { close(); if (!isDemo()) ib('load').then(d => { box.srv = d; setSrv(d); }).catch(() => {}); }} />}
    {open === 'mac' && <MacSetup onClose={close} />}</>;
  const pops = <>
    {open === 'targets' && <TargetsSheet s={s} onClose={close} />}
    {open === 'return' && <ReturnSheet s={s} onClose={close} />}
    {open === 'health' && <HealthSheet onClose={close} />}
    {open === 'removed' && <RemovedSheet onClose={close} />}
    {open === 'tpl' && <TemplatesSheet rows={tpl || []} reload={loadTpl} init={tplEd} onClose={close} />}
    {open === 'sheets' && <SheetsImport onClose={close} />}
    {open === 'import' && <ImportFile onClose={close} />}
    {open === 'id4me' && <Id4meSheet onClose={close} />}
    {open === 'calls' && <CallHistorySheet onClose={close} />}
    {open === 'pw' && <PasswordSheet onClose={close} />}
    {open === 'when' && <WhenSheet onClose={close} />}
    {open === 'groups' && <GroupsSheet onClose={close} />}</>;
  if (next) return <><NextSettings s={s} ready={isDemo() || !!ov} ad={ad} flip={flip} onGo={onGo} setOpen={setOpen} edit={x => { setTplEd(x); setOpen('tpl'); }} tpl={tpl} pend={pend} vote={vote} regen={regen} signOut={signOut} calls={ch ? (ch.connected ? 'From her Mac' : 'Not set up') : ''} intOn={onNow}
    saved={v => setOv(o => ({ ...(o || {}), settings: { ...(o?.settings || s), ...v } }))} />{pops}{sheets}{askNode}</>;
  if (pg === 'int' && !narrow) return <><IntegrationsPage onBack={() => setPg('')} onPhone={() => setOpen('phone')} onMac={() => setOpen('mac')} leads={INT.leads} />{sheets}</>;
  return <div {...stylex.props(k.page)}>
    {pend && <div {...stylex.props(k.ver)}><span {...stylex.props(k.tile, k.accent)}><Icon name="trend" /></span><span {...stylex.props(k.grow)}><b>A better call order is ready</b><span {...stylex.props(k.dim, k.block)}>{weightsPlain(pend)}</span></span>
      <button {...stylex.props(k.btn)} onClick={() => vote(false)}>Not now</button><button {...stylex.props(k.btn, k.btnBlue)} onClick={() => vote(true)}>Use it</button></div>}
    <div {...stylex.props(k.cols)}>
      <div {...stylex.props(k.col)}>
        <Sec title="Calling">
          <Row hue="later" icon="skip" label="Auto dial next" on={ad} onClick={flip} />
          <Row hue="lead" icon="phone" label="Call history" value={ch ? (ch.connected ? 'From her Mac' : 'Not set up') : ''} onClick={() => setOpen('calls')} />
          <Row hue="later" icon="clock" label="Booked call backs" onClick={() => onGo('booked')} />
          <Row hue="bad" icon="ban" label="Taken off the list" onClick={() => setOpen('removed')} />
          <Row hue="win" icon="chart" label="Daily target" value={`${s.daily_target ?? 100} calls`} onClick={() => setOpen('targets')} /></Sec>
        <Sec title="Your list">
          <Row hue="accent" icon="users" label="List size" value={s.seller_list_size != null ? `${s.seller_list_size} sellers · ${s.landlord_list_size} landlords` : ''} onClick={() => setOpen('targets')} />
          <Row hue="lead" icon="cal" label="When people come back" value="7 rules" onClick={() => setOpen('return')} />
          <Row hue="done" icon="check" label="List health" onClick={() => setOpen('health')} />
          <Row hue="grey" icon="house" label="Rebuild today's list" onClick={regen} /></Sec>
        {(srv?.phone || srv?.mode === 'mac') && <Sec title="Messages">
          {srv?.phone && <Row hue="accent" icon="phone" label="Connect your phone" value={phTxt} onClick={() => setOpen('phone')} />}
          {srv?.mode === 'mac' && <Row hue="accent" icon="msg" label="Connect your Mac" value="Connected" onClick={() => setOpen('mac')} />}</Sec>}
      </div>
      <div {...stylex.props(k.col)}>
        <Sec title="Texts">
          <Row hue="accent" icon="msg" label="Message templates" value={tpl ? String(tpl.length) : ''} onClick={() => setOpen('tpl')} />
          <Row hue="accent" icon="send" label="Scheduled and sent texts" onClick={() => onGo('scheduled')} />
          <Row hue="grey" icon="clock" label="Texting hours" value={s.quiet_start ? `${t12(s.quiet_start)} to ${t12(s.quiet_end)}` : ''} onClick={() => setOpen('targets')} /></Sec>
        <Sec title="Integrations"><Row hue="done" icon="send" label="Integrations" value={intOn} onClick={() => setPg('int')} /></Sec>
        <Sec title="App">
          <Row hue="accent" icon="eye" label="Colours" onClick={() => dispatchEvent(new Event('v2colours'))} />
          <Row hue="accent" icon="board" label="New screens" on={next} onClick={() => { setNext(!next); toast(next ? 'Back to the old screens' : 'New screens are on'); }} />
          <Row hue="grey" icon="back" label="Old version" onClick={() => { location.href = '../index.html?old=1' + (isDemo() ? '#demo' : ''); }} /></Sec>
        <Sec title="Data">
          <Row hue="warn" icon="plus" label="Import a file" onClick={() => setOpen('import')} />
          <Row hue="win" icon="plus" label="Import leads from Google Sheets" onClick={() => setOpen('sheets')} />
          <Row hue="lead" icon="phone" label="iD4me check" onClick={() => setOpen('id4me')} /></Sec>
        <Sec title="Account">
          <Row hue="grey" icon="gear" label="Change password" onClick={() => setOpen('pw')} />
          <Row hue="grey" icon="users" label="Sign out" onClick={signOut} /></Sec>
      </div>
    </div>
    {pops}
    {pg === 'int' && <PhonePage title="Integrations" label="Integrations" onBack={() => setPg('')}><IntegrationsPage bare onBack={() => setPg('')} onPhone={() => setOpen('phone')} onMac={() => setOpen('mac')} leads={INT.leads} /></PhonePage>}
    {sheets}
    {askNode}
  </div>;
}

const DEMO_TPL = [{ id: 1, name: 'Appraisal confirmation', body: 'Hi {first_name}, thanks for your time today. Your appraisal is booked for {appt_date}. Marlowe, Dignam', default_delay: 'now' },
  { id: 2, name: 'Call back', body: 'Hi {first_name}, I will give you a call {callback_date}. Marlowe', default_delay: 'tomorrow_8am' }, { id: 3, name: 'Just sold nearby', body: 'Hi {first_name}, a home on {street} just sold. Happy to share the price. Marlowe', default_delay: '1w' }];

// a labelled field, the label above the box (the box alone would not say what the number is)
const Field = ({ label, children }: { label: string; children: ReactNode }) => useInPop() ? <>{children}</> : <label {...stylex.props(k.field)}><span {...stylex.props(k.dim)}>{label}</span>{children}</label>;
const Buttons = ({ left, right, onLeft, onRight, busy }: { left: string; right: string; onLeft: () => void; onRight: () => void; busy?: boolean }) =>
  <Foot {...stylex.props(k.pair)}><B k="no" type="button" {...stylex.props(k.btn, k.flex)} onClick={onLeft}>{left}</B><B k="go" type="button" disabled={busy} {...stylex.props(k.btn, k.btnBlue, k.flex)} onClick={onRight}>{right}</B></Foot>;
export async function saveSettings(values: Raw, msg: string) { try { if (!isDemo()) await send('settings', { values }); if (msg) toast(msg); refreshCalls(); return true; } catch (e) { toast((e as Error).message); return false; } }

function TargetsSheet({ s, onClose }: { s: Raw; onClose: () => void }) {
  const [start] = useState<Raw>(() => ({ daily_target: s.daily_target ?? 100, target_rate: s.target_rate ?? 3, seller_list_size: s.seller_list_size ?? '', landlord_list_size: s.landlord_list_size ?? '',
    quiet_start: String(s.quiet_start || '08:00').slice(0, 5), quiet_end: String(s.quiet_end || '20:00').slice(0, 5), control_pct: Math.round((s.control_pct || 0) * 100), require_dncr_wash: !!s.require_dncr_wash }));
  const [v, setV] = useState<Raw>({ daily_target: s.daily_target ?? 100, target_rate: s.target_rate ?? 3, seller_list_size: s.seller_list_size ?? '', landlord_list_size: s.landlord_list_size ?? '',
    quiet_start: String(s.quiet_start || '08:00').slice(0, 5), quiet_end: String(s.quiet_end || '20:00').slice(0, 5), control_pct: Math.round((s.control_pct || 0) * 100), require_dncr_wash: !!s.require_dncr_wash });
  const f = (key: string, label: string, type = 'number', step?: string) => <Field label={label}><In aria-label={label} {...stylex.props(k.in)} type={type} step={step} value={v[key]} onChange={e => setV(x => ({ ...x, [key]: e.target.value }))} /></Field>;
  // a blank box, or settings that never loaded, must not save a 0 (13 Dec: an empty sheet set the call list to 0 people)
  const num = (x: unknown) => x === '' || x == null || !isFinite(+x) ? undefined : +x;
  const save = async () => {
    const all: Raw = { seller_list_size: num(v.seller_list_size), landlord_list_size: num(v.landlord_list_size), control_pct: Math.min(50, Math.max(0, +v.control_pct)) / 100, require_dncr_wash: v.require_dncr_wash,
    quiet_start: v.quiet_start, quiet_end: v.quiet_end, daily_target: Math.max(1, +v.daily_target || 100), target_rate: Math.max(0.5, +v.target_rate || 3) };
    // only what was changed is sent, so a box that came up blank never overwrites the saved value (13 Dec)
    const out: Raw = {}; for (const key of Object.keys(all)) if (all[key] !== undefined && String(v[key]) !== String(start[key])) out[key] = all[key];
    if (!Object.keys(out).length) return onClose();
    if (await saveSettings(out, 'Settings saved')) onClose(); };
  return <Sheet title="List and targets" onClose={onClose}>
    <Two {...stylex.props(k.grid)}>{f('daily_target', 'Calls per day')}{f('target_rate', 'Appraisals per 100 calls', 'number', '0.5')}{f('seller_list_size', 'Sellers on the list')}{f('landlord_list_size', 'Landlords on the list')}
      {f('quiet_start', 'Texts from', 'time')}{f('quiet_end', 'Texts until', 'time')}{f('control_pct', 'Test group %')}
      {useInPop() ? <Switch label="DNCR washed only" on={!!v.require_dncr_wash} onClick={() => setV(x => ({ ...x, require_dncr_wash: !x.require_dncr_wash }))} /> : <Field label="DNCR washed only"><Bit c="np-s np-yn" data-label="DNCR washed only" {...stylex.props(k.pair)}>{([[false, 'No'], [true, 'Yes']] as const).map(([b, l]) => <button key={l} type="button" aria-pressed={v.require_dncr_wash === b} {...stylex.props(k.btn, k.flex, v.require_dncr_wash === b && k.btnOn)} onClick={() => setV(x => ({ ...x, require_dncr_wash: b }))}>{l}</button>)}</Bit></Field>}</Two>
    <Buttons left="Cancel" right="Save" onLeft={onClose} onRight={save} /></Sheet>;
}
function ReturnSheet({ s, onClose }: { s: Raw; onClose: () => void }) {
  const [v, setV] = useState<Raw>(Object.fromEntries(RET.map(([key, , d]) => [key, s[key] ?? d])));
  const save = async () => { const out = Object.fromEntries(RET.map(([key]) => [key, Math.max(1, Math.round(+v[key] || 1))])); if (await saveSettings(out, "Saved. Tomorrow's list uses these.")) onClose(); };
  return <Sheet title="When people come back" onClose={onClose}>
    {RET.map(([key, label]) => <Bit as="label" c="np-day" key={key} {...stylex.props(k.dayRow)}><span {...stylex.props(k.grow)}>{label}</span><input {...stylex.props(k.in, k.days)} type="number" min={1} value={v[key]} onChange={e => setV(x => ({ ...x, [key]: e.target.value }))} aria-label={label + ', days'} /><span {...stylex.props(k.dim)}>days</span></Bit>)}
    <Buttons left="Cancel" right="Save" onLeft={onClose} onRight={save} /></Sheet>;
}

// List health (js/33): is today's list safe to call, then only what needs you, the weekly error rate, and what passed
const FIX: Record<string, [string, string]> = { "Numbers on today's list not checked against the Do Not Call Register in the last 30 days": ['Not checked against the Do Not Call Register', 'Add the register login in Supabase. It then checks every morning.'],
  'Lead linked to a different home than its address': ['Leads linked to the wrong home', 'Open each lead and fix the address.'] };
const WRONG: Record<string, string> = { sold: 'Sold recently', on_market: 'For sale with another agent', dignam_listed: 'Already listed with Dignam', rented: 'Rented, another agency manages it', rented_dignam: 'Rented, Dignam manages it', recent_buyer: 'Only just bought', wrong_names: 'Names wrong or not a couple', wrong_reason: 'Reason is wrong', other: 'Something else' };
const short = (a: string) => String(a || '').replace(/\s+/g, ' ').replace(/(\d)\/ /, '$1/').replace(/ Street\b/, ' St').replace(/ Road\b/, ' Rd').replace(/ Drive\b/, ' Dr').replace(/ Avenue\b/, ' Ave');
type Need = { lvl: 'stop' | 'fix'; t: string; sub: string; n?: number | null; list?: string[] };
export const loadHealth = () => isDemo() ? Promise.resolve({ rows: { list_size: 1000, data_checked_on: new Date().toISOString().slice(0, 10), safeguards: [{ name: 'Do Not Call numbers taken off', ok: true }, { name: 'Recent sales taken off', ok: true }], data_checks: [{ name: 'Phone numbers that look wrong', level: 'info', n: 0 }], accuracy: [] } } as Raw) : cachedRead<Raw>('health', () => send('list_health', {}));
// what needs her in the list's health, worst first; the row in Settings and the pop up both read it from here
export function healthOf(h: Raw) {
  const dc: Raw[] = h.data_checks || [], needs: Need[] = [];
  dc.filter(x => x.n > 0 && x.level !== 'info').forEach(x => { const [t, sub] = FIX[x.name] || [x.name, x.what || '']; needs.push({ lvl: x.level === 'stop' ? 'stop' : 'fix', t, sub, n: x.n, list: (x.sample || []).map((s: unknown) => typeof s === 'string' ? short(s) : null).filter(Boolean) }); });
  (h.safeguards || []).filter((g: Raw) => !g.ok && !/Do Not Call Register/i.test(g.name)).forEach((g: Raw) => needs.push({ lvl: 'fix', t: g.name, sub: g.what || '', n: g.n }));
  const br: Raw[] = h.breakers || [];
  if (br.length) needs.push({ lvl: 'fix', t: br.every(b => b.detail === 'open lead') ? 'Became leads after the list was made' : "Should not be on today's list", sub: 'Skip them if they come up today.', n: br.length, list: br.map(b => short(b.address) + (b.detail && b.detail !== 'open lead' ? `, ${b.detail}` : '')) });
  const rep = (h.reports || []).filter((r: Raw) => r.reviewed === false);
  if (rep.length) needs.push({ lvl: 'fix', t: `${rep.length} problem${rep.length > 1 ? 's' : ''} you reported, not fixed yet`, sub: '', n: null, list: rep.map((r: Raw) => `${short(r.address)}: ${r.note || WRONG[r.kind] || r.kind}`) });
  needs.sort((a, b) => (a.lvl === 'stop' ? 0 : 1) - (b.lvl === 'stop' ? 0 : 1));
  return { needs, stop: needs.some(x => x.lvl === 'stop'), dc }; }
function HealthSheet({ onClose }: { onClose: () => void }) {
  const [h, setH] = useState<Raw | null>(() => readNow<Raw>('health')?.rows || null), [err, setErr] = useState(''), [openI, setOpenI] = useState(-1), [passOpen, setPassOpen] = useState(false);
  useEffect(() => { loadHealth()
    .then(r => setH(r.rows || {})).catch(e => { if (!readNow('health')) setErr((e as Error).message); }); }, []);
  if (err || !h) return <Sheet title="List health" onClose={onClose}><span {...stylex.props(k.dim)}>{err || 'Checking…'}</span></Sheet>;
  const c = (h.checks || [])[0], { needs, stop, dc } = healthOf(h);
  const passed = [...(h.safeguards || []).filter((g: Raw) => g.ok).map((g: Raw) => g.name), ...dc.filter(x => !x.n && x.level !== 'info').map(x => x.name)];
  const head = stop ? 'Not safe to call yet' : needs.length ? `${needs.length} thing${needs.length > 1 ? 's' : ''} to look at` : "Today's list is safe to call";
  const sub = [h.list_size != null ? `${Number(h.list_size).toLocaleString()} people on the list` : '', c && c.removed ? `${c.removed} taken off this morning` : '', h.data_checked_on ? `checked ${dayMon(h.data_checked_on)}` : ''].filter(Boolean).join(', ');
  const wk: Raw[] = (h.accuracy || []).filter((w: Raw) => w.called > 0).slice(0, 6).reverse();
  return <Sheet title="List health" onClose={onClose}>
    <Bit c={'np-hs np-' + (stop ? 'stop' : needs.length ? 'fix' : 'ok')} {...stylex.props(k.hs, stop ? k.hsStop : needs.length ? k.hsFix : k.hsOk)}><Icon name={needs.length ? 'warn' : 'check'} px={16} /><span><b {...stylex.props(k.block)}>{head}</b><span>{sub}</span></span></Bit>
    {needs.map((x, i) => <div key={i}><B k="row" {...stylex.props(k.row)} onClick={() => x.list?.length && setOpenI(openI === i ? -1 : i)} aria-expanded={x.list?.length ? openI === i : undefined}>
      <Tile {...stylex.props(k.tile, x.lvl === 'stop' ? k.bad : k.warn)}><Icon name="warn" /></Tile><span {...stylex.props(k.grow)}><b {...stylex.props(k.block)}>{x.t}</b>{x.sub && <span {...stylex.props(k.dim)}>{x.sub}</span>}</span>
      {x.n != null && <span {...stylex.props(k.val)}>{Number(x.n).toLocaleString()}</span>}</B>
      {openI === i && <Bit as="ul" c="np-ul" {...stylex.props(k.ul)}>{x.list!.map((l, j) => <li key={j}>{l}</li>)}</Bit>}</div>)}
    {wk.length > 0 && <div {...stylex.props(k.wk)}>{wk.map(w => <div key={w.week} {...stylex.props(k.wkc, w.rate == null ? k.none : w.rate <= 5 ? k.hsOk : w.rate <= 15 ? k.hsFix : k.hsStop)}><b>{w.rate == null ? '' : Math.round(w.rate) + '%'}</b><span>{dayMon(w.week)}</span><span {...stylex.props(k.xs)}>{w.called} called</span></div>)}</div>}
    <B k="row" {...stylex.props(k.row)} onClick={() => setPassOpen(!passOpen)} aria-expanded={passOpen}><Tile {...stylex.props(k.tile, k.win)}><Icon name="check" /></Tile><b {...stylex.props(k.label)}>{passed.length} checks passed</b><span {...stylex.props(k.val)}><Icon name="chev" /></span></B>
    {passOpen && <Bit as="ul" c="np-ul" {...stylex.props(k.ul)}>{passed.map(p => <li key={p}>{p}</li>)}</Bit>}
  </Sheet>;
}

// Taken off the list (js/03 removedSheet, restore2): everyone taken off with Something is wrong or Do not call
function RemovedSheet({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<Raw[] | null>(null);
  const load = () => (isDemo() ? Promise.resolve({ rows: [] }) : send('removed_list', {})).then(r => setRows(r.rows || [])).catch(e => { toast((e as Error).message); setRows([]); });
  useEffect(() => { load(); }, []);
  const why = (t: string) => String(t || '').replace(/^reported: /, '').replace(/^./, ch => ch.toUpperCase());
  const back = async (x: Raw) => { try { await send('restore_removed', { ref: x.ref }); } catch (e) { return toast((e as Error).message); } toast('Back on the list from tomorrow'); load(); };
  return <Sheet title="Taken off the list" onClose={onClose}>
    {rows === null ? <span {...stylex.props(k.dim)}>Loading</span> : !rows.length ? <span {...stylex.props(k.dim)}>Nobody taken off yet</span>
      : <div {...stylex.props(k.list)}>{rows.map(x => <Bit c="np-two" key={x.ref} {...stylex.props(k.item)}><span {...stylex.props(k.grow, k.min)}><b {...stylex.props(k.block, k.ell)}>{people(x.owner_name)[0] || x.street_address || 'Owner unknown'}</b>
        <span {...stylex.props(k.dim, k.block, k.ell)}>{why(x.reason)} · {x.street_address || ''}, {x.suburb || ''} · {x.until ? 'back ' + dayMon(x.until) : 'for good'}</span></span>
        <B k="no" {...stylex.props(k.btn)} onClick={() => back(x)}>Bring back</B></Bit>)}</div>}</Sheet>;
}

// Message templates (js/32): a short list, each opens on its own; fill ins drop in at the cursor
const WHEN = [['now', 'Send now'], ['tomorrow_8am', 'Tomorrow 8am'], ['1w', 'Next week']];
export const niceText = (b: string) => String(b || '').replace(/\{(\w+)\}/g, (m, key) => (FILL.find(x => x[0] === key) || [, m])[1] as string);
export const whenSent = (key: string) => (WHEN.find(w => w[0] === key) || WHEN[0])[1];
const FILL = [['first_name', 'First name'], ['address', 'Address'], ['street', 'Street'], ['suburb', 'Suburb'], ['appt_date', 'Appraisal date'], ['callback_date', 'Call back date']];
// init: opened straight on one message (the new Settings lists them itself), so Back and saving close it
function TemplatesSheet({ rows, reload, onClose, init }: { init?: Raw; rows: Raw[]; reload: () => Promise<void>; onClose: () => void }) {
  const [ed, setEd0] = useState<Raw | null>(init || null), setEd = (v: Raw | null) => v || !init ? setEd0(v) : onClose(), [askNode, ask] = useAsk(), ta = useRef<HTMLTextAreaElement>(null);
  const when = whenSent;
  const nice = niceText;
  const save = async () => { try { if (!isDemo()) await send('save_template', { id: ed!.id || null, name: ed!.name, body: ed!.body, default_delay: ed!.default_delay }); } catch (e) { return toast((e as Error).message); }
    toast(init ? 'Message saved' : ed!.id ? 'Template saved' : 'Template added'); await reload(); setEd(null); };
  const del = async () => { if (!(await ask(init ? 'Delete this message?' : 'Delete this template?', 'Delete'))) return; try { if (!isDemo()) await send('delete_template', { id: ed!.id }); } catch (e) { return toast((e as Error).message); } await reload(); setEd(null); };
  const ins = (txt: string) => { const el = ta.current, v = ed!.body || '', a = el?.selectionStart ?? v.length, b = el?.selectionEnd ?? a; setEd({ ...ed, body: v.slice(0, a) + txt + v.slice(b) });
    requestAnimationFrame(() => { if (el) { el.focus(); el.selectionStart = el.selectionEnd = a + txt.length; } }); };
  if (ed) return <Sheet title={init ? ed.id ? 'Edit message' : 'New message' : ed.id ? 'Edit template' : 'New template'} onClose={onClose} onBack={init ? undefined : () => setEd(null)}>
    <In {...stylex.props(k.in)} placeholder="Name" aria-label="Name" autoComplete="off" value={ed.name} onChange={e => setEd({ ...ed, name: e.target.value })} />
    <Area ref={ta} {...stylex.props(k.in, k.ta)} placeholder="Message" aria-label="Message" value={ed.body} onChange={e => setEd({ ...ed, body: e.target.value })} />
    <Bit c="np-s np-wr" {...stylex.props(k.fills)} aria-label="Add a fill in">{FILL.map(([key, l]) => <button key={key} type="button" {...stylex.props(k.chip)} onMouseDown={e => e.preventDefault()} onClick={() => ins(`{${key}}`)}><Icon name="plus" px={14} />{l}</button>)}</Bit>
    <Bit c="np-s" role="radiogroup" aria-label="Sends" {...stylex.props(k.pair)}>{WHEN.map(([key, l]) => <button key={key} type="button" role="radio" aria-checked={ed.default_delay === key} {...stylex.props(k.btn, k.flex, ed.default_delay === key && k.btnBlue)} onClick={() => setEd({ ...ed, default_delay: key })}>{l}</button>)}</Bit>
    <Foot {...stylex.props(k.pair)}>{ed.id ? <B k="del" type="button" {...stylex.props(k.btn, k.btnRed, k.flex)} onClick={del}>Delete</B> : null}<B k="no" type="button" {...stylex.props(k.btn, k.flex)} onClick={() => setEd(null)}>{init ? 'Cancel' : 'Back'}</B><B k="go" type="button" {...stylex.props(k.btn, k.btnBlue, k.flex)} onClick={save}>{ed.id ? 'Save' : init ? 'Add' : 'Add template'}</B></Foot>
    {askNode}</Sheet>;
  return <Sheet title="Message templates" onClose={onClose}>
    <div {...stylex.props(k.list)}>{rows.map(t => <B k="row" key={t.id} {...stylex.props(k.row)} onClick={() => setEd({ ...t })}><span {...stylex.props(k.grow, k.min)}><b {...stylex.props(k.block, k.ell)}>{t.name || 'Untitled'}</b><span {...stylex.props(k.dim, k.block, k.ell)}>{nice(t.body) || 'No message yet'}</span></span>
      <span {...stylex.props(k.val)}>{when(t.default_delay)}<Icon name="chev" /></span></B>)}</div>
    <Foot only><B k="go" {...stylex.props(k.btn, k.btnBlue)} onClick={() => setEd({ id: 0, name: '', body: '', default_delay: 'now' })}><Icon name="plus" />New template</B></Foot></Sheet>;
}

function SheetsImport({ onClose }: { onClose: () => void }) {
  const [url, setUrl] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const go = async () => { if (!url.trim()) return toast('Paste the Google Sheets link'); setBusy(true); setMsg('Reading the sheet…');
    try { const r = isDemo() ? { added: 0, skipped: 0 } : await send('import_leads_sheet', { url: url.trim() }); setMsg(`${r.added} lead${r.added === 1 ? '' : 's'} added${r.skipped ? `, ${r.skipped} already in Leads` : ''}.`); }
    catch (e) { setMsg((e as Error).message); } finally { setBusy(false); } };
  return <Sheet title="Import leads from Google Sheets" onClose={onClose}>
    <In {...stylex.props(k.in)} placeholder="Sheet link" aria-label="Sheet link" value={url} onChange={e => setUrl(e.target.value)} />
    {msg && <span {...stylex.props(k.dim)} role="status">{msg}</span>}
    <Buttons left="Cancel" right="Import leads" onLeft={onClose} onRight={go} busy={busy} /></Sheet>;
}
function PasswordSheet({ onClose }: { onClose: () => void }) {
  const [a, setA] = useState(''), [b, setB] = useState('');
  const go = async () => { try { await send('change_password', { old: a, new: b }); } catch (e) { return toast((e as Error).message); }
    toast('Password changed. Sign in again.'); wipe(); try { localStorage.removeItem('dp_token'); } catch { /* private */ } setTimeout(() => { location.href = '../index.html'; }, 800); };
  return <Sheet title="Change password" onClose={onClose}>
    <In {...stylex.props(k.in)} type="password" placeholder="Current password" aria-label="Current password" autoComplete="current-password" value={a} onChange={e => setA(e.target.value)} />
    <In {...stylex.props(k.in)} type="password" placeholder="New password, 10 or more characters" aria-label="New password" autoComplete="new-password" value={b} onChange={e => setB(e.target.value)} />
    <Buttons left="Cancel" right="Change password" onLeft={onClose} onRight={go} /></Sheet>;
}

export const k = stylex.create({
  page: { display: 'flex', flexDirection: 'column', gap: { default: space.s4, '@media (max-width: 700px)': 0 }, height: '100%', minHeight: 0, overflowY: 'auto', paddingBottom: space.s5 },
  cols: { display: 'flex', flexDirection: 'column', gap: { default: space.s4, '@media (max-width: 700px)': 0 } },
  col: { display: 'flex', flexDirection: 'column', gap: { default: space.s4, '@media (max-width: 700px)': 0 } },
  sec: { display: 'flex', flexDirection: 'column', gap: { default: '2px', '@media (max-width: 700px)': 0 } },
  sh: { margin: 0, height: { default: '28px', '@media (max-width: 700px)': '44px' }, paddingTop: { default: null, '@media (max-width: 700px)': space.s3 }, position: { default: null, '@media (max-width: 700px)': 'sticky' }, top: 0, zIndex: { default: null, '@media (max-width: 700px)': 2 }, backgroundColor: { default: null, '@media (max-width: 700px)': color.bg }, display: 'flex', alignItems: 'center', paddingInline: { default: space.s4, '@media (max-width: 700px)': space.s5 }, fontSize: { default: size.xs, '@media (max-width: 700px)': size.sm }, fontWeight: { default: 600, '@media (max-width: 700px)': 500 }, color: color.text3 },
  // phones: flat rows with a line between them, the icon on its own (docs/design/phone.md)
  row: { display: 'flex', alignItems: 'center', gap: space.s4, flexShrink: 0, minHeight: '52px', borderWidth: 0, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: size.md,
    width: { default: '100%', '@media (max-width: 700px)': 'calc(100% + 2 * var(--sheet-pad, 0px))' }, marginInline: { default: 0, '@media (max-width: 700px)': 'calc(-1 * var(--sheet-pad, 0px))' }, paddingInline: { default: space.s4, '@media (max-width: 700px)': space.s5 },
    backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': { default: 'transparent', ':hover': color.hover } }, boxShadow: { default: 'none', '@media (max-width: 700px)': `inset 0 -1px 0 ${color.line}` } },
  tile: { width: { default: '32px', '@media (max-width: 700px)': '24px' }, height: '32px', display: 'grid', placeItems: 'center', flexShrink: 0, backgroundColor: { default: color.raised, '@media (max-width: 700px)': 'transparent' } },
  later: { color: color.laterText }, bad: { color: color.badText }, win: { color: color.winText }, accent: { color: color.accentText }, lead: { color: color.leadText }, done: { color: color.doneText }, grey: { color: color.text2 }, warn: { color: color.warnText }, none: { color: color.text3 },
  label: { flexGrow: 1, minWidth: 0, fontWeight: { default: 600, '@media (max-width: 700px)': 500 } },
  val: { display: 'flex', alignItems: 'center', gap: space.s2, color: color.text2, fontSize: size.sm, flexShrink: 0 },
  sw: { position: 'relative', width: '44px', height: '26px', borderRadius: '13px', backgroundColor: color.raised2, flexShrink: 0, transition: 'background-color 150ms ease-out' },
  swOn: { backgroundColor: color.accent },
  knob: { position: 'absolute', top: '3px', left: '3px', width: '20px', height: '20px', borderRadius: '50%', backgroundColor: color.onColour, transition: { default: 'none', '@media (prefers-reduced-motion: no-preference)': 'transform 100ms ease-out' } },
  knobOn: { transform: 'translateX(18px)' },
  ver: { display: 'flex', alignItems: 'center', gap: space.s4, padding: space.s4, backgroundColor: color.surface, boxShadow: `inset 3px 0 0 ${color.accent}` },
  grow: { flexGrow: 1 }, min: { minWidth: 0 }, block: { display: 'block' }, ell: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  dim: { color: color.text2, fontSize: size.sm }, xs: { fontSize: size.xs, opacity: 0.8 },
  btn: { height: { default: '40px', '@media (max-width: 700px)': '44px' }, paddingInline: space.s4, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 },
  btnOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover, '@media (max-width: 700px)': color.accentSoft }, color: { default: color.onColour, '@media (max-width: 700px)': color.selectedText } },
  btnBlue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  btnRed: { backgroundColor: { default: color.bad, ':hover': color.bad }, color: color.onColour },
  flex: { flex: '1 1 0' },
  pair: { display: 'flex', gap: '2px' },
  grid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: space.s3 },
  field: { display: 'flex', flexDirection: 'column', gap: space.s1 },
  in: { height: '44px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark', boxSizing: 'border-box', width: '100%' },
  ta: { height: 'auto', minHeight: '110px', paddingBlock: space.s3, resize: 'none', fieldSizing: 'content', maxHeight: '220px', lineHeight: 1.4 },
  days: { width: '84px', textAlign: 'right' },
  dayRow: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '44px', paddingLeft: space.s4, paddingRight: space.s4, backgroundColor: color.surface, fontSize: size.md },
  fills: { display: 'flex', flexWrap: 'wrap', gap: '2px' },
  chip: { height: { default: '32px', '@media (max-width: 700px)': '40px' }, paddingInline: space.s3, display: 'inline-flex', alignItems: 'center', gap: space.s1, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, cursor: 'pointer', fontFamily: 'inherit' },
  list: { display: 'flex', flexDirection: 'column', gap: '2px', maxHeight: { default: '60vh', '@media (max-width: 700px)': 'none' }, overflowY: { default: 'auto', '@media (max-width: 700px)': 'visible' } },
  item: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s3, paddingLeft: space.s4, backgroundColor: color.surface },
  hs: { display: 'flex', alignItems: 'center', gap: space.s4, padding: space.s4, color: color.onColour, fontSize: size.sm },
  hsOk: { backgroundColor: color.win }, hsFix: { backgroundColor: color.later }, hsStop: { backgroundColor: color.bad },
  ul: { margin: 0, paddingBlock: space.s3, paddingLeft: space.s7, backgroundColor: color.surface, fontSize: size.sm, color: color.text2, lineHeight: 1.6 },
  wk: { display: 'flex', gap: '2px' },
  wkc: { flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px', paddingBlock: space.s3, color: color.onColour, fontSize: size.sm },
});
