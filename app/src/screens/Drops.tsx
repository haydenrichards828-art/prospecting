// Card drops (index.html viewDrops and drawDrops, js/08 the toolbar and Filters, js/14 the best list and the checklist,
// js/16 the map, js/24 every house, js/27 the suburb finder, js/62 a walk around a home). Houses with no phone number,
// best first. The map shows them as pins, a heat map or streets coloured by how likely they are to sell; the side lists
// the best streets or suburbs with a Dropped tick; Plan a walk draws a route. The list is a checklist to walk with.
import { isNext } from '../next/look';
import { shortAddr } from '../next/parts';
import { isPhone } from '../ui/stack';
import { flow, mo, out } from '../ui/motion';
import { BarButton, BottomSheet, PhonePage } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import * as stylex from '@stylexjs/stylex';
import { B, Bit, Foot } from '../next/pop';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Sheet, SheetRow, useAsk } from '../ui/parts';
import { isDemo, send, toast, type Raw } from '../live';
import { MAP } from '../theme';
import { D, V, DROP_DAYS, STREET_KEYS, STREET_LABELS, dist, dropGroups, dropRows, dropHook, dropTier, downloadDrops, filtersOn, focusRows, isDropped, setV, toggleDrop, useDrops, walkSubs, type Group } from '../drops/data';
import maplibregl from 'maplibre-gl';
import { GL, HL, freeMap, canStep, stepBack, stepFwd, onSteps, baseStyle, mountMap, parkMap, sync, extras, extraCounts, zoomTo, clearHi, onHi, fitStop, resizeMap, whenMap, warmMap, padMap } from '../drops/map';
import { W, onWalk, walk, clearWalk, walkSuburb, soldHomes, openHomes, type Home } from '../drops/walk';
import { known } from '../calls/openhomes';

const TIER_COL: Record<string, string> = { most: MAP.most, likely: MAP.likely, some: MAP.some, done: MAP.painted, rest: MAP.rest };
const m2 = (r: number) => r >= 1000 ? '1 km' : r + ' m';

export function DropsScreen() { const d = useDrops(), narrow = useNarrow(), [askEl, ask] = useAsk(), [around, setAround] = useState<Home | null>(null);
  if (d.error && !d.drops.length) return <div {...stylex.props(s.empty)}><b>{d.error}</b></div>;
  if (!d.loaded) return <div {...stylex.props(s.empty)}><span {...stylex.props(s.dim)}>Loading</span></div>;
  if (!d.drops.length) return <div {...stylex.props(s.empty)}><b>No houses without a phone number yet</b></div>;
  if (isNext() && narrow) return <div {...stylex.props(s.page)}><PhoneDrops ask={ask} onAround={setAround} />{around && <AroundSheet h={around} onClose={() => setAround(null)} />}{askEl}</div>;
  return <div {...stylex.props(s.page)}>
    {V.focus && <FocusBar onChange={() => { clearWalk(); setV({ dview: 'map' }); setPanel('home'); }} />}
    {V.dview === 'list' ? (isNext() ? <DropList ask={ask} /> : <Checklist ask={ask} />) : <MapView ask={ask} onAround={setAround} />}
    {around && <AroundSheet h={around} onClose={() => setAround(null)} />}{askEl}
  </div>; }

// the bar while a walk around a home is set
function FocusBar({ onChange }: { onChange: () => void }) { const f = V.focus!, rows = focusRows(), left = rows.filter(x => !isDropped(x)).length;
  return <div {...stylex.props(s.fbar)}><span {...stylex.props(s.tile)}><Icon name={f.kind === 'open' ? 'clock' : f.kind === 'sold' ? 'house' : 'pin'} px={16} /></span>
    <div {...stylex.props(s.grow, s.min)}><b {...stylex.props(s.ell, s.block)}>{f.label}</b><span {...stylex.props(s.dim, s.block, s.ell)}>{f.suburb} · {m2(f.r)} around · {left ? `${left.toLocaleString('en-AU')} of ${rows.length.toLocaleString('en-AU')} to drop` : 'All dropped'}</span></div>
    <div {...stylex.props(s.seg)}><button {...stylex.props(s.sb)} onClick={onChange}>Change</button><button {...stylex.props(s.sb, s.sbOn)} onClick={() => { clearWalk(); setV({ focus: null }); }}>Done</button></div></div>; }

// ---- the map and the side list ----
let setPanel: (p: 'best' | 'home' | 'suburb') => void = () => {};
function MapView({ ask, onAround, foot }: { foot?: ReactNode; ask: (q: string, ok: string) => Promise<boolean>; onAround: (h: Home) => void }) {
  const box = useRef<HTMLDivElement>(null), [filt, setFilt] = useState(false), [hl, setHl] = useState(HL.on), [full, setFull] = useState(false), [hi, setHi] = useState(-1), [panel, setP] = useState<'best' | 'home' | 'suburb'>('best'), [, t] = useState(0);
  const solo = foot !== undefined; if (!solo) setPanel = setP;   // a phone's map is a page of its own (PhoneDrops)
  useEffect(() => { if (!GL.ok || !box.current) return; if (solo) padMap(68, W.walk || V.focus ? 128 : 68); mountMap(box.current, ask); onHi(setHi); const off = onWalk(() => t(n => n + 1)), off2 = onSteps(() => t(n => n + 1)); return () => { off(); off2(); padMap(0, 0); parkMap(); }; }, []);
  useEffect(() => { if (solo) padMap(68, W.walk || V.focus ? 128 : 68); }, [solo, !!W.walk, !!V.focus]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { sync(); }, [D.v]);
  // the sidebar folding slides the map's edge: the map takes its wider size once and is uncovered, instead of redrawing on every frame
  useEffect(() => { let t = 0; const f = (e: Event) => { const el = box.current; if (!el) return; clearTimeout(t); el.style.right = 'auto'; el.style.width = el.offsetWidth + (e as CustomEvent<number>).detail + 'px'; t = window.setTimeout(() => { el.style.right = ''; el.style.width = ''; }, 260); };
    addEventListener('v2fold', f); return () => { removeEventListener('v2fold', f); clearTimeout(t); }; }, []);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape' && full) { e.stopPropagation(); setFull(false); } }; addEventListener('keydown', f, true); [0, 120, 350].forEach(ms => setTimeout(resizeMap, ms)); return () => removeEventListener('keydown', f, true); }, [full]);
  const next = isNext(), narrow = useNarrow(), desk = next && !narrow; useEffect(() => { const f = () => setFilt(x => !x); addEventListener('v2dropsfilter', f); return () => removeEventListener('v2dropsfilter', f); }, []);
  const gs = dropGroups(V.dgroup).slice(0, next ? 40 : 12), wk = W.walk;
  return <div {...stylex.props(s.split, solo && s.solo)} data-drops={next ? '' : undefined}>
    <div {...stylex.props(s.map, full && s.full)} data-map="" data-solo={solo ? '' : undefined} data-full={full ? '' : undefined}>
      <div ref={box} {...stylex.props(s.fill)}>{!GL.ok && <div {...stylex.props(s.empty)}><b>This browser can't draw the map</b></div>}</div>
      <div {...stylex.props(s.ctl, full && s.ctlF)}>{hl && <><button {...stylex.props(s.mb, s.ic2)} aria-label="Back" data-tip="Back" disabled={!canStep().back} onClick={stepBack}><Icon name="left" px={16} /></button><button {...stylex.props(s.mb, s.ic2)} aria-label="Forward" data-tip="Forward" disabled={!canStep().fwd} onClick={stepFwd}><Icon name="right" px={16} /></button></>}<button {...stylex.props(s.mb, hl && s.mbOn)} aria-pressed={hl} onClick={() => { HL.on = !hl; setHl(!hl); freeMap(); sync(); if (hl) clearHi(); else toast(next ? 'Drag along a street to mark it' : 'Tap a street, or drag along it to mark houses dropped'); }}><Icon name={next ? 'check' : 'pin'} px={16} />{next ? 'Mark dropped' : 'Highlight'}</button>{(!desk || full) && <button {...stylex.props(s.mb, filt && s.mbOn)} aria-expanded={filt} onClick={() => setFilt(!filt)}><Icon name="filter" px={16} />Filters{filtersOn() && <i {...stylex.props(s.dot)} />}</button>}</div>
      <button {...stylex.props(s.mb, s.fs, full && s.ctlF)} aria-label={full ? 'Leave full screen' : 'Full screen map'} data-tip="Full screen" onClick={() => setFull(!full)}><Icon name={full ? 'shrink' : 'grow'} px={16} /></button>
      {filt && <Filters onClose={() => setFilt(false)} />}{foot}
    </div>
    {solo ? null : next ? <aside className="n n-ds">
      <div className="n-dh">{wk ? <><b>{`Walk in ${wk.sub}`}</b><button data-bad="" onClick={clearWalk}>Clear walk</button></> : panel === 'best' ? (['street', 'suburb'] as const).map(g => <button key={g} aria-pressed={V.dgroup === g} onClick={() => { clearHi(); setV({ dgroup: g }); }}>{g === 'street' ? 'Streets' : 'Suburbs'}</button>)
        : <>{(['home', 'suburb'] as const).map(m => <button key={m} aria-pressed={panel === m} onClick={() => setP(m)}>{m === 'home' ? 'Around a home' : 'A suburb'}</button>)}<button className="n-ic" aria-label="Stop planning" data-tip="Cancel" onClick={() => setP('best')}><Icon name="x" px={18} /></button></>}</div>
      {wk ? <WalkSteps /> : panel === 'best' ? <div ref={flow} className="n-dl">{gs.length ? gs.map((g, i) => { const [st, ...rest] = g.k.split(', '), n = g.ids.length; return <div key={g.k} className="n-dr" data-on={hi === i ? '' : undefined}><button className="n-hit" aria-label={`Show ${g.k} on the map`} onClick={() => zoomTo(g, i)} />
          <div><b>{shortAddr(st)}</b><span>{rest.join(', ')}</span></div><i aria-label={`${n} letterbox${n === 1 ? '' : 'es'}`} data-tip="Letterboxes"><Icon name="letterbox" px={16} />{n}</i><button className="n-dt" aria-label={`Mark ${g.k} dropped`} data-tip="Dropped" onClick={() => toggleDrop(g.ids, false, ask)}><Icon name="check" px={18} /></button></div>; })
        : <p className="n-none">Everything has been dropped in the last {DROP_DAYS} days</p>}</div> : <WalkPick mode={panel} setMode={setP} onPick={h => onAround(h)} />}
      {!wk && panel === 'best' && !V.focus && <div className="n-df"><button disabled={W.busy} onClick={() => setP('home')}>Plan a walk</button></div>}
    </aside> : <aside {...stylex.props(s.side)}>
      <div {...stylex.props(s.sh)}>
        {panel === 'best' && !wk ? <div {...stylex.props(s.seg, s.grow)}>{(['street', 'suburb'] as const).map(g => <button key={g} aria-pressed={V.dgroup === g} onClick={() => { clearHi(); setV({ dgroup: g }); }} {...stylex.props(s.sb, s.grow, V.dgroup === g && s.segOn)}>{g === 'street' ? 'Streets' : 'Suburbs'}</button>)}</div>
          : <b {...stylex.props(s.grow, s.ell)}>{wk ? `Walk in ${wk.sub}` : 'Plan a walk'}</b>}
        {wk ? <button {...stylex.props(s.sb, s.sbBad)} onClick={clearWalk}><Icon name="x" px={16} />Clear walk</button>
          : panel === 'best' ? <button {...stylex.props(s.sb, s.sbMain)} onClick={() => setP(V.focus ? 'best' : 'home')} disabled={W.busy}><Icon name="pin" px={16} />Plan a walk</button>
          : <button {...stylex.props(s.sb)} onClick={() => setP('best')}>Cancel</button>}
      </div>
      {wk ? <WalkSteps /> : panel === 'best' ? <div ref={flow} {...stylex.props(s.list)}>
        {gs.length ? gs.map((g, i) => <BestRow key={g.k} g={g} i={i} on={hi === i} ask={ask} />) : <div {...stylex.props(s.none)}>Everything has been dropped in the last {DROP_DAYS} days.</div>}
      </div> : <WalkPick mode={panel} setMode={setP} onPick={h => onAround(h)} />}
    </aside>}
  </div>; }
// ---- phones: the map and the lists are separate pages (Hayden, 30 Dec: "the maps and the list should be completely separate") ----
// Three tabs, each the whole page: Streets (best first), Suburbs (find one, or any address) and Map. A street opens its
// letterboxes to tick off; the map button on it goes to the map. Plan a walk is the same button at the bottom of all three,
// and while a walk is on, its name, how far, Clear and Steps are there instead.
const goMap = (f: () => void) => { setV({ dview: 'map' }); setTimeout(() => whenMap(f), 80); };
const noOf = (x: Raw) => [x.unit && x.unit + '/', x.house_number].filter(Boolean).join('') || '?', numOf = (x: Raw) => parseInt(String(x.house_number || '').replace(/^.*\//, '')) || 0;
const stOf = (x: Raw) => (x.street || 'Unknown') as string, sbOf = (x: Raw) => (x.suburb || 'Unknown') as string;
type Ask1 = (q: string, ok: string) => Promise<boolean>;
function HouseRow({ x, name, far }: { x: Raw; name: string; far?: boolean }) { const d = isDropped(x), h = dropHook(x); return <button className="n-lr" aria-pressed={d} aria-label={`${noOf(x)} ${stOf(x)}, ${h.t}${d ? ', dropped, tap to undo' : ', tap when dropped'}`} onClick={() => toggleDrop([x.id], d)}><i>{d && <Icon name="check" px={14} />}</i><b>{name}</b><span>{far ? sbOf(x) : h.t + (h.s ? ' ' + h.s : '')}</span></button>; }
const PlaceRow = ({ name, sub, n, label, onOpen, onTick }: { name: string; sub?: string; n: number; label: string; onOpen: () => void; onTick?: () => void }) => <div className="n-dr"><button className="n-hit" aria-label={label} onClick={onOpen} /><div><b>{name}</b>{sub && <span>{sub}</span>}</div><i aria-label={`${n} letterbox${n === 1 ? '' : 'es'}`}><Icon name="letterbox" px={16} />{n.toLocaleString('en-AU')}</i>{onTick ? <button className="n-dt" aria-label={`Mark ${name} dropped`} onClick={onTick}><Icon name="check" px={18} /></button> : <Icon name="chev" px={16} />}</div>;
function PhoneDrops({ ask, onAround }: { ask: Ask1; onAround: (h: Home) => void }) {
  const [, t] = useState(0), [plan, setPlan] = useState<'home' | 'suburb' | null>(null), [steps, setSteps] = useState(false), [sub, setSub] = useState(''), [st, setSt] = useState<{ st: string; sb: string; top: boolean } | null>(null), [q, setQ] = useState(''), body = useRef<HTMLDivElement>(null);
  const at = V.dview === 'map' ? 'map' : V.dgroup, wk = W.walk, f = V.focus;
  setPanel = p => setPlan(p === 'best' ? null : p);
  useEffect(() => onWalk(() => t(n => n + 1)), []);
  useEffect(() => { const e = body.current; if (!e || V.dview === 'map') return; const id = window.setTimeout(() => warmMap(e.offsetWidth, e.offsetHeight, ask), 1200); return () => clearTimeout(id); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const over = !!(st || sub || plan || steps), high = !!(wk || f);
  useEffect(() => { const e = document.documentElement.style; if (over) e.removeProperty('--tb'); else e.setProperty('--tb', high ? '172px' : '126px'); return () => { e.removeProperty('--tb'); }; }, [over, high]);
  const shut = () => { setSt(null); setSub(''); setPlan(null); setSteps(false); };
  const left = (xs: Raw[]) => xs.filter(x => !isDropped(x)), ids = (xs: Raw[]) => xs.map(x => x.id as number);
  // a street, or a whole suburb, on the map
  const show = (k: string, xs: Raw[]) => { shut(); goMap(() => zoomTo({ k, n: xs.length, avg: 0, ids: ids(xs), pts: xs.filter(x => x.lat != null).map(x => [x.lat, x.lng]) }, -1)); };
  // ---- streets, best first ----
  const best = dropGroups('street').slice(0, 40);
  const streets = <div className="n-dl" hidden={at !== 'street'}>{best.map(g => { const [a, ...r] = g.k.split(', '); return <PlaceRow key={g.k} name={shortAddr(a)} sub={r.join(', ')} n={g.ids.length} label={`Letterboxes on ${g.k}`} onOpen={() => setSt({ st: a, sb: r.join(', '), top: false })} onTick={() => toggleDrop(g.ids, false, ask)} />; })}
    {!best.length && <p className="n-none">Everything has been dropped in the last {DROP_DAYS} days</p>}</div>;
  // ---- suburbs, best first, and finding anything ----
  const rows = at === 'suburb' || sub || st?.top ? dropRows() : [], subs = new Map<string, Map<string, Raw[]>>();
  for (const x of rows) { let m = subs.get(sbOf(x)); if (!m) subs.set(sbOf(x), m = new Map()); const l = m.get(stOf(x)); if (l) l.push(x); else m.set(stOf(x), [x]); }
  const rank = new Map(at === 'suburb' ? dropGroups('suburb').map((g, i) => [g.k, i]) : []), names = [...subs.keys()].sort((a, b) => (rank.get(a) ?? 999) - (rank.get(b) ?? 999) || a.localeCompare(b));
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean), has = (s: string) => words.every(w => s.toLowerCase().includes(w));
  const foundS = words.length ? names.filter(has) : names, foundT = words.length ? names.flatMap(n => [...subs.get(n)!].filter(([a]) => has(`${a} ${n}`) && !has(n)).map(([a, l]) => ({ a, n, l }))).slice(0, 60) : [];
  const foundH = words.length && !foundS.length && !foundT.length ? rows.filter(x => has(`${noOf(x)} ${stOf(x)} ${sbOf(x)}`)).slice(0, 60) : [];
  const count = (m: Map<string, Raw[]>) => [...m.values()].reduce((n, l) => n + left(l).length, 0);
  const suburbs = <div className="n-dl" hidden={at !== 'suburb'}><label className="n-dq"><Icon name="search" px={16} /><input type="search" placeholder="Street, suburb or address" aria-label="Find a street, suburb or address" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} {...stylex.props(s.si)} /></label>
    {foundS.map(n => <PlaceRow key={n} name={n} n={count(subs.get(n)!)} label={`Show ${n}`} onOpen={() => setSub(n)} />)}
    {foundT.map(o => <PlaceRow key={o.a + o.n} name={shortAddr(o.a)} sub={o.n} n={left(o.l).length} label={`Letterboxes on ${o.a}, ${o.n}`} onOpen={() => setSt({ st: o.a, sb: o.n, top: true })} />)}
    {foundH.map(x => <HouseRow key={x.id} x={x} name={`${noOf(x)} ${shortAddr(stOf(x))}`} far />)}
    {!foundS.length && !foundT.length && !foundH.length && <p className="n-none">No match</p>}</div>;
  // ---- one suburb's streets, and one street's letterboxes ----
  const inSub = sub ? [...(subs.get(sub) || new Map<string, Raw[]>())].sort((a, b) => a[0].localeCompare(b[0])) : [], subAll = inSub.flatMap(([, l]) => l);
  const topIds = st?.top && V.dtop ? new Set(ids(rows)) : null, on = st ? (f ? dropRows() : D.drops).filter(x => stOf(x) === st.st && (f || sbOf(x) === st.sb) && (!topIds || topIds.has(x.id) || isDropped(x))).sort((a, b) => numOf(a) - numOf(b) || (parseInt(a.unit) || 0) - (parseInt(b.unit) || 0)) : [];
  const all = (xs: Raw[]) => { const l = left(xs); return <div className="n n-df">{l.length ? <button onClick={() => toggleDrop(ids(l), false, ask)}>Mark all {l.length.toLocaleString('en-AU')} dropped</button> : xs.length ? <button data-quiet="" onClick={() => toggleDrop(ids(xs), true)}>Undo all</button> : null}</div>; };
  // ---- the bottom: plan a walk, or the one that's on ----
  const foot = <div className="n n-df" data-over={at === 'map' ? '' : undefined}>{wk || f ? <div className="n-wb"><div><b>{f ? shortAddr(f.addr) : wk!.sub}</b><span>{wk ? `${wk.km.toFixed(1)} km, about ${wk.mins} min` : `${left(focusRows()).length.toLocaleString('en-AU')} letterboxes`}</span></div>
      <p><button data-quiet="" onClick={() => { clearWalk(); if (f) setV({ focus: null }); }}>Clear</button>{f && <button data-quiet="" onClick={() => setPlan('home')}>Change</button>}<button disabled={W.busy} onClick={() => wk ? setSteps(true) : goMap(() => walk())}>{wk ? 'Steps' : 'Plan the walk'}</button></p></div>
    : <button disabled={W.busy} onClick={() => setPlan('home')}>Plan a walk</button>}</div>;
  return <div className="n n-pd"><div className="n-dh" role="tablist" aria-label="Card drops">{([['street', 'Streets'], ['suburb', 'Suburbs'], ['map', 'Map']] as const).map(([v, l]) => <button key={v} role="tab" aria-selected={at === v} aria-pressed={at === v} onClick={() => setV(v === 'map' ? { dview: 'map' } : { dview: 'list', dgroup: v })}>{l}</button>)}</div>
    <div ref={body} className="n-pdb">{streets}{suburbs}{at === 'map' && <MapView ask={ask} onAround={onAround} foot={foot} />}</div>{at !== 'map' && foot}
    {sub && <PhonePage label={sub} title={sub} onBack={() => setSub('')} actions={<BarButton icon="map" label="Show on the map" onClick={() => show(sub, subAll)} />} foot={all(subAll)}><div className="n n-dl">{inSub.map(([a, l]) => <PlaceRow key={a} name={shortAddr(a)} n={left(l).length} label={`Letterboxes on ${a}, ${sub}`} onOpen={() => setSt({ st: a, sb: sub, top: true })} onTick={left(l).length ? () => toggleDrop(ids(left(l)), false, ask) : undefined} />)}</div></PhonePage>}
    {st && <PhonePage label={`${st.st}, ${st.sb}`} title={shortAddr(st.st)} onBack={() => setSt(null)} actions={<BarButton icon="map" label="Show on the map" onClick={() => show(`${st.st}, ${st.sb}`, on)} />} foot={all(on)}><div className="n n-dl">{on.map(x => <HouseRow key={x.id} x={x} name={noOf(x)} />)}</div></PhonePage>}
    {plan && <PhonePage label="Plan a walk" title="Plan a walk" line={false} onBack={() => setPlan(null)}><div className="n n-pd"><div className="n-dh" role="tablist" aria-label="Plan a walk">{(['home', 'suburb'] as const).map(m => <button key={m} role="tab" aria-selected={plan === m} aria-pressed={plan === m} onClick={() => setPlan(m)}>{m === 'home' ? 'Around a home' : 'A suburb'}</button>)}</div><WalkPick mode={plan} setMode={setPlan} onPick={onAround} /></div></PhonePage>}
    {steps && wk && <PhonePage label="Steps" title={f ? shortAddr(f.addr) : `Walk in ${wk.sub}`} onBack={() => setSteps(false)}><div className="n n-pd"><WalkSteps onStop={(a, b) => { shut(); goMap(() => fitStop(a, b)); }} /></div></PhonePage>}
  </div>; }

function BestRow({ g, i, on, ask }: { g: Group; i: number; on: boolean; ask: (q: string, ok: string) => Promise<boolean> }) { const [st, ...rest] = g.k.split(', '), sub = rest.join(', '), n = g.ids.length;
  return <div data-lit="" {...stylex.props(s.br, on && s.bmOn)}><button {...stylex.props(s.bm)} onClick={() => zoomTo(g, i)} data-tip={`Show ${g.k} on the map`}><span {...stylex.props(s.min, s.grow)}><b {...stylex.props(s.ell, s.block)}>{st}</b><span {...stylex.props(s.dim, s.ell, s.block)}>{sub ? sub + ', ' : ''}{n} letterbox{n === 1 ? '' : 'es'}</span></span></button>
    <button {...stylex.props(s.tick)} aria-label={`Mark ${g.k} dropped`} data-tip="Dropped" onClick={() => toggleDrop(g.ids, false, ask)}><span data-fill="" {...stylex.props(s.tickDot)}><Icon name="check" px={16} /></span></button></div>; }

function Filters({ onClose }: { onClose: () => void }) { useDrops(); const narrow = useNarrow(); const [, t] = useState(0); const c = extraCounts();
  const lay = (v: string) => { const L = new Set(V.lays); L.has(v) ? L.delete(v) : L.add(v); setV({ lays: L }); };
  const tier = (k: string) => { const T = new Set(V.tiers); T.has(k) ? T.delete(k) : T.add(k); setV({ tiers: T }); };
  const mx = (k: 'pipe' | 'sales', on: boolean) => { setV({ mx: { ...V.mx, [k]: on } }); extras(() => t(n => n + 1)); };
  const clear = () => { setV({ lays: new Set(['pins']), tiers: new Set(STREET_KEYS), mx: { sales: false, pipe: false } }); extras(); }, rows = <>
    <div {...stylex.props(s.seg)}>{([['pins', 'Pins'], ['heat', 'Heat'], ['streets', 'Streets']] as const).filter(([v]) => !(v === 'heat' && GL.light)).map(([v, l]) => <button key={v} aria-pressed={V.lays.has(v)} onClick={() => lay(v)} {...stylex.props(s.sb, s.grow, V.lays.has(v) && s.segOn)}>{l}</button>)}</div>
    {V.lays.has('streets') && <div {...stylex.props(s.seg)}>{STREET_KEYS.map(k => <button key={k} aria-pressed={V.tiers.has(k)} onClick={() => tier(k)} {...stylex.props(s.sb, s.grow, s.tierB, !V.tiers.has(k) && s.tierOff)}><i {...stylex.props(s.sw)} style={{ backgroundColor: TIER_COL[k] }} />{STREET_LABELS[k]}</button>)}</div>}
    {([['pipe', 'Our appraisals and listings', c.pipe], ['sales', 'Sold in the last 3 months', c.sales]] as const).map(([k, l, n]) =>
      <button key={k} aria-pressed={V.mx[k]} onClick={() => mx(k, !V.mx[k])} {...stylex.props(s.fr, V.mx[k] && s.frOn)}><span {...stylex.props(s.chk, V.mx[k] && s.chkOn)}>{V.mx[k] && <Icon name="check" px={14} />}</span><span {...stylex.props(s.grow)}>{l}</span>{n != null && V.mx[k] && <em {...stylex.props(s.dim)}>{n}</em>}</button>)}</>;
  if (narrow) return <BottomSheet title="Map" onClose={onClose}>{rows}<button {...stylex.props(s.fr, s.clearN)} onClick={clear}>Clear all</button></BottomSheet>;
  return <div ref={out.pop} {...stylex.props(s.fp, mo.pop)} role="dialog" aria-label="Map filters">
    <div {...stylex.props(s.fh)}><b {...stylex.props(s.grow)}>Map</b><button {...stylex.props(s.sb)} onClick={clear}>Clear all</button><button {...stylex.props(s.sb, s.ic)} aria-label="Close" onClick={onClose}><Icon name="x" px={16} /></button></div>
    {rows}
  </div>; }

// ---- Plan a walk: around a home, or a suburb ----
function WalkPick({ mode, setMode, onPick }: { mode: 'home' | 'suburb' | 'best'; setMode: (m: 'home' | 'suburb') => void; onPick: (h: Home) => void }) {
  const [q, setQ] = useState(''), [found, setFound] = useState<Home[] | null>(null), [sold, setSold] = useState<Home[] | string | null>(null), [all, setAll] = useState({ s: false, o: false });
  useEffect(() => { if (mode === 'home' && sold === null) soldHomes().then(setSold).catch(e => setSold((e as Error).message || "Could not load Dignam's sales")); }, [mode]);
  useEffect(() => { if (q.trim().length < 3) { setFound(null); return; } const t = setTimeout(async () => { try { const r = isDemo() ? { props: [{ id: 1, street_address: '6/12 Waterloo St', suburb: 'Bulli' }] } : await send('search', { q });
    setFound((r.props || []).filter((p: Raw) => p.id).slice(0, 6).map((p: Raw) => ({ id: p.id, addr: p.street_address || '', suburb: p.suburb || '', kind: 'address' as const }))); } catch (e) { toast((e as Error).message); } }, 250); return () => clearTimeout(t); }, [q]);
  const opens = openHomes(known.listings), gs = dropGroups('street');
  const next = isNext(), row = (h: Home, k: string) => next ? <button key={k} className="n-dr" onClick={() => onPick(h)}><div><b>{shortAddr(h.addr)}</b><span>{h.suburb}</span></div><Icon name="chev" px={16} /></button> : <SheetRow key={k} icon={h.kind === 'sold' ? 'house' : h.kind === 'open' ? 'clock' : 'pin'} tone={h.kind === 'sold' ? 'win' : h.kind === 'open' ? 'lead' : 'plain'} title={h.addr} sub={h.suburb} chev onClick={() => onPick(h)} />;
  return <div {...stylex.props(!next && s.list)} className={next ? 'n-dl' : stylex.props(s.list).className}>
    {!next && <div {...stylex.props(s.seg)}>{([['home', 'Around a home'], ['suburb', 'A suburb']] as const).map(([v, l]) => <button key={v} aria-pressed={mode === v} onClick={() => setMode(v)} {...stylex.props(s.sb, s.grow, mode === v && s.segOn)}>{l}</button>)}</div>}
    {mode === 'suburb' ? walkSubs().slice(0, 12).map(o => { const n = Math.min(8, o.n), lb = gs.filter(g => g.k.split(', ').pop() === o.sub && g.pts.length).slice(0, 8).reduce((t, g) => t + g.pts.length, 0);
        if (next) return <button key={o.sub} className="n-dr" onClick={() => { setPanel('best'); if (isPhone()) goMap(() => walkSuburb(o.sub)); else walkSuburb(o.sub); }}><div><b>{o.sub}</b><span>{n} streets</span></div>{lb > 0 && <i data-tip="Letterboxes"><Icon name="letterbox" px={16} />{lb}</i>}<Icon name="chev" px={16} /></button>;
        return <SheetRow key={o.sub} icon="pin" tone="accent" title={o.sub} sub={`${n} streets${lb ? `, ${lb} letterboxes` : ''}`} chev onClick={() => { setPanel('best'); walkSuburb(o.sub); }} />; })
      : <>
        <label {...(next ? { className: 'n-dq' } : stylex.props(s.search))}><Icon name="search" px={next ? 16 : 14} /><input type="search" placeholder="Type any address" aria-label="Type any address" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} {...stylex.props(s.si)} /></label>
        {found && (found.length ? found.map((h, i) => row(h, 'f' + i)) : <div {...stylex.props(s.none)}>No address found</div>)}
        <div {...(next ? { className: 'n-gh' } : stylex.props(s.gh))}>Just sold</div>
        {sold === null ? <div {...stylex.props(s.none)}>Loading</div> : typeof sold === 'string' ? <div {...stylex.props(s.none)}>{sold}</div> : sold.length ? <>{sold.slice(0, all.s ? 40 : 6).map((h, i) => row(h, 's' + i))}{sold.length > 6 && !all.s && <button {...(next ? { className: 'n-dm' } : stylex.props(s.more))} onClick={() => setAll({ ...all, s: true })}>Show {sold.length - 6} more</button>}</> : <div {...stylex.props(s.none)}>Nothing sold in the last 90 days</div>}
        <div {...(next ? { className: 'n-gh' } : stylex.props(s.gh))}>Open homes</div>
        {opens.length ? <>{opens.slice(0, all.o ? 40 : 6).map((h, i) => row(h, 'o' + i))}{opens.length > 6 && !all.o && <button {...(next ? { className: 'n-dm' } : stylex.props(s.more))} onClick={() => setAll({ ...all, o: true })}>Show {opens.length - 6} more</button>}</> : <div {...stylex.props(s.none)}>No open homes coming up</div>}
      </>}
  </div>; }

function WalkSteps({ onStop = fitStop }: { onStop?: typeof fitStop }) { const w = W.walk!;
  if (isNext()) return <div className="n-dl"><div className="n-dk"><b>{w.km.toFixed(1)} km</b>about {w.mins} min</div>
    {w.steps.map((st, j) => st.kind === 'turn' ? <div key={j} className="n-dn"><span>{st.text}</span><em>{st.d}</em></div> : <button key={j} className="n-dr" onClick={() => onStop(w.stops[st.i].a, w.stops[st.i].b)}><u>{st.i + 1}</u><div><b>{shortAddr(st.street)}</b></div><i data-tip="Letterboxes"><Icon name="letterbox" px={16} />{st.n}</i></button>)}
    {!w.routed && <p className="n-none">Walking directions weren't available, so this shows the order only</p>}</div>;
  return <div {...stylex.props(s.list)}>
    <div {...stylex.props(s.wh)}><b>{w.km.toFixed(1)} km</b><span {...stylex.props(s.dim)}>about {w.mins} min</span></div>
    {w.steps.map((st, j) => st.kind === 'turn' ? <div key={j} {...stylex.props(s.turn)}><Icon name="chev" px={14} /><span {...stylex.props(s.grow)}>{st.text}</span><em {...stylex.props(s.dim)}>{st.d}</em></div>
      : <button key={j} {...stylex.props(s.stop)} onClick={() => fitStop(w.stops[st.i].a, w.stops[st.i].b)}><span {...stylex.props(s.rank, st.i === 0 && s.rankStart)}>{st.i ? st.i + 1 : 'S'}</span><b {...stylex.props(s.grow, s.ell)}>Drop along {st.street}</b><em {...stylex.props(s.dim, s.nw)}>{st.n} letterboxes</em></button>)}
    <div {...stylex.props(s.turn)}><Icon name="check" px={14} /><span>Finish</span></div>
    {!w.routed && <div {...stylex.props(s.none)}>Walking directions weren't available, so this shows the order only.</div>}
  </div>; }

// how far around the home: a slider over a small map, then the walk
function AroundSheet({ h: h0, onClose }: { h: Home; onClose: () => void }) {
  const [h, setH] = useState<Home | null>(h0.lat != null ? h0 : null), [r, setR] = useState(400), box = useRef<HTMLDivElement>(null), mref = useRef<maplibregl.Map | null>(null);
  useEffect(() => { if (h) return; (isDemo() ? Promise.resolve({ lat: -34.3375, lng: 150.9196 }) : send('area_preview', { id: h0.id })).then(d => { if (d.error) throw new Error(d.error); setH({ ...h0, lat: d.lat, lng: d.lng }); }).catch(e => { toast((e as Error).message || 'That home has no map position yet'); onClose(); }); }, []);
  const c = h ? [h.lat!, h.lng!] : null, pts = c ? D.drops.filter(x => x.lat != null).map(x => ({ x, m: Math.round(dist(c, [x.lat, x.lng])) })).filter(o => o.m <= 1000) : [];
  const inn = pts.filter(o => o.m <= r), left = inn.filter(o => !isDropped(o.x)).length;
  useEffect(() => { if (!c || !box.current || mref.current) return; let dead = false;
    baseStyle().then(st => { if (dead || !box.current) return;
      const m = new maplibregl.Map({ container: box.current, style: st, center: [c[1], c[0]], zoom: 15, attributionControl: { compact: true }, dragRotate: false });
      m.on('load', () => { m.addSource('dots', { type: 'geojson', data: dots(pts, r) as never }); m.addSource('ring', { type: 'geojson', data: ring(c, r) as never });
        m.addLayer({ id: 'ring', type: 'fill', source: 'ring', paint: { 'fill-color': MAP.circleFill, 'fill-opacity': .1 } }); m.addLayer({ id: 'ring-l', type: 'line', source: 'ring', paint: { 'line-color': MAP.circle, 'line-width': 2 } });
        m.addLayer({ id: 'dots', type: 'circle', source: 'dots', paint: { 'circle-radius': ['case', ['get', 'on'], 4.5, 3], 'circle-color': ['case', ['get', 'on'], MAP.inside, MAP.outside], 'circle-opacity': ['case', ['get', 'on'], .95, .5] } });
        const e = document.createElement('div'); e.className = 'dp-home'; new maplibregl.Marker({ element: e }).setLngLat([c[1], c[0]]).addTo(m); fit(m, c, r); });
      mref.current = m; });
    return () => { dead = true; mref.current?.remove(); mref.current = null; }; }, [h]);
  useEffect(() => { const m = mref.current; if (!m || !c || !m.getSource('dots')) return; (m.getSource('dots') as maplibregl.GeoJSONSource).setData(dots(pts, r) as never); (m.getSource('ring') as maplibregl.GeoJSONSource).setData(ring(c, r) as never); }, [r]);
  const make = () => { if (!h) return; clearWalk(); setV({ focus: { lat: h.lat, lng: h.lng, r, label: (h.kind === 'sold' ? 'Just sold ' : h.kind === 'open' ? 'Open home ' : 'Around ') + h.addr, addr: h.addr, suburb: h.suburb, kind: h.kind, at: Date.now() }, dview: 'map' });
    setPanel('best'); onClose(); setTimeout(() => whenMap(() => walk()), 600); };
  return <Sheet title={(h0.kind === 'sold' ? 'Just sold ' : h0.kind === 'open' ? 'Open home ' : 'Around ') + h0.addr} onClose={onClose}>
    <div {...stylex.props(s.am)} ref={box} />
    <Bit c="np-n np-line" {...stylex.props(s.ac)}><b {...stylex.props(s.big)}>{left.toLocaleString('en-AU')}</b><span {...stylex.props(s.grow, s.dim)}>letterboxes to drop</span><span {...stylex.props(s.dim)}><b>{m2(r)}</b> {inn.length - left ? `${(inn.length - left).toLocaleString('en-AU')} already dropped` : ''}</span></Bit>
    <input type="range" min={100} max={1000} step={50} value={r} aria-label="How far around" onChange={e => setR(+e.target.value)} onMouseUp={() => mref.current && c && fit(mref.current, c, r)} onTouchEnd={() => mref.current && c && fit(mref.current, c, r)} {...stylex.props(s.range)} />
    <Foot only cancel={onClose}><B {...stylex.props(s.go)} disabled={!left} onClick={make}>{left ? `Plan the walk, ${left.toLocaleString('en-AU')} letterboxes` : inn.length ? 'All dropped in that area' : 'No letterboxes in that area'}</B></Foot>
  </Sheet>; }
const dots = (pts: { x: Raw; m: number }[], r: number): Raw => ({ type: 'FeatureCollection', features: pts.map(o => ({ type: 'Feature', properties: { on: o.m <= r && !isDropped(o.x) }, geometry: { type: 'Point', coordinates: [o.x.lng, o.x.lat] } })) });
const ring = (c: number[], r: number): Raw => { const p: number[][] = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; p.push([c[1] + r * Math.sin(a) / (111320 * Math.cos(c[0] * Math.PI / 180)), c[0] + r * Math.cos(a) / 111320]); } return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [p] } }; };
const fit = (m: Raw, c: number[], r: number) => { const dl = r / 111320, dg = r / (111320 * Math.cos(c[0] * Math.PI / 180)); m.fitBounds([[c[1] - dg, c[0] - dl], [c[1] + dg, c[0] + dl]], { padding: 16, duration: 300 }); };

// ---- the checklist: suburb, street, each house with a tick ----
// 24 Dec (HAY-140, Hayden: the list is too confusing and hard to get to something specific): one column instead of
// streets flowing down newspaper columns; each house one line under its street (number, why, how good) instead of two
// lines repeating the street; the suburb and street bars stay at the top while their houses scroll by; the search
// filters the list as you type by street, suburb or address instead of only jumping to a suburb.
// The new look's list (Hayden, 29 Dec: "lists isn't really that great"): suburbs on one side, that suburb's streets on the
// other. A street is one row; press it for its houses. A street with one house is just that house, so nothing takes two rows.
function DropList({ ask }: { ask: (q: string, ok: string) => Promise<boolean> }) { const [q, setQ] = useState(''), [sel, setSel] = useState(''), [open, setOpen] = useState(''), narrow = useNarrow(), pane = useRef<HTMLDivElement>(null);
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean), no = (x: Raw) => [x.unit && x.unit + '/', x.house_number].filter(Boolean).join('') || '?', num = (x: Raw) => parseInt(String(x.house_number || '').replace(/^.*\//, '')) || 0;
  const subs = new Map<string, Map<string, Raw[]>>(), tier = dropTier();
  for (const x of dropRows()) { const sb = x.suburb || 'Unknown', st = x.street || 'Unknown'; if (words.length) { const a = `${no(x)} ${st} ${sb}`.toLowerCase(); if (!words.every(w => a.includes(w))) continue; }
    let m = subs.get(sb); if (!m) subs.set(sb, m = new Map()); const l = m.get(st); if (l) l.push(x); else m.set(st, [x]); }
  const names = [...subs.keys()].sort((a, b) => a.localeCompare(b)), cur = subs.has(sel) ? sel : !narrow || names.length === 1 ? names[0] || '' : '', left = (m: Map<string, Raw[]>) => [...m.values()].reduce((t, l) => t + l.filter(x => !isDropped(x)).length, 0);
  useEffect(() => { pane.current?.scrollTo(0, 0); }, [cur]);
  const pick = (v: string) => { setSel(v); setOpen(''); }, say = (x: Raw) => { const h = dropHook(x); return h.t + (h.s ? ' ' + h.s : ''); };
  const label = (x: Raw) => `${no(x)} ${x.street || 'Unknown'}, ${dropHook(x).t}, ${['', 'worth a card', 'good', 'one of the best'][tier(x)]}${isDropped(x) ? ', dropped, tap to undo' : ', tap when dropped'}`;
  const house = (x: Raw, name: string, c?: string) => <button key={x.id} className={'n-lr' + (c || '')} aria-pressed={isDropped(x)} aria-label={label(x)} onClick={() => toggleDrop([x.id], isDropped(x))}><i>{isDropped(x) && <Icon name="check" px={14} />}</i><b>{name}</b><span>{say(x)}</span></button>;
  const find = <label className="n-dq"><Icon name="search" px={16} /><input type="search" placeholder="Street, suburb or address" aria-label="Find a street, suburb or address" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setQ(''); }} {...stylex.props(s.si)} /></label>;
  return <div className="n n-lp">
    {(!narrow || !cur || names.length === 1) && <div className="n-ls">{find}{!(narrow && cur) && <div className="n-dl">{names.map(v => <button key={v} className="n-dr" data-on={v === cur ? '' : undefined} aria-label={`Show ${v}`} onClick={() => pick(v)}><div><b>{v}</b></div><i data-tip="Letterboxes to drop"><Icon name="letterbox" px={16} />{left(subs.get(v)!).toLocaleString('en-AU')}</i></button>)}{!names.length && <p className="n-none">No match</p>}</div>}</div>}
    {cur && <div className="n-lm"><div className="n-dh">{narrow && names.length > 1 && <button className="n-ic" aria-label="All suburbs" onClick={() => setSel('')}><Icon name="back" px={20} /></button>}<b>{cur}</b></div>
      <div ref={pane} className="n-dl">{[...subs.get(cur)!].sort((a, b) => a[0].localeCompare(b[0])).map(([st, l]) => { if (l.length === 1) return house(l[0], `${no(l[0])} ${shortAddr(st)}`);
        const ids = l.filter(x => !isDropped(x)).map(x => x.id), done = !ids.length, on = open === st; if (on) l.sort((a, b) => num(a) - num(b) || (parseInt(a.unit) || 0) - (parseInt(b.unit) || 0));
        return <div key={st}><div className="n-lr" data-done={done ? '' : undefined} data-open={on ? '' : undefined}><button className="n-hit" aria-expanded={on} aria-label={`Houses on ${st}`} onClick={() => setOpen(on ? '' : st)} /><button className="n-lt" data-hit="" aria-label={done ? `Undo all on ${st}` : `Tick all on ${st}`} data-tip={done ? 'Undo' : 'Mark the street dropped'} onClick={() => done ? toggleDrop(l.map(x => x.id), true) : toggleDrop(ids, false, ask)}><i>{done && <Icon name="check" px={14} />}</i></button><b>{shortAddr(st)}</b><span>{done ? 'All dropped' : `${ids.length} letterbox${ids.length === 1 ? '' : 'es'}`}</span><Icon name="down" px={16} /></div>
          {on && l.map(x => house(x, no(x), ' n-lh'))}</div>; })}</div></div>}
  </div>; }

function Checklist({ ask }: { ask: (q: string, ok: string) => Promise<boolean> }) { const [q, setQ] = useState(''), [open, setOpen] = useState<Set<string>>(new Set());
  const all = dropRows(), words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const addr = (x: Raw) => `${[x.unit && x.unit + '/', x.house_number].filter(Boolean).join('')} ${x.street || ''} ${x.suburb || ''}`.toLowerCase();
  const rows = words.length ? all.filter(x => { const a = addr(x); return words.every(w => a.includes(w)); }) : all, bySub = new Map<string, Map<string, Raw[]>>();
  for (const x of rows) { const sb = x.suburb || 'Unknown', st = x.street || 'Unknown'; if (!bySub.has(sb)) bySub.set(sb, new Map()); const m = bySub.get(sb)!; if (!m.has(st)) m.set(st, []); m.get(st)!.push(x); }
  const num = (x: Raw) => parseInt(String(x.house_number || '').replace(/^.*\//, '')) || 0, unitN = (x: Raw) => parseInt(x.unit) || 0, big = rows.length > 1500, tier = dropTier();
  const subsL = [...bySub.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([sb, m]) => ({ sb, m, tot: [...m.values()].reduce((a, xs) => a + xs.length, 0), left: [...m.values()].reduce((a, xs) => a + xs.filter(x => !isDropped(x)).length, 0) }));
  const one = subsL.length === 1 && !words.length;
  return <div {...stylex.props(s.cl)}>
    {(all.length > 20 || words.length > 0) && <label {...stylex.props(s.search)}><Icon name="search" px={14} /><input type="search" placeholder="Street, suburb or address" aria-label="Find a street, suburb or address" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setQ(''); }} {...stylex.props(s.si)} />{words.length > 0 && <span {...stylex.props(s.dim, s.nw)}>{rows.length.toLocaleString('en-AU')}</span>}</label>}
    <div {...stylex.props(s.cols)}>
      {!rows.length && <div {...stylex.props(s.noHit)}><b>No match</b><button {...stylex.props(s.sb)} onClick={() => setQ('')}><Icon name="x" px={14} />Clear</button></div>}
      {subsL.map(({ sb, m, tot, left }) => { const shut = big && !open.has(sb);
        return <section key={sb} {...stylex.props(s.subS)}>
          {!one && <button {...stylex.props(s.subH)} aria-expanded={!shut} onClick={() => big && setOpen(o => { const n = new Set(o); n.has(sb) ? n.delete(sb) : n.add(sb); return n; })}><b {...stylex.props(s.grow)}>{sb}</b><span {...stylex.props(s.nw)}>{left.toLocaleString('en-AU')}/{tot.toLocaleString('en-AU')}</span>{big && <Icon name={shut ? 'chev' : 'down'} px={14} />}</button>}
          {!shut && [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([st, xs]) => { xs.sort((a, b) => (+isDropped(a) - +isDropped(b)) || num(a) - num(b) || unitN(a) - unitN(b)); const ids = xs.filter(x => !isDropped(x)).map(x => x.id);
            return <div key={st} {...stylex.props(s.street)} style={{ containIntrinsicSize: `auto ${(isPhone() ? 40 : 36) + xs.length * (isPhone() ? 50 : 42)}px` }}>
              <div {...stylex.props(s.stH, one && s.stTop)}><b {...stylex.props(s.ell)}>{st}</b>{ids.length ? <span {...stylex.props(s.dim, s.nw)}>{ids.length}</span> : <span {...stylex.props(s.okIc)} aria-label="All dropped"><Icon name="check" px={14} /></span>}<span {...stylex.props(s.grow)} />{ids.length > 1 && <button data-hit="" {...stylex.props(s.sb, s.sbSm)} aria-label={`Tick all on ${st}`} onClick={() => toggleDrop(ids, false, ask)}><Icon name="check" px={14} />Tick all</button>}</div>
              {xs.map(x => { const d = isDropped(x), n = [x.unit && x.unit + '/', x.house_number].filter(Boolean).join('') || '?', hk = dropHook(x), t = tier(x);
                return <button key={x.id} aria-pressed={d} onClick={() => toggleDrop([x.id], d)} aria-label={`${n} ${st}, ${hk.t}, ${['', 'worth a card', 'good', 'one of the best'][t]}${d ? ', dropped, tap to undo' : ', tap when dropped'}`} {...stylex.props(s.hr, d && s.hrOn)}>
                  <span {...stylex.props(s.circ, d && s.circOn)}>{d && <Icon name="check" px={14} />}</span>
                  <b {...stylex.props(s.hn, d && s.strike)}>{n}</b>
                  <span {...stylex.props(s.hook, s.grow)}><span {...stylex.props(s.hi, HT[hk.tone as keyof typeof HT])}><Icon name={hk.i} px={14} /></span><span {...stylex.props(s.ell)}>{hk.t}</span>{hk.s && <em {...stylex.props(s.dim, s.nw)}>{hk.s}</em>}</span>
                  <span {...stylex.props(s.str)} aria-hidden="true">{[1, 2, 3].map(b => <i key={b} {...stylex.props(s.blk, b <= t && s.blkOn)} />)}</span></button>; })}
            </div>; })}
        </section>; })}
    </div></div>; }

const s = stylex.create({
  page: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, gap: '2px' },
  empty: { height: '100%', display: 'grid', placeItems: 'center', color: color.text1 },
  nw: { whiteSpace: 'nowrap', flexShrink: 0 },
  dim: { color: color.text3, fontSize: size.sm, fontStyle: 'normal' }, grow: { flexGrow: 1 }, min: { minWidth: 0 }, block: { display: 'block' },
  ell: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }, strike: { textDecoration: 'line-through', color: color.text3 },
  bar: { display: 'flex', alignItems: 'center', gap: space.s3 },
  seg: { display: 'flex', gap: '2px', minWidth: 0 },
  sb: { height: { default: '32px', '@media (max-width: 700px)': '40px' }, paddingInline: space.s3, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 },
  ic: { width: '32px', paddingInline: 0 },
  segOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover, '@media (max-width: 700px)': color.accentSoft }, color: { default: color.onColour, '@media (max-width: 700px)': color.selectedText } },
  sbOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  sbMain: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  sbBad: { backgroundColor: { default: color.bad, ':hover': color.bad }, color: color.onColour },
  fbar: { display: 'flex', alignItems: 'center', gap: space.s4, paddingInline: { default: space.s4, '@media (max-width: 700px)': space.s5 }, height: '56px', backgroundColor: color.surface, flexShrink: 0, boxShadow: `inset 3px 0 0 ${color.accent}` },
  tile: { width: '36px', height: '36px', display: 'grid', placeItems: 'center', backgroundColor: color.accent, color: color.onColour, flexShrink: 0 },
  split: { flexGrow: 1, minHeight: 0, display: 'grid', gridTemplateColumns: { default: 'minmax(0,1fr) 340px', '@media (max-width: 899px)': '1fr' }, gridTemplateRows: { default: '1fr', '@media (max-width: 899px)': 'minmax(0,1.3fr) minmax(0,1fr)' }, gap: '2px' },
  solo: { gridTemplateColumns: '1fr', gridTemplateRows: 'minmax(0,1fr)' },
  map: { position: 'relative', minHeight: 0, minWidth: 0, overflow: 'hidden', backgroundColor: color.surface },
  full: { position: 'fixed', inset: 0, zIndex: 60 },
  fill: { position: 'absolute', inset: 0 },
  clearN: { justifyContent: 'center', marginTop: space.s3, fontWeight: 600 },
  // full screen on a phone the map runs under the clock, so its buttons step down
  ctlF: { top: 'calc(12px + env(safe-area-inset-top))' },
  ctl: { position: 'absolute', top: space.s4, left: { default: space.s4, '@media (max-width: 700px)': space.s5 }, display: 'flex', gap: '2px', zIndex: 2 },
  mb: { height: { default: '36px', '@media (max-width: 700px)': '44px' }, paddingInline: space.s4, display: 'inline-flex', alignItems: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontFamily: 'inherit', fontSize: { default: size.md, '@media (max-width: 700px)': size.sm }, fontWeight: 600, cursor: 'pointer', position: 'relative' },
  mbGo: { backgroundColor: { default: color.done, ':hover': color.done }, color: color.onColour },
  ic2: { order: 1, width: { default: '36px', '@media (max-width: 700px)': '44px' }, paddingInline: 0, justifyContent: 'center', ':disabled': { color: color.text4, cursor: 'default' } },
  mbOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  fs: { position: 'absolute', top: space.s4, right: { default: space.s4, '@media (max-width: 700px)': space.s5 }, width: { default: '36px', '@media (max-width: 700px)': '44px' }, paddingInline: 0, justifyContent: 'center', zIndex: 2 },
  dot: { width: '8px', height: '8px', backgroundColor: color.late, marginLeft: space.s1 },
  fp: { position: 'absolute', top: '56px', left: space.s4, width: '320px', maxWidth: 'calc(100% - 24px)', display: 'flex', flexDirection: 'column', gap: '2px', backgroundColor: color.surface, padding: space.s3, zIndex: 3, boxShadow: `0 8px 24px ${color.shade}` },
  fh: { display: 'flex', alignItems: 'center', gap: '2px', paddingLeft: space.s2, height: '36px' },
  tierB: { paddingInline: space.s2, gap: space.s1 }, tierOff: { color: color.text4 },
  sw: { width: '10px', height: '10px', flexShrink: 0 },
  fr: { display: 'flex', alignItems: 'center', gap: space.s3, height: { default: '40px', '@media (max-width: 700px)': '48px' }, flexShrink: 0, paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, textAlign: 'left', cursor: 'pointer' },
  frOn: { color: color.text1 },
  chk: { width: '20px', height: '20px', display: 'grid', placeItems: 'center', backgroundColor: color.raised2, color: color.onColour, flexShrink: 0 }, chkOn: { backgroundColor: color.accent },
  side: { display: 'flex', flexDirection: 'column', gap: '2px', minHeight: 0, backgroundColor: color.bg },
  sh: { display: 'flex', alignItems: 'center', gap: space.s3, height: { default: '48px', '@media (max-width: 700px)': '56px' }, paddingInline: { default: space.s3, '@media (max-width: 700px)': space.s5 }, backgroundColor: color.surface, flexShrink: 0 },
  list: { display: 'flex', flexDirection: 'column', gap: '2px', minHeight: 0, flexGrow: 1, overflowY: 'auto' },
  none: { paddingBlock: space.s4, paddingInline: { default: space.s4, '@media (max-width: 700px)': space.s5 }, color: color.text3, fontSize: size.sm },
  // 13 Dec: one hover for the whole row (name and tick together); only the circle itself fills green.
  br: { display: 'flex', alignItems: 'center', gap: 0, flexShrink: 0, borderBottomWidth: { default: 0, '@media (max-width: 700px)': '1px' }, borderBottomStyle: 'solid', borderBottomColor: color.line, backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': color.bg } },
  bm: { flexGrow: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: space.s3, height: { default: '52px', '@media (max-width: 700px)': '60px' }, paddingInline: { default: space.s3, '@media (max-width: 700px)': space.s5 }, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, fontFamily: 'inherit', fontSize: size.md, textAlign: 'left', cursor: 'pointer' },
  bmOn: { backgroundColor: { default: color.selected, ':hover': color.selected }, boxShadow: `inset 3px 0 0 ${color.accent}` },
  rank: { width: '28px', height: '28px', display: 'grid', placeItems: 'center', backgroundColor: color.raised2, color: color.text1, fontSize: size.sm, fontWeight: 600, flexShrink: 0 },
  rankTop: { backgroundColor: color.accent, color: color.onColour }, rankStart: { backgroundColor: color.done, color: color.onColour },
  // 13 Dec: the tick was a full height green block on every row. Now a small ring in the row's own colour; the 52px tap area stays.
  tick: { width: '52px', height: '52px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: 'transparent', color: color.done, cursor: 'pointer', flexShrink: 0 },
  tickDot: { width: '30px', height: '30px', borderRadius: '50%', transition: 'background-color 150ms ease-out, color 150ms ease-out', display: 'grid', placeItems: 'center', borderWidth: '1.5px', borderStyle: 'solid', borderColor: { default: color.done, '@media (max-width: 700px)': color.line }, backgroundColor: { default: 'transparent', ':hover': color.done, ':active': color.done }, color: { default: 'inherit', ':hover': color.onColour, ':active': color.onColour } },
  wh: { display: 'flex', alignItems: 'baseline', gap: space.s3, padding: space.s4, backgroundColor: color.surface, fontSize: size.xl, flexShrink: 0 },
  turn: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '36px', paddingInline: space.s4, backgroundColor: color.surface, color: color.text2, fontSize: size.sm, flexShrink: 0 },
  stop: { display: 'flex', alignItems: 'center', gap: space.s3, height: '48px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontFamily: 'inherit', fontSize: size.md, textAlign: 'left', cursor: 'pointer', flexShrink: 0 },
  search: { display: 'flex', alignItems: 'center', gap: space.s3, height: { default: '40px', '@media (max-width: 700px)': '44px' }, paddingInline: { default: space.s3, '@media (max-width: 700px)': space.s5 }, backgroundColor: color.raised, color: color.text3, boxShadow: `inset 3px 0 0 ${color.accent}`, flexShrink: 0 },
  si: { flexGrow: 1, minWidth: 0, height: '100%', borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontFamily: 'inherit', fontSize: size.md },
  gh: { paddingTop: space.s4, paddingBottom: space.s2, paddingInline: { default: space.s3, '@media (max-width: 700px)': space.s5 }, color: color.text3, fontSize: size.xs, fontWeight: 600, flexShrink: 0 },
  more: { height: { default: '40px', '@media (max-width: 700px)': '48px' }, borderWidth: 0, backgroundColor: 'transparent', color: color.accentText, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer', flexShrink: 0 },
  am: { position: 'relative', height: '300px', backgroundColor: color.raised, flexShrink: 0 },
  ac: { display: 'flex', alignItems: 'baseline', gap: space.s3 }, big: { fontSize: size.xl },
  range: { width: '100%', accentColor: color.accent },
  go: { height: '44px', borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover, ':disabled': color.raised2 }, color: color.onColour, fontFamily: 'inherit', fontSize: size.md, fontWeight: 600, cursor: 'pointer' },
  cl: { flexGrow: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '2px', width: '100%', maxWidth: '1100px' },
  noHit: { display: 'flex', alignItems: 'center', gap: space.s3, height: '44px', paddingInline: { default: space.s3, '@media (max-width: 700px)': space.s5 }, color: color.text1 },
  cols: { flexGrow: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: { default: '2px', '@media (max-width: 700px)': 0 } },
  subS: { display: 'flex', flexDirection: 'column', gap: '2px' },
  // The suburb bar and the street bar stay at the top of the list while their houses scroll under them.
  subH: { position: 'sticky', top: 0, zIndex: 2, width: '100%', display: 'flex', alignItems: 'center', gap: space.s3, height: '40px', paddingInline: { default: space.s3, '@media (max-width: 700px)': space.s5 }, borderWidth: 0, backgroundColor: { default: color.accentSoft, '@media (max-width: 700px)': color.bg }, color: { default: color.selectedText, '@media (max-width: 700px)': color.text1 }, fontFamily: 'inherit', fontSize: size.md, textAlign: 'left', cursor: 'pointer', flexShrink: 0 },
  street: { display: 'flex', flexDirection: 'column', gap: { default: '2px', '@media (max-width: 700px)': 0 }, flexShrink: 0, contentVisibility: 'auto' },   // only the streets on screen are drawn: 1,000 letterboxes at once made List slow to open (25 Dec)
  stH: { position: 'sticky', top: '40px', zIndex: 1, display: 'flex', alignItems: 'center', gap: space.s3, height: { default: '36px', '@media (max-width: 700px)': '40px' }, paddingInline: { default: space.s3, '@media (max-width: 700px)': space.s5 }, backgroundColor: { default: color.raised, '@media (max-width: 700px)': color.surface }, color: color.text1, fontSize: { default: size.md, '@media (max-width: 700px)': size.sm } },
  stTop: { top: 0 },
  sbSm: { height: { default: '28px', '@media (max-width: 700px)': '32px' }, backgroundColor: { default: color.raised2, ':hover': color.hover } },
  okIc: { display: 'grid', placeItems: 'center', color: color.done, flexShrink: 0 },
  hr: { display: 'flex', alignItems: 'center', gap: { default: space.s3, '@media (max-width: 700px)': space.s4 }, height: { default: '40px', '@media (max-width: 700px)': '48px' }, paddingInline: { default: space.s3, '@media (max-width: 700px)': space.s5 }, borderWidth: 0, borderBottomWidth: { default: 0, '@media (max-width: 700px)': '1px' }, borderBottomStyle: 'solid', borderBottomColor: color.line, backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': color.bg }, color: color.text1, fontFamily: 'inherit', fontSize: size.md, textAlign: 'left', cursor: 'pointer', width: '100%', flexShrink: 0 },
  hrOn: { opacity: 0.6 },
  hn: { width: '72px', flexShrink: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontVariantNumeric: 'tabular-nums' },
  circ: { width: '22px', height: '22px', display: 'grid', placeItems: 'center', backgroundColor: color.raised2, color: color.onColour, flexShrink: 0 }, circOn: { backgroundColor: color.done },
  hook: { display: 'flex', alignItems: 'center', gap: space.s2, fontSize: size.sm, color: color.text2, minWidth: 0 },
  hi: { width: '18px', height: '18px', display: 'grid', placeItems: 'center', flexShrink: 0, color: color.onColour },
  str: { display: 'flex', gap: '2px', flexShrink: 0 }, blk: { width: '6px', height: '14px', backgroundColor: color.raised2 }, blkOn: { backgroundColor: color.accentText },
});
const HT = stylex.create({ bad: { backgroundColor: { default: color.late, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.badText } }, nothing: { backgroundColor: { default: color.nothing, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.nothingText } }, win: { backgroundColor: { default: color.done, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.winText } }, accent: { backgroundColor: { default: color.accent, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.accentText } }, later: { backgroundColor: { default: color.warn, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.laterText } }, none: { backgroundColor: { default: color.raised2, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.text2 } } });
