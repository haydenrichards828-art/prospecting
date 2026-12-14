import { applyTheme, PRESETS, MEANING } from './theme';
// Colours Hayden can change himself (11 Dec): the six result tints and the main blue. Defaults match the live app (WN);
// changes are kept on this device and shared with the old version, and Copy gives the codes to make them everyone's.
export const COLOURS = [
  ['tna', 'No answer, No decision', MEANING.nothing], ['tns', 'Not selling, Lost', MEANING.bad], ['tcb', 'Call back', MEANING.later],
  ['tld', 'Lead', MEANING.lead], ['tap', 'Appraisal, Listed, Sold', MEANING.win], ['tgr', 'Other agency, Withdrawn', MEANING.none], ['accent', 'Main blue', PRESETS.cool.accent],   // defaults follow theme.ts
] as const;
export const KEY = 'p_colours';
export function saved(): Record<string, string> { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } }
const MEAN: Record<string, string> = { tna: 'nothing', tns: 'bad', tcb: 'later', tld: 'lead', tap: 'win', tgr: 'none' };
export function applyColours(over = saved()) {
  const m: Record<string, string> = { ...MEANING };
  for (const [k, , d] of COLOURS) if (k !== 'accent') m[MEAN[k]] = over[k] || d;
  applyTheme({ ...PRESETS.cool, accent: over.accent || PRESETS.cool.accent }, m);
}
export function setColour(k: string, v: string) { const o = saved(); o[k] = v; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} applyColours(o); }
export function resetColours() { try { localStorage.removeItem(KEY); } catch {} applyColours({}); }

// Grouped changes (11 Dec, Hayden: "grouping rather than singular"): one compass moves every result colour together.
// Warmth turns each colour a small step toward orange or blue (at most 8 degrees, so every colour keeps its meaning),
// saturation scales how strong they are, brightness lifts or lowers them all. 0 0 0 is WN, the live set.
import { converter, formatHex, clampChroma } from 'culori';
const okl = converter('oklch'), oklab = converter('oklab');
const dh = (a: number, b: number) => ((b - a + 540) % 360) - 180;
export type Shift = { warm: number; sat: number; light: number };
export function shifted({ warm, sat, light }: Shift): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, , d] of COLOURS) { if (k === 'accent') continue;
    const o = okl(d)!, l0 = oklab(d)!, t = okl({ mode: 'oklab', l: l0.l, a: l0.a + warm * 0.004, b: l0.b + warm * 0.011 })!;
    const grey = k === 'tgr';
    const hue = grey ? (t.h ?? 0) : (o.h ?? 0) + Math.max(-12, Math.min(12, dh(o.h ?? 0, t.h ?? 0)));
    const c = grey ? (t.c ?? 0) : (o.c ?? 0) * (1 + sat * 0.13);
    out[k] = formatHex(clampChroma({ mode: 'oklch', l: o.l + light * 0.025 + sat * 0.008, c, h: hue }, 'oklch'));
  }
  return out;
}
export function setShift(sh: Shift) { const o = { ...saved(), ...shifted(sh), shift: JSON.stringify(sh) }; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} applyColours(o); }
