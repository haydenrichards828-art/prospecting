// The house photo opened big (HAY-149, Hayden: "you can't move to aerial or street from the maximise, and there's
// nothing useful once you're in"). Street | Aerial switches here too; the aerial is a map you zoom and drag with every
// lot line on it and their block outlined; beside it (under it on a phone) the facts about the block (js/61-block.js).
// LotLines draws the same lot lines over the small aerial photo on the call screen and the person page.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, useNarrow } from './parts';
import { Box } from './box';
import { BarButton, PhonePage } from './phone';
import { look, lotsAround, theirLot, split, minLot, zoneOf, heightOf, fsrOf, type Block, type Lot } from '../calls/block';
import { mapsUrl, price2 } from '../calls/logic';
import { svDate } from '../calls/streetview';
import type { BlockMap } from './blockmap';
import type { Raw } from '../live';
import { MAP } from '../theme';

type Sv = { url: string; date: string } | null;
const R = 20037508.342789244, mx = (lo: number) => lo * R / 180, my = (la: number) => Math.log(Math.tan((90 + la) * Math.PI / 360)) * R / Math.PI;

// ---- the lot lines over a small aerial photo, drawn to the same box the photo was asked for (calls/logic aerialUrl) ----
export function LotLines({ r, w = 640, h = 440, hide }: { r: Raw; w?: number; h?: number; hide?: boolean }) {
  const [ls, setLs] = useState<{ all: Lot[]; mine: Lot | null } | null>(null), id = r.property_id;
  useEffect(() => { let gone = false; setLs(null); if (r.lat == null || r.lng == null) return;
    Promise.all([lotsAround(+r.lng, +r.lat), theirLot(r).catch(() => null)]).then(([all, mine]) => { if (!gone) setLs({ all, mine }); }).catch(() => {});
    return () => { gone = true; }; }, [id]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!ls || r.lat == null) return null;
  // the photo server stretches the box to the photo's shape, so one size per pixel both ways (the bigger of the two)
  const la = +r.lat, lo = +r.lng, vs = 0.00055, hs = vs * (w / h) / 0.829, cx = mx(lo), cy = my(la), res = Math.max((mx(lo + hs) - mx(lo - hs)) / w, (my(la + vs) - my(la - vs)) / h);
  const d = (l: Lot) => l.rings.map(ring => 'M' + ring.map(([x, y]) => ((mx(x) - cx) / res + w / 2).toFixed(1) + ' ' + ((cy - my(y)) / res + h / 2).toFixed(1)).join('L') + 'Z').join('');
  return <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" {...stylex.props(s.lines, hide && s.hide)}>
    <path d={ls.all.filter(l => l.id !== ls.mine?.id).map(d).join('')} stroke={MAP.lot} {...stylex.props(s.lot)} />
    {ls.mine && <path d={d(ls.mine)} fill={MAP.mineFill} stroke={MAP.mine} {...stylex.props(s.mine)} />}</svg>;
}

// ---- the facts about the block ----
type Row = { icon: string; tone: 'accent' | 'lead' | 'win' | 'bad' | 'later' | 'plain' | 'late'; v: string; k: string };
function rows(r: Raw, b: Block | null): (Row | 'wait')[] {
  const y = r.last_sale_date ? new Date().getFullYear() - +String(r.last_sale_date).slice(0, 4) : null, out: (Row | 'wait')[] = [];
  if (!b || b.lotWait) out.push('wait'); else if (b.lot) out.push({ icon: 'land', tone: 'accent', v: b.lot.m2.toLocaleString('en-AU') + ' m²', k: b.lot.label });
  if (!b || b.planWait) out.push('wait', 'wait', 'wait');
  else { const z = zoneOf(b), sp = b.lotWait ? null : split(b), mn = minLot(b), ht = heightOf(b), f = fsrOf(b);
    if (z) out.push({ icon: 'house', tone: 'lead', v: z, k: 'Zoning' });
    if (sp) out.push(sp.n >= 2 ? { icon: 'check', tone: 'win', v: `Could split in ${sp.n}`, k: `Min lot ${sp.min} m², rough guide` } : { icon: 'x', tone: 'bad', v: 'Too small to split', k: `Min lot ${sp.min} m²` });
    else if (mn) out.push({ icon: 'land', tone: 'plain', v: mn + ' m²', k: 'Min lot size' });
    if (ht) out.push({ icon: 'up', tone: 'plain', v: ht, k: 'Height limit' });
    if (f) out.push({ icon: 'scale', tone: 'plain', v: f, k: 'Floor space ratio' }); }
  if (y != null) out.push({ icon: 'cal', tone: 'later', v: `${y} year${y === 1 ? '' : 's'}`, k: `Bought ${String(r.last_sale_date).slice(0, 4)}${r.last_sale_price ? ' for ' + price2(r.last_sale_price) : ''}` });
  if (r.fire_zone) out.push({ icon: 'fire', tone: 'late', v: 'Bushfire prone', k: r.fire_zone === 'Vegetation Buffer' ? 'Bush edge' : 'In bushland' });
  if (r.flood_zone) out.push({ icon: 'drop', tone: 'lead', v: 'Flood area', k: 'Flood planning' });
  return out;
}
function Facts({ r, b, retry }: { r: Raw; b: Block | null; retry: () => void }) {
  const list = rows(r, b), none = !!b && !b.lotWait && !b.planWait && b.failed && !b.lot && !b.zone;
  return <div {...stylex.props(s.facts)}>
    {none && <div {...stylex.props(s.err)} role="alert"><Icon name="warn" px={16} /><span {...stylex.props(s.errT)}>NSW maps not answering</span><button {...stylex.props(s.retry)} onClick={retry}>Retry</button></div>}
    {list.map((x, i) => x === 'wait' ? <div key={'w' + i} {...stylex.props(s.row)} aria-busy="true"><i {...stylex.props(s.tile, s.skel)} /><span {...stylex.props(s.words)}><i {...stylex.props(s.skelV)} /><i {...stylex.props(s.skelK)} /></span></div>
      : <div key={x.k + x.v} {...stylex.props(s.row)}><i {...stylex.props(s.tile, s[x.tone])}><Icon name={x.icon} px={16} /></i><span {...stylex.props(s.words)}><b {...stylex.props(s.v, x.tone === 'win' && s.win)}>{x.v}</b><span {...stylex.props(s.k)}>{x.k}</span></span></div>)}
  </div>;
}

// ---- the big view ----
export function BlockView({ r, sv, mode, setMode, onClose }: { r: Raw; sv: Sv; mode: 'st' | 'ae'; setMode: (m: 'st' | 'ae') => void; onClose: () => void }) {
  const phone = useNarrow(), [el, host] = useState<HTMLDivElement | null>(null), map = useRef<BlockMap | null>(null), [b, setB] = useState<Block | null>(null), [n, again] = useState(0);
  const lotRef = useRef<Lot | null>(null), st = !!sv && mode === 'st', addr = [r.street_address, r.suburb].filter(Boolean).join(', ') || 'The house';
  useEffect(() => { let gone = false; look(r, x => { if (gone) return; setB(x); if (x.lot && lotRef.current !== x.lot) { lotRef.current = x.lot; map.current?.mine(x.lot); } }); return () => { gone = true; }; }, [r.property_id, n]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { let gone = false, m: BlockMap | null = null, ro: ResizeObserver | null = null; if (!el || r.lat == null) return;
    import('./blockmap').then(({ blockMap }) => { if (gone) return; m = map.current = blockMap(el, +r.lng, +r.lat); if (lotRef.current) m.mine(lotRef.current);
      ro = new ResizeObserver(() => m?.resize()); ro.observe(el); }).catch(() => {});
    return () => { gone = true; ro?.disconnect(); m?.remove(); map.current = null; }; }, [el, r.property_id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const pic = <div {...stylex.props(s.pic, phone && s.picPhone)}>
    {/* MapLibre makes its box position: relative, so it sits in a holder that fills the photo */}
    <div {...stylex.props(s.map)} role="img" aria-label={`Aerial map of ${addr} with lot lines`}><div ref={host} {...stylex.props(s.gl)} /></div>
    {sv && <img src={sv.url} alt={`Street photo of ${addr}`} {...stylex.props(s.street, !st && s.hide)} />}
    <span {...stylex.props(s.credit)}>{st ? 'Google' + (sv!.date ? ' · ' + svDate(sv!.date) : '') : '© NSW Spatial Services, NSW DPHI'}</span>
    {sv && <span {...stylex.props(s.seg)} role="group" aria-label="Photo">
      <button {...stylex.props(s.segB, st && s.segOn)} aria-pressed={st} onClick={() => setMode('st')}>Street</button>
      <button {...stylex.props(s.segB, !st && s.segOn)} aria-pressed={!st} onClick={() => setMode('ae')}>Aerial</button></span>}
  </div>, facts = <Facts r={r} b={b} retry={() => again(k => k + 1)} />;
  if (phone) return <PhonePage title={r.street_address || 'The house'} label={addr} onBack={onClose} actions={<BarButton icon="ext" label="Google Maps" onClick={() => open(mapsUrl(r), '_blank', 'noopener')} />}>{pic}{facts}</PhonePage>;
  return <Box label={addr} onClose={onClose} xs={s.box} body={s.body} head={<div {...stylex.props(s.head)}><h2 {...stylex.props(s.title)}>{addr}</h2>
      <a {...stylex.props(s.x)} href={mapsUrl(r)} target="_blank" rel="noopener" aria-label="Open in Google Maps" data-tip="Google Maps"><Icon name="ext" px={16} /></a>
      <button {...stylex.props(s.x)} aria-label="Close" onClick={onClose}><Icon name="x" /></button></div>}>
    {pic}<div {...stylex.props(s.side)}>{facts}</div></Box>;
}

const s = stylex.create({
  lines: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: 1, transition: 'opacity 150ms ease-out' },
  hide: { opacity: 0, pointerEvents: 'none' },
  lot: { fill: 'none', strokeOpacity: 0.75, strokeWidth: 1, vectorEffect: 'non-scaling-stroke' },
  mine: { strokeWidth: 2, strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke' },
  box: { width: 'min(1440px, calc(100vw - 32px))', height: 'calc(100vh - 32px)', maxHeight: 'calc(100vh - 32px)' },
  body: { flexDirection: 'row', overflowY: 'hidden', gap: 0 },
  head: { display: 'flex', alignItems: 'center', gap: space.s1, height: '48px', paddingLeft: space.s5, backgroundColor: color.raised, flexShrink: 0 },
  title: { flexGrow: 1, fontSize: size.md, fontWeight: 600, margin: 0, color: color.text1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  x: { width: '48px', height: '48px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2, ':active': color.raised3 }, color: color.text2, cursor: 'pointer', flexShrink: 0,
    outline: { default: 'none', ':focus-visible': `2px solid ${color.accent}` }, outlineOffset: '-2px' },
  pic: { position: 'relative', flexGrow: 1, minWidth: 0, minHeight: 0, backgroundColor: color.bg, overflow: 'hidden' },
  picPhone: { flexGrow: 0, flexShrink: 0, height: 'min(56vh, 110vw)' },
  map: { position: 'absolute', inset: 0 },
  gl: { width: '100%', height: '100%' },
  street: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 1, transition: 'opacity 150ms ease-out' },
  credit: { position: 'absolute', left: space.s3, bottom: space.s2, fontSize: size.xs, color: color.onColour, opacity: 0.7, textShadow: '0 1px 2px black', pointerEvents: 'none' },
  seg: { position: 'absolute', left: space.s3, top: space.s3, display: 'flex', gap: '2px', zIndex: 2 },
  segB: { height: '36px', minWidth: '72px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer',
    outline: { default: 'none', ':focus-visible': `2px solid ${color.accentText}` }, outlineOffset: '-2px' },
  segOn: { backgroundColor: { default: color.accent, ':hover': color.accent }, color: color.onColour },
  side: { width: '320px', flexShrink: 0, overflowY: 'auto', backgroundColor: color.bg },
  facts: { display: 'flex', flexDirection: 'column' },
  row: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '56px', paddingInline: space.s5, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  tile: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', flexShrink: 0, backgroundColor: color.raised2 },
  accent: { color: color.accentText }, lead: { color: color.leadText }, win: { color: color.winText }, bad: { color: color.badText }, later: { color: color.laterText }, plain: { color: color.text2 }, late: { color: color.lateText },
  words: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 },
  v: { fontSize: size.md, fontWeight: 600, color: color.text1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  k: { fontSize: size.xs, color: color.text3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  skel: { backgroundColor: color.raised },
  skelV: { display: 'block', width: '120px', height: '14px', backgroundColor: color.raised },
  skelK: { display: 'block', width: '80px', height: '10px', backgroundColor: color.raised },
  err: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '40px', paddingLeft: space.s5, backgroundColor: color.late, color: color.onColour },
  errT: { flexGrow: 1, fontSize: size.sm, fontWeight: 600 },
  retry: { height: '40px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.shade }, color: color.onColour, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer' },
});
