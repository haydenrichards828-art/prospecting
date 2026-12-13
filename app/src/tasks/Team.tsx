// Team (from the audit's admin screen): ready, overdue and stuck at a glance, the stuck steps first with a tile to
// give each to someone else, then everyone steps are given to with their ready, overdue and stuck counts. Tap a
// person to hand all their open steps to someone else, for holidays or when someone leaves.
import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from '../ui/parts';
import { toast } from '../live';
import { stepAct, reassignAll } from './store';
import { look, isReady, overdue, people, ago, type Flow, type Step } from './logic';
import { Bar, Avatar, Wide, u } from './ui';

export function Team({ flows, onOpen }: { flows: Flow[]; onOpen: (f: Flow, s?: Step) => void }) {
  const run = flows.filter(f => f.status === 'running'), all = run.flatMap(f => f.steps.map(s => ({ f, s })));
  const stuck = all.filter(x => x.s.state === 'stuck'), late = all.filter(x => overdue(x.s, x.f.steps)), ready = all.filter(x => isReady(look(x.s, x.f.steps)) && !overdue(x.s, x.f.steps));
  const ppl = people(flows), [give, setGive] = useState<{ from?: string; f?: Flow; s?: Step } | null>(null);
  return <div>
    <div {...stylex.props(s.nums)}>
      <Num icon="list" tone="accent" n={ready.length} label="Ready" /><Num icon="clock" tone="bad" n={late.length} label="Overdue" /><Num icon="warn" tone="warn" n={stuck.length} label="Stuck" /></div>
    {[...stuck, ...late].length > 0 && <><Bar tone="bad" label="Stuck and overdue" n={stuck.length + late.length} />
      {[...stuck, ...late].map(({ f, s: st }) => <div key={f.id + st.id} {...stylex.props(u.row, u.e_stuck)}>
        <button {...stylex.props(u.rowBody)} onClick={() => onOpen(f, st)}><b {...stylex.props(u.rowName)}>{st.name}</b>
          <span {...stylex.props(u.rowSub, u.badT)}>{[f.address || f.name, st.who || 'Anyone', st.state === 'stuck' ? st.reason : 'Overdue', st.ready_at ? 'ready ' + ago(st.ready_at) : ''].filter(Boolean).join(' · ')}</span></button>
        <button {...stylex.props(u.tile, u.tileBig, s.grey)} aria-label={`Open ${f.name}`} title="Open" onClick={() => onOpen(f, st)}><Icon name="ext" px={18} /></button>
        <button {...stylex.props(u.tile, u.tileBig, u.t_ready)} aria-label={`Give ${st.name} to someone else`} title="Give to someone else" onClick={() => setGive({ f, s: st })}><Icon name="users" px={18} /></button>
      </div>)}</>}
    <Bar tone="grey" label="People" n={ppl.length} />
    {ppl.map(p => <div key={p.who} {...stylex.props(u.row, p.stuck + p.overdue ? u.e_stuck : u.e_done)}>
      <button {...stylex.props(u.rowBody, s.person)} onClick={() => setGive({ from: p.who })} title={`Give ${p.who}'s steps to someone else`}><Avatar name={p.who} /><b {...stylex.props(u.rowName)}>{p.who}</b></button>
      <span {...stylex.props(s.cell, p.ready ? s.cA : s.c0)} title="Ready">{p.ready}</span>
      <span {...stylex.props(s.cell, p.overdue ? s.cB : s.c0)} title="Overdue">{p.overdue}</span>
      <span {...stylex.props(s.cell, p.stuck ? s.cW : s.c0)} title="Stuck">{p.stuck}</span>
    </div>)}
    {!ppl.length && <div {...stylex.props(s.none)}>Give steps to people and they show here</div>}
    {give && <Give names={ppl.map(p => p.who)} from={give.from} step={give.s} onClose={() => setGive(null)} onPick={async to => {
      if (give.f && give.s) { await stepAct(give.f, give.s.id, { who: to }); toast(`Given to ${to}`); }
      else if (give.from) { const n = await reassignAll(give.from, to); toast(`${n} step${n === 1 ? '' : 's'} given to ${to}`); }
      setGive(null); }} />}
  </div>;
}

const Num = ({ icon, tone, n, label }: { icon: string; tone: 'accent' | 'bad' | 'warn'; n: number; label: string }) =>
  <div {...stylex.props(s.num)}><span {...stylex.props(s.numTile, s[('t_' + tone) as 't_accent'])}><Icon name={icon} px={18} /></span><b {...stylex.props(s.numN)}>{n}</b><span {...stylex.props(s.numL)}>{label}</span></div>;

function Give({ names, from, step, onPick, onClose }: { names: string[]; from?: string; step?: Step; onPick: (to: string) => void; onClose: () => void }) {
  const [v, setV] = useState(''), list = names.filter(n => n.toLowerCase() !== (from || step?.who || '').toLowerCase());
  return <Wide title={from ? `Give all of ${from}'s steps to` : `Give ${step?.name} to`} onClose={onClose} foot={<>
    <button {...stylex.props(u.btn)} onClick={onClose}>Cancel</button>
    <button {...stylex.props(u.btn, u.btnAcc, u.btnGrow)} disabled={!v.trim()} onClick={() => onPick(v.trim())}>Give</button></>}>
    <div {...stylex.props(s.pick)}>{list.map(n => <button key={n} {...stylex.props(s.pickRow)} onClick={() => onPick(n)}><Avatar name={n} /><b>{n}</b></button>)}</div>
    <label {...stylex.props(u.field)}><span {...stylex.props(u.lab)}>Someone else</span><input {...stylex.props(u.in)} autoFocus={!list.length} value={v} onChange={e => setV(e.target.value)} placeholder="Their name" maxLength={40} onKeyDown={e => { if (e.key === 'Enter' && v.trim()) onPick(v.trim()); }} /></label>
  </Wide>;
}

const s = stylex.create({
  nums: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2px' },
  num: { display: 'grid', gridTemplateColumns: 'auto 1fr', gridTemplateRows: 'auto auto', columnGap: space.s4, alignItems: 'center', padding: space.s4, backgroundColor: color.surface },
  numTile: { width: '40px', height: '40px', display: 'grid', placeItems: 'center', color: color.onColour },
  t_accent: { backgroundColor: color.accent }, t_bad: { backgroundColor: color.bad }, t_warn: { backgroundColor: color.warn },
  numN: { fontSize: size.xl }, numL: { gridColumn: '1 / 3', color: color.text3, fontSize: size.sm, marginTop: space.s2 },
  grey: { backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.text1 },
  person: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.s4 },
  cell: { width: '64px', flexShrink: 0, display: 'grid', placeItems: 'center', fontSize: size.md, fontWeight: 700 },
  cA: { backgroundColor: color.accent, color: color.onColour }, cB: { backgroundColor: color.bad, color: color.onColour }, cW: { backgroundColor: color.warn, color: color.onColour }, c0: { backgroundColor: color.raised, color: color.text4 },
  none: { padding: space.s6, color: color.text3, textAlign: 'center', backgroundColor: color.surface, marginTop: '2px' },
  pick: { display: 'flex', flexDirection: 'column', gap: '2px' },
  pickRow: { display: 'flex', alignItems: 'center', gap: space.s4, height: '56px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', fontSize: size.md, cursor: 'pointer', textAlign: 'left' },
});
