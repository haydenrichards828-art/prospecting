// 14 Dec: while changes are waiting for signal, a small pill says so (top right, out of the way); tap it to try now.
// It goes the moment they have all sent.
import { mo, out } from './motion';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useState } from 'react';
import { drain, onOutbox, outbox } from '../live';
import { color, size, space } from '../tokens.stylex';

const s = stylex.create({
  pill: { position: 'fixed', top: { default: '12px', '@media (max-width: 700px)': '8px' }, right: { default: '16px', '@media (max-width: 700px)': '8px' }, zIndex: 65,
    display: 'flex', alignItems: 'center', gap: space.s2, height: '30px', paddingInline: space.s3, borderWidth: 0, borderRadius: '15px',
    backgroundColor: color.raised2, color: color.text1, fontSize: size.xs, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  dot: { width: '8px', height: '8px', borderRadius: '50%', backgroundColor: color.warn, flexShrink: 0 },
});

export function Waiting() {
  const [n, setN] = useState(() => outbox().length);
  useEffect(() => onOutbox(() => setN(outbox().length)), []);
  useEffect(() => { const f = () => setN(outbox().length); addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f); }; }, []);
  if (!n) return null;
  return <button ref={out.pill} {...stylex.props(s.pill, mo.row)} onClick={() => drain()} data-tip="Try sending now">
    <i {...stylex.props(s.dot)} />{n} change{n > 1 ? 's' : ''} waiting for signal</button>;
}
