// The Colours panel: a compass that moves every result colour together (warmth across, saturation down), a brightness
// row, and each colour on its own underneath for the odd fix. Kept on this device; Copy gives the codes.
import { mo, out } from '../ui/motion';
import { BottomSheet } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import * as stylex from '@stylexjs/stylex';
import { useState } from 'react';
import { color, size, space, radius } from '../tokens.stylex';
import { COLOURS, saved, setColour, resetColours, setShift, shifted, type Shift } from '../colours';

const W = [-3, -2, -1, 0, 1, 2, 3], S = [-2, -1, 0, 1, 2, 3], L = [-2, -1, 0, 1, 2];
const s = stylex.create({
  box: { position: 'fixed', right: '16px', top: '64px', width: '460px', maxHeight: 'calc(100vh - 32px)', overflow: 'auto', padding: space.s4, borderRadius: radius.box, backgroundColor: color.raised, boxShadow: `0 12px 32px ${color.shade}`, display: 'flex', flexDirection: 'column', gap: space.s3, zIndex: 10, color: color.text1 },
  head: { display: 'flex', justifyContent: 'space-between', fontSize: size.xs, color: color.text3, fontWeight: 600 },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '4px' },
  cell: { height: { default: '30px', '@media (max-width: 700px)': '40px' }, padding: '3px', display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '1px', borderWidth: 2, borderStyle: 'solid', borderColor: 'transparent', borderRadius: radius.control, backgroundColor: color.surface, cursor: 'pointer' },
  on: { borderColor: color.onColour },
  sw: { borderRadius: '1px' },
  side: { display: 'flex', flexDirection: 'column', gap: '4px', fontSize: size.xs, color: color.text3 },
  light: { display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px' },
  lbtn: { height: { default: '30px', '@media (max-width: 700px)': '40px' }, borderWidth: 2, borderStyle: 'solid', borderColor: 'transparent', borderRadius: radius.control, backgroundColor: color.surface, color: color.text1, fontSize: size.xs, fontWeight: 600, cursor: 'pointer' },
  row: { display: 'flex', alignItems: 'center', gap: space.s4, height: { default: '30px', '@media (max-width: 700px)': '40px' }, fontSize: size.sm },
  pick: { width: '40px', height: { default: '24px', '@media (max-width: 700px)': '40px' }, borderWidth: 0, padding: 0, backgroundColor: 'transparent', cursor: 'pointer' },
  hex: { marginLeft: 'auto', color: color.text3, fontVariantNumeric: 'tabular-nums', fontSize: size.xs },
  btns: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '2px', marginTop: space.s2 },
  btn: { height: { default: '36px', '@media (max-width: 700px)': '44px' }, borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontWeight: 600, cursor: 'pointer' },
});
const ORDER = ['tna', 'tns', 'tcb', 'tld', 'tap'];
export function ColourEditor({ onClose }: { onClose: () => void }) {
  const first = (() => { try { return JSON.parse(saved().shift || '') as Shift; } catch { return { warm: 0, sat: 0, light: 0 }; } })();
  const [sh, setSh] = useState<Shift>(first); const [v, setV] = useState(saved()); const [copied, setCopied] = useState(false);
  const go = (n: Shift) => { setSh(n); setShift(n); setV(saved()); };
  const get = (k: string, d: string) => v[k] || d;
  const inner = <>
    <div {...stylex.props(s.head)}><span>Cooler</span><span>Warmth</span><span>Warmer</span></div>
    {S.map(sa => <div key={sa} {...stylex.props(s.grid)}>{W.map(w => { const c = shifted({ warm: w, sat: sa, light: sh.light });
      return <button key={w} aria-label={`Warmth ${w}, saturation ${sa}`} {...stylex.props(s.cell, w === sh.warm && sa === sh.sat && s.on)} onClick={() => go({ ...sh, warm: w, sat: sa })}>
        {ORDER.map(k => <i key={k} {...stylex.props(s.sw)} style={{ background: c[k] }} />)}</button>; })}</div>)}
    <div {...stylex.props(s.head)}><span>Less saturated at the top, more at the bottom</span></div>
    <div {...stylex.props(s.head)}><span>Darker</span><span>Brightness</span><span>Lighter</span></div>
    <div {...stylex.props(s.light)}>{L.map(l => <button key={l} {...stylex.props(s.lbtn, l === sh.light && s.on)} style={{ background: shifted({ ...sh, light: l }).tna }} onClick={() => go({ ...sh, light: l })}>{l > 0 ? '+' + l : l}</button>)}</div>
    {COLOURS.map(([k, label, d]) => <label key={k} {...stylex.props(s.row)}>
      <input type="color" {...stylex.props(s.pick)} value={get(k, d)} onChange={e => { setColour(k, e.target.value); setV({ ...v, [k]: e.target.value }); }} />
      {label}<span {...stylex.props(s.hex)}>{get(k, d)}</span></label>)}
    <div {...stylex.props(s.btns)}>
      <button {...stylex.props(s.btn)} onClick={() => { resetColours(); setV({}); setSh({ warm: 0, sat: 0, light: 0 }); }}>Reset</button>
      <button {...stylex.props(s.btn)} onClick={() => { navigator.clipboard?.writeText(COLOURS.map(([k, l, d]) => `${l}: ${get(k, d)}`).join('\n')); setCopied(true); }}>{copied ? 'Copied' : 'Copy'}</button>
      <button {...stylex.props(s.btn)} onClick={onClose}>Done</button>
    </div></>;
  if (useNarrow()) return <BottomSheet title="Colours" onClose={onClose}>{inner}</BottomSheet>;
  return <div ref={out.panel} {...stylex.props(s.box, mo.panel)} role="dialog" aria-label="Colours">{inner}</div>;
}
