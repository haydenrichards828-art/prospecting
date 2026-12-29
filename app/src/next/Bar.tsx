// The new screens' top bar (28 Dec): the list button and the list's name on the left, what you've done today beside it, then
// filter and search in the corner on every one of them. The name opens the list menu; each screen draws its own menu.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, useNarrow } from '../ui/parts';
import { FilterPop } from '../ui/pickers';
import { openAdd } from '../ui/addperson';
import { useCalls, useNav } from '../calls/store';
import { campName } from '../calls/logic';
import { elAddr } from '../calls/openhomes';
import { usePipe } from '../pipe';
import { isLost } from '../screens/Pipeline';
import type { LeadStore } from '../live';
import { YEARS, clearF, countF, have, pickF, uniq, useF } from './filter';
import { flipSide, setMenu, useBar } from './look';
import { ClearFilter } from './parts';

const NAME: Record<string, string> = { board: 'Board', leads: 'Leads', appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold', lost: 'Lost' };
const ICON: Record<string, string> = { board: 'board', leads: 'lead', appraisal: 'appr', listed: 'house', sold: 'check', lost: 'x' };
export function NextBar({ tab, open, onBack, search, store, onPhoneMore, extra, name, add }: { name?: string; add?: { label: string; go: () => void }; extra?: ReactNode; tab: string; open: boolean; onBack?: () => void; search: ReactNode; store: LeadStore; onPhoneMore?: () => void }) {
  const bar = useBar(), narrow = useNarrow(), c = useCalls(), cn = useNav(), [at, setAt] = useState<HTMLElement | null>(null), btn = useRef<HTMLButtonElement>(null); useF();
  const calls = tab === 'calls', k = tab, n = countF(k), title = !calls ? NAME[tab] : cn.elist != null ? elAddr(c.el.find(x => x.id === cn.elist) || {}, false).replace(/,.*$/, '') || 'Buyers' : campName(cn.lsub || cn.focus || (c.callbacks.some(x => !x.done) ? 'Call backs' : '')) || 'Calls', tg = c.ov?.settings?.daily_target || 100;
  // the menu shuts on Escape, and on a click anywhere else
  useEffect(() => { if (!bar.menu) return; const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setMenu(false); btn.current?.focus(); } }, away = (e: PointerEvent) => { const t = e.target as Element; if (!t.closest?.('.n-pk,.n-ttl,.n-tgl[aria-pressed],[role=dialog],[role=menu],[data-sheet]')) setMenu(false); };
    addEventListener('keydown', key, true); addEventListener('pointerdown', away, true); return () => { removeEventListener('keydown', key, true); removeEventListener('pointerdown', away, true); }; }, [bar.menu]);
  useEffect(() => () => setMenu(false), [tab]);
  const el = c.el.find(x => x.id === cn.elist), toGo = !!el && (el.total == null || (el.total || 0) > (el.done || 0));
  const people = [...(store.data || []), ...store.more];
  const groups = calls ? [{ title: 'Suburb', g: 'suburb', all: uniq([...c.rows, ...c.callbacks].map(r => r.suburb)) }, { title: 'Owned', g: 'owned', all: YEARS }]
    : [{ title: 'Type', g: 'role', all: uniq((tab === 'leads' ? store.data || [] : people).map(l => l.role)) }, { title: 'Suburb', g: 'suburb', all: uniq((tab === 'leads' ? store.data || [] : people).map(l => l.suburb)) }, { title: 'Tag', g: 'tag', all: uniq(people.flatMap(l => l.tags || [])) }];
  // the right hand corner is the same everywhere: filter, search, add, always in that order and in the same spots
  const end = <>{search}{add && <button className="n-ic" aria-label={add.label} data-tip={add.label} onClick={add.go}><Icon name="plus" px={18} /></button>}</>;
  if (tab === 'stock') { const on = bar.page > 0, back = onBack || (() => dispatchEvent(new Event('v2stockback'))); return <div className="n-head"><div className="n-hl">{on && (narrow ? <button className="n-ic n-tgl" aria-label="Back" onClick={back}><Icon name="back" px={20} /></button> : bar.page === 2 && <button className="n-ic n-tgl" aria-pressed={bar.side} aria-label={bar.side ? 'Hide the list' : 'Show the list'} data-tip={bar.side ? 'Hide the list (L)' : undefined} onClick={flipSide}><Icon name="panel" px={18} /></button>)}
      {on ? <button className="n-ttl" data-tip="Back" onClick={back}>Stock</button> : <span className="n-ttl">Stock</span>}</div>
    <div className="n-hr">{extra}{end}</div></div>; }
  if (!calls && !NAME[tab]) return <div className="n-head"><div className="n-hl"><span className="n-ttl">{name}</span></div><div className="n-hr">{extra}{end}</div></div>;
  return <div className="n-head">
    <div className="n-hl">{narrow ? onBack && <button className="n-ic n-tgl" aria-label="Back" onClick={onBack}><Icon name="back" px={20} /></button> : open && <button className="n-ic n-tgl" aria-pressed={bar.side && !bar.menu} aria-label={bar.side && !bar.menu ? 'Hide the list' : 'Show the list'} data-tip={bar.side && !bar.menu ? 'Hide the list (L)' : undefined} onClick={flipSide}><Icon name="panel" px={18} /></button>}
      <button ref={btn} className="n-ttl" aria-expanded={bar.menu} aria-label={`${title}. Choose a list`} onClick={() => setMenu(!bar.menu)}><span>{title}</span><Icon name="down" px={16} /></button>
      {calls && c.ov && <div className="n-cnt"><span>{!narrow && 'Calls '}<b>{c.ov.today_calls || 0}</b> / {tg}</span><span>{narrow ? '' : 'Appraisals '}<b>{narrow ? null : c.ov.today_appraisals || 0}</b></span></div>}</div>
    <div className="n-hr">{calls && !narrow && !open && (cn.elist != null ? toGo : c.rows.length + c.callbacks.length > 0) && <button className="n-go" data-tip="Enter" onClick={() => dispatchEvent(new Event('v2startcalls'))}>Start calling</button>}{calls && cn.elist != null && !open && <button className="n-ic" aria-label="List settings" data-tip="List settings" aria-haspopup="dialog" onClick={() => dispatchEvent(new Event('v2listsettings'))}><Icon name="more" px={18} /></button>}{!(calls && cn.elist != null) && n > 0 && <ClearFilter onClick={() => clearF(k)} />}{!(calls && cn.elist != null) && <button className="n-ic" aria-label={n ? `Filter, ${n} on` : 'Filter'} data-tip="Filter" aria-haspopup="dialog" onClick={e => setAt(e.currentTarget)}><Icon name="filter" px={18} />{n > 0 && <i />}</button>}{end}{narrow && onPhoneMore && <button className="n-ic" aria-label="More" onClick={onPhoneMore}><Icon name="more" px={18} /></button>}</div>
    {at && <FilterPop at={at} onClose={() => setAt(null)} onClear={() => clearF(k)} groups={groups.map(g => ({ title: g.title, all: g.all, have: have(k, g.g), onSet: v => pickF(k, g.g, v) }))} />}
  </div>; }
// the pipeline's lists behind the title, with adding someone at the bottom
export function PipeMenu({ tab, onGo, store }: { tab: string; onGo: (t: string) => void; store: LeadStore }) { const pipe = usePipe(), num: Record<string, number | null> = { board: null, leads: (store.data || []).length, appraisal: pipe.filter(x => x.stage === 'appraisal').length, listed: pipe.filter(x => x.stage === 'listed').length, sold: pipe.filter(x => x.stage === 'sold').length, lost: pipe.filter(isLost).length };
  const add = tab === 'appraisal' ? { kind: 'appraisal' as const } : tab === 'listed' ? { kind: 'listed' as const } : tab === 'sold' ? { kind: 'sold' as const } : { kind: 'lead' as const, side: 'seller' as const };
  return <nav className="n n-pk" aria-label="Lists"><div className="n-pg">{Object.keys(NAME).filter(t => t !== 'lost' || num.lost).map(t => <button key={t} aria-current={t === tab ? 'true' : undefined} onClick={() => { setMenu(false); onGo(t); }}><Icon name={ICON[t]} px={16} /><b>{NAME[t]}</b>{num[t] != null && <i>{num[t]}</i>}</button>)}</div>
    <div className="n-ft"><button onClick={() => { setMenu(false); openAdd(add); }}>Add a person</button></div></nav>; }
// With someone open the menu sits in the list's own column: sliding over the list if it is showing, else in with the column.
export function Wrap({ menu, children }: { menu: ReactNode; children: ReactNode }) { const bar = useBar(), narrow = useNarrow(), [was, setWas] = useState(bar.menu), [out, setOut] = useState(false);
  if (was !== bar.menu) { setWas(bar.menu); setOut(!bar.menu && !narrow); }
  useEffect(() => { if (!out) return; const t = setTimeout(() => setOut(false), 220); return () => clearTimeout(t); }, [out]);
  const going = out && !narrow;
  return <div className="n-wrap">{(bar.menu || going) && <div className="n-mw" data-page={bar.page ? '' : undefined} data-out={going ? '' : undefined} inert={going}>{menu}</div>}<div className="n-main">{children}</div></div>; }
