// Call sheet around an address (js/07 areaSheet, areaDraw3, areaMake3; js/82 zoning): type an address, slide how far
// around it (100 m to 1 km) on a map, pick zones if wanted, then make a call sheet of everyone with a number inside it.
import * as stylex from '@stylexjs/stylex';
import { B, Foot, Bit } from '../next/pop';
import { isNext } from '../next/look';
import { shortAddr } from './openhomes';
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { color, size, space } from '../tokens.stylex';
import { Icon, Sheet, SheetRow } from '../ui/parts';
import { isDemo, send, toast, type Raw } from '../live';
import { campName } from './logic';
import { refreshCalls, setNav, setType, nav } from './store';

const NAMES: Record<string, string> = { R1: 'General residential', R2: 'Low density', R3: 'Medium density', R4: 'High density', R5: 'Large lot', MU1: 'Mixed use', E1: 'Local centre', E2: 'Commercial centre', E3: 'Productivity', E4: 'Industrial', RU1: 'Primary production', RU2: 'Rural landscape', RU5: 'Village', C2: 'Environmental', C3: 'Environmental', C4: 'Environmental living', SP1: 'Special use', SP2: 'Infrastructure', A: 'Residential', P: 'Protection', IN2: 'Light industrial', E5: 'Heavy industrial', RE1: 'Public recreation', RE2: 'Private recreation', '?': 'Not known' };
const ORDER = ['R1', 'R2', 'R3', 'R4', 'R5', 'A', 'MU1', 'E1', 'E2', 'E3', 'E4', 'C4', 'RU5', 'RU2', 'RU1'];
const nm = (z: string) => NAMES[z] || (z === '?' ? 'Not known' : 'Zone ' + z);
const sortZ = (zs: string[]) => zs.sort((a, b) => ((ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99)) || a.localeCompare(b));
const blocks = (m: number) => Math.max(1, Math.round(m / 80));
const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
function demoPreview() { const lat = -34.3375, lng = 150.9196, pts: Raw[] = []; let s = 7; const rnd = () => ((s = s * 16807 % 2147483647) / 2147483647);
  for (let i = 0; i < 620; i++) { const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 1000; pts.push([lat + d * Math.cos(a) / 111320, lng + d * Math.sin(a) / (111320 * Math.cos(lat * Math.PI / 180)), Math.round(d)]); }
  pts.sort((x, y) => x[2] - y[2]); pts.forEach((p, i) => { p[3] = ['R2', 'R2', 'R2', 'R3', 'R1', 'R2', 'MU1', 'R3'][i % 8]; }); return { lat, lng, addr: '6/12 Waterloo Street, Bulli', pts }; }

export function AreaSheet({ pid: pid0, q0 = '', onClose, onBack }: { q0?: string; pid?: number; onClose: () => void; onBack?: () => void }) {
  const [pid, setPid] = useState<number | null>(pid0 ?? null), [q, setQ] = useState(q0), [hits, setHits] = useState<Raw[] | null>(null);
  useEffect(() => { if (pid != null || q.trim().length < 3) { setHits(null); return; } const t = window.setTimeout(async () => { try { const r = isDemo() ? { props: [{ id: 1, street_address: '6/12 Waterloo St', suburb: 'Bulli' }] } : await send('search', { q }); setHits((r.props || []).filter((p: Raw) => p.id).slice(0, 8)); } catch (e) { toast((e as Error).message); } }, 250); return () => clearTimeout(t); }, [q, pid]);
  if (pid == null) return <Sheet title="Around an address" onClose={onClose} onBack={onBack}>
    <Bit as="label" c="np-srch" {...stylex.props(s.search)}><Icon name="search" px={14} /><input autoFocus type="search" placeholder="Type an address" aria-label="Type an address" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} {...stylex.props(s.sin)} /></Bit>
    {hits && (hits.length ? hits.map(p => <SheetRow key={p.id} icon="pin" tone="plain" title={p.street_address || ''} sub={p.suburb || ''} chev onClick={() => setPid(p.id)} />) : <span {...stylex.props(s.dim)}>No address found</span>)}
  </Sheet>;
  return <AreaPick pid={pid} onClose={onClose} onBack={pid0 == null ? () => setPid(null) : onBack} />;
}

function AreaPick({ pid, onClose, onBack }: { pid: number; onClose: () => void; onBack?: () => void }) {
  const [d, setD] = useState<Raw | null>(null), [err, setErr] = useState(''), [r, setR] = useState(800), [zones, setZones] = useState<Set<string>>(new Set()), [busy, setBusy] = useState(false), next = isNext();
  const box = useRef<HTMLDivElement>(null), map = useRef<{ m: L.Map; dots: L.CircleMarker[]; circle: L.Circle } | null>(null);
  useEffect(() => { (isDemo() ? Promise.resolve(demoPreview()) : send('area_preview', { id: pid })).then(x => { if (x.error) setErr(x.error); else setD(x); }).catch(e => setErr((e as Error).message)); }, [pid]);
  useEffect(() => { if (!d || !box.current || map.current) return;
    try { const m = L.map(box.current, { zoomControl: false, attributionControl: true, preferCanvas: true }).setView([d.lat, d.lng], 15); m.attributionControl.setPrefix(false);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true, attribution: '© OpenStreetMap' }).addTo(m);
      const dots = d.pts.map((p: number[]) => L.circleMarker([p[0], p[1]], { radius: 4, weight: 0, fillOpacity: .9 }).addTo(m));
      const circle = L.circle([d.lat, d.lng], { radius: r, color: css('--p-accentText'), weight: 2, fillColor: css('--p-accent'), fillOpacity: .1 }).addTo(m);
      L.marker([d.lat, d.lng], { icon: L.divIcon({ className: '', html: '<div style="width:14px;height:14px;background:' + css('--p-accent') + ';border:2px solid ' + css('--p-onColour') + '"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(m);
      map.current = { m, dots, circle }; [60, 300].forEach(t => setTimeout(() => { try { m.invalidateSize(); m.fitBounds(circle.getBounds(), { padding: [16, 16] }); } catch { /* closed */ } }, t)); }
    catch { /* the count still works without a map */ }
    return () => { try { map.current?.m.remove(); } catch { /* gone */ } map.current = null; }; }, [d]);   // eslint-disable-line react-hooks/exhaustive-deps
  const inZ = (p: Raw) => !zones.size || zones.has(p[3] || '?');
  useEffect(() => { const M = map.current; if (!M || !d) return; M.circle.setRadius(r); const on = css(next ? '--p-accentText' : '--p-laterText'), off = css('--p-text3');
    M.dots.forEach((dot, i) => { const p = d.pts[i], inn = p[2] <= r && inZ(p); dot.setStyle({ fillColor: inn ? on : off, fillOpacity: inn ? .95 : .35, radius: next ? (inn ? 3 : 2) : inn ? 4.5 : 3 }); }); });
  const fit = () => { const M = map.current; if (M) M.m.fitBounds(M.circle.getBounds(), { padding: [16, 16] }); };
  if (err) return <Sheet title="Call sheet around here" onClose={onClose} onBack={onBack}><span {...stylex.props(s.dim)}>{err}</span></Sheet>;
  const pts: Raw[] = d?.pts || [], n = pts.filter(p => p[2] <= r && inZ(p)).length, cnt: Record<string, number> = {}; pts.forEach(p => { if (p[2] <= r) { const z = p[3] || '?'; cnt[z] = (cnt[z] || 0) + 1; } });
  const zs = sortZ(Object.keys(cnt).concat([...zones].filter(z => !cnt[z])));
  const make = async () => { setBusy(true);
    try { const x = isDemo() ? { ok: true, name: 'Around 6/12 Waterloo St' + (zones.size ? ' (' + [...zones].join(', ') + ')' : ''), n }
        : zones.size ? await send('area_zoned', { id: pid, radius: r, zones: [...zones].filter(z => z !== '?') }, { fn: 'integrations' }) : await send('area_list', { id: pid, radius: r });
      if (x.error) throw new Error(x.error);
      onClose(); dispatchEvent(new CustomEvent('v2tab', { detail: 'calls' })); toast(`${x.n} people added to ${campName(x.name)}`); nav.elist = null; nav.ohd = null; nav.focus = null; nav.lsub = x.name; setType('seller'); await refreshCalls(); setNav({ view: 'list', lsub: x.name }); }
    catch (e) { setBusy(false); toast((e as Error).message); } };
  // the new screens (29 Dec): the address is the title, the map is the main thing with room around it, how far is one slider.
  // No zoning (Hayden: "i do not care about zoning in this"), so it always asks for everyone inside the circle
  if (next) { const [st, ...rest] = String(d?.addr || '').split(/,\s*/);
    return <Sheet w={560} title={d ? `Call sheet around ${[shortAddr(st), ...rest].join(', ')}` : 'Finding everyone nearby'} onClose={onClose} onBack={onBack}>
      <div className="np-area"><div ref={box} className="np-map" />
        <div className="np-far"><b>{r >= 1000 ? '1 km' : r + ' m'}</b><input type="range" min={100} max={1000} step={50} value={r} style={{ '--v': (r - 100) / 9 + '%' } as React.CSSProperties} aria-label="How far around" aria-valuetext={`${r} metres, ${n} people`} onChange={e => setR(+e.target.value)} onPointerUp={fit} onKeyUp={fit} /><span>{blocks(r)} block{blocks(r) > 1 ? 's' : ''}</span></div></div>
      <Foot only cancel={onClose}><B k="go" disabled={!d || !n || busy} onClick={make}>{busy ? 'Making it' : !d ? 'Make call sheet' : n ? `Make call sheet of ${n.toLocaleString()}` : 'Nobody to call here'}</B></Foot></Sheet>; }
  return <Sheet title="Call sheet around here" onClose={onClose} onBack={onBack}>
    <Bit as="b" c="np-n np-sb" {...stylex.props(s.addr)}>{d ? d.addr : 'Finding everyone nearby'}</Bit>
    <div ref={box} {...stylex.props(s.map)} />
    <Bit c="np-n np-line" {...stylex.props(s.row)}><span {...stylex.props(s.big)}>{n.toLocaleString()}</span><span {...stylex.props(s.dim, s.grow)}>people to call</span><span><b>{r >= 1000 ? '1 km' : r + ' m'}</b> <span {...stylex.props(s.dim)}>about {blocks(r)} block{blocks(r) > 1 ? 's' : ''} each way</span></span></Bit>
    <input type="range" min={100} max={1000} step={50} value={r} aria-label="How far around" onChange={e => setR(+e.target.value)} onMouseUp={fit} onTouchEnd={fit} onKeyUp={fit} {...stylex.props(s.range)} />
    {zs.length > 0 && <Bit c="np-s np-wr" {...stylex.props(s.zones)} role="group" aria-label="Zoning">{zs.map(z => <button key={z} aria-pressed={zones.has(z)} data-tip={nm(z)} {...stylex.props(s.z, zones.has(z) && s.zOn)} onClick={() => setZones(p => { const x = new Set(p); x.has(z) ? x.delete(z) : x.add(z); return x; })}><b>{z === '?' ? 'Unknown' : z}</b><span {...stylex.props(s.zn)}>{nm(z)}</span><span {...stylex.props(s.dim)}>{(cnt[z] || 0).toLocaleString()}</span></button>)}
      {zones.size > 0 && <button {...stylex.props(s.z)} onClick={() => setZones(new Set())}>All zones</button>}</Bit>}
    <Foot only cancel={onClose}><B k="go" {...stylex.props(s.go)} disabled={!d || !n || busy} onClick={make}>{busy ? 'Making it' : n ? `Make call sheet of ${n.toLocaleString()}` : 'Nobody to call in that area'}</B></Foot>
  </Sheet>;
}

const s = stylex.create({
  search: { display: 'flex', alignItems: 'center', gap: space.s3, height: '44px', paddingInline: space.s4, backgroundColor: color.surface, color: color.text3 },
  sin: { flexGrow: 1, minWidth: 0, height: '100%', borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.md, fontFamily: 'inherit' },
  dim: { color: color.text2, fontSize: size.sm }, grow: { flexGrow: 1 },
  addr: { fontSize: size.md },
  map: { height: '300px', backgroundColor: color.surface },
  row: { display: 'flex', alignItems: 'baseline', gap: space.s3 },
  big: { fontSize: size.xl, fontWeight: 600 },
  range: { width: '100%', accentColor: color.accent },
  zones: { display: 'flex', flexWrap: 'wrap', gap: '2px' },
  z: { height: '36px', paddingInline: space.s3, display: 'inline-flex', alignItems: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, cursor: 'pointer', fontFamily: 'inherit' },
  zOn: { backgroundColor: { default: color.accent, ':hover': color.accent }, color: color.onColour },
  zn: { color: 'inherit', opacity: 0.8 },
  go: { height: '48px', borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover, ':disabled': color.raised2 }, color: color.onColour, fontSize: size.md, fontWeight: 600, cursor: { default: 'pointer', ':disabled': 'default' }, fontFamily: 'inherit' },
});
