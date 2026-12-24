import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import stylex from '@stylexjs/unplugin';

// The rebuilt Prospect (11 Dec 2026). Built into ../v2 and served beside the current app, so the two can be switched.
// 24 Dec: hover is for a mouse. A phone keeps :hover on the last thing tapped, so rows and buttons stayed lit after a tap.
// Every :hover rule in the built CSS goes inside @media (hover: hover), so no part has to remember to.
const hoverForMouse = { name: 'hover-for-mouse', enforce: 'post' as const, generateBundle(_: unknown, bundle: Record<string, { type: string; fileName: string; source?: string | Uint8Array }>) {
  for (const f of Object.values(bundle)) if (f.type === 'asset' && f.fileName.endsWith('.css')) f.source = mouseOnly(String(f.source)); } };
export function mouseOnly(css: string): string {   // walks top level rules, and one level into @media, @supports and @layer
  let o = '', i = 0; while (i < css.length) { const b = css.indexOf('{', i); if (b < 0) { o += css.slice(i); break; }
    let d = 1, e = b + 1; while (d && e < css.length) { if (css[e] === '{') d++; else if (css[e] === '}') d--; e++; }
    const semi = css.slice(i, b).lastIndexOf(';') + 1; o += css.slice(i, i + semi); i += semi;
    const head = css.slice(i, b), body = css.slice(b + 1, e - 1), at = head.trim();
    if (/^@(media|supports|layer|container)/.test(at) && !/hover:\s*hover/.test(at)) o += head + '{' + mouseOnly(body) + '}';
    else if (!at.startsWith('@') && /:hover/.test(at)) { const all = split(at), hov = all.filter(x => /:hover/.test(x)), rest = all.filter(x => !/:hover/.test(x));
      o += (rest.length ? rest.join(',') + '{' + body + '}' : '') + '@media (hover:hover){' + hov.join(',') + '{' + body + '}}'; }
    else o += css.slice(i, e);
    i = e; } return o; }
const split = (s: string) => { const out: string[] = []; let d = 0, c = ''; for (const ch of s) { if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d--; if (ch === ',' && !d) { out.push(c.trim()); c = ''; } else c += ch; } if (c.trim()) out.push(c.trim()); return out; };

export default defineConfig({
  base: './',
  plugins: [stylex.vite(), react(), hoverForMouse],
  build: { outDir: '../v2', emptyOutDir: true, manifest: 'files.json' },   // files.json: every built file, fetched ahead by sw.js
});
