// Phone numbers, shown and typed the same way everywhere (HAY-123). No imports, so any file can use it.
// phone fields can hold two numbers; keep them apart
export const phList = (p: string) => { const t = String(p || ''); const m = t.match(/(?:\+?61[\s-]?\(?0?\)?|\(?0)[2-578]\)?(?:[\s-]?\d){8}/g);
  if (m && m.length) return m.map(x => { let d = x.replace(/\D/g, ''); if (d.startsWith('61')) d = '0' + d.slice(2).replace(/^0/, ''); return d; }).filter((d, i, a) => a.indexOf(d) === i);
  const d = t.replace(/[^\d]/g, ''); return d ? [d] : []; };
const fmtOne = (d: string) => /^0[2378]\d{8}$/.test(d) ? d.replace(/^(\d{2})(\d{4})(\d{4})$/, '$1 $2 $3') : d.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3');
export const fmtPh = (p: string) => phList(p).map(fmtOne).join(', ');
// as they type (HAY-123): 0423505008 shows as 0423 505 008, landlines as 02 4284 1234. Only while the cursor is at the end and the box holds
// just digits and spaces, so fixing a digit in the middle never jumps the cursor and +61, 1300 or two numbers are left as typed (tidied on leaving the box)
export const typePh = (v: string) => { const d = v.replace(/\s/g, ''); if (!/^0\d{0,9}$/.test(d)) return v; const g = /^0[2378]/.test(d) ? [2, 4, 4] : [4, 3, 3], out: string[] = [];
  for (let i = 0, k = 0; i < d.length; i += g[k++]) out.push(d.slice(i, i + g[k])); return out.join(' '); };
export const telTyped = (e: { target: HTMLInputElement }) => { const el = e.target; return el.selectionStart === el.value.length ? typePh(el.value) : el.value; };
export const telOf = (p: string) => { const t = String(p || ''); return t.trim().startsWith('+') && phList(t).length < 2 ? t.replace(/[^\d+]/g, '') : (phList(t)[0] || ''); };
