// The whole colour scheme, as Linear does it: three settings make every grey (base, accent, contrast), plus a short
// fixed list of colours that mean something. Each meaning colour is one setting; its lighter shade for words and icons
// is worked out from it. Components never write a colour: they use tokens.stylex.ts, which points here.
import { converter, formatHex, clampChroma } from 'culori';

const lch = converter('lch'), okl = converter('oklch');
export type ThemeInput = { base: string; accent: string; contrast: number };
export const PRESETS: Record<string, ThemeInput> = {
  cool: { base: '#1b1b1b', accent: '#344398', contrast: 50 },   // plain black, no blue tint, like Linear (Hayden, 14 Dec); was #171b21
  warm: { base: '#1a1918', accent: '#344398', contrast: 50 },
};
// meaning colours (Hayden's set, 11 Dec): results, and the alerts the app uses for late and done
export const MEANING = {
  nothing: '#68227d', bad: '#7b1f06', later: '#7c3f06', lead: '#344398',   /* Lead is the main blue too (Hayden, 14 Dec: all the blues the same); was #1d287b */ win: '#285300', none: '#3d2b1a',
  away: '#0b5c66',   // Can't make it on the open home dial (HAY-137, Hayden: make it a colour): deep teal, as strong as the others, a hue no other result uses
  late: '#dc2626', done: '#16a34a', warn: '#d97706',
} as const;

// the card drop map draws on a light street map, so its colours are the current app's own (js/16), not the dark theme's
export const MAP = {
  pin: '#2563eb', done: '#a3acb9', painted: '#16a34a', rest: '#8a94a3', most: '#c5221f', likely: '#f29900', some: '#f6c026', white: '#ffffff', black: '#000000',
  doneDash: '#e9edf2', listed: '#0d9488', appraisal: '#15803d', sale: '#f6c026', saleRing: '#111419',
  walkGlow: '#f6c026', walkCase: '#1a4fd6', walkLine: '#5b9bff', bldFill: '#f2f4f7', bldBest: '#9cc2ff', bldLine: '#8a93a0',
  num: '#1c2330', numDrop: '#4b5563', numHalo: 'rgba(255,255,255,.65)', land: '#f2efe9', circle: '#5b9bff', circleFill: '#2563eb', inside: '#ffc864', outside: '#636b79',
  // the block view (HAY-149): every lot line yellow, their own lot outlined and tinted blue, land sizes white on a dark halo
  lot: '#facc15', mine: '#93c0ff', mineFill: 'rgba(37,99,235,.18)', label: '#ffffff', halo: 'rgba(0,0,0,.75)', imagery: '#1e232b',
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
    // One board (Hayden's pick C, 14 Dec): the content is one surface and rows sit flat on it, so a screen reads as a
    // whole board, not a pile of separate boxes. Only the sidebar (darker), things you can press (boxes, chips) and the
    // row you point at or open stand out. Rows use surface, which now matches the page.
    // thin lines (Hayden, 14 Dec): the page sits a touch below the rows, so the 2px gaps between rows read as thin lines.
    // Lifted 4 steps the same day (Hayden: too dark, hard to read); the gaps between layers are unchanged.
    bg: at(-0.25), side: at(-2.25),
     surface: at(5.5), hover: at(8.5), raised: at(12.5), raised2: at(17), raised3: at(21.5), line: at(14, 0.8), lineStrong: at(20, 0.8),   // clearer lines (Hayden, 14 Dec): rows a step further from the page so the gaps between them show, and borders brighter
    text1: txt(95), text2: txt(74), text3: txt(62), text4: txt(50), onColour: '#ffffff', shade: 'rgba(0,0,0,0.5)',   // grey words lifted for reading on the page (Hayden, 14 Dec); faint words still pass 3:1. (14 Dec evening: onColour and shade had slipped into this comment, so white words on coloured buttons and the dim behind pop ups were missing)
    accent: acc(0), accentHover: acc(6),
    // the new screens' four steps above the page (28 Dec, Hayden's picks on the call screen): rows and panels, headings and
    // buttons, chips and edges, the lines between rows
    n1: at(5), n2: at(10.2), n3: at(15.7), n4: at(21.6),
     accentText: light(accent), accentSoft: '#232844', selected: '#232844', selectedText: '#ffffff',   /* the open row: the main blue at about a third over the board, so it stays blue, not violet (Hayden, 14 Dec) */   // selected tabs and rows: a true soft blue, as in the old version (Hayden, 11 Dec: blue, not violet)
  };
  for (const [n, h] of Object.entries(meaning)) { t[n] = h; t[n + 'Text'] = light(h);
    // result buttons at rest (28 Dec, Hayden picked 2): the colour turned right down, its words and icon light; full colour when used
    const hue = okl(h)!.h, soft = (l: number, c: number) => formatHex(clampChroma({ mode: 'oklch', l, c, h: hue }, 'oklch')); t[n + 'Soft'] = soft(0.31, 0.062); t[n + 'On'] = soft(0.94, 0.03); t[n + 'Ic'] = soft(0.82, 0.11); }
  return t;
}

export function applyTheme(t: ThemeInput, meaning?: Record<string, string>) {
  const v = makeTheme(t, meaning), r = document.documentElement.style;
  for (const [k, c] of Object.entries(v)) r.setProperty('--p-' + k, c);
  r.setProperty('color-scheme', 'dark');
}

// the Prospect logo's own blue and white (js/05 LOGO2), the same in every colour scheme
export const LOGO = { blue: '#3b82f6', white: '#ffffff' };
