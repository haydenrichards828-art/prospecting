// The Card drops top bar: Map or List, Top N, download, and print on the list. Kept apart from the screen so the map
// library only loads when Card drops opens.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, useNarrow } from '../ui/parts';
import { V, setV, useDrops, downloadDrops } from './data';
import { onWalk } from './walk-state';

const TOPS: [number, string][] = [[0, 'All'], [1000, '1000'], [500, '500'], [250, '250'], [100, '100'], [50, '50']];
export function DropsBar() { useDrops(); const narrow = useNarrow(); const [, t] = useState(0); useEffect(() => onWalk(() => t(n => n + 1)), []);
  return <div {...stylex.props(s.bar)}>
    <div {...stylex.props(s.seg)} role="group" aria-label="View">{([['map', 'map', 'Map'], ['list', 'list', 'List']] as const).map(([v, ic, l]) => <button key={v} aria-pressed={V.dview === v} aria-label={l} data-tip={l} onClick={() => setV({ dview: v })} {...stylex.props(s.sb, s.ic, V.dview === v && s.sbOn)}><Icon name={ic} px={16} /></button>)}</div>
    {!V.focus && narrow && <select {...stylex.props(s.sel)} aria-label="How many" value={V.dtop} onChange={e => setV({ dtop: +e.target.value })}>{TOPS.map(([n, l]) => <option key={n} value={n}>{n ? 'Top ' + l : l}</option>)}</select>}
    {!V.focus && !narrow && <TopPick />}
    {V.dview === 'list' && !narrow && <button {...stylex.props(s.sb, s.ic)} aria-label="Print" data-tip="Print" onClick={() => print()}><Icon name="print" px={16} /></button>}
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
  bar: { display: 'flex', alignItems: 'center', gap: space.s3 },
  seg: { display: 'flex', gap: '2px', minWidth: 0 },
  sb: { height: '32px', paddingInline: space.s3, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 },
  ic: { width: '32px', paddingInline: 0 },
  sel: { height: '32px', paddingInline: space.s2, borderWidth: 0, backgroundColor: color.raised, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, colorScheme: 'dark' },
  slide: { maxWidth: '120px', overflow: 'hidden', transitionProperty: 'max-width, padding, opacity', transitionDuration: '200ms', transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)' },
  tucked: { maxWidth: 0, paddingInline: 0, opacity: 0, marginLeft: '-2px' },
  sbOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});
