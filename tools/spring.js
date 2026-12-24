// Turns a spring (tension, friction, mass) into a CSS linear() curve: node tools/spring.js 1500 100 1 [aim]
// aim 2: a value that heads for 200% and stops at 100%, which is how Linear's pop ups are solid halfway through.
// aim -2: the same on the way out, solid for the first half and then gone.
// The curves in app/src/ui/motion.ts and parts.tsx came from here (numbers read from Linear, docs/design/motion-vs-linear.md).
const spring = (k, c, m = 1) => { const a = c / (2 * m), d = a * a - k / m; if (Math.abs(d) < 1e-6) return ms => 1 - Math.exp(-a * ms / 1000) * (1 + a * ms / 1000);
  if (d > 0) { const r = Math.sqrt(d), p = -a + r, q = -a - r; return ms => 1 - (q * Math.exp(p * ms / 1000) - p * Math.exp(q * ms / 1000)) / (q - p); }
  const w = Math.sqrt(-d); return ms => 1 - Math.exp(-a * ms / 1000) * (Math.cos(w * ms / 1000) + a / w * Math.sin(w * ms / 1000)); };
function curve(f, tol = 0.0025) { let end = 0; for (let t = 1; t < 3000; t++) if (Math.abs(f(t) - 1) > 0.002) end = t; end = Math.ceil((end + 1) / 10) * 10;
  const pts = Array.from({ length: end + 1 }, (_, t) => [t, t === end ? 1 : f(t)]), keep = new Set([0, end]);
  const cut = (a, b) => { let far = 0, at = -1; for (let i = a + 1; i < b; i++) { const y = pts[a][1] + (pts[b][1] - pts[a][1]) * (i - a) / (b - a), g = Math.abs(y - pts[i][1]); if (g > far) { far = g; at = i; } } if (far > tol) { keep.add(at); cut(a, at); cut(at, b); } }; cut(0, end);
  const n = x => String(+x.toFixed(3)).replace(/^0\./, '.'); return { ms: end, css: 'linear(' + [...keep].sort((a, b) => a - b).map((i, j, all) => j === 0 || j === all.length - 1 ? n(pts[i][1]) : `${n(pts[i][1])} ${+(i / end * 100).toFixed(1)}%`).join(', ') + ')' }; }
module.exports = { spring, curve };
if (require.main === module) { const [k, c, m = 1, aim = 1] = process.argv.slice(2).map(Number), s = spring(k, c, m); console.log(curve(aim === 2 ? t => Math.min(1, 2 * s(t)) : aim === -2 ? t => 1 - Math.min(1, 2 * (1 - s(t))) : s)); }
