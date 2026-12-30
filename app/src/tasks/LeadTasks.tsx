// Tasks on a lead or deal (from the audit: start a workflow from a property or contact): the workflows running for
// this home as rows like the Workflows table (name, health, progress), and Start to begin one with the address filled in.
import * as stylex from '@stylexjs/stylex';
import { color, size, space } from '../tokens.stylex';
import { Icon, Section, SectionButton } from '../ui/parts';
import { useBoards, PENDING, loadBoards } from './store';
import { StartSheet } from './Templates';
import { useEffect, useState } from 'react';
import { holding, progress } from './logic';
import { Ring, u } from './ui';
import { health } from './FlowView';
import { dayL } from '../share';
import { isNext } from '../next/look';

const norm = (a?: string | null) => (a || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const goTasks = () => { dispatchEvent(new Event('v2gotasks')); setTimeout(() => dispatchEvent(new Event('v2taskspending')), 50); };

export function LeadTasks({ address, property_id, lead_id }: { lead_id?: number; address: string; property_id?: number | null }) {
  const B = useBoards(), a = norm(address);
  const mine = B.flows.filter(f => f.status !== 'archived' && !(f.lead_id && f.status === 'done') && ((lead_id && f.lead_id === lead_id) || (!(lead_id && f.lead_id) && property_id && f.property_id === property_id) || (!(lead_id && f.lead_id) && a && norm(f.address).startsWith(a.split(' ').slice(0, 3).join(' ')))));
  // Start a task opens the start sheet right here, with this home filled in; you stay on the person (Hayden, 14 Dec)
  const [starting, setStarting] = useState(false);
  useEffect(() => { if (starting && !B.tpls.length) loadBoards(); }, [starting, B.tpls.length]);
  const start = () => setStarting(true);
  const sheet = starting && <StartSheet tpls={B.tpls} at={{ address, property_id: property_id ?? null }} onClose={() => setStarting(false)} onStarted={() => setStarting(false)} />;
  // no tasks yet: one thin row instead of a heading and an empty box (Hayden, 14 Dec)
  // always a Tasks section, so Start a task sits inside it rather than floating (Hayden, 14 Dec)
  if (isNext()) return <section><h2>Tasks</h2><div className="n-fx">{mine.map(f => { const one = f.steps.length === 1 && !f.address ? f.steps[0] : null, next = one ? [one.who || 'Anyone', one.date && dayL(one.date.slice(0, 10))].filter(Boolean).join(', ') : f.status === 'done' ? '' : holding(f)[0]?.name || ''; return <button key={f.id} className="n-f" data-task="" onClick={() => { PENDING.open = f.id; goTasks(); }}><b>{f.name}{next && <small>{next}</small>}</b>{!one && <i>{progress(f)}/{f.steps.length}</i>}</button>; })}<button className="n-add" onClick={start}><Icon name="plus" px={12} />Start a task</button></div>{sheet}</section>;
  return <Section title="Tasks" aside={mine.length ? <SectionButton label="Start" onClick={start} /> : undefined}>
    {!mine.length && <button type="button" {...stylex.props(s.startRow)} onClick={start}><Icon name="plus" px={14} />Start a task</button>}
    {mine.map(f => { const h = health(f), next = f.status === 'done' ? '' : holding(f)[0]?.name || '', pct = Math.round(progress(f) / Math.max(1, f.steps.length) * 100);
      return <button key={f.id} {...stylex.props(s.row)} onClick={() => { PENDING.open = f.id; goTasks(); }}>
        <span {...stylex.props(s.icon)}><Icon name={f.icon} px={14} /></span>
        <span {...stylex.props(s.words)}><b {...stylex.props(u.rowName)}>{f.name}</b>{next && <span {...stylex.props(s.sub)}>{next}</span>}</span>
        
        <span {...stylex.props(s.prog)}><Ring pct={pct} />{progress(f)}/{f.steps.length}</span></button>; })}
    {sheet}
  </Section>;
}
const s = stylex.create({
  row: { width: '100%', display: 'flex', alignItems: 'center', gap: space.s3, minHeight: { default: '48px', '@media (max-width: 700px)': '56px' }, paddingInline: space.s4, borderWidth: 0, textAlign: 'left', fontFamily: 'inherit', color: color.text1, cursor: 'pointer', backgroundColor: { default: color.surface, ':hover': color.hover } },
  icon: { width: '24px', height: '24px', display: 'grid', placeItems: 'center', flexShrink: 0, borderRadius: 0, backgroundColor: color.accent, color: color.onColour },
  words: { display: 'flex', flexDirection: 'column', minWidth: 0, flexGrow: 1 },
  sub: { fontSize: size.xs, color: color.text3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  health: { display: 'inline-flex', alignItems: 'center', gap: space.s2, fontSize: size.xs, fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0 },
  h_ok: { color: color.text2 }, h_bad: { color: color.badText }, h_warn: { color: color.warnText }, h_done: { color: color.text3 },
  dot: { width: '8px', height: '8px', borderRadius: '50%', display: 'block' },
  d_ok: { backgroundColor: color.done }, d_bad: { backgroundColor: color.late }, d_warn: { backgroundColor: color.warn }, d_done: { backgroundColor: color.text4 },
  prog: { display: 'inline-flex', alignItems: 'center', gap: space.s2, fontSize: size.xs, color: color.text3, width: '52px', justifyContent: 'flex-end', flexShrink: 0 },
  startWrap: { paddingInline: space.s5, paddingBlock: space.s2 },
  startRow: { width: '100%', height: { default: '36px', '@media (max-width: 700px)': '48px' }, display: 'flex', alignItems: 'center', justifyContent: { default: 'center', '@media (max-width: 700px)': 'flex-start' }, gap: { default: space.s2, '@media (max-width: 700px)': space.s3 }, paddingInline: { default: null, '@media (max-width: 700px)': space.s4 }, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: { default: color.accentText, '@media (max-width: 700px)': color.text3 }, fontFamily: 'inherit', fontSize: size.sm, fontWeight: { default: 600, '@media (max-width: 700px)': 400 }, cursor: 'pointer' },
  none: { display: 'block', padding: space.s4, backgroundColor: color.surface, color: color.text3, fontSize: size.sm },
});
