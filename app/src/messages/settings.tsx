// Messages settings (js/15 set15When, set15Groups, set15Mac; Settings > Messages). Labels only, no explanation lines.
import * as stylex from '@stylexjs/stylex';
import { In, B, Foot, Two, Switch, Bit, useInPop } from '../next/pop';
import { useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Sheet } from '../ui/parts';
import { toast } from '../live';
import { ms, msSave } from './store';

const Toggle = ({ on, label, set }: { on: boolean; label: string; set: (v: boolean) => void }) =>
  useInPop() ? <Switch on={on} label={label} onClick={() => set(!on)} /> : <button type="button" aria-pressed={on} {...stylex.props(k.tg, on && k.tgOn)} onClick={() => set(!on)}><span {...stylex.props(k.grow)}>{label}</span><Icon name={on ? 'check' : 'plus'} /></button>;

export function WhenSheet({ onClose }: { onClose: () => void }) {
  const s = ms(), [d, setD] = useState(s.deliver), [t, setT] = useState([0, 1, 2, 3].map(i => (s.times || [])[i] || '')), [u, setU] = useState(!!s.urgent);
  const save = () => { const times = t.filter(Boolean); if (d === 'three' && !times.length) return toast('Add at least one time'); msSave({ deliver: d, times, urgent: u }); toast('Saved'); onClose(); };
  return <Sheet title="When messages are delivered" onClose={onClose}>
    <Bit c="np-s" role="group" aria-label="Delivered" {...stylex.props(k.seg)}>{([['hourly', 'Every hour'], ['three', 'At set times'], ['live', 'As they come in']] as const).map(([v, l]) =>
      <button key={v} type="button" aria-pressed={d === v} {...stylex.props(k.sg, d === v && k.on)} onClick={() => setD(v)}>{l}</button>)}</Bit>
    {d === 'three' && <Two {...stylex.props(k.seg)}>{t.map((v, i) => <In key={i} type="time" aria-label={`Time ${i + 1}`} value={v} {...stylex.props(k.in)} onChange={e => setT(x => x.map((y, j) => j === i ? e.target.value : y))} />)}</Two>}
    <Toggle on={u} label="Urgent lead messages straight through" set={setU} />
    <Foot {...stylex.props(k.seg)}><B k="no" type="button" {...stylex.props(k.sg)} onClick={onClose}>Cancel</B><B k="go" type="button" {...stylex.props(k.sg, k.on)} onClick={save}>Save</B></Foot>
  </Sheet>;
}

export function GroupsSheet({ onClose }: { onClose: () => void }) {
  const s = ms(), [r, setR] = useState({ ...s.rules }), [nm, setNm] = useState((s.names || []).join(', ')), [wd, setWd] = useState((s.words || []).join(', '));
  const one = (key: string, label: string) => <Toggle on={!!r[key]} label={label} set={v => setR(x => ({ ...x, [key]: v }))} />;
  const list = (v: string) => v.split(',').map(x => x.trim()).filter(Boolean);
  const save = () => { msSave({ rules: r, names: list(nm), words: list(wd) }); toast('Saved'); onClose(); };
  return <Sheet title="Group chats" onClose={onClose}>
    {one('tag', 'Someone tags me')}{one('name', 'My name is in it')}
    {r.name && <In {...stylex.props(k.in, k.wide)} aria-label="Names" placeholder="Names" value={nm} onChange={e => setNm(e.target.value)} />}
    {one('reply', 'Someone replies to me')}{one('all', '@all or @everyone')}{one('words', 'One of my words')}
    {r.words && <In {...stylex.props(k.in, k.wide)} aria-label="Words" placeholder="Words" value={wd} onChange={e => setWd(e.target.value)} />}
    <Foot {...stylex.props(k.seg)}><B k="no" type="button" {...stylex.props(k.sg)} onClick={onClose}>Cancel</B><B k="go" type="button" {...stylex.props(k.sg, k.on)} onClick={save}>Save</B></Foot>
  </Sheet>;
}

const k = stylex.create({
  seg: { display: 'flex', gap: '2px' },
  sg: { flex: '1 1 0', height: '44px', paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  on: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  tg: { display: 'flex', alignItems: 'center', gap: space.s3, width: '100%', height: '44px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontSize: size.md, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' },
  tgOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  grow: { flexGrow: 1 },
  in: { flex: '1 1 0', minWidth: 0, height: '44px', paddingInline: space.s3, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark' },
  wide: { width: '100%', boxSizing: 'border-box' },
});
