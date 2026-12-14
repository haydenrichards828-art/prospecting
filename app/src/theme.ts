// The whole colour scheme, as Linear does it: three settings make every grey (base, accent, contrast), plus a short
// fixed list of colours that mean something. Each meaning colour is one setting; its lighter shade for words and icons
// is worked out from it. Components never write a colour: they use tokens.stylex.ts, which points here.
import { converter, formatHex, clampChroma } from 'culori';

const lch = converter('lch'), okl = converter('oklch');
export type ThemeInput = { base: string; accent: string; contrast: number };
export const PRESETS: Record<string, ThemeInput> = {
  cool: { base: '#1b1b1b', accent: '#5e6ad2', contrast: 50 },   // Linear's indigo (Hayden, 14 Dec); was #352bca   // plain black, no blue tint, like Linear (Hayden, 14 Dec); was #171b21
  warm: { base: '#1a1918', accent: '#352bca', contrast: 50 },
};
// meaning colours (Hayden's set, 11 Dec): results, and the alerts the app uses for late and done
export const MEANING = {
  // Linear's palette (Hayden, 14 Dec): their purple, red, orange, indigo, green and grey, deep enough to carry white words
  nothing: '#5a4596', bad: '#9c3b3b', later: '#9a5b1e', lead: '#4651b0', win: '#2f7550', none: '#47484d',
  late: '#eb5757', done: '#4cb782', warn: '#f2994a',
} as const;

// the card drop map draws on a light street map, so its colours are the current app's own (js/16), not the dark theme's
export const MAP = {
  pin: '#2563eb', done: '#a3acb9', painted: '#16a34a', rest: '#8a94a3', most: '#c5221f', likely: '#f29900', some: '#f6c026', white: '#ffffff', black: '#000000',
  doneDash: '#e9edf2', listed: '#0d9488', appraisal: '#15803d', sale: '#f6c026', saleRing: '#111419',
  walkGlow: '#f6c026', walkCase: '#1a4fd6', walkLine: '#5b9bff', bldFill: '#f2f4f7', bldBest: '#9cc2ff', bldLine: '#8a93a0',
  num: '#1c2330', numDrop: '#4b5563', numHalo: 'rgba(255,255,255,.65)', land: '#f2efe9', circle: '#5b9bff', circleFill: '#2563eb', inside: '#ffc864', outside: '#636b79',
  heat: ['rgba(0,0,255,0)', 'rgba(0,0,255,.55)', '#00ffff', '#00ff00', '#ffff00', '#ff0000'],
} as const;

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
// a light shade of a colour for words and icons on dark: same hue, lightness 82, a little colour
const light = (h: string) => { const o = okl(h)!; return formatHex(clampChroma({ mode: 'oklch', l: 0.84, c: Math.min(0.12, (o.c ?? 0) * 0.9), h: o.h }, 'oklch')); };

export function makeTheme({ base, accent, contrast }: ThemeInput, meaning: Record<string, string> = MEANING): Record<string, string> {
  const b = lch(base)!, a = lch(accent)!;
  const k = 0.6 + (clamp(contrast, 0, 100) / 100) * 0.8;
  const L = b.l, C = b.c ?? 0, H = b.h ?? 0;
  const at = (dl: number, cm = 1) => formatHex({ mode: 'lch', l: clamp(L + dl * k, 0, 100), c: C * cm, h: H });
  const txt = (l: number) => formatHex({ mode: 'lch', l: clamp(L + (l - L) * (0.85 + k * 0.15), 0, 100), c: Math.min(C, 4), h: H });
  const acc = (dl: number) => formatHex({ mode: 'lch', l: clamp(a.l + dl, 0, 100), c: a.c ?? 0, h: a.h ?? 0 });
  const t: Record<string, string> = {
    // Strong layers, the darkest shade (Hayden's pick C1, 14 Dec): a near black page so rows and the boxes on them stand
    // out clearly; with the default base that is page #0a0c10, rows #20252c, boxes #333943, the sidebar #12151a
    bg: at(-6.3), side: at(-2.9),
     surface: at(4.85), hover: at(7.4), raised: at(14.15), raised2: at(19), raised3: at(24), line: at(9, 0.8), lineStrong: at(16, 0.8),
    text1: txt(95), text2: txt(72), text3: txt(56), text4: txt(42), onColour: '#ffffff', shade: 'rgba(0,0,0,0.5)',
    accent: acc(0), accentHover: acc(6),
     accentText: light(accent), accentSoft: '#22243a', selected: '#22243a', selectedText: '#a8b0f5',   // selected tabs and rows: a true soft blue, as in the old version (Hayden, 11 Dec: blue, not violet)
  };
  for (const [n, h] of Object.entries(meaning)) { t[n] = h; t[n + 'Text'] = light(h); }
  return t;
}

export function applyTheme(t: ThemeInput, meaning?: Record<string, string>) {
  const v = makeTheme(t, meaning), r = document.documentElement.style;
  for (const [k, c] of Object.entries(v)) r.setProperty('--p-' + k, c);
  r.setProperty('color-scheme', 'dark');
}

// the Prospect logo's own blue and white (js/05 LOGO2), the same in every colour scheme
export const LOGO = { blue: '#3b82f6', white: '#ffffff' };
