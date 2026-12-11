import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { color, size, space, radius } from '../tokens.stylex';
import { COLOURS, saved, setColour, resetColours } from '../colours';

const s = stylex.create({
  box: { position: 'fixed', left: '224px', bottom: '16px', width: '300px', padding: space.s4, borderRadius: radius.box, backgroundColor: color.raised, boxShadow: '0 12px 32px rgba(0,0,0,.5)', display: 'flex', flexDirection: 'column', gap: space.s2, zIndex: 10, color: color.text1 },
  row: { display: 'flex', alignItems: 'center', gap: space.s4, height: '36px', fontSize: size.sm },
  pick: { width: '44px', height: '28px', borderWidth: 0, padding: 0, backgroundColor: 'transparent', cursor: 'pointer' },
  hex: { marginLeft: 'auto', color: color.text3, fontVariantNumeric: 'tabular-nums', fontSize: size.xs },
  btns: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px', marginTop: space.s3 },
  btn: { height: '36px', borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: color.raised2, ':hover': color.hover }, color: color.text1, fontWeight: 600, cursor: 'pointer' },
});
export function ColourEditor({ onClose }: { onClose: () => void }) {
  const [v, setV] = useState(saved()); const [copied, setCopied] = useState(false);
  const get = (k: string, d: string) => v[k] || d;
  return <div {...stylex.props(s.box)} role="dialog" aria-label="Colours">
    {COLOURS.map(([k, label, d]) => <label key={k} {...stylex.props(s.row)}>
      <input type="color" {...stylex.props(s.pick)} value={get(k, d)} onChange={e => { setColour(k, e.target.value); setV({ ...v, [k]: e.target.value }); }} />
      {label}<span {...stylex.props(s.hex)}>{get(k, d)}</span></label>)}
    <div {...stylex.props(s.btns)}>
      <button {...stylex.props(s.btn)} onClick={() => { resetColours(); setV({}); }}>Reset</button>
      <button {...stylex.props(s.btn)} onClick={() => { navigator.clipboard?.writeText(COLOURS.map(([k, l, d]) => `${l}: ${get(k, d)}`).join('\n')); setCopied(true); }}>{copied ? 'Copied' : 'Copy'}</button>
    </div>
    <button {...stylex.props(s.btn)} onClick={onClose}>Done</button>
  </div>;
}
