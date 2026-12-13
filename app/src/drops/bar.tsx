// The Card drops top bar: Map or List, Top N, download, and print on the list. Kept apart from the screen so the map
// library only loads when Card drops opens.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, useNarrow } from '../ui/parts';
import { V, setV, useDrops, downloadDrops } from './data';
import { onWalk } from './walk-state';

const TOPS: [number, string][] = [[0, 'All'], [1000, '1000'], [500, '500'], [250, '250'], [100, '100'], [50, '50']];
export function DropsBar() { useDrops(); const narrow = useNarrow(); const [, t] = useState(0); useEffect(() => onWalk(() => t(n => n + 1)), []);
  return <div {...stylex.props(s.bar)}>
    <div {...stylex.props(s.seg)} role="group" aria-label="View">{([['map', 'map', 'Map'], ['list', 'list', 'List']] as const).map(([v, ic, l]) => <button key={v} aria-pressed={V.dview === v} aria-label={l} title={l} onClick={() => setV({ dview: v })} {...stylex.props(s.sb, s.ic, V.dview === v && s.sbOn)}><Icon name={ic} px={16} /></button>)}</div>
    {!V.focus && narrow && <select {...stylex.props(s.sel)} aria-label="How many" value={V.dtop} onChange={e => setV({ dtop: +e.target.value })}>{TOPS.map(([n, l]) => <option key={n} value={n}>{n ? 'Top ' + l : l}</option>)}</select>}
    {!V.focus && !narrow && <div {...stylex.props(s.seg)} role="group" aria-label="How many">{TOPS.map(([n, l]) => <button key={n} aria-pressed={V.dtop === n} onClick={() => setV({ dtop: n })} {...stylex.props(s.sb, V.dtop === n && s.sbOn)}>{n ? 'Top ' + l : l}</button>)}</div>}
    {V.dview === 'list' && !narrow && <button {...stylex.props(s.sb, s.ic)} aria-label="Print" title="Print" onClick={() => print()}><Icon name="print" px={16} /></button>}
    <button {...stylex.props(s.sb, s.ic)} aria-label="Download" title="Download" onClick={downloadDrops}><Icon name="download" px={16} /></button>
  </div>; }


const s = stylex.create({
  bar: { display: 'flex', alignItems: 'center', gap: space.s3 },
  seg: { display: 'flex', gap: '2px', minWidth: 0 },
  sb: { height: '32px', paddingInline: space.s3, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0 },
  ic: { width: '32px', paddingInline: 0 },
  sel: { height: '32px', paddingInline: space.s2, borderWidth: 0, backgroundColor: color.raised, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, colorScheme: 'dark' },
  sbOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});
