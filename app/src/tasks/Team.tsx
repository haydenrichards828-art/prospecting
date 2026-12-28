// Team: the steps that are stuck or overdue first (open one to give it to someone else), then a table of everyone with
// steps, with their ready, overdue and stuck counts. Clicking a person shows their tasks; the one button on a person's
// row hands all their open steps to someone else, for holidays or when someone leaves.
import * as stylex from '@stylexjs/stylex';
import { In, B } from '../next/pop';
import { useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { toast } from '../live';
import { reassignAll } from './store';
import { overdue, people, type Flow, type Step } from './logic';
import { Group, StepRow, Avatar, Modal, u } from './ui';

export function Team({ flows, onStep, onPerson }: { flows: Flow[]; onStep: (f: Flow, s: Step) => void; onPerson: (who: string) => void }) {
  const run = flows.filter(f => f.status === 'running'), all = run.flatMap(f => f.steps.map(s => ({ f, s })));
  const hot = [...all.filter(x => x.s.state === 'stuck'), ...all.filter(x => x.s.state !== 'stuck' && overdue(x.s, x.f.steps))];
  const ppl = people(flows), [give, setGive] = useState<string | null>(null);
  return <div>
    {hot.length > 0 && <><Group k="stuck" label="Urgent or overdue" n={hot.length} />{hot.map(x => <StepRow key={x.f.id + x.s.id} f={x.f} s={x.s} place onOpen={() => onStep(x.f, x.s)} />)}</>}
    <Group label="People" n={ppl.length} />
    <div role="row" {...stylex.props(s.tr, s.th)}><span>Person</span><span {...stylex.props(s.num)}>Ready</span><span {...stylex.props(s.num)}>Overdue</span><span {...stylex.props(s.num)}>Urgent</span><span /></div>
    {ppl.map(p => <div key={p.who} role="row" tabIndex={0} {...stylex.props(s.tr, s.td)} onClick={() => onPerson(p.who)} onKeyDown={e => { if (e.key === 'Enter') onPerson(p.who); }}>
      <span {...stylex.props(s.person)}><Avatar name={p.who} px={22} /><b {...stylex.props(u.rowName)}>{p.who}</b></span>
      <span {...stylex.props(s.num, !p.ready && s.zero)}>{p.ready}</span>
      <span {...stylex.props(s.num, p.overdue ? s.warnN : s.zero)}>{p.overdue}</span>
      <span {...stylex.props(s.num, p.stuck ? s.badN : s.zero)}>{p.stuck}</span>
      <button {...stylex.props(u.x)} aria-label={`Hand ${p.who}'s steps to someone else`} data-tip="Hand over" onClick={e => { e.stopPropagation(); setGive(p.who); }}><Icon name="users" px={16} /></button>
    </div>)}
    {!ppl.length && <div {...stylex.props(u.empty)}>No one has steps yet</div>}
    {give && <Give names={ppl.map(p => p.who)} from={give} onClose={() => setGive(null)} onPick={async to => { const n = await reassignAll(give, to); toast(`${n} step${n === 1 ? '' : 's'} given to ${to}`); setGive(null); }} />}
  </div>;
}

function Give({ names, from, onPick, onClose }: { names: string[]; from: string; onPick: (to: string) => void; onClose: () => void }) {
  const [v, setV] = useState(''), list = names.filter(n => n.toLowerCase() !== from.toLowerCase());
  return <Modal title={`Hand ${from}'s open steps to`} onClose={onClose} foot={<>
    <B k="no" {...stylex.props(u.btn)} onClick={onClose}>Cancel</B>
    <B k="go" {...stylex.props(u.btn, u.btnAcc)} disabled={!v.trim()} onClick={() => onPick(v.trim())}>Hand over</B></>}>
    {list.map(n => <B k="row" key={n} {...stylex.props(s.pick)} onClick={() => onPick(n)}><Avatar name={n} px={22} /><b>{n}</b></B>)}
    <In {...stylex.props(u.in)} autoFocus={!list.length} value={v} onChange={e => setV(e.target.value)} placeholder="Someone else" aria-label="Someone else" maxLength={40} onKeyDown={e => { if (e.key === 'Enter' && v.trim()) onPick(v.trim()); }} />
  </Modal>;
}

const s = stylex.create({
  tr: { display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 80px 80px 80px 28px', alignItems: 'center', columnGap: space.s4, minHeight: '44px', paddingInline: space.s4, fontSize: size.sm },
  th: { minHeight: '32px', color: color.text3, fontSize: size.xs, fontWeight: 600, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  td: { borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, cursor: 'pointer', color: color.text1, backgroundColor: { default: 'transparent', ':hover': color.hover }, outline: 'none' },
  person: { display: 'flex', alignItems: 'center', gap: space.s3, minWidth: 0 },
  num: { textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 600 },
  zero: { color: color.text4, fontWeight: 400 }, warnN: { color: color.warnText }, badN: { color: color.badText },
  pick: { display: 'flex', alignItems: 'center', gap: space.s3, height: '40px', paddingInline: space.s3, borderWidth: 0, borderRadius: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, cursor: 'pointer', textAlign: 'left' },
});
