// Side by side: the three ways the result colours could show, on the call screen's results and a person's panel.
import * as stylex from '@stylexjs/stylex';
import { color, size, space } from '../tokens.stylex';
import { Results, type Scheme } from '../ui/parts';
import { PersonPanel } from './Pipeline';
import { DEALS } from '../data';

const s = stylex.create({
  page: { display: 'grid', gridTemplateColumns: 'repeat(3, 440px)', justifyContent: 'center', gap: space.s6, padding: space.s6, backgroundColor: color.bg, color: color.text1, minHeight: '100%' },
  col: { display: 'flex', flexDirection: 'column', gap: space.s4 },
  head: { fontSize: size.lg, fontWeight: 700, margin: 0 },
  label: { fontSize: size.xs, color: color.text3 },
  panel: { borderWidth: 1, borderStyle: 'solid', borderColor: color.line, borderRadius: '8px', overflow: 'hidden', display: 'flex' },
});
const CALL = [{ label: 'No answer', kind: 'none' }, { label: 'Not selling', kind: 'bad' }, { label: 'Call back', kind: 'later' }, { label: 'Lead', kind: 'lead' }, { label: 'Appraisal', kind: 'win' }] as const;
const NAME: Record<Scheme, string> = { full: 'A. Full colour', tint: 'B. Tinted', quiet: 'C. Quiet' };

export function Buttons() {
  const d = DEALS.find(x => x.id === 101)!;
  return <div {...stylex.props(s.page)}>{(['full', 'tint', 'quiet'] as Scheme[]).map(k =>
    <div key={k} {...stylex.props(s.col)}>
      <h2 {...stylex.props(s.head)}>{NAME[k]}</h2>
      <span {...stylex.props(s.label)}>Call screen</span>
      <Results items={[...CALL]} scheme={k} alone tall />
      <span {...stylex.props(s.label)}>Person panel</span>
      <div {...stylex.props(s.panel)}><PersonPanel d={d} onClose={() => {}} scheme={k} /></div>
    </div>)}</div>;
}
