// The person page's History (Hayden, 17 Dec, board A): calls, Dignam's office notes and their notes in one list, newest
// first, with All, Calls and Notes along the top. Calls look the same as on the dial screen.
import * as stylex from '@stylexjs/stylex';
import { useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { timeline, whenShort, sales, LABEL, TONE } from '../calls/logic';
import type { Extra } from './notes';
import type { Raw } from '../live';

export type HistKind = 'all' | 'calls' | 'notes' | 'sales';
export function useHistKind() {
  const [k, set] = useState<HistKind>(() => { try { return (localStorage.getItem('dp_hist') as HistKind) || 'all'; } catch { return 'all'; } });
  return [k, (v: HistKind) => { set(v); try { localStorage.setItem('dp_hist', v); } catch { /* private */ } }] as const;
}
export const HistFilter = ({ k, set, noNotes }: { k: HistKind; set: (v: HistKind) => void; noNotes?: boolean }) =>
  <span {...stylex.props(h.seg)} role="group" aria-label="Show">{([['all', 'All'], ['calls', 'Calls'], ...(noNotes ? [] : [['notes', 'Notes']]), ['sales', 'Sales']] as [HistKind, string][]).map(([v, l]) =>
    <button key={v} type="button" data-hit="" {...stylex.props(h.b, k === v && h.on)} aria-pressed={k === v} onClick={() => set(v)}>{l}</button>)}</span>;

const T: Record<string, [string, string]> = { nothing: [color.nothing, color.nothingText], bad: [color.bad, color.badText], later: [color.later, color.laterText], lead: [color.lead, color.leadText], win: [color.win, color.winText] };
export function callExtras(r: Raw | null | undefined): Extra[] {
  if (!r) return [];
  return timeline(r).map((e, i) => { const tone = e.mine ? T[TONE[e.o || ''] || 'nothing'] : [color.lineStrong, color.text2];
    return { iso: e.at, key: 'c' + i, node: <div {...stylex.props(h.ev, h.edge(tone[0]))}>
      <span {...stylex.props(h.head)}><b {...stylex.props(h.col(tone[1]))}>{e.mine ? (LABEL[e.o || ''] || e.o) + ((e.n || 1) > 1 ? ` ×${e.n}` : '') : e.who || 'Dignam'}</b>
        <span {...stylex.props(h.dim)}>{e.mine ? 'You · ' : 'Office · '}{e.month && e.at ? mon(e.at) : whenShort(e.at)}</span></span>
      {e.text && <span {...stylex.props(h.text)}>{e.text}</span>}</div> }; });
}

// sales and withdrawals of the home (Hayden, 17 Dec: sale history and call history together on the left)
const mon = (d: string) => { const x = new Date(String(d).slice(0, 10) + 'T12:00:00Z'); return isNaN(+x) ? '' : x.toLocaleDateString('en-AU', { month: 'short', year: 'numeric', timeZone: 'UTC' }); };
export function saleExtras(r: Raw | null | undefined): Extra[] {
  if (!r) return [];
  return sales(r).map((x, i) => { const tone = x.warn ? [color.later, color.laterText] : [color.win, color.winText], sub = [x.gain, x.agency].filter(Boolean).join(' · ');
    return { iso: x.d ? String(x.d).slice(0, 10) + 'T12:00:00Z' : null, key: 's' + i, node: <div {...stylex.props(h.ev, h.edge(tone[0]))}>
      <span {...stylex.props(h.head)}><b {...stylex.props(h.col(tone[1]))}>{x.lab}</b><span {...stylex.props(h.dim)}>{mon(x.d)}</span><b {...stylex.props(h.val)}>{x.val}</b></span>
      {sub && <span {...stylex.props(h.sub, x.gain.startsWith('+') && h.up, x.gain.startsWith('−') && h.down)}>{sub}</span>}</div> }; });
}

// calls and sales newest first with a year line where the year changes (the dial screen's History, 17 Dec)
export function histNodes(xs: Extra[]): ReactNode[] {
  const t = (x: string | null) => x ? Date.parse(x) || 0 : 0, out: ReactNode[] = []; let py = String(new Date().getFullYear());
  xs.slice().sort((a, b) => t(b.iso) - t(a.iso)).forEach(x => { const y = t(x.iso) ? String(new Date(t(x.iso)).getFullYear()) : 'No date';   // undated last, not 1970
    if (y !== py) { out.push(<div key={'y' + y + x.key} {...stylex.props(h.year)}>{y}</div>); py = y; } out.push(<div key={x.key}>{x.node}</div>); });
  return out; }

const h = stylex.create({
  year: { fontSize: size.xs, fontWeight: 600, color: color.text3, paddingTop: space.s2, paddingInline: space.s5, flexShrink: 0 },
  val: { marginLeft: 'auto', fontSize: size.md, color: color.text1 },
  sub: { fontSize: size.sm, color: color.text2 }, up: { color: color.winText }, down: { color: color.badText },
  seg: { display: 'inline-flex', gap: '2px' },
  b: { minWidth: { default: null, '@media (max-width: 700px)': '44px' }, height: { default: '24px', '@media (max-width: 700px)': '30px' }, paddingInline: { default: space.s3, '@media (max-width: 700px)': '10px' }, borderWidth: 0, backgroundColor: { default: color.raised, ':hover': color.raised2, '@media (max-width: 700px)': 'transparent' }, color: { default: color.text2, '@media (max-width: 700px)': color.text3 }, fontSize: { default: size.xs, '@media (max-width: 700px)': size.sm }, fontWeight: { default: 600, '@media (max-width: 700px)': 500 }, fontFamily: 'inherit', cursor: 'pointer' },
  on: { backgroundColor: { default: color.accent, ':hover': color.accent, '@media (max-width: 700px)': color.raised }, color: { default: color.onColour, '@media (max-width: 700px)': color.text1 } },
  ev: { position: 'relative', display: 'flex', flexDirection: 'column', gap: space.s1, paddingBlock: { default: space.s3, '@media (max-width: 700px)': space.s4 }, paddingInline: space.s4, paddingLeft: { default: space.s4, '@media (max-width: 700px)': '42px' }, paddingRight: space.s5, backgroundColor: color.surface },
  edge: (c: string) => ({ boxShadow: { default: `inset 3px 0 0 ${c}`, '@media (max-width: 700px)': 'none' }, '::before': { content: { default: null, '@media (max-width: 700px)': '""' }, position: 'absolute', left: '17px', top: '17px', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: `color-mix(in oklab, ${c}, white 35%)` } }),
  head: { display: 'flex', alignItems: 'baseline', gap: space.s3, fontSize: size.sm },
  col: (c: string) => ({ color: { default: c, '@media (max-width: 700px)': color.text1 }, fontWeight: { default: null, '@media (max-width: 700px)': 500 } }),
  dim: { color: color.text3, fontSize: size.xs, fontWeight: 600 },
  text: { fontSize: size.md, lineHeight: 1.45, color: color.text1, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
});
