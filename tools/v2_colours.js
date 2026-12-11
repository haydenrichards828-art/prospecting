// The rebuild's colour rule (11 Dec, after Linear): every colour comes from app/src/theme.ts. This fails if any other
// file under app/src writes a hex colour, rgb() or a named colour, so screens can only use the tokens.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app', 'src'), ok = new Set(['theme.ts', 'colours.ts', 'icons.ts']);
const bad = [];
(function walk(d){ for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p);
  else if (/\.(tsx?|css)$/.test(f) && !ok.has(f)) fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => {
    if (/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|['"](white|black|red|green|blue)['"]/.test(l.replace(/\/\/.*$/, ''))) bad.push(`${path.relative(root, p)}:${i + 1}`); }); } })(root);
if (bad.length) { console.log('   X colours written outside theme.ts (use color.* from tokens.stylex.ts):\n     ' + bad.join('\n     ')); process.exit(1); }
console.log('   every colour comes from the theme');
