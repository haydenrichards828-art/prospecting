// The result colours on the call screen and a person's panel, side by side (Hayden picked the tints, 11 Dec).
import * as stylex from '@stylexjs/stylex';
import { color, size, space } from '../tokens.stylex';
import { Results } from '../ui/parts';
import { PersonPanel } from './Pipeline';
import { DEALS } from '../data';

const s = stylex.create({
  page: { display: 'grid', gridTemplateColumns: 'repeat(2, 440px)', justifyContent: 'center', gap: space.s6, padding: space.s6, backgroundColor: color.bg, color: color.text1, minHeight: '100%' },
  col: { display: 'flex', flexDirection: 'column', gap: space.s4 },
  label: { fontSize: size.xs, color: color.text3 },
  panel: { borderWidth: 1, borderStyle: 'solid', borderColor: color.line, borderRadius: '8px', overflow: 'hidden', display: 'flex' },
});
export function Buttons() {
  return <div {...stylex.props(s.page)}>
    <div {...stylex.props(s.col)}>
      <span {...stylex.props(s.label)}>Call screen</span>
      <Results alone tall items={[{ label: 'No answer', kind: 'nothing', icon: 'na' }, { label: 'Not selling', kind: 'bad', icon: 'x' }, { label: 'Call back', kind: 'later', icon: 'clock' }, { label: 'Lead', kind: 'lead', icon: 'lead' }, { label: 'Appraisal', kind: 'win', icon: 'appr' }]} />
      <span {...stylex.props(s.label)}>Appraisal</span>
      <div {...stylex.props(s.panel)}><PersonPanel d={DEALS.find(x => x.id === 101)!} onClose={() => {}} /></div>
    </div>
    <div {...stylex.props(s.col)}>
      <span {...stylex.props(s.label)}>Listing</span>
      <div {...stylex.props(s.panel)}><PersonPanel d={DEALS.find(x => x.id === 102)!} onClose={() => {}} /></div>
    </div>
  </div>;
}
