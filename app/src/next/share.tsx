// Share, @ in a note and With Adam on the new screens (29 Dec, from the test page Hayden tried first). share.ts has the words
// and does the saving; docs/design/new-screens.md has the rules.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { Icon, Menu, Sheet, SheetRow, useNarrow } from '../ui/parts';
import { Anchored } from '../ui/float';
import { toBox } from '../ui/missed';
import { fmtPh, telTyped } from '../phone';
import type { LeadStore, Raw } from '../live';
import type { Lead } from '../data';
import { In, B, Foot, Two } from './pop';
import { Cal } from './cal';
import { DAY, GROUP, WAY, WHY, askMsg, compose, dayAt, dayIn, dayW, first, noteText, opener, openWay, partsOf, preset, saveMate, sentence, shareSave, short, taskName, useShare, wayOf, waysOf, whysOf, type About, type Mate, type Way, type Why } from '../share';

export const aboutLead = (l: Lead, r: Raw): About => ({ name: l.name, phone: (r.phone as string) || l.phone, address: l.address, suburb: l.suburb, lead: l, raw: r });

// ---- someone to share with ----
type Form = Partial<Mate> & { name: string };
let ask: { m: Form; then?: (m: Mate) => void } | null = null; const hosts = new Set<() => void>();
export function askMate(m: Form, then?: (m: Mate) => void) { ask = { m, then }; hosts.forEach(f => f()); }
export function MateHost() { const [, t] = useState(0); useEffect(() => { const f = () => t(n => n + 1); hosts.add(f); return () => { hosts.delete(f); }; }, []); if (!ask) return null; const a = ask, end = () => { ask = null; t(n => n + 1); };
  return <MateSheet m={a.m} onClose={end} onDone={m => { end(); if (m) a.then?.(m); }} />; }
export function MateSheet({ m, onClose, onBack, onDone }: { m: Form; onClose: () => void; onBack?: () => void; onDone: (m: Mate | null) => void }) {
  const [f, setF] = useState({ name: m.name || '', job: m.job || '', phone: fmtPh(m.phone || '') || m.phone || '', email: m.email || '', outside: !!m.outside }), [busy, setBusy] = useState(false), [sure, setSure] = useState(false);
  const set = (k: 'name' | 'job' | 'email') => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  async function save(archived?: boolean) { if (!f.name.trim()) return toBox('Name'); setBusy(true); const r = await saveMate({ ...m, ...f, name: f.name.trim(), by: m.by && (m.by === 'email' ? f.email : f.phone) ? m.by : f.phone ? 'text' : f.email ? 'email' : 'text', archived }); setBusy(false); if (r) onDone(archived ? null : r); }
  const enter = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); save(); } };
  return <Sheet title={m.id ? m.name : 'Add someone'} onClose={onClose} onBack={onBack}>
    <Two><In aria-label="Name" placeholder="Name" autoFocus={!m.name} value={f.name} onChange={set('name')} onKeyDown={enter} /><In aria-label="What they do" placeholder="What they do" value={f.job} onChange={set('job')} onKeyDown={enter} />
      <In aria-label="Phone" placeholder="Phone" autoFocus={!!m.name} inputMode="tel" value={f.phone} onChange={e => setF({ ...f, phone: telTyped(e) })} onKeyDown={enter} /><In aria-label="Email" placeholder="Email" inputMode="email" value={f.email} onChange={set('email')} onKeyDown={enter} /></Two>
    <label className="np-k"><input type="checkbox" checked={f.outside} onChange={e => setF({ ...f, outside: e.target.checked })} />Not from our office</label>
    <Foot cancel={m.id ? undefined : onBack || onClose}>{m.id && <B k="del" disabled={busy} onClick={() => sure ? save(true) : setSure(true)}>{sure ? 'Press again to remove' : 'Remove'}</B>}<B disabled={busy} onClick={() => save()}>{m.id ? 'Save' : 'Add'}</B></Foot></Sheet>; }

// ---- who it's for: our office first, then people outside it ----
function Who({ at, on, onPick, onClose }: { at: HTMLElement; on: Mate | null; onPick: (m: Mate | null, name?: string) => void; onClose: () => void }) {
  const { people } = useShare(), narrow = useNarrow(), [q, setQ] = useState(''), [hi, setHi] = useState(-1), t = q.trim().toLowerCase(), hit = [...people, GROUP].filter(p => !t || p.name.toLowerCase().includes(t)), ins = hit.filter(p => !p.outside), out = hit.filter(p => p.outside), rows: (Mate | null)[] = [...ins, ...out, null];
  const row = (p: Mate | null) => { const i = rows.indexOf(p); return p ? <button key={p.id} type="button" className="np-i" role="option" aria-selected={on?.id === p.id} data-on={on?.id === p.id || undefined} data-highlighted={i === hi || undefined} onClick={() => onPick(p)}><span>{p.name}</span><em>{p === GROUP ? 'WhatsApp' : p.job}</em></button>
    : <button key="+" type="button" className="np-i" data-highlighted={i === hi || undefined} onClick={() => onPick(null, q.trim())}><Icon name="plus" px={16} /><span>{t ? `Add ${q.trim()}` : 'Add someone'}</span></button>; };
  return <Anchored at={at} plain title="Who" label="Who" width={Math.max(300, at.offsetWidth)} onClose={onClose}><div className="np-menu np-full np-drop" onKeyDown={e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setHi((hi + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length); } else if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') { e.preventDefault(); const p = rows[Math.max(0, hi)]; onPick(p, q.trim()); } }}>
    <input className="np-find" autoFocus={!narrow} value={q} placeholder="Name" aria-label="Find someone" autoComplete="off" onChange={e => { setQ(e.target.value); setHi(e.target.value ? 0 : -1); }} />
    <div className="np-ls" role="listbox">{ins.length > 0 && <div className="np-gl">Our office</div>}{ins.map(row)}{out.length > 0 && <div className="np-gl">Outside</div>}{out.map(row)}</div><div className="np-more1">{row(null)}</div></div></Anchored>; }

// ---- the box ----
export function ShareSheet({ a, store, onClose }: { a: About; store: LeadStore | null; onClose: () => void }) {
  useShare(); const narrow = useNarrow(), whys = whysOf(a), [who, setWho] = useState<Mate | null>(null), [why, setWhy] = useState<Why>(a.lead?.role === 'Buyer' ? 'home' : whys[0]), [due, setDue] = useState<string | null>(dayAt(1)), [ok, setOk] = useState(false);
  const [on, setOn] = useState(() => preset(a, null, why)), start = compose(a, opener(a, null, why, due), on), [msg, setMsg] = useState(start), made = useRef(start), said = useRef(opener(a, null, why, due));
  const [at, setAt] = useState<{ el: HTMLElement; k: 'who' | 'why' | 'day' } | null>(null), [form, setForm] = useState<{ name: string; m?: Mate } | null>(null), [ph, setPh] = useState(''), [em, setEm] = useState('');
  const parts = useMemo(() => partsOf(a), [a]);   // eslint-disable-line react-hooks/exhaustive-deps
  // the message follows what's picked until it's been typed in; after that only the first line follows
  function redo(m: Mate | null, w: Why, d: string | null, keepOn?: string[]) { const dd = w === 'fyi' || m === GROUP ? null : d || dayAt(1), o = opener(a, m, w, dd), nx = keepOn || preset(a, m, w); setWho(m); setWhy(w); setDue(dd);
    if (msg === made.current) { const t = compose(a, o, nx); setOn(nx); setMsg(t); made.current = t; } else { const t = msg.includes(said.current) ? msg.replace(said.current, () => o) : msg; setMsg(t); setOn(parts.filter(x => t.includes(x.text)).map(x => x.k)); } said.current = o; }
  function flip(k: string) { const x = parts.find(p => p.k === k)!, off = on.includes(k), nx = off ? on.filter(y => y !== k) : [...on, k]; setOn(nx);
    if (msg === made.current) { const t = compose(a, said.current, nx); setMsg(t); made.current = t; } else if (off) setMsg(msg.replace('\n' + x.text, () => '')); else { const i = msg.lastIndexOf('\n\n'); setMsg(i < 0 ? msg + '\n' + x.text : msg.slice(0, i) + '\n' + x.text + msg.slice(i)); } }
  const pick = (m: Mate | null, name?: string) => { setAt(null); if (!m) return setForm({ name: name || '' }); setOk(false); setPh(''); setEm(''); redo(m, m === GROUP && !['home', 'buyer', 'ask'].includes(why) ? (a.home ? 'buyer' : a.lead?.buy && a.lead.role === 'Buyer' ? 'home' : 'ask') : why, due); };
  // nobody's number saved yet: it's typed right here and kept for next time
  const bare = !!who && who !== GROUP && !who.phone && !who.email, mate = who && bare ? { ...who, phone: ph || null, email: em || null } : who, ways = who ? waysOf(mate!) : [], ready = !!who && ways.length > 0 && (!who.outside || who === GROUP || ok || !!a.home) && !!msg.trim();
  async function go(way: Way) { let m = mate!; if (bare) { const r = await saveMate({ ...m, by: way }); if (!r) return; m = r; }
    const name = m === GROUP ? 'a group chat' : m.name, task = m === GROUP ? '' : taskName(a, why), text = msg.trim(); onClose();
    shareSave(store, { kind: 'share', lead: a.lead, home: a.home, mate: m, who: name, why, due: task ? due : null, by: way, about: a.name, note: a.lead ? noteText(`Shared with ${name}`, WHY[why], task ? due : null, way, text) : undefined, tasks: task ? [{ name: task, who: name }] : [] }, `Shared with ${m === GROUP ? 'a group chat' : short(name)}`);
    openWay(m, way, text, a.name + (a.address && !a.home ? ', ' + a.address : '')); }
  if (form) return <MateSheet m={form.m || { name: form.name }} onClose={onClose} onBack={() => setForm(null)} onDone={m => { setForm(null); if (m) pick(m); else redo(null, why, due); }} />;
  const days = (narrow ? [0, 1, 2] : [0, 1, 2, 3]).map(dayAt), far = !!due && !days.includes(due);
  return <Sheet title={`Share ${a.name}`} w={460} onClose={onClose}>
    <Two><div className="np-ro"><button type="button" className={'np-c np-pick' + (who ? '' : ' np-none')} aria-label={`Who: ${who?.name || 'not picked'}. Change`} aria-haspopup="listbox" onClick={e => setAt({ el: e.currentTarget, k: 'who' })}><small>Who</small>{who && <span>{who.name}</span>}<Icon name="down" px={16} /></button></div>
      <div className="np-ro"><button type="button" className="np-c np-pick" aria-label={`What for: ${WHY[why]}. Change`} aria-haspopup="menu" onClick={e => setAt({ el: e.currentTarget, k: 'why' })}><small>What for</small><span>{WHY[why]}</span><Icon name="down" px={16} /></button></div>
      {bare && <><In aria-label={`${first(who!.name)}'s phone`} placeholder="Phone" inputMode="tel" value={ph} onChange={e => setPh(telTyped(e))} /><In aria-label={`${first(who!.name)}'s email`} placeholder="Email" inputMode="email" value={em} onChange={e => setEm(e.target.value)} /></>}</Two>
    {due && <div role="group" aria-label="By when" className="np-s">{days.map(d => <button key={d} type="button" aria-pressed={due === d} onClick={() => redo(who, why, d, on)}>{dayW(d)}</button>)}<button type="button" aria-pressed={far} aria-haspopup="dialog" onClick={e => setAt({ el: e.currentTarget, k: 'day' })}>{far ? dayW(due) : 'Other'}</button></div>}
    {parts.length > 0 && <div className="np-on" role="group" aria-label="What to include">{parts.map(x => <button key={x.k} type="button" aria-pressed={on.includes(x.k)} onClick={() => flip(x.k)}><i />{x.label}</button>)}</div>}
    <label className="np-c np-t np-w np-say"><textarea aria-label="Message" placeholder=" " value={msg} onChange={e => setMsg(e.target.value)} /><small>Message</small></label>
    {who?.outside && who !== GROUP && !a.home && <label className="np-k"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} />{first(a.name)} said yes to being passed on</label>}
    <Foot>{(ways.length ? ways : ['text' as Way]).map((w, i, x) => <B key={w} k={i === x.length - 1 ? 'go' : 'no'} disabled={!ready} onClick={() => go(w)}>{WAY[w]}</B>)}</Foot>
    {at?.k === 'who' && <Who at={at.el} on={who} onPick={pick} onClose={() => setAt(null)} />}
    {at?.k === 'why' && <Menu at={at.el} items={[...whys.map(w => ({ v: w as string, label: WHY[w], on: w === why })), ...(who && who !== GROUP ? [{ v: 'mate', label: `Change ${first(who.name)}'s details`, line: true }] : [])]} onClose={() => setAt(null)} onPick={v => { setAt(null); if (v === 'mate') setForm({ name: who!.name, m: who! }); else redo(who, v as Why, due); }} />}
    {at?.k === 'day' && <Cal quick at={at.el} label="By when" day={due || undefined} min={dayAt(0)} onClose={() => setAt(null)} onGo={v => { setAt(null); redo(who, why, v, on); }} />}</Sheet>; }

// ---- with another agent ----
export function WithChip({ l, store }: { l: Lead; store: LeadStore }) { const [at, setAt] = useState<HTMLElement | null>(null); if (!l.with) return null; const w = l.with;
  return <><button className="n-chip" aria-haspopup="menu" aria-label={`With ${w}. Change`} onClick={e => setAt(e.currentTarget)}><i style={{ background: 'var(--p-leadText)' }} />With {short(w)}</button>
    {at && <Menu at={at} items={[{ v: 'back', label: 'Take back' }]} onClose={() => setAt(null)} onPick={() => { setAt(null); shareSave(store, { kind: 'back', lead: l, who: w, note: `Taken back from ${w}` }, 'Back with you'); }} />}</>; }

// ---- @ in a note, or in a new task ----
type Send = { m: Mate; way: Way; msg: string };
export function useAt({ value, set, box, about, end }: { end?: ReactNode; value: string; set: (v: string) => void; box: RefObject<HTMLTextAreaElement | HTMLInputElement | null>; about: About | null }) {
  const { people } = useShare(), mates = useMemo(() => people.filter(p => !p.outside), [people]), [due, setDue] = useState<string | null>(null), [by, setBy] = useState<Way | 'none' | null>(null), [skip, setSkip] = useState(false), [sel, setSel] = useState(0), [shut, setShut] = useState(''), [caret, setCaret] = useState(0), [at, setAt] = useState<{ el: HTMLElement; k: 'due' | 'by' } | null>(null), [list, setList] = useState<Send[] | null>(null);
  useEffect(() => { if (!value.trim()) { setDue(null); setBy(null); setSkip(false); setShut(''); } }, [value]);
  useEffect(() => { const f = () => { const b = box.current; if (b && document.activeElement === b) setCaret(b.selectionStart || 0); }; f(); document.addEventListener('selectionchange', f); return () => document.removeEventListener('selectionchange', f); }, [value, box]);
  // the longest names first, so @Adam Cole is never read as @Adam
  const toks = useMemo(() => mates.map(m => ({ m, t: short(m.name) })).sort((x, y) => y.t.length - x.t.length), [mates]);
  const found = useMemo(() => { const out: { m: Mate; t: string }[] = []; let v = value; for (const x of toks) { const re = new RegExp('@' + x.t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\w])', 'gi'); if (re.test(v)) { out.push(x); v = v.replace(re, ''); } } return out.sort((x, y) => value.toLowerCase().indexOf('@' + x.t.toLowerCase()) - value.toLowerCase().indexOf('@' + y.t.toLowerCase())); }, [value, toks]);
  const caps = skip ? [] : found.map(x => x.m), day = due || dayIn(value) || dayAt(1), way = by || (caps[0] ? wayOf(caps[0]) || 'none' : 'none');
  const typing = /(?:^|\s)@([\w' ]{0,24})$/.exec(value.slice(0, caret)), q = typing?.[1].toLowerCase() ?? '', opts = typing && shut !== typing[0] && document.activeElement === box.current && !found.some(x => q.startsWith(x.t.toLowerCase())) ? mates.filter(m => m.name.toLowerCase().startsWith(q) || m.name.toLowerCase().split(' ').some(w => w.startsWith(q))) : [], hi = Math.min(sel, opts.length - 1);
  // the cursor goes to its place with the words, never a moment later, or it would jump back while someone is typing
  const want = useRef<number | null>(null); useLayoutEffect(() => { const b = box.current, c = want.current; if (c == null || !b) return; want.current = null; b.focus(); b.setSelectionRange(c, c); setCaret(c); }, [value, box]);
  const put = (v: string, c: number) => { want.current = c; set(v); };
  const choose = (m: Mate) => { const caret = box.current?.selectionStart ?? value.length, i = value.slice(0, caret).lastIndexOf('@'), a = value.slice(0, i) + '@' + short(m.name) + ' '; put(a + value.slice(caret).replace(/^ /, ''), a.length); setSel(0); setBy(null); };
  const start = () => { const b = box.current, c = b ? (document.activeElement === b ? b.selectionStart || 0 : value.length) : 0, a = value.slice(0, c), n = a + (a && !/\s$/.test(a) ? ' @' : '@'); setShut(''); put(n + value.slice(c), n.length); };
  const onKey = (e: KeyboardEvent): boolean => { if (!opts.length) return false; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setSel((hi + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length); return true; }
    if ((e.key === 'Enter' && !e.metaKey && !e.ctrlKey) || e.key === 'Tab') { e.preventDefault(); choose(opts[hi]); return true; } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setShut(typing![0]); return true; } return false; };
  // names in blue, the day in amber, drawn behind the box
  const mir = useMemo((): ReactNode => { if (!found.length) return <div className="n-mir" aria-hidden="true">{value}{'\n'}</div>; const re = new RegExp('(' + found.map(x => '@' + x.t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi'); let dayed = false;
    return <div className="n-mir" aria-hidden="true">{value.split(re).map((s, i) => { if (i % 2) return <b key={i}>{s}</b>; const d = !dayed && DAY.exec(s); if (!d) return s; dayed = true; return <span key={i}>{s.slice(0, d.index)}<i>{d[0]}</i>{s.slice(d.index + d[0].length)}</span>; })}{'\n'}</div>; }, [value, found]);
  // the words behind the box scroll with it
  useEffect(() => { const b = box.current, f = () => { const m = b?.parentElement?.querySelector('.n-mir'); if (m && b) m.scrollTop = b.scrollTop; }; f(); b?.addEventListener('scroll', f); return () => b?.removeEventListener('scroll', f); }, [value, box]);
  function save(store: LeadStore | null) { const v = value.trim(), say = sentence(v, found.map(x => x.t)), names = caps.map(m => m.name), who = names.join(' and '), l = about?.lead;
    const sends = way === 'none' ? [] : caps.map(m => ({ m, way: waysOf(m).includes(way) ? way : wayOf(m) })).filter((x): x is { m: Mate; way: Way } => !!x.way).map(x => ({ ...x, msg: askMsg(about, x.m, say, day) }));
    const one = sends.length === 1 ? sends[0] : null, how = sends.length ? sends[0].way : null;
    shareSave(store, { kind: 'task', lead: l, mate: caps[0], who, due: day, by: how, about: about?.name, note: l ? noteText(`Task for ${who}`, found.reduce((s, x) => s.replace(new RegExp('@(?=' + x.t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'), ''), v), day, how, one?.msg || sends[0]?.msg) : undefined, tasks: names.map(n => ({ name: say, who: n })) }, `Task for ${caps.map(m => short(m.name)).join(' and ')}`);
    set(''); if (one) openWay(one.m, one.way, one.msg, about?.name || 'Task'); else if (sends.length) setList(sends); }
  const pops = <>{opts.length > 0 && <div className="n-sug"><div className="np-menu" role="listbox" aria-label="Agents">{opts.map((m, i) => <button key={m.id} type="button" className="np-i" role="option" aria-selected={i === hi} data-highlighted={i === hi || undefined} onMouseDown={e => e.preventDefault()} onClick={() => choose(m)}><span>{m.name}</span><em>{m.job}</em></button>)}</div></div>}
    {caps.length > 0 && <div className="n-set"><b>Task for {caps.map(m => short(m.name)).join(' and ')}</b><button type="button" className="n-chip" aria-haspopup="dialog" aria-label={`By ${dayW(day)}. Change`} onClick={e => setAt({ el: e.currentTarget, k: 'due' })}>{dayW(day)}</button>
      {caps.length === 1 && !wayOf(caps[0]) ? <button type="button" className="n-chip" onClick={() => askMate(caps[0])}>Add {short(caps[0].name)}'s number</button> : <button type="button" className="n-chip" aria-haspopup="menu" aria-label={`${way === 'none' ? "Don't send" : WAY[way]}. Change`} onClick={e => setAt({ el: e.currentTarget, k: 'by' })}>{way === 'none' ? "Don't send" : WAY[way]}</button>}
      {end || <button type="button" className="n-ic" aria-label="No task, only a note" data-tip="Only a note" onClick={() => { setSkip(true); box.current?.focus(); }}><Icon name="x" px={16} /></button>}</div>}
    {at?.k === 'due' && <Cal quick at={at.el} label="By when" day={day} min={dayAt(0)} onClose={() => setAt(null)} onGo={v => { setAt(null); setDue(v); }} />}
    {at?.k === 'by' && <Menu at={at.el} items={[...waysOf(caps[0]).slice().reverse().map(w => ({ v: w as string, label: WAY[w], on: w === way })), { v: 'none', label: "Don't send", on: way === 'none' }]} onClose={() => setAt(null)} onPick={v => { setAt(null); setBy(v as Way | 'none'); }} />}
    {list && <Sheet title="Send to each of them" list onClose={() => setList(null)}>{list.map(x => <SheetRow key={x.m.id} icon="send" title={`${WAY[x.way]} ${short(x.m.name)}`} chev onClick={() => { openWay(x.m, x.way, x.msg, about?.name || 'Task'); setList(list.length > 1 ? list.filter(y => y !== x) : null); }} />)}</Sheet>}</>;
  return { caps, save, pops, day, bar: { mir, onKey, start } }; }
