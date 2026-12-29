// Settings, the new look (29 Dec). Five groups on the left, each with what it's set to now; what you pick is on the right and
// is changed right there: a number saves when you leave its box, with Undo. A pop up is only for a job with steps (an
// import, a message, the password). Every group fits one screen. The jobs themselves live in Settings.tsx.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, Menu } from '../ui/parts';
import { PhonePage } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import { isDemo, send, toast, type Raw } from '../live';
import { people } from '../calls/logic';
import { readNow } from '../reads';
import { setNext } from '../next/look';
import { INT } from '../integrations';
import { IntegrationsPage } from './Integrations';
import { RET, dayMon, healthOf, loadHealth, saveSettings, t12, weightsPlain, whenSent, niceText, type Open } from './Settings';

type P = { s: Raw; ready: boolean; ad: boolean; flip: () => void; onGo: (to: 'booked' | 'scheduled') => void; setOpen: (o: Open) => void; edit: (t: Raw) => void; tpl: Raw[] | null; pend?: Raw; vote: (yes: boolean) => void; regen: () => void; signOut: () => void; calls: string; intOn: string; saved: (v: Raw) => void };
const GROUPS = ['Calls', 'List', 'Texts', 'Connections', 'App'] as const; type G = typeof GROUPS[number];
const keep: { g: G } = { g: 'Calls' };
const TIMES = Array.from({ length: 33 }, (_, i) => `${String(6 + (i >> 1)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

const Go = ({ label, value, tone, onClick }: { label: string; value?: ReactNode; tone?: 'ok' | 'fix' | 'stop'; onClick: () => void }) => <button className="se-r" onClick={onClick}><b>{label}</b><span data-tone={tone}>{value}</span><Icon name="chev" px={16} /></button>;
const Sw = ({ label, on, onClick, off }: { label: string; on: boolean; onClick: () => void; off?: boolean }) => <button className="se-r" role="switch" aria-checked={on} disabled={off} onClick={onClick}><b>{label}</b><i className="np-sw" /></button>;

export function NextSettings(p: P) { const narrow = useNarrow(), { s } = p, [g, setG0] = useState<G | ''>(narrow ? '' : keep.g), setG = (v: G | '') => { if (v) keep.g = v; setG0(v); }, size = (+s.seller_list_size || 0) + (+s.landlord_list_size || 0);
  const now: Record<G, string> = { Calls: `${s.daily_target ?? 100} a day`, List: p.pend ? 'A better order is ready' : size ? `${size.toLocaleString()} people` : '', Texts: s.quiet_start ? `${t12(s.quiet_start)} to ${t12(s.quiet_end)}` : '', Connections: p.intOn, App: 'Import, colours, password' };
  const menu = <nav aria-label="Settings">{GROUPS.map(x => <button key={x} aria-current={g === x ? 'page' : undefined} data-new={x === 'List' && p.pend ? '' : undefined} onClick={() => setG(x)}><b>{x}</b><span>{now[x]}</span>{narrow && <Icon name="chev" px={16} />}</button>)}</nav>;
  const pane = g && <Pane key={g} g={g} {...p} />;
  if (narrow) return <div className="n se se-ph">{menu}{g && <PhonePage title={g} label={g} onBack={() => setG('')}><div className="n se-p">{pane}</div></PhonePage>}</div>;
  return <div className="n se">{menu}<section className="se-p" aria-label={g || undefined}>{pane}</section></div>; }

function Pane({ g, s, ready, ad, flip, onGo, setOpen, edit, tpl, pend, vote, regen, signOut, calls, saved }: P & { g: G }) {
  const put = async (values: Raw, was: Raw, msg: string) => { if (!await saveSettings(values, '')) return false; saved(values);
    toast(msg, { label: 'Undo', run: () => { void saveSettings(was, 'Put back').then(ok => { if (ok) saved(was); }); } }); return true; };
  // a blank or a word is never saved, it goes back to what it was; nothing can be typed until the real settings are in
  const num = (key: string, label: string, o: { min: number; max?: number; step?: number; d?: number; pct?: boolean; msg?: (v: number) => string }) => <Num key={key} label={label} ready={ready} min={o.min} max={o.max} step={o.step} value={s[key] == null ? o.d : o.pct ? Math.round(s[key] * 100) : +s[key]} save={(v, was) => put({ [key]: o.pct ? v / 100 : v }, { [key]: o.pct ? was / 100 : was }, o.msg ? o.msg(v) : `${label.replace(', %', '')}: ${v.toLocaleString()}${o.pct ? '%' : ''}`)} />;
  if (g === 'Calls') return <><Sw label="Auto dial next" on={ad} onClick={flip} />{num('daily_target', 'Calls a day', { min: 1, step: 1, d: 100 })}{num('target_rate', 'Appraisals per 100 calls', { min: 0.5, step: 0.5, d: 3 })}
    <Go label="Booked call backs" onClick={() => onGo('booked')} /><Go label="Call history" value={calls} onClick={() => setOpen('calls')} />
    <h3>Days until someone comes back</h3>{RET.map(([key, label, d]) => num(key, label, { min: 1, step: 1, d, msg: v => `${label}: ${v} day${v === 1 ? '' : 's'}, from tomorrow's list` }))}</>;
  if (g === 'List') return <>{pend && <div className="se-r se-up"><span><b>A better call order is ready</b><small>{weightsPlain(pend)}</small></span><button className="np-b np-no" onClick={() => vote(false)}>Not now</button><button className="np-b np-go" onClick={() => vote(true)}>Use it</button></div>}
    {num('seller_list_size', 'Sellers', { min: 0, step: 1 })}{num('landlord_list_size', 'Landlords', { min: 0, step: 1 })}{num('control_pct', 'Picked at random, %', { min: 0, max: 50, step: 1, pct: true, d: 0 })}
    <Sw label="Only numbers checked for Do Not Call" off={!ready} on={!!s.require_dncr_wash} onClick={() => { const v = !s.require_dncr_wash; void put({ require_dncr_wash: v }, { require_dncr_wash: !v }, v ? 'Only checked numbers' : 'Every number is allowed'); }} />
    <Health onClick={() => setOpen('health')} /><div className="se-r"><b>Rebuild today's list</b><button className="se-b" onClick={regen}>Rebuild</button></div><Removed /></>;
  if (g === 'Texts') return <><Hours s={s} ready={ready} put={put} /><Go label="Scheduled and sent" onClick={() => onGo('scheduled')} />
    <h3>Messages<button className="n-ic" aria-label="New message" data-tip="New message" onClick={() => edit({ id: 0, name: '', body: '', default_delay: 'now' })}><Icon name="plus" px={18} /></button></h3>
    {tpl?.map(t => <button className="se-r se-two" key={t.id} onClick={() => edit({ ...t })}><span><b>{t.name || 'Untitled'}</b><small>{niceText(t.body) || 'No message yet'}</small></span><span>{whenSent(t.default_delay)}</span><Icon name="chev" px={16} /></button>)}</>;
  if (g === 'Connections') return <IntegrationsPage bare onBack={() => {}} onPhone={() => setOpen('phone')} onMac={() => setOpen('mac')} leads={INT.leads} />;
  return <><h3>Bring people in</h3><Go label="A file" onClick={() => setOpen('import')} /><Go label="Google Sheets" onClick={() => setOpen('sheets')} /><Go label="iD4me check" onClick={() => setOpen('id4me')} />
    <h3>Look</h3><Go label="Colours" onClick={() => dispatchEvent(new Event('v2colours'))} /><Sw label="New screens" on onClick={() => { setNext(false); toast('Back to the old screens'); }} /><Go label="Old version" onClick={() => { location.href = '../index.html?old=1' + (isDemo() ? '#demo' : ''); }} />
    <h3>Account</h3><Go label="Change password" onClick={() => setOpen('pw')} /><Go label="Sign out" onClick={signOut} /></>; }

function Num({ label, value, save, ready, min, max, step }: { label: string; value?: number; save: (v: number, was: number) => Promise<boolean>; ready: boolean; min: number; max?: number; step?: number }) {
  const [v, setV] = useState(value == null ? '' : String(value)), typing = useRef(false), busy = useRef(false);
  useEffect(() => { if (!typing.current) setV(value == null ? '' : String(value)); }, [value]);
  const done = async () => { typing.current = false; const was = value ?? 0, x = v.trim() === '' || !isFinite(+v) ? null : Math.min(max ?? 1e6, Math.max(min, step === 1 ? Math.round(+v) : +v));
    if (x == null || x === value || busy.current) return setV(value == null ? '' : String(value)); setV(String(x)); busy.current = true; const ok = await save(x, was); busy.current = false; if (!ok) setV(String(was)); };
  return <label className="se-r"><b>{label}</b><input className="se-n" aria-label={label} type="number" inputMode="decimal" min={min} max={max} step={step} disabled={!ready || value == null} value={v} onFocus={e => { typing.current = true; e.target.select(); }} onChange={e => setV(e.target.value)} onBlur={done} onWheel={e => e.currentTarget.blur()}
    onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.stopPropagation(); typing.current = false; busy.current = true; setV(value == null ? '' : String(value)); e.currentTarget.blur(); setTimeout(() => { busy.current = false; }); } }} /></label>; }

function Hours({ s, ready, put }: { s: Raw; ready: boolean; put: (v: Raw, was: Raw, msg: string) => Promise<boolean> }) { const [at, setAt] = useState<{ el: HTMLElement; key: string } | null>(null), a = String(s.quiet_start || '08:00').slice(0, 5), b = String(s.quiet_end || '20:00').slice(0, 5);
  const btn = (key: string, v: string, l: string) => <button className="se-b" aria-haspopup="menu" aria-label={`${l}: ${t12(v)}`} disabled={!ready} onClick={e => setAt({ el: e.currentTarget, key })}>{t12(v)}</button>, start = at?.key === 'quiet_start', cur = start ? a : b;
  return <div className="se-r"><b>Texts go out between</b>{btn('quiet_start', a, 'Texts from')}<em>and</em>{btn('quiet_end', b, 'Texts until')}
    {at && <Menu at={at.el} items={TIMES.filter(t => start ? t < b : t > a).map(t => ({ v: t, label: t12(t), on: t === cur }))} onClose={() => setAt(null)} onPick={v => { const key = at.key; setAt(null); if (v !== cur) void put({ [key]: v }, { [key]: cur }, key === 'quiet_start' ? `Texts from ${t12(v)}` : `Texts until ${t12(v)}`); }} />}</div>; }

function Health({ onClick }: { onClick: () => void }) { const [h, setH] = useState<Raw | null>(() => readNow<Raw>('health')?.rows || null), [bad, setBad] = useState(false);
  useEffect(() => { loadHealth().then(r => setH(r.rows || {})).catch(() => setBad(true)); }, []);
  const x = h && healthOf(h); return <Go label="Today's list" value={x ? x.stop ? 'Not safe to call yet' : x.needs.length ? `${x.needs.length} to look at` : 'Safe to call' : bad ? "Couldn't check" : 'Checking'} tone={!x ? undefined : x.stop ? 'stop' : x.needs.length ? 'fix' : 'ok'} onClick={onClick} />; }

function Removed() { const [rows, setRows] = useState<Raw[] | null>(null), [bad, setBad] = useState(false);
  const load = () => (isDemo() ? Promise.resolve({ rows: DEMO_OFF }) : send('removed_list', {})).then(r => { setRows(r.rows || []); setBad(false); }).catch(() => { setBad(true); }); useEffect(() => { load(); }, []);
  const why = (t: string) => String(t || '').replace(/^reported: /, '').replace(/^./, c => c.toUpperCase());
  const back = async (x: Raw) => { try { if (!isDemo()) await send('restore_removed', { ref: x.ref }); } catch (e) { return toast((e as Error).message); } toast('Back on the list from tomorrow'); setRows(r => (r || []).filter(y => y.ref !== x.ref)); if (!isDemo()) load(); };
  return <><h3>Taken off the list</h3>{rows?.map(x => <div className="se-r se-two" key={x.ref}><span><b>{people(x.owner_name)[0] || x.street_address || 'Owner unknown'}</b><small>{[why(x.reason), [x.street_address, x.suburb].filter(Boolean).join(', '), x.until ? 'back ' + dayMon(x.until) : ''].filter(Boolean).join(' · ')}</small></span><button className="se-b" onClick={() => back(x)}>Bring back</button></div>)}
    {(bad || (rows && !rows.length)) && <p className="se-none">{bad ? "Couldn't load them" : 'Nobody'}</p>}</>; }
const DEMO_OFF: Raw[] = [{ ref: 'd1', owner_name: 'Tony Example', reason: 'reported: sold', street_address: '3 Demo St', suburb: 'Bulli' }, { ref: 'd2', owner_name: 'Mary Sample', reason: 'do not call', street_address: '18 Sample Rd', suburb: 'Thirroul' }];
