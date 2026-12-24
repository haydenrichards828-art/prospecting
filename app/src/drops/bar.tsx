// The Card drops top bar: Map or List, Top N and download (no print, HAY-139). Kept apart from the screen so the map
// library only loads when Card drops opens.
import { BarButton, PhoneMenu, Tabs } from '../ui/phone';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, useNarrow } from '../ui/parts';
import { V, setV, useDrops, downloadDrops } from './data';
import { onWalk } from './walk-state';

const TOPS: [number, string][] = [[0, 'All'], [1000, '1000'], [500, '500'], [250, '250'], [100, '100'], [50, '50']];
export function DropsBar() { useDrops(); const narrow = useNarrow(); const [, t] = useState(0); useEffect(() => onWalk(() => t(n => n + 1)), []);
  if (narrow) return <Tabs label="View" at={V.dview} onPick={v => setV({ dview: v })} items={[{ v: 'map', label: 'Map' }, { v: 'list', label: 'List' }] as { v: typeof V.dview; label: string }[]} />;
  return <div {...stylex.props(s.bar)}>
    <div {...stylex.props(s.seg)} role="group" aria-label="View">{([['map', 'map', 'Map'], ['list', 'list', 'List']] as const).map(([v, ic, l]) => <button key={v} aria-pressed={V.dview === v} aria-label={l} data-tip={l} onClick={() => setV({ dview: v })} {...stylex.props(s.sb, s.ic, V.dview === v && s.sbOn)}><Icon name={ic} px={16} /></button>)}</div>
    {!V.focus && <TopPick />}
    <button {...stylex.props(s.sb, s.ic)} aria-label="Download" data-tip="Download" onClick={downloadDrops}><Icon name="download" px={16} /></button>
  </div>; }

// a phone: everything you set now and then, behind the dots (25 Dec). The map listens for what it does itself
export function DropsMore() { useDrops(); const [open, setOpen] = useState<'' | 'menu' | 'top'>(''), map = V.dview === 'map', say = (d: string) => setTimeout(() => dispatchEvent(new CustomEvent('v2drops', { detail: d })), 60);
  return <><BarButton icon="more" px={22} label="More" onClick={() => setOpen('menu')} />
    {open === 'menu' && <PhoneMenu label="Card drops" onClose={() => setOpen('')} onPick={v => { setOpen(''); if (v === 'top') setTimeout(() => setOpen('top'), 0); else if (v === 'get') downloadDrops(); else if (v === 'group') setV({ dgroup: V.dgroup === 'street' ? 'suburb' : 'street' }); else say(v); }}
      items={[...(map ? [{ v: 'filters', label: 'What the map shows', icon: 'map' }, { v: 'highlight', label: 'Mark streets on the map', icon: 'pin' }, { v: 'group', label: V.dgroup === 'street' ? 'List by suburb' : 'List by street', icon: 'list' }] : []), ...(!V.focus ? [{ v: 'top', label: V.dtop ? `Showing top ${V.dtop}` : 'Showing all homes', icon: 'sort' }] : []), { v: 'get', label: 'Download', icon: 'download' }]} />}
    {open === 'top' && <PhoneMenu label="How many" onClose={() => setOpen('')} onPick={v => { setOpen(''); setV({ dtop: +v }); }} items={TOPS.map(([n, l]) => ({ v: String(n), label: n ? 'Top ' + l : 'All homes', on: V.dtop === n }))} />}</>; }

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
  slide: { maxWidth: '120px', overflow: 'hidden', transitionProperty: 'max-width, padding, opacity, background-color', transitionDuration: '200ms, 200ms, 200ms, 150ms', transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1), cubic-bezier(0.23, 1, 0.32, 1), cubic-bezier(0.23, 1, 0.32, 1), ease' },
  tucked: { maxWidth: 0, paddingInline: 0, opacity: 0, marginLeft: '-2px' },
  sbOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});
