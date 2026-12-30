// The shared pieces of the new screens (28 Dec): list rows, groups, the timeline, the notes bar, results, facts and the
// house side. Look and sizes are in next.css; what each one does is the live app's own code, handed in.
import { exact, soldOf } from '../sold';
import { shortAddr } from '../calls/openhomes';
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Icon, Menu } from '../ui/parts';
import { Files, pick, withPhones } from '../ui/notes';
import { TagPicker } from '../ui/pickers';
import { flow } from '../ui/motion';
import { isPhone } from '../ui/stack';
import { useStay } from '../ui/keep';
import { ageOf, onDay, toast, type LeadStore, type Raw } from '../live';
import { TYPES } from '../ui/details';
import { saveTags, setRoleOf, tagsOf } from '../ui/leadacts';
import { LABEL, TONE, aerialUrl, dayMon, extraFacts, mapsUrl, monShort, sales, timeline, yrsSince } from '../calls/logic';
import { svDate, svGet } from '../calls/streetview';
import { BlockView, LotLines } from '../ui/block';
import type { Lead, Note } from '../data';
import type { NoteFile } from '../notefiles';
export { shortAddr } from '../calls/openhomes';

export type Tone = 'nothing' | 'bad' | 'later' | 'lead' | 'win' | 'plain';
export const tint = (t: Tone) => t === 'plain' ? 'var(--p-text3)' : `var(--p-${t}Text)`;
const dot = (c: string) => ({ '--c': c }) as CSSProperties;
export const ROLE_DOT: Record<string, string> = { Seller: tint('later'), Buyer: tint('lead'), 'Buying and selling': tint('nothing') };
export const roleDot = (r: string) => ROLE_DOT[r] || tint('plain');
export const roleRows = (now: string) => TYPES.map(([v, label]) => ({ v, label, dot: roleDot(label), on: label === now }));
export type Chip = { label: string; dot: string; n?: number; quiet?: boolean };   // n: a count, shown as a number and a word instead of a chip
export const chipsOf = (l?: Lead): Chip[] => !l ? [] : [...(l.with ? [{ label: `With ${l.with.split(' ')[0]}`, dot: tint('lead') }] : []), { label: l.role, dot: roleDot(l.role) }, ...(l.send ? [{ label: l.send === 1 ? '1 home to send' : `${l.send} homes to send`, dot: tint('lead') }] : []), ...(l.tags || []).map(t => ({ label: t, dot: tint('win') }))];

// the search icon that opens into a box: the same one, moving the same way, everywhere (Hayden, 29 Dec)
// a filter that is on always says so, and one press takes it off (docs/memory-rules.md)
export const ClearFilter = ({ onClick }: { onClick: () => void }) => <button className="n-clr" onClick={onClick}>Clear filter</button>;
export function FindBox({ label, value, onChange, px = 18 }: { label: string; value: string; onChange: (v: string) => void; px?: number }) {
  return <label className="n-find" data-on={value ? '' : undefined} data-tip={label}><Icon name="search" px={px} /><input type="search" enterKeyHint="search" placeholder={label} aria-label={label} autoComplete="off" value={value} onChange={e => onChange(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onChange(''); (e.target as HTMLInputElement).blur(); } }} /><button type="button" className="n-fx0" tabIndex={-1} aria-label="Close search" onMouseDown={e => e.preventDefault()} onClick={e => { e.preventDefault(); onChange(''); (document.activeElement as HTMLElement)?.blur?.(); }}><Icon name="x" px={16} /></button></label>; }

// ---- lists ----
export type RowD = { k: string; row?: string; back?: string; photo?: string; name: string; addr: string; chips: Chip[]; lead?: Lead; said?: ReactNode; sub?: ReactNode; subAt?: string; right?: ReactNode; on?: boolean; done?: boolean; open: (e?: React.MouseEvent) => void; call?: { label: string; icon?: string; text?: string; href?: string; go: (e: React.MouseEvent) => void } };
export function Row({ d, store, all }: { d: RowD; store?: LeadStore; all?: string[] }) {
  const [at, setAt] = useState<HTMLElement | null>(null), [ok, setOk] = useState(true), more = d.chips.length - 1, first = d.chips[0];
  const chips = first && (first.n != null || first.quiet) ? <span className="n-ct" data-quiet={first.quiet ? '' : undefined}><Icon name="users" px={16} />{first.n != null && first.n + ' '}{first.label}</span> : first && <><span className="n-chip"><i style={dot(first.dot)} />{first.label}</span>{more > 0 && <span className="n-chip" data-tip={d.chips.slice(1).map(c => c.label).join(', ')}><i style={dot(d.chips[1].dot)} />+{more}</span>}</>;
  // phones (29 Dec): every row the same three lines, so eight people fit where three did. Name and what kind; where; when and what was said, fading out where it runs past the edge
  if (isPhone() && first?.n == null && !first?.quiet) { const said = typeof d.said === 'string' && first && d.said === first.label ? undefined : d.said, cut = d.addr.lastIndexOf(','), long = !!said && typeof d.sub === 'string' && d.sub.length > 24;   // the short one first, so the other shows as far as it can
    const when = d.sub && <em data-old={d.subAt && ageOf(d.subAt) ? '' : undefined}>{d.sub}</em>, what = said && <q>{said}</q>;
    return <div className="n-row n-rp" data-row={d.row} data-back={d.back} data-on={d.on ? '' : undefined} data-done={d.done ? '' : undefined}>
      <button className="n-hit" aria-label={[d.name, d.addr].filter(Boolean).join(', ')} onClick={d.open} />
      <span className="n-ph"><Icon name="house" px={18} />{d.photo && ok && <img src={d.photo} alt="" loading="lazy" decoding="async" onError={() => setOk(false)} />}</span>
      <div className="n-l3"><span><b>{d.name}</b>{first && !d.right && <i><s style={dot(first.dot)} />{first.label}</i>}</span><span>{cut > 0 ? <><u>{d.addr.slice(0, cut)}</u><u>{d.addr.slice(cut)}</u></> : d.addr}</span>{(when || what) && <span className="n-l3w">{long ? <>{what}{when}</> : <>{when}{what}</>}</span>}</div>{d.right && <span className="n-num">{d.right}</span>}
      {d.call && <a className="n-call" data-wide={d.call.text ? '' : undefined} role={d.call.href ? undefined : 'button'} tabIndex={0} aria-label={d.call.label} href={d.call.href} onClick={d.call.go}>{d.call.text || <Icon name={d.call.icon || 'phone'} px={18} />}</a>}</div>; }
  return <div className="n-row" data-row={d.row} data-back={d.back} data-on={d.on ? '' : undefined} data-done={d.done ? '' : undefined}>
    <button className="n-hit" aria-label={[d.name, d.addr].filter(Boolean).join(', ')} onClick={d.open} />
    <span className="n-ph"><Icon name="house" px={18} />{d.photo && ok && <img src={d.photo} alt="" loading="lazy" decoding="async" onError={() => setOk(false)} />}</span>
    <div className="n-cols"><span className="n-who"><b>{d.name}</b><span>{d.addr}</span></span>
      {!first ? <span className="n-tags" hidden /> : d.lead && store ? <button className="n-tags" aria-haspopup="dialog" aria-label={`Tags: ${d.chips.map(c => c.label).join(', ')}. Change`} onClick={e => setAt(e.currentTarget)}>{chips}</button> : <span className="n-tags">{chips}</span>}
      <span className="n-what">{d.said && <span className="n-said">{d.said}</span>}{d.sub && <span className="n-sub" data-old={d.subAt && ageOf(d.subAt) ? '' : undefined} data-tip={onDay(d.subAt) || undefined}>{d.sub}</span>}</span>
      <span className="n-num">{d.right}</span></div>
    {d.call && <a className="n-call" data-wide={d.call.text ? '' : undefined} role={d.call.href ? undefined : 'button'} tabIndex={0} aria-label={d.call.label} data-tip={d.call.text ? undefined : d.call.label} href={d.call.href} onClick={d.call.go} onKeyDown={e => { if (!d.call!.href && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); d.call!.go(e as unknown as React.MouseEvent); } }}>{d.call.text || <Icon name={d.call.icon || 'phone'} px={17} />}</a>}
    {at && d.lead && store && <LeadTags at={at} l={d.lead} store={store} all={all} onClose={() => setAt(null)} />}
  </div>; }
// the kind of person and their tags in one list, from a row or their page
export function LeadTags({ at, l, store, all, onClose }: { at: HTMLElement; l: Lead; store: LeadStore; all?: string[]; onClose: () => void }) {
  const tags = all || [...new Set((store.data || []).flatMap(x => x.tags || []))].sort((a, b) => a.localeCompare(b));
  return <TagPicker at={at} have={tagsOf(store, l)} all={tags} onClose={onClose} onSet={t => { saveTags(store, l, t); }} roles={roleRows(l.role)} onRole={v => { setRoleOf(store, l, v); }} />; }
export function Groups({ k, groups, store, all, sheetFold }: { k: string; groups: { name: string; rows: RowD[]; plain?: boolean }[]; store?: LeadStore; all?: string[]; sheetFold?: Record<string, boolean> }) {
  const [shut, setShut] = useStay<Record<string, boolean>>('n:shut', sheetFold || {});
  return <>{groups.filter(g => g.rows.length).map(g => { const id = k + g.name, no = !!shut[id];
    return <div key={g.name} ref={flow}>{!g.plain && <button className="n-gh" aria-expanded={!no} onClick={() => setShut({ ...shut, [id]: !no })}>{g.name}<span>{no && g.rows.length}<Icon name="down" px={16} /></span></button>}
      {(!no || g.plain) && g.rows.map(d => <Row key={d.k} d={d} store={store} all={all} />)}</div>; })}</>; }

// ---- the timeline: a thin grey line with a filled circle for each thing that happened ----
export type Ev = { key: string; iso: string | null; tone: Tone; label: string; when: string; text?: string; sub?: string; up?: boolean; down?: boolean; dim?: boolean; n?: Note; tip?: string; msg?: string; fixed?: boolean };
const thisYear = () => String(new Date().getFullYear());
export const dayWord = (iso?: string | null, month?: boolean) => { if (!iso) return 'No date'; const y = String(iso).slice(0, 4); return month ? monShort(iso) : dayMon(iso) + (y === thisYear() ? '' : ' ' + y); };
const ago = (d: string) => { const y = yrsSince(String(d).slice(0, 10)); return !y ? '' : `, ${y} year${y > 1 ? 's' : ''} ago`; };
// whose time a call or an office note belongs to (30 Dec, Hayden: "show that they're different people"): everyone who has left the home, with the day they left
function whose(r: Raw, at: string | null, me?: number): string { const ps = ((r.prev || []) as Raw[]).slice().sort((a, b) => Date.parse(a.left_at) - Date.parse(b.left_at)); if (!at || !ps.length) return '';
  const p = ps.find(x => Date.parse(at) <= Date.parse(x.left_at)); if (p) return p.lead_id === me ? '' : [p.owner === false ? 'Lived here before' : 'Previous owner', p.name].filter(Boolean).join(', ');
  return ps.some(x => x.lead_id === me) ? 'The next owner' : ''; }
export function homeEvents(r?: Raw | null, me?: number): Ev[] { if (!r) return [];
  const calls = timeline(r).map((e, i): Ev => ({ ...((w => w ? { sub: w, dim: true } : {})(whose(r, e.at, me))), key: 'c' + i, iso: e.at, tone: e.mine ? (TONE[e.o || ''] || 'nothing') as Tone : 'plain', label: e.mine ? (LABEL[e.o || ''] || e.o || 'Called') + ((e.n || 1) > 1 ? `, ${e.n} times` : '') : e.who || 'Dignam', when: (e.mine ? '' : 'Office, ') + dayWord(e.at, e.month), text: e.text || undefined }));
  const sold = sales(r).map((x, i): Ev => { const d = x.d ? String(x.d).slice(0, 10) + 'T12:00:00Z' : null, price = /^\$/.test(x.val);
    return { key: 's' + i, iso: d, tone: x.warn ? 'later' : 'win', label: price ? `${x.lab} for ${x.val}` : x.lab, when: d ? monShort(d) + ago(d) : 'No date', text: price ? undefined : x.val || undefined, dim: true, sub: [x.gain, x.agency].filter(Boolean).join(' · ') || undefined, up: x.gain.startsWith('+'), down: x.gain.startsWith('−') }; });
  return [...calls, ...sold]; }
// what happened to the deal, from its own dates, so it is there the moment it changes (Hayden, 29 Dec)
export function dealEvents(x?: Raw): Ev[] { if (!x) return []; const so = x.stage === 'sold' ? soldOf(x) : null, where = [x.street_address && shortAddr(x.street_address), x.suburb].filter(Boolean).join(', ');
  const ev = (key: string, at: unknown, label: string, tone: Tone, text = where): Ev[] => { if (!at) return []; const d = String(at), iso = d.length === 10 ? d + 'T12:00:00' : d; return isNaN(Date.parse(iso)) || Date.parse(iso) > Date.now() + 864e5 ? [] : [{ key: 'd' + key, iso, tone, label, when: dayWord(iso), text: text || undefined, dim: true }]; };
  const low = +(x.appr_low || 0), high = +(x.appr_high || 0), our = low || high ? (low && high && low !== high ? exact(low) + ' to ' + exact(high) : exact(high || low)) : '';
  return [...(x.appraised_on ? ev('ap', x.appraised_on, our ? `Appraised at ${our}` : 'Appraised', 'win') : []), ...ev('li', x.listed_at, 'Listed', 'win'), ...(so ? ev('so', so.d, so.price ? `Sold for ${exact(so.price)}` : 'Sold', 'win') : []),
    ...(x.stage === 'withdrawn' ? ev('wd', x.withdrawn_at, 'Withdrawn', 'bad') : x.stage === 'listed_other' ? ev('lo', x.listed_other_at, 'Listed with another agency', 'bad') : x.stage === 'lost' ? ev('lt', x.lost_at, 'Lost', 'bad') : [])]; }
// the homes they have left: what we sold for them and the calls from their time there
export function pastEvents(homes: Raw[] | undefined, skip: { home?: number; deal?: number }): Ev[] { return (homes || []).flatMap((h, i) => { const at = [h.address && shortAddr(h.address), h.suburb].filter(Boolean).join(', ');
  return [...(h.deal && h.property_id !== skip.deal ? dealEvents({ ...h.deal, street_address: h.address, suburb: h.suburb }) : []), ...(h.calls && h.property_id !== skip.home ? homeEvents({ history: h.calls }).filter(e => e.key[0] === 'c').map(e => ({ ...e, sub: at, dim: true })) : [])].map(e => ({ ...e, key: `h${i}${e.key}` })); }); }
const at0 = (e: Ev) => e.iso ? Date.parse(e.iso) || 0 : 0;
// a note with only a short date ("29 Nov", the demo) is put in this year, or last year if that's still to come
export const noteIso = (n: Note) => { if (n.iso) return n.iso; const y = new Date().getFullYear(), d = Date.parse(`${n.at} ${y}`); return new Date(isNaN(d) ? Date.now() : d > Date.now() + 864e5 ? Date.parse(`${n.at} ${y - 1}`) : d).toISOString(); };
export function noteEvents(ns: Note[]): Ev[] { return ns.map((n, i) => { const na = /^no answer\b[.,:]?\s*/i.exec(n.body), iso = noteIso(n), rest = na ? n.body.slice(na[0].length) : n.body;
  const mv = /^Moved from /.test(n.body), st = /^Status: (.+)$/.exec(n.body);   // written by the database (20261229c_lead_history.sql)
  if (mv || st) return { key: 'n' + (n.id ?? 'x' + i), iso, tone: mv ? 'lead' : /^(Not ready|Do not)/.test(st![1]) ? 'bad' : 'win', label: mv ? 'Moved' : st![1], when: n.iso ? dayWord(iso) : n.at, text: mv ? n.body.slice(6).replace(/^from/, 'From') : undefined, n, tip: onDay(n.iso) || undefined };
  const [main, msg] = n.body.split('\n\nMessage:\n'), sh = /^((?:Shared with|Task for|Taken back from|Reminded|Done by|Task done)\b[^:\n]{0,80})(?::[ ]?|\n|$)([\s\S]*)$/.exec(main);   // written by share.ts and the database (20261229d_share.sql)
  if (sh && !n.files?.length) { const ls = sh[2].split('\n'), how = ls.length > 1 && /^(By |Sent by )/.test(ls[ls.length - 1]) ? ls.pop() : undefined;
    return { key: 'n' + (n.id ?? 'x' + i), iso, tone: /^(Done by|Task done)/.test(sh[1]) ? 'win' : 'lead', label: sh[1].trim(), when: /^(today|yesterday)$/i.test(n.at) ? n.at : n.iso ? dayWord(iso) : n.at, text: ls.join('\n').trim() || undefined, sub: how, n, tip: onDay(n.iso) || undefined, msg, fixed: true }; }
  return { key: 'n' + (n.files?.[0]?.path && n.id == null ? n.files[0].path : n.id ?? 'x' + i), iso, tone: na ? 'nothing' : 'lead', label: na ? 'No answer' : 'Note', when: /^(today|yesterday)$/i.test(n.at) ? n.at : n.iso ? dayWord(iso) : n.at, text: rest || undefined, n, tip: onDay(n.iso) || undefined }; }); }
const FIRST = 14;
export function Timeline({ evs, urls = {}, onEdit, onDelete, onFiles, onRemoveFile }: { evs: Ev[]; urls?: Record<string, string>; onEdit?: (n: Note, body: string) => Promise<boolean>; onDelete?: (n: Note) => void; onFiles?: (f: FileList | File[], typed: string, n?: Note) => void; onRemoveFile?: (n: Note, f: NoteFile) => void }) {
  const [all, setAll] = useState(false), [menu, setMenu] = useState<{ at: HTMLElement; n: Note; fixed?: boolean } | null>(null), [seen, setSeen] = useState<string | null>(null), [edit, setEdit] = useState<{ id: number; body: string } | null>(null);
  const list = evs.slice().sort((a, b) => at0(b) - at0(a)), show = all ? list : list.slice(0, FIRST);
  async function save(n: Note) { if (!edit) return; const b = edit.body.trim(), was = edit; setEdit(null); if (b !== (n.body || '').trim() && !(await onEdit?.(n, b))) setEdit(was); }
  if (!list.length) return <p className="n-tx" data-dim="">No calls yet</p>;
  return <><div ref={flow} className="n-tl">{show.map(e => <div key={e.key} className="n-ev" style={dot(tint(e.tone))}>
      <div className="n-eh"><b>{e.label}</b><time data-tip={e.tip}>{e.when}</time></div>
      {e.n?.id != null && onEdit && edit?.id !== e.n.id && <button className="n-em" data-hit="" aria-label="Edit or delete" aria-haspopup="menu" onClick={x => setMenu({ at: x.currentTarget, n: e.n!, fixed: e.fixed })}><Icon name="more" px={18} /></button>}
      {e.n && edit && edit.id === e.n.id ? <div className="n-ed"><Grow value={edit!.body} label="Edit note" auto onChange={v => setEdit({ id: edit!.id, body: v })} onKey={k => { if (k.key === 'Enter' && !k.shiftKey) { k.preventDefault(); save(e.n!); } if (k.key === 'Escape') { k.stopPropagation(); setEdit(null); } }} /><button aria-label="Save" onClick={() => save(e.n!)}><Icon name="check" px={18} /></button></div>
        : e.text && <p className="n-tx" data-dim={e.dim ? '' : undefined}>{withPhones(e.text)}</p>}
      {e.sub && <p className="n-tx" data-dim={!e.up && !e.down ? '' : undefined} data-up={e.up ? '' : undefined} data-down={e.down ? '' : undefined}>{e.sub}</p>}
      {e.msg && <><button className="n-see" aria-expanded={seen === e.key} onClick={() => setSeen(seen === e.key ? null : e.key)}>{seen === e.key ? 'Hide message' : 'See message'}</button>{seen === e.key && <div className="n-msg">{withPhones(e.msg)}</div>}</>}
      {!!e.n?.files?.length && <div className="n-files"><Files files={e.n.files} urls={urls} onRemove={f => onRemoveFile?.(e.n!, f)} /></div>}</div>)}</div>
    {list.length > show.length && <button data-hit="" className="n-more" onClick={() => setAll(true)}>Show {list.length - show.length} earlier</button>}
    {menu && <Menu at={menu.at} onClose={() => setMenu(null)} items={[...(menu.fixed ? [] : [{ v: 'edit', label: 'Edit' }, { v: 'file', label: 'Add a photo or file' }]), { v: 'del', label: 'Delete' }]} onPick={v => { const { n } = menu; setMenu(null); if (v === 'edit') setEdit({ id: n.id!, body: n.body }); else if (v === 'file') pick(fs => onFiles?.(fs, '', n)); else onDelete?.(n); }} />}</>; }

// a box that grows with its words
export function Grow({ value, onChange, label, auto, onKey, boxRef }: { value: string; onChange: (v: string) => void; label: string; auto?: boolean; onKey?: (e: React.KeyboardEvent) => void; boxRef?: React.RefObject<HTMLTextAreaElement | null> }) {
  const own = useRef<HTMLTextAreaElement>(null), r = boxRef || own;
  useLayoutEffect(() => { const t = r.current; if (!t) return; t.style.height = '0'; t.style.height = t.scrollHeight + 'px'; }, [value, r]);
  useEffect(() => { const t = r.current; if (auto && t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, [auto, r]);
  return <textarea ref={r} rows={1} value={value} placeholder={label} aria-label={label} onChange={e => onChange(e.target.value)} onKeyDown={onKey} />; }
export type AtBar = { mir: ReactNode; onKey: (e: React.KeyboardEvent) => boolean; start: () => void };
export function NoteBar({ value, onChange, onSave, onFiles, boxRef, at }: { at?: AtBar; value: string; onChange: (v: string) => void; onSave?: () => void; onFiles?: (f: FileList | File[]) => void; boxRef?: React.RefObject<HTMLTextAreaElement | null> }) {
  const [over, setOver] = useState(false), has = !!value.trim();
  return <div className="n-now" data-has={has ? '' : undefined} data-over={over ? '' : undefined} onDragOver={onFiles && (e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); setOver(true); } })} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
    onDrop={onFiles && (e => { setOver(false); if (e.dataTransfer.files.length) { e.preventDefault(); onFiles(e.dataTransfer.files); } })} onPaste={onFiles && (e => { const f = [...e.clipboardData.files]; if (f.length) { e.preventDefault(); onFiles(f); } })}>
    <div className="n-at" data-on={at ? '' : undefined}>{at?.mir}<Grow boxRef={boxRef} value={value} onChange={onChange} label="Notes" onKey={onSave && (e => { if (at?.onKey(e)) return; if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); onSave(); } if (e.key === 'Escape') { e.stopPropagation(); (e.target as HTMLElement).blur(); } })} /></div>
    {at && <button className="n-ic" aria-label="Name an agent" data-tip="Name an agent" onClick={at.start}><Icon name="at" px={18} /></button>}
    {onFiles && <button className="n-ic" aria-label="Add a photo or file" data-tip="Photo or file" onClick={() => pick(onFiles)}><Icon name="clip" px={18} /></button>}
    {onSave && <button className="n-ic" data-off={has ? undefined : ''} disabled={!has} aria-label="Save note" data-tip="Save note" onClick={onSave}><Icon name="enter" px={18} /></button>}</div>; }

export type Res = { label: string; icon: string; tone: Exclude<Tone, 'plain'>; on: (el: HTMLElement) => void };
export const Results = ({ items, boxRef }: { items: Res[]; boxRef?: React.RefObject<HTMLDivElement | null> }) => !items.length ? null : <div className="n-rs"><div ref={boxRef} className="n-res" data-callfoot="">{items.map(x => { const t = `--p-${x.tone}`;
  return <button key={x.label} style={{ '--s': `var(${t}Soft)`, '--o': `var(${t}On)`, '--i': `var(${t}Ic)`, '--f': `var(${t})` } as CSSProperties} onClick={e => x.on(e.currentTarget)}><Icon name={x.icon} px={18} />{x.label}</button>; })}</div></div>;

// ---- facts: a row each once there's something to say, half rows to add the rest, typed where they sit ----
export type FactD = { k: string; label: string; value?: ReactNode; late?: boolean; chev?: boolean; on?: (el: HTMLElement) => void; type?: { start: string; hint: string; long?: boolean; save: (v: string) => string | void } };
let down = false; if (typeof window !== 'undefined') { addEventListener('pointerdown', () => { down = true; }, true); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { down = false; }, true); }
export function FactRows({ items }: { items: FactD[] }) {
  const [ed, setEd] = useState<string | null>(null), full = items.filter(x => x.value || x.k === ed), add = items.filter(x => !x.value && x.k !== ed && (x.on || x.type));
  const go = (x: FactD) => (e: React.MouseEvent<HTMLElement>) => x.type ? setEd(x.k) : x.on!(e.currentTarget);
  // the one being typed keeps its place in the order it was in, so it never jumps from under the pointer
  return <div className="n-fx">{items.filter(x => x.value).map(x => x.k === ed && x.type ? <TypeRow key={x.k} x={x} end={() => setEd(null)} /> : x.on || x.type ? <button key={x.k} className="n-f" onClick={go(x)} aria-label={`${x.label}: ${typeof x.value === 'string' ? x.value : ''}. Change`}><span>{x.label}</span><b data-late={x.late ? '' : undefined}>{x.value}</b>{x.chev && <Icon name="down" px={16} />}</button> : <div key={x.k} className="n-f"><span>{x.label}</span><b data-late={x.late ? '' : undefined}>{x.value}</b></div>)}
    {[...add, ...full.filter(x => !x.value)].sort((a, b) => items.indexOf(a) - items.indexOf(b)).map(x => x.k === ed && x.type ? <TypeRow key={x.k} x={x} end={() => setEd(null)} /> : <button key={x.k} className="n-add" onClick={go(x)}><Icon name="plus" px={12} />{x.label}</button>)}</div>; }
function TypeRow({ x, end }: { x: FactD; end: () => void }) { const t = x.type!, [v, setV] = useState(t.start), [bad, setBad] = useState(false), box = useRef<HTMLElement | null>(null), gone = useRef(false);
  useEffect(() => { const e = box.current as HTMLInputElement | null; e?.focus({ preventScroll: true }); e?.select?.(); }, []);
  // saved once the click that left it has landed, or the page would shift and that click would miss
  const save = (leaving?: boolean) => { if (gone.current) return; if (v.trim() === t.start.trim()) { gone.current = true; return end(); } const err = t.save(v.trim()); if (err) { setBad(true); toast(err); if (leaving) { gone.current = true; end(); } return; } gone.current = true; end(); };
  const leave = () => { if (gone.current) return; if (down) addEventListener('pointerup', () => setTimeout(() => save(true), 0), { once: true, capture: true }); else save(true); };
  const p = { value: v, placeholder: t.hint, 'aria-label': x.label, 'aria-invalid': bad || undefined, onBlur: leave, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); save(); } if (e.key === 'Escape') { e.stopPropagation(); gone.current = true; end(); } } };
  return <label className="n-f"><span>{x.label}</span><input ref={e => { box.current = e; }} autoComplete="off" {...p} onChange={e => { setV(e.target.value); setBad(false); }} /></label>; }

// ---- the house ----
// photo: the picture we have of them when the home itself isn't linked, so the house never disappears
// ours: the listing's own photo, so no aerial credit
// on a phone the picture heads the page and the rest of it is a tab of its own (next/Person.tsx PhoneMan), so the same house is asked for twice
export const HouseAs = createContext<'pic' | 'rest' | null>(null);
export function House({ r, rooms, children, photo, ours }: { ours?: boolean; photo?: string; r?: Raw | null; rooms: [string, number, string][]; children?: ReactNode }) {
  const as = useContext(HouseAs), id = as === 'rest' ? undefined : r?.property_id, [sv, setSv] = useState<{ url: string; date: string } | null>(null), [mode, setMode] = useState<'st' | 'ae'>('st'), [ok, setOk] = useState(true), [big, setBig] = useState(false), ae = (r ? aerialUrl(r, 800, 450) : undefined) || photo;
  useEffect(() => { let gone = false; setSv(null); setMode('st'); setOk(true); if (id) svGet(id).then(p => { if (!gone) setSv(p); }); return () => { gone = true; }; }, [id, photo]);
  const st = !!sv && mode === 'st', air = !!ae && ok, where = r?.street_address || 'the house', xs = r ? extraFacts(r) : [];
  const facts = xs.length > 0 && <div>{xs.map(([l, v, sub]) => <span key={l}><small>{l} </small>{v}{sub && <small> {sub}</small>}</span>)}</div>, count = rooms.map(([i, n, l]) => <span key={i} aria-label={`${n} ${l === 'bath' ? 'baths' : l === 'car' ? 'cars' : 'beds'}`}><Icon name={i} px={18} />{n}</span>);
  if (as === 'rest') return <div className="n-below">{facts && <div className="n-rooms">{facts}</div>}{children}</div>;
  const pic = <div className="n-pic"><button aria-label={`Photo of ${where}, bigger`} disabled={!ae || !r} onClick={() => setBig(true)} />
      {air && <img src={ae} alt={`Aerial photo of ${where}`} style={{ pointerEvents: 'none', visibility: st ? 'hidden' : undefined }} onError={() => setOk(false)} />}{r?.lat != null && air && !st && <span style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}><LotLines r={r} w={800} h={450} /></span>}
      {st && <img src={sv!.url} alt={`Street photo of ${where}`} style={{ pointerEvents: 'none' }} onError={() => setSv(null)} />}{!st && !air && <Icon name="house" px={32} />}
      {st ? <small>Google{sv!.date ? ' · ' + svDate(sv!.date) : ''}</small> : air && !ours && <small>Imagery © NSW Spatial Services</small>}
      {sv && air && <button className="n-sw" aria-label={st ? 'Aerial photo' : 'Street photo'} data-tip={st ? 'Aerial' : 'Street'} onClick={() => setMode(st ? 'ae' : 'st')}><img src={st ? ae : sv.url} alt="" /></button>}{as === 'pic' && rooms.length > 0 && <div className="n-prm">{count}</div>}</div>, over = big && r && <BlockView r={r} sv={sv} mode={mode} setMode={setMode} onClose={() => setBig(false)} />;
  if (as === 'pic') return <>{pic}{over}</>;
  return <div className="n-info">{pic}
    {(rooms.length > 0 || xs.length > 0) && <div className="n-rooms">{count}{facts}</div>}
    <div className="n-below">{children}</div>
    {over}</div>; }
export const openMaps = (r: Raw) => { window.open(mapsUrl(r), '_blank', 'noopener'); };
// the row that needs an answer, above the timeline
export const Ask = ({ children, label, go }: { children: ReactNode; label?: string; go?: () => void }) => <div className="n-ask"><span>{children}</span>{label && <button onClick={go}>{label}</button>}</div>;
export const copyAddr = async (t: string) => { try { await navigator.clipboard.writeText(t); } catch { /* old browsers */ } toast('Copied: ' + t); };
