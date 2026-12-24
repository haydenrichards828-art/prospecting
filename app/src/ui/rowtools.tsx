// Working on people straight from their row, without opening them (Hayden, 25 Dec: picked from Linear's list). Computers only.
//   Right click   a menu where the pointer is: call, text, follow up, tag, book, move, pick several, delete.
//   Space         a look at who's under the pointer (or the row the keyboard is on): number, what they want, the last note. Move to
//                 another row and it follows; Space, Escape or a click closes it.
//   PickedBar     what you can do to several people at once (ui/picked.ts).
// It works on any row that says who it is (data-row="lead-12 deal-55"): Leads, the Pipeline board, Appraisals, Listings, Sold.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { color, size, space } from '../tokens.stylex';
import type { Lead } from '../data';
import { onDay, type LeadStore, type Raw } from '../live';
import { appr, pName, sydToISO, usePipe } from '../pipe';
import { fmtPh } from '../phone';
import { Count } from './count';
import { bookAppraisal, dealOf, followUp, moveTo, removeMany, STAGES, tagMany, tagsOf, who } from './leadacts';
import { mo, out, useBoth } from './motion';
import { Icon, Menu, Spoke, Tag, useNarrow, type MenuItem } from './parts';
import { pickRow, unpick, usePicked } from './picked';
import { TagPicker } from './pickers';
import { openText } from './textsheet';
import { TimeWheel } from './wheel';

type Who = { l?: Lead; x?: Raw };
type What = 'menu' | 'fu' | 'tag' | 'appt' | 'stage';
const typing = () => !!(document.activeElement as HTMLElement | null)?.closest('input:not([type=checkbox]):not([type=radio]),textarea,select,[contenteditable=true]');
const blocked = () => !!document.querySelector('[role=dialog]:not(.toast,[data-ghost] *),[role=alertdialog]:not(.toast),[role=menu]:not(.fly):not([data-ghost] *)');
const telOf = (p?: string) => (p || '').split(/\s*[,/;]\s*/)[0].replace(/[^\d+]/g, '');
const ring = (tel: string) => { const a = document.createElement('a'); a.href = 'tel:' + tel; a.click(); };
const first = (l: Lead) => l.name.split(/\s*(?:&| and )\s*/)[0].split(' ')[0];

// scene: which screen is showing. A change of screen closes whatever was open
export function RowTools({ store, scene }: { store: LeadStore; scene: string }) {
  const narrow = useNarrow(), pipe = usePipe(), picked = usePicked();
  const [act, setAct] = useState<{ row: HTMLElement; who: Who; ls: Lead[]; what: What } | null>(null), dot = useRef<HTMLSpanElement>(null);
  const [peek, setPeek] = useState<{ row: HTMLElement; who: Who; x: number } | null>(null), open = useRef(false); open.current = !!peek;
  const find = (row: HTMLElement): Who | null => { const ks = (row.dataset.row || '').split(' '), id = +(ks.find(k => k.startsWith('lead-')) || '').slice(5), pid = +(ks.find(k => k.startsWith('deal-')) || '').slice(5);
    const x = pid ? pipe.find(d => d.property_id === pid) : undefined, all = [...(store.data || []), ...store.more], l = all.find(p => p.id === id) || (x && all.find(p => p.id === x.lead_id || (store.raw(p.id)?.property_id ?? -1) === pid));
    return l || x ? { l, x } : null; };
  const now = useRef(find); now.current = find;
  const sel = useRef(picked); sel.current = picked;
  useEffect(() => { setAct(null); setPeek(null); unpick(); }, [scene]);
  // the row it belongs to stays lit while its menu is open
  useEffect(() => { const r = act?.row; if (!r) return; r.setAttribute('data-open', 'row'); return () => r.removeAttribute('data-open'); }, [act?.row]);

  useEffect(() => { if (narrow) return; let over: HTMLElement | null = null, x = 0, y = 0, ate = false;
    const rowAt = (t: EventTarget | null) => (t as Element | null)?.closest?.<HTMLElement>('main [data-row]') || null;
    const menu = (e: MouseEvent) => { const row = rowAt(e.target); if (!row || e.shiftKey || (e.target as Element).closest('input,textarea')) return; const w = now.current(row); if (!w || (!w.l && !telOf(w.x?.lead_phone || w.x?.phone))) return;
      e.preventDefault(); setPeek(null); const r = row.getBoundingClientRect(), key = !e.clientX && !e.clientY || e.detail === 0 && e.button !== 2, d = dot.current!; d.style.left = (key ? r.left + 24 : e.clientX) + 'px'; d.style.top = (key ? r.bottom - 8 : e.clientY) + 'px';
      const many = !!w.l && sel.current.has(w.l.id) && sel.current.size > 1; setAct({ row, who: w, ls: many ? (store.data || []).filter(p => sel.current.has(p.id)) : w.l ? [w.l] : [], what: 'menu' }); };
    const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY; if (e.pointerType !== 'mouse') return; const row = rowAt(e.target); if (row === over) return; over = row; if (open.current && row) { const w = now.current(row); if (w) setPeek({ row, who: w, x }); } };
    const down = (e: KeyboardEvent) => { if (e.key === 'Escape' && open.current) { e.stopPropagation(); setPeek(null); return; }
      if (e.key !== ' ' || e.metaKey || e.ctrlKey || e.altKey || typing() || blocked()) return;
      // the row the keyboard is on wins; otherwise the one under the pointer. A button the keyboard is on keeps Space for itself
      const f = document.activeElement as HTMLElement | null, by = f?.matches(':focus-visible') ? rowAt(f) : null; if (!by && f?.matches(':focus-visible') && f.matches('button,a,[role=button],[tabindex]') && !rowAt(f)) return;
      const u = by || rowAt(document.elementFromPoint(x, y)); if (!open.current && !u) return; e.preventDefault(); e.stopPropagation(); ate = true; if (e.repeat) return;
      if (open.current) return setPeek(null); const w = now.current(u!); if (w) setPeek({ row: u!, who: w, x: by ? u!.getBoundingClientRect().left + 24 : x }); };
    const up = (e: KeyboardEvent) => { if (e.key === ' ' && ate) { ate = false; e.preventDefault(); } }, shut = () => { if (open.current) setPeek(null); };
    document.addEventListener('contextmenu', menu); document.addEventListener('pointermove', move, { passive: true }); document.addEventListener('keydown', down, true); document.addEventListener('keyup', up, true);
    document.addEventListener('pointerdown', shut, true); document.addEventListener('wheel', shut, { passive: true });
    return () => { document.removeEventListener('contextmenu', menu); document.removeEventListener('pointermove', move); document.removeEventListener('keydown', down, true); document.removeEventListener('keyup', up, true); document.removeEventListener('pointerdown', shut, true); document.removeEventListener('wheel', shut); };
  }, [narrow]);   // eslint-disable-line react-hooks/exhaustive-deps

  const at = dot.current, end = () => setAct(null), l = act?.ls[0], many = (act?.ls.length || 0) > 1, r = l ? store.raw(l.id) || {} : {}, deal = l && !many ? dealOf(l, store) : undefined;
  const tel = telOf(l ? r.phone || l.phone : act?.who.x?.lead_phone || act?.who.x?.phone), bookable = l && !many && l.role !== 'Buyer' && !deal && !appr({ status: l.stage, ...r }, deal).k && (r.property_id || !store.raw(l.id));
  const items: MenuItem[] = [...(!many && tel ? [{ v: 'call', label: 'Call' }] : []), ...(!many ? [{ v: 'text', label: 'Text' }] : []), ...(l ? [{ v: 'fu', label: 'Follow up' }, { v: 'tag', label: 'Tag' }] : []), ...(bookable ? [{ v: 'appt', label: 'Book appraisal' }] : []),
    ...(l ? [{ v: 'stage', label: 'Move to' }] : []), ...(l && !many && scene === 'leads' ? [{ v: 'pick', label: 'Pick several' }] : []), ...(l ? [{ v: 'del', label: 'Delete' }] : [])];
  const go = (v: string) => { if (v === 'fu' || v === 'tag' || v === 'appt' || v === 'stage') return setAct({ ...act!, what: v }); end();
    if (v === 'call') ring(tel); else if (v === 'text') openText(l ? who(l, r) : { name: pName(act!.who.x!) || '', phone: act!.who.x!.lead_phone || act!.who.x!.phone || '', property_id: act!.who.x!.property_id, lead_id: act!.who.x!.lead_id || null });
    else if (v === 'pick') pickRow(l!.id, [l!.id], false); else if (v === 'del') { const ls = act!.ls; unpick(); removeMany(store, ls); } };
  return <><span ref={dot} aria-hidden="true" {...stylex.props(s.dot)} />
    {act && at && act.what === 'menu' && <Menu key="menu" at={at} items={items} onPick={go} onClose={end} />}
    {act && at && l && act.what !== 'menu' && <Acts what={act.what} at={at} ls={act.ls} store={store} onClose={end} />}
    {peek && peek.row.isConnected && <Peek w={peek.who} row={peek.row} x={peek.x} store={store} />}</>;
}

// the picker for one thing, for one person or several: from a right click or the bar
function Acts({ what, at, ls, store, onClose }: { what: What; at: HTMLElement; ls: Lead[]; store: LeadStore; onClose: () => void }) {
  const l = ls[0], one = ls.length === 1, r = store.raw(l.id) || {}, day = r.follow_up ? String(r.follow_up).slice(0, 10) : undefined, time = r.follow_up_time as string | undefined;
  const all = [...new Set((store.data || []).flatMap(x => x.tags || []))].sort((a, b) => a.localeCompare(b)), [shared] = useState(() => tagsOf(store, l).filter(t => ls.every(x => tagsOf(store, x).some(y => y.toLowerCase() === t.toLowerCase())))), have = useRef(shared);
  if (what === 'fu') return <TimeWheel at={at} title={one ? 'Follow up' : `Follow up with ${ls.length} people`} auto fresh={!one} iso={one && day && time ? sydToISO(`${day}T${time.slice(0, 5)}`) : undefined} day={one && day && !time ? day : undefined} onClose={onClose} onGo={v => { onClose(); followUp(store, ls, v.slice(0, 10), v.slice(11, 16)); }} />;
  if (what === 'appt') { const deal = dealOf(l, store); return <TimeWheel at={at} title={`Appraisal with ${first(l)}`} iso={deal?.appt_at} onClose={onClose} onGo={v => { onClose(); bookAppraisal(store, l, deal, r.property_id, v); }} onSkip={() => { onClose(); bookAppraisal(store, l, deal, r.property_id, null); }} />; }
  if (what === 'tag') return <TagPicker at={at} have={shared} all={all} onClose={onClose} onSet={tags => { const was = have.current; have.current = tags; tagMany(store, ls, tags.filter(t => !was.includes(t)), was.filter(t => !tags.includes(t))); }} />;
  return <Menu key="stage" at={at} onClose={onClose} onPick={v => { onClose(); moveTo(store, ls, v); }} items={STAGES.map(([v, label, dot]) => ({ v, label, dot, on: one && v === (l.stage || 'Lead') }))} />;
}

// Several people picked: how many, then what to do with them. Delete on the left, the rest on the right (Hayden's rule)
export function PickedBar({ ls, store }: { ls: Lead[]; store: LeadStore }) {
  const [open, setOpen] = useState<{ what: What; at: HTMLElement } | null>(null);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !typing() && !blocked()) unpick(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const b = (what: What, icon: string, label: string) => <button {...stylex.props(s.b)} aria-haspopup="dialog" onClick={e => setOpen({ what, at: e.currentTarget })}><Icon name={icon} px={16} />{label}</button>;
  return <div ref={out.bar} data-picked="" role="toolbar" aria-label="People picked" {...stylex.props(s.bar)}>
    <span {...stylex.props(s.n)} aria-live="polite"><Count n={ls.length} still xs={s.num} />picked</span><span {...stylex.props(s.grow)} />
    <button {...stylex.props(s.b)} onClick={() => { const x = ls; unpick(); removeMany(store, x); }}><Icon name="bin" px={16} />Delete</button>
    {b('stage', 'board', 'Move to')}{b('tag', 'tag', 'Tag')}{b('fu', 'clock', 'Follow up')}
    <button {...stylex.props(s.b, s.x)} aria-label="Stop picking" data-tip="Stop picking" onClick={unpick}><Icon name="x" px={16} /></button>
    {open && <Acts what={open.what} at={open.at} ls={ls} store={store} onClose={() => setOpen(null)} />}
  </div>;
}

function Peek({ w, row, x, store }: { w: Who; row: HTMLElement; x: number; store: LeadStore }) {
  const box = useRef<HTMLDivElement>(null), both = useBoth(box, out.pop), [pos, setPos] = useState<CSSProperties>({ visibility: 'hidden' }), { l, x: d } = w, r = l ? store.raw(l.id) : undefined;
  // under the row, or over it when there's no room, so the row itself is never covered
  useLayoutEffect(() => { const b = box.current!, q = row.getBoundingClientRect(), h = b.offsetHeight, wide = b.offsetWidth, left = Math.max(8, Math.min(x - 24, innerWidth - wide - 8)), up = q.bottom + 6 + h > innerHeight - 8 && q.top - 6 - h > 8;
    setPos({ left, top: up ? q.top - 6 - h : Math.min(q.bottom + 6, innerHeight - h - 8), transformOrigin: `${Math.round(x - left)}px ${up ? '100%' : '0'}` }); }, [row, x, w]);
  const phone = l ? r?.phone || l.phone : d?.lead_phone || d?.phone, addr = l ? [l.address, l.suburb].filter(Boolean).join(', ') : [d?.street_address, d?.suburb].filter(Boolean).join(', '), note = l?.notes?.find(n => n.body.trim()), kind = l?.role === 'Seller' ? 'seller' : l?.role === 'Buyer' ? 'buyer' : l?.role === 'Buying and selling' ? 'both' : 'plain';
  const line = (ic: string, v?: React.ReactNode) => v ? <div {...stylex.props(s.line)}><span {...stylex.props(s.ic)}><Icon name={ic} px={14} /></span><span {...stylex.props(s.v)}>{v}</span></div> : null;
  return <div ref={both} data-peek="" role="region" aria-live="polite" aria-label={'A look at ' + (l?.name || pName(d!) || 'this home')} style={pos} {...stylex.props(s.peek, mo.pop)}>
    <b {...stylex.props(s.name)}>{l?.name || pName(d!) || 'Owner unknown'}</b>{addr && <span {...stylex.props(s.dim)}>{addr}</span>}
    {l && <div {...stylex.props(s.tags)}><Tag kind={kind}>{l.role}</Tag>{(l.tags || []).slice(0, 3).map(t => <Tag key={t} kind="own">{t}</Tag>)}</div>}
    {line('phone', phone && (fmtPh(phone) || phone))}{l && line('msg', <Spoke txt={l.spoke} at={l.spokeAt} />)}{line('clock', [l?.timeframe, l?.followUp && 'Follow up ' + l.followUp].filter(Boolean).join(' · '))}{line('tag', l?.theirPrice || l?.wants)}{line('flag', l?.motivation || (l?.wants ? undefined : l?.about))}
    {note && <p {...stylex.props(s.note)}><span {...stylex.props(s.when)}>{onDay(note.iso) || note.at}</span>{note.body}</p>}
  </div>;
}

const s = stylex.create({
  dot: { position: 'fixed', width: '1px', height: '1px', pointerEvents: 'none' },
  bar: { position: 'sticky', bottom: 0, zIndex: 5, flexShrink: 0, display: 'flex', alignItems: 'center', height: '44px', backgroundColor: color.accent, color: color.onColour, fontSize: size.sm, fontWeight: 600, animationName: { default: null, '@media (prefers-reduced-motion: no-preference)': stylex.keyframes({ from: { transform: 'translateY(100%)' } }) }, animationDuration: '240ms', animationTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)' },
  n: { display: 'inline-flex', alignItems: 'center', gap: space.s2, paddingInline: space.s5, fontVariantNumeric: 'tabular-nums' }, num: { display: 'inline-grid', position: 'relative' }, grow: { flexGrow: 1 },
  b: { display: 'inline-flex', alignItems: 'center', gap: space.s3, height: '100%', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.accentHover }, color: color.onColour, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer', outline: { default: 'none', ':focus-visible': `2px solid ${color.onColour}` }, outlineOffset: '-3px' },
  x: { width: '44px', justifyContent: 'center', padding: 0 },
  peek: { position: 'fixed', zIndex: 70, width: '320px', padding: space.s4, display: 'flex', flexDirection: 'column', gap: space.s2, backgroundColor: color.raised, color: color.text1, boxShadow: `0 12px 32px ${color.shade}`, pointerEvents: 'none', fontSize: size.sm },
  name: { fontSize: size.md, fontWeight: 600 }, dim: { color: color.text2 }, tags: { display: 'flex', flexWrap: 'wrap', gap: space.s1, paddingBlock: space.s1 },
  line: { display: 'flex', alignItems: 'center', gap: space.s3, minWidth: 0 }, ic: { display: 'flex', flexShrink: 0, color: color.text3 }, v: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' },
  note: { margin: 0, marginTop: space.s2, paddingTop: space.s3, borderTopWidth: '1px', borderTopStyle: 'solid', borderTopColor: color.lineStrong, lineHeight: 1.45, display: '-webkit-box', WebkitLineClamp: 6, WebkitBoxOrient: 'vertical', overflow: 'hidden', whiteSpace: 'pre-line', overflowWrap: 'anywhere' },
  when: { color: color.text3, fontWeight: 600, marginRight: space.s3 },
});
