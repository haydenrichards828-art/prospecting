// The letters that match what you typed, marked in blue (Hayden, 25 Dec: picked from Linear's list), so you see why each one
// came up. The start of a word is marked first ("ho" in Holloway, not in Thomas); a match in the middle only when there is no
// other. A number typed without spaces is found in one written with them. The mark takes no room, so no letter moves.
import * as stylex from '@stylexjs/stylex';
import type { ReactNode } from 'react';
import { color } from '../tokens.stylex';

const s = stylex.create({ m: { backgroundColor: color.accent, color: color.onColour } });
const safe = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function spots(t: string, q: string): [number, number][] { const out: [number, number][] = [], low = t.toLowerCase();
  const digits = q.replace(/\D/g, ''); if (digits.length >= 3 && /^[\d\s+()]+$/.test(q.trim())) { const m = low.match(new RegExp([...digits].join('\\s?'))); if (m) return [[m.index!, m.index! + m[0].length]]; }
  for (const w of q.toLowerCase().split(/[\s,]+/).filter(Boolean)) { const at: [number, number][] = [];
    for (const m of low.matchAll(new RegExp(`(^|[^\\p{L}\\p{N}])(${safe(w)})`, 'gu'))) { const a = m.index! + m[1].length; at.push([a, a + w.length]); }
    if (!at.length && w.length > 1) for (let i = low.indexOf(w); i >= 0; i = low.indexOf(w, i + w.length)) at.push([i, i + w.length]);
    out.push(...at); }
  out.sort((a, b) => a[0] - b[0]); const one: [number, number][] = []; for (const r of out) { const p = one[one.length - 1]; if (p && r[0] <= p[1]) p[1] = Math.max(p[1], r[1]); else one.push([...r]); } return one; }
export function Marked({ t, q }: { t?: string | null; q?: string }) { const txt = t || ''; if (!q?.trim() || !txt) return <>{txt}</>;
  const at = spots(txt, q); if (!at.length) return <>{txt}</>; const out: ReactNode[] = []; let i = 0;
  for (const [a, b] of at) { if (a > i) out.push(txt.slice(i, a)); out.push(<span key={a} data-mark-hit="" {...stylex.props(s.m)}>{txt.slice(a, b)}</span>); i = b; } out.push(txt.slice(i)); return <>{out}</>; }
