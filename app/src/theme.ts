// One theme from three inputs, as Linear does it (base, accent, contrast), worked out in LCH so equal lightness looks
// equal in every hue. Every colour in the app comes from here; components never write a colour of their own.
import { converter, formatHex } from 'culori';

const lch = converter('lch');
export type ThemeInput = { base: string; accent: string; contrast: number };

export const PRESETS: Record<string, ThemeInput> = {
  cool: { base: '#171b21', accent: '#2563eb', contrast: 50 },   // today's Prospect
  warm: { base: '#1a1918', accent: '#2563eb', contrast: 50 },   // Linear's 2026 direction: a warmer, less blue grey
};

const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export function makeTheme({ base, accent, contrast }: ThemeInput): Record<string, string> {
  const b = lch(base)!, a = lch(accent)!;
  const k = 0.6 + (clamp(contrast, 0, 100) / 100) * 0.8;          // 0.6 to 1.4
  const L = b.l, C = b.c ?? 0, H = b.h ?? 0;
  const at = (dl: number, cm = 1) => formatHex({ mode: 'lch', l: clamp(L + dl * k, 0, 100), c: C * cm, h: H });
  const txt = (l: number) => formatHex({ mode: 'lch', l: clamp(L + (l - L) * (0.85 + k * 0.15), 0, 100), c: Math.min(C, 4), h: H });
  const acc = (dl: number) => formatHex({ mode: 'lch', l: clamp(a.l + dl, 0, 100), c: a.c ?? 0, h: a.h ?? 0 });
  return {
    bg: at(0), side: at(-1.5), surface: at(3), hover: at(5), raised: at(8), raised2: at(13),
    line: at(8, 0.8), lineStrong: at(15, 0.8),
    text1: txt(95), text2: txt(72), text3: txt(56), text4: txt(42),
    accent: acc(0), accentHover: acc(6), accentText: acc(22), accentSoft: formatHex({ mode: 'lch', l: L + 8 * k, c: 22, h: a.h ?? 0 }),
    red: '#dc2626', redText: '#f87171', green: '#15803d', greenText: '#4ade80', amber: '#f59e0b', amberText: '#fbbf24', violet: '#a78bfa', teal: '#14b8a6',
  };
}

export function applyTheme(t: ThemeInput) {
  const v = makeTheme(t), r = document.documentElement.style;
  for (const [k, c] of Object.entries(v)) r.setProperty('--p-' + k, c);
  r.setProperty('color-scheme', 'dark');
}
