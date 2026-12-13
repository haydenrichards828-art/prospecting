// Tasks on a lead or deal (from the audit: start a workflow from a property or contact): the workflows running for
// this home, each with its progress, and Start to begin a new one with the address filled in.
import * as stylex from '@stylexjs/stylex';
import { color, size, space } from '../tokens.stylex';
import { Icon, Section, SectionButton } from '../ui/parts';
import { useBoards, PENDING } from './store';
import { look, holding, progress, overdue } from './logic';
import { u } from './ui';

const norm = (a?: string | null) => (a || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const goTasks = () => { dispatchEvent(new Event('v2gotasks')); setTimeout(() => dispatchEvent(new Event('v2taskspending')), 50); };

export function LeadTasks({ address, property_id }: { address: string; property_id?: number | null }) {
  const B = useBoards(), a = norm(address);
  const mine = B.flows.filter(f => f.status !== 'archived' && ((property_id && f.property_id === property_id) || (a && norm(f.address).startsWith(a.split(' ').slice(0, 3).join(' ')))));
  return <Section title="Tasks" aside={<SectionButton label="Start" onClick={() => { PENDING.start = { address, property_id: property_id ?? null }; goTasks(); }} />}>
    {mine.map(f => { const h = holding(f), bad = f.steps.some(x => x.state === 'stuck' || overdue(x, f.steps));
      return <button key={f.id} {...stylex.props(u.row, s.row, f.status === 'done' ? u.e_done : bad ? u.e_stuck : u.e_ready)} onClick={() => { PENDING.open = f.id; goTasks(); }}>
        <span {...stylex.props(s.icon, f.status === 'done' && s.done)}><Icon name={f.status === 'done' ? 'check' : f.icon} px={16} /></span>
        <span {...stylex.props(s.words)}><b {...stylex.props(u.rowName, s.name)}>{f.name}</b>
          <span {...stylex.props(u.rowSub, bad && u.badT)}>{f.status === 'done' ? 'Finished' : h[0] ? h[0].name : ''}</span></span>
        <span {...stylex.props(s.blocks)}>{f.steps.map(x => <i key={x.id} {...stylex.props(s.b, s[('b_' + look(x, f.steps)) as 'b_done'])} />)}</span>
        <span {...stylex.props(s.n)}>{progress(f)}/{f.steps.length}</span></button>; })}
    {!mine.length && <span {...stylex.props(s.none)}>No workflows for this home</span>}
  </Section>;
}
const s = stylex.create({
  row: { width: '100%', alignItems: 'center', gap: space.s3, minHeight: '52px', paddingInline: space.s4, borderWidth: 0, textAlign: 'left', fontFamily: 'inherit', color: color.text1, cursor: 'pointer', backgroundColor: { default: color.surface, ':hover': color.hover } },
  icon: { width: '32px', height: '32px', display: 'grid', placeItems: 'center', flexShrink: 0, backgroundColor: color.accent, color: color.onColour }, done: { backgroundColor: color.win },
  words: { display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0, flexGrow: 1 }, name: { fontSize: size.sm },
  blocks: { display: 'flex', gap: '2px', flexShrink: 0 }, b: { width: '8px', height: '8px', display: 'block' },
  b_done: { backgroundColor: color.win }, b_skipped: { backgroundColor: color.text4 }, b_stuck: { backgroundColor: color.bad }, b_ready: { backgroundColor: color.accent }, b_needsfile: { backgroundColor: color.warn }, b_waiting: { backgroundColor: color.raised2 },
  n: { fontSize: size.xs, color: color.text3, width: '32px', textAlign: 'right', flexShrink: 0 },
  none: { display: 'block', padding: space.s4, backgroundColor: color.surface, color: color.text3, fontSize: size.sm },
});
