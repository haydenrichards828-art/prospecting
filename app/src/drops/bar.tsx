// The Card drops top bar: Map or List, Top N and download (no print, HAY-139). Kept apart from the screen so the map
// library only loads when Card drops opens.
import { BarButton } from '../ui/phone';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, useNarrow } from '../ui/parts';
import { V, setV, useDrops, downloadDrops, filtersOn, clearFilters } from './data';
import { ClearFilter } from '../next/parts';
import { onWalk } from './walk-state';
import { Menu } from '../ui/parts';
import { isNext } from '../next/look';

const TOPS: [number, string][] = [[0, 'All'], [1000, '1000'], [500, '500'], [250, '250'], [100, '100'], [50, '50']];
export function DropsBar() { useDrops(); const narrow = useNarrow(); const [, t] = useState(0), [at, setAt] = useState<HTMLElement | null>(null); useEffect(() => onWalk(() => t(n => n + 1)), []);
  if (narrow && !isNext()) return <div {...stylex.props(s.barN)}>
    <div {...stylex.props(s.seg, s.grow)} role="group" aria-label="View">{([['map', 'Map'], ['list', 'List']] as const).map(([v, l]) => <button key={v} data-hit="" aria-pressed={V.dview === v} onClick={() => setV({ dview: v })} {...stylex.props(s.sbN, V.dview === v && s.segOn)}>{l}</button>)}</div>
    {!V.focus && <select {...stylex.props(s.selN)} aria-label="How many" value={V.dtop} onChange={e => setV({ dtop: +e.target.value })}>{TOPS.map(([n, l]) => <option key={n} value={n}>{n ? 'Top ' + l : l}</option>)}</select>}
    <BarButton icon="download" label="Download" onClick={downloadDrops} /></div>;
  // the new look: plain icons like every other page, one word for how many, nothing blue (Hayden, 29 Dec)
  if (isNext()) { const map = V.dview === 'map', best = narrow && !map && V.dgroup === 'street', top = TOPS.find(x => x[0] === V.dtop); return <>{filtersOn() && (map || !narrow) && <ClearFilter onClick={clearFilters} />}{!V.focus && !best && <button className="n-dtop" aria-haspopup="menu" aria-label={`How many: ${top?.[0] ? 'Top ' + top[1] : 'All'}. Change`} onClick={e => setAt(e.currentTarget)}>{top?.[0] ? 'Top ' + top[1] : 'All'}<Icon name="down" px={16} /></button>}
      {at && <Menu at={at} items={TOPS.map(([n, l]) => ({ v: String(n), label: n ? 'Top ' + l : l, on: n === V.dtop }))} onClose={() => setAt(null)} onPick={v => { setAt(null); setV({ dtop: +v }); }} />}
      {!narrow && <button className="n-ic" aria-label={map ? 'List' : 'Map'} data-tip={map ? 'Show as a list' : 'Show the map'} onClick={() => setV({ dview: map ? 'list' : 'map' })}><Icon name={map ? 'list' : 'map'} px={18} /></button>}
      {map && !narrow && <button className="n-ic" aria-label="Filters" data-tip="Filters" onClick={() => dispatchEvent(new Event('v2dropsfilter'))}><Icon name="filter" px={18} />{filtersOn() && <i className="n-dot" />}</button>}</>; }
  return <div {...stylex.props(s.bar)}>
    <div {...stylex.props(s.seg)} role="group" aria-label="View">{([['map', 'map', 'Map'], ['list', 'list', 'List']] as const).map(([v, ic, l]) => <button key={v} aria-pressed={V.dview === v} aria-label={l} data-tip={l} onClick={() => setV({ dview: v })} {...stylex.props(s.sb, s.ic, V.dview === v && s.sbOn)}><Icon name={ic} px={16} /></button>)}</div>
    {!V.focus && <TopPick />}
    <button {...stylex.props(s.sb, s.ic)} aria-label="Download" data-tip="Download" onClick={downloadDrops}><Icon name="download" px={16} /></button>
  </div>; }

// Top N as one button (Hayden, 13 Dec: the row took too much space): only the chosen one shows; hover, tap or tab to it and
// the others slide out beside it, pick one and they tuck away again.
function TopPick() { const [open, setOpen] = useState(false), t = useRef(0);
  const show = () => { clearTimeout(t.current); setOpen(true); }, hide = () => { clearTimeout(t.current); t.current = window.setTimeout(() => setOpen(false), 250); };
  return <div {...stylex.props(s.seg)} role="group" aria-label="How many" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) hide(); }}>
    {TOPS.map(([n, l]) => { const on = V.dtop === n, vis = open || on;
      return <button key={n} aria-pressed={on} tabIndex={vis ? 0 : -1} aria-hidden={!vis} onClick={() => { if (on && !open) return show(); setV({ dtop: n }); setOpen(false); }}
        {...stylex.props(s.sb, s.slide, !vis && s.tucked, on && s.sbOn)}>{n ? 'Top ' + l : l}</button>; })}</div>; }

const s = stylex.create({
  barN: { display: 'flex', alignItems: 'center', gap: space.s3, paddingLeft: space.s5, paddingRight: '6px', paddingBottom: space.s2 }, grow: { flexGrow: 1 },
  sbN: { flex: '0 0 auto', height: '32px', paddingInline: '11px', borderWidth: 0, backgroundColor: 'transparent', color: color.text3, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 500, cursor: 'pointer' },
  selN: { height: '40px', maxWidth: '116px', paddingInline: space.s3, borderWidth: 0, borderRadius: 0, backgroundColor: 'transparent', color: color.text2, fontFamily: 'inherit', fontWeight: 500, colorScheme: 'dark' },
  bar: { display: 'flex', alignItems: 'center', gap: space.s3 },
  seg: { display: 'flex', gap: '2px', minWidth: 0 },
  sb: { height: '32px', paddingInline: space.s3, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 },
  ic: { width: '32px', paddingInline: 0 },
  slide: { maxWidth: '120px', overflow: 'hidden', transitionProperty: 'max-width, padding, opacity, background-color', transitionDuration: '200ms, 200ms, 200ms, 150ms', transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1), cubic-bezier(0.23, 1, 0.32, 1), cubic-bezier(0.23, 1, 0.32, 1), ease' },
  tucked: { maxWidth: 0, paddingInline: 0, opacity: 0, marginLeft: '-2px' },
  segOn: { backgroundColor: color.raised, color: color.text1 },
  sbOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});
