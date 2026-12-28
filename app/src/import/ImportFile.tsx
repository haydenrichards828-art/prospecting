// Import a file (index.html setImport, previewCSV and importCSV; js/09 the PDF, Excel, text and many files readers, the
// Do Not Call numbers from the CRM, and the reading and importing display). Pick what it is, choose files or a whole
// folder, see what was found, then Import sends the rows 1,000 at a time.
import * as stylex from '@stylexjs/stylex';
import { In, Sel, B, Foot, Bit } from '../next/pop';
import { useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Sheet } from '../ui/parts';
import { isDemo, send, toast, type Raw } from '../live';
import { IMP, crmPdfRecords, pdfText, pdfPages, buyerReport, listTitle, listingFor, isCrmReport, mapRows, withBought } from './readers';
import { parseCSV, pdfRows, elistImport, known } from '../calls/openhomes';
import { setNav, refreshCalls } from '../calls/store';

const KINDS: [string, string][] = [['properties', 'RP Data or Pricefinder export'], ['crm', 'Dignam CRM contacts'], ['probate', 'Probate notices'], ['withdrawn', 'Withdrawn or expired listings'], ['on_market', 'Currently for sale'], ['dncr', 'DNCR wash results'], ['crm_notes', 'Office notes (file from Claude)']];
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs', XLSX = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/xlsx.mjs';
async function pdfjs() { const p: Raw = await import(/* @vite-ignore */ PDFJS); p.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs'; return p; }
async function xlRows(f: File) { const X: Raw = await import(/* @vite-ignore */ XLSX), wb = X.read(await f.arrayBuffer(), { cellDates: true }); return X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' }).map((r: unknown[]) => r.map(c => String(c ?? ''))); }
const tab = (rows: string[][], min = 3) => { const hi = rows.findIndex(r => r.filter(c => String(c).trim()).length >= min); if (hi > 0) rows = rows.slice(hi); return rows.length < 2 ? null : rows; };
const fmt = (n: number) => n.toLocaleString('en-AU');

type Found = { n: number; what: string; ph?: number; lines: string[] };
type Buyers = { title: string; listing_id: number | null; rows: Raw[] };
type St = { kind: 'idle' } | { kind: 'reading'; text: string; p?: number } | { kind: 'found'; f: Found } | { kind: 'importing'; done: number; of: number } | { kind: 'done'; n: number; list?: number; buyers?: number } | { kind: 'error'; text: string };

export function ImportFile({ onClose }: { onClose: () => void }) {
  const [kind, setKind] = useState('properties'), [st, setSt] = useState<St>({ kind: 'idle' }), [busy, setBusy] = useState(false);
  const files = useRef<File[]>([]), pending = useRef<Raw[] | null>(null), buyers = useRef<Buyers | null>(null), dnc = useRef<string[]>([]), input = useRef<HTMLInputElement>(null), dir = useRef<HTMLInputElement>(null), kindRef = useRef(kind);
  const setK = (v: string) => { kindRef.current = v; IMP.kind = v; setKind(v); };
  const found = (f: Found) => setSt({ kind: 'found', f });
  // what is in the files (previewCSV and its js/09 wrappers)
  async function preview() { const fl = files.current; pending.current = null; buyers.current = null; dnc.current = []; if (!fl.length) return; IMP.kind = kindRef.current;
    try {
      if (fl.length >= 2 && kindRef.current !== 'crm_notes') { const list = fl.filter(f => /\.(pdf|csv|xlsx?)$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name));
        if (fl.every(x => /\.txt$/i.test(x.name))) return readTxt(fl);
        if (!list.length) return setSt({ kind: 'error', text: 'No PDF, CSV or Excel files in that folder.' });
        const all: Raw[] = [], seen = new Set<string>(), per: string[] = []; let crm = 0;
        for (const [i, f] of list.entries()) { const nm = f.name.replace(/\.[^.]+$/, '').replace(/^Contact Report\s*-?\s*/i, '') || f.name, say = (t: string) => setSt({ kind: 'reading', text: `${nm}${t ? ', ' + t : ''}`, p: i / list.length }); say('');
          try { let rows: Raw[] = [], isCrm = false;
            if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') { const txt = await pdfText(await pdfjs(), new Uint8Array(await f.arrayBuffer()), (p: number, n: number) => { if (p % 20 === 0 || p === n) say(`page ${p} of ${n}`); });
              if (isCrmReport(txt)) { rows = crmPdfRecords(txt).rows; isCrm = true; } else { const t = tab(await pdfRows(f)); rows = t ? mapRows(t).out : []; } }
            else if (/\.xlsx?$/i.test(f.name)) { const t = tab(await xlRows(f)); rows = t ? mapRows(t).out : []; }
            else { const t = tab(parseCSV(await f.text())); rows = t ? mapRows(t).out : []; }
            if (isCrm) crm++; let n = 0;
            for (const o of rows) { const k = [o.unit, o.house_number, o.street, o.suburb].join('|').toLowerCase(); if (o.street && seen.has(k)) continue; seen.add(k); all.push(o); n++; }
            per.push(`${nm} ${fmt(n)}`); } catch { per.push(`${nm}: couldn't read`); } }
        if (crm) setK('crm'); pending.current = all;
        return found({ n: all.length, what: 'houses', ph: all.filter(x => x.phone).length, lines: [`from ${list.length} files`, per.join(' · ')] }); }
      const f = fl[0];
      if (kindRef.current === 'crm_notes') { let d: Raw[] = []; try { d = JSON.parse(await f.text()); } catch { return setSt({ kind: 'error', text: "That isn't the office notes file" }); }
        pending.current = (Array.isArray(d) ? d : []).filter(x => x && x.street && (x.comments || x.last_notes || x.last_contacted)); return found({ n: pending.current.length, what: 'notes', lines: ['Import matches them to houses'] }); }
      if (fl.every(x => /\.txt$/i.test(x.name))) return readTxt(fl);
      const pdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf', xl = /\.xlsx?$/i.test(f.name);
      setSt({ kind: 'reading', text: f.name });
      let rows: string[][] | null;
      if (pdf) { const { text: txt, pages } = await pdfPages(await pdfjs(), new Uint8Array(await f.arrayBuffer()), (p: number, n: number) => { if (p % 10 === 0 || p === n) setSt({ kind: 'reading', text: `page ${p} of ${n}`, p: p / n }); });
        if (isCrmReport(txt)) { const r = crmPdfRecords(txt), b = buyerReport(pages); pending.current = withBought(r.rows, b.houses); dnc.current = r.dnc; setK('crm'); const ex = r.rows[0];
          // a buyers list (HAY-131): every buyer goes to an open home call list named after the file, the houses as before
          if (b.rows.length && (/buyer|enquir/i.test(f.name) || b.wants * 2 >= b.rows.length)) { const title = listTitle(f.name) || 'Buyers', lst = listingFor(title, known.listings), bx = b.rows[0], dn = b.rows.filter((x: Raw) => x.dnc).length;
            buyers.current = { title, listing_id: lst ? +lst.id : null, rows: b.rows };
            return found({ n: b.rows.length, what: b.rows.length === 1 ? 'buyer' : 'buyers', ph: b.rows.filter((x: Raw) => x.phone).length, lines: [`List: ${title}${lst ? ' · linked to the listing' : ''}`, `${fmt(pending.current.length)} ${pending.current.length === 1 ? 'house' : 'houses'} to the property database${b.houses.length ? `, ${fmt(b.houses.length)} with a new owner` : ''}`, ...(dn ? [`${fmt(dn)} Do Not Call`] : []), `First: ${[bx.name, bx.phone || bx.email].filter(Boolean).join(' · ')}`] }); }
          return found({ n: r.rows.length, what: r.rows.length === 1 ? 'house' : 'houses', ph: r.rows.filter((x: Raw) => x.phone).length, lines: [`Dignam CRM contact report`, `${fmt(r.records - r.rows.length)} contacts with no street address skipped`, ...(ex ? [`First: ${[ex.unit && ex.unit + '/', ex.house_number, ' ', ex.street, ', ', ex.suburb, ' · ', ex.owner_name, ' · ', ex.phone].join('')}`] : [])] }); }
        rows = tab(await pdfRows(f)); }
      else if (xl) rows = tab(await xlRows(f));
      else rows = tab(parseCSV(await f.text()), 4);
      if (!rows) return setSt({ kind: 'error', text: pdf || xl ? "Couldn't find a table in that file. Export it from the CRM as CSV or Excel instead." : 'File looks empty' });
      const { out, col, heads } = mapRows(rows); pending.current = out;
      const ok = out.filter((o: Raw) => o.street || kindRef.current === 'dncr').length, ex = out.find((o: Raw) => o.street) || out[0];
      const got = Object.entries(col as Record<string, number>).map(([k, i]) => `${rows![0][i].trim()} → ${k.replace(/_/g, ' ')}`), ignored = (heads as string[]).map((_, i) => Object.values(col).includes(i) ? null : rows![0][i].trim()).filter(Boolean);
      found({ n: ok, what: 'ready to import', lines: [...(out.length > ok ? [`${fmt(out.length - ok)} without an address`] : []), `Matched: ${got.join(' · ') || 'none'}`, ...(ignored.length ? [`Ignored: ${ignored.join(', ')}`] : []), ...(ex ? [`First: ${[ex.unit && ex.unit + '/', ex.house_number, ex.street, ex.suburb, ex.postcode].filter(Boolean).join(' ')}`] : [])] });
    } catch (e) { pending.current = null; setSt({ kind: 'error', text: "Couldn't read that file. " + (e as Error).message }); } }
  // CRM contact reports saved as text from Reapit, one file per batch
  async function readTxt(fl: File[]) { setSt({ kind: 'reading', text: `${fl.length} files` }); const txt = (await Promise.all(fl.map(x => x.text()))).join('\n'), r = crmPdfRecords(txt);
    pending.current = r.rows; dnc.current = r.dnc; setK('crm');
    found({ n: r.rows.length, what: 'homes', ph: r.rows.filter((x: Raw) => x.phone).length, lines: [`Dignam CRM contacts from ${fl.length} ${fl.length === 1 ? 'file' : 'files'}`, `${fmt(r.dnc.length)} numbers marked Do Not Call will be kept off`] }); }
  // send it up (importCSV and the js/09 Do Not Call step)
  async function go() { if (!pending.current && !buyers.current) await preview(); const objs = pending.current || [], bl = buyers.current; if (!objs.length && !bl) return toast('Choose a CSV file');
    const k = kindRef.current === 'crm' ? 'properties' : kindRef.current, numbers = dnc.current; setBusy(true);
    try { let n = 0; setSt({ kind: 'importing', done: 0, of: objs.length + (bl ? bl.rows.length : 0) });
      for (let i = 0; i < objs.length; i += 1000) { n += isDemo() ? Math.min(1000, objs.length - i) : (await send('import', { kind: k, rows: objs.slice(i, i + 1000) })).imported; setSt({ kind: 'importing', done: n, of: objs.length + (bl ? bl.rows.length : 0) }); }
      if (!bl) toast(`Imported ${fmt(n)} rows`); pending.current = null; files.current = []; if (input.current) input.current.value = '';
      if (numbers.length) { dnc.current = []; try { if (!isDemo()) for (let i = 0; i < numbers.length; i += 500) await send('import', { kind: 'dncr', rows: numbers.slice(i, i + 500).map(p => ({ phone: p, registered: true })) }); toast(`${numbers.length} Do Not Call numbers from the CRM kept off the list`); } catch (e) { toast("Couldn't save the CRM's Do Not Call numbers. " + (e as Error).message); } }
      if (bl) { const r = await elistImport({ list_id: null, listing_id: bl.listing_id, title: bl.title, open_at: null, rows: bl.rows }); buyers.current = null; refreshCalls();
        toast(`${fmt(r.added)} buyers added${r.merged ? `, ${fmt(r.merged)} already there` : ''}`); return setSt({ kind: 'done', n, list: r.list_id, buyers: r.added + (r.merged || 0) }); }
      setSt({ kind: 'done', n }); }
    catch (e) { setSt({ kind: 'error', text: (e as Error).message }); } finally { setBusy(false); } }
  const openList = (id: number) => { setNav({ view: 'list', elist: id, ohd: null }); dispatchEvent(new CustomEvent('v2tab', { detail: 'calls' })); onClose(); };
  const pick = (fl: FileList | null) => { files.current = fl ? [...fl] : []; preview(); };
  return <Sheet title="Import a file" onClose={onClose}>
    <Sel {...stylex.props(s.in)} aria-label="What is it?" value={kind} onChange={e => { setK(e.target.value); pending.current = null; preview(); }}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Sel>
    <Bit c="np-act" {...stylex.props(s.pair)}>
      <B k="no" {...stylex.props(s.btn, s.flex)} onClick={() => input.current?.click()}><Icon name="plus" />Choose files</B>
      <B k="no" {...stylex.props(s.btn, s.flex)} onClick={() => dir.current?.click()}><Icon name="down" />Choose a whole folder</B></Bit>
    <In ref={input} type="file" multiple hidden accept=".csv,.json,.pdf,.txt,.xlsx,.xls,application/pdf" aria-label="Files" onChange={e => pick(e.target.files)} />
    <In ref={dir} type="file" multiple hidden aria-label="Folder" {...{ webkitdirectory: '' }} onChange={e => pick(e.target.files)} />
    {files.current.length > 0 && <span {...stylex.props(s.dim)}>{files.current.length === 1 ? files.current[0].name : `${files.current.length} files`}</span>}
    <div aria-live="polite">{st.kind === 'reading' || st.kind === 'importing' ? <div {...stylex.props(s.prog)}>
        <div {...stylex.props(s.pl)}><b>{st.kind === 'reading' ? 'Reading' : st.done >= st.of ? 'Finishing' : 'Importing'}</b><span {...stylex.props(s.dim, s.ell)}>{st.kind === 'reading' ? st.text : `${fmt(st.done)} of ${fmt(st.of)}`}</span></div>
        <div {...stylex.props(s.bar)}><i {...stylex.props(s.fill)} style={{ width: `${Math.max(3, 100 * (st.kind === 'reading' ? st.p ?? 0.4 : st.of ? st.done / st.of : 0))}%` }} /></div></div>
      : st.kind === 'found' ? <div {...stylex.props(s.res)}><span {...stylex.props(s.ok)}><Icon name="check" /></span><div {...stylex.props(s.grow)}><div><b {...stylex.props(s.big)}>{fmt(st.f.n)}</b> {st.f.what}{st.f.ph != null && <span {...stylex.props(s.dim)}> · {fmt(st.f.ph)} with a number</span>}</div>{st.f.lines.map((l, i) => <span key={i} {...stylex.props(s.dim, s.block)}>{l}</span>)}</div></div>
      : st.kind === 'done' ? <div {...stylex.props(s.res)}><span {...stylex.props(s.ok)}><Icon name="check" /></span><div>{st.buyers != null ? <><b {...stylex.props(s.big)}>{fmt(st.buyers)}</b> buyers <span {...stylex.props(s.dim)}>· {fmt(st.n)} houses</span></> : <><b {...stylex.props(s.big)}>{fmt(st.n)}</b> imported</>}</div></div>
      : st.kind === 'error' ? <div {...stylex.props(s.err)}><Icon name="warn" />{st.text}</div> : null}</div>
    <Foot {...stylex.props(s.pair)}><B k="no" {...stylex.props(s.btn, s.flex)} onClick={onClose}>{st.kind === 'done' ? 'Close' : 'Cancel'}</B>{st.kind === 'done' && st.list ? <B k="go" {...stylex.props(s.btn, s.flex, s.main)} onClick={() => openList(st.list!)}><Icon name="list" />Open list</B> : <B k="go" {...stylex.props(s.btn, s.flex, s.main)} disabled={busy} onClick={go}><Icon name="plus" />{busy ? 'Importing' : 'Import'}</B>}</Foot>
  </Sheet>; }

const s = stylex.create({
  in: { height: '44px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', colorScheme: 'dark', width: '100%' },
  pair: { display: 'flex', gap: '2px' }, flex: { flex: '1 1 0' }, grow: { flexGrow: 1, minWidth: 0 }, block: { display: 'block' }, ell: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 },
  btn: { height: '40px', paddingInline: space.s4, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  main: { backgroundColor: { default: color.accent, ':hover': color.accentHover, ':disabled': color.raised2 }, color: color.onColour },
  dim: { color: color.text2, fontSize: size.sm },
  prog: { display: 'flex', flexDirection: 'column', gap: space.s2, padding: space.s4, backgroundColor: color.surface },
  pl: { display: 'flex', alignItems: 'baseline', gap: space.s3, minWidth: 0 },
  bar: { height: '6px', backgroundColor: color.raised2, overflow: 'hidden' }, fill: { display: 'block', height: '100%', backgroundColor: color.accent, transition: 'width 600ms ease' },
  res: { display: 'flex', alignItems: 'flex-start', gap: space.s3, padding: space.s4, backgroundColor: color.surface, boxShadow: `inset 3px 0 0 ${color.done}` },
  ok: { width: '28px', height: '28px', display: 'grid', placeItems: 'center', backgroundColor: color.done, color: color.onColour, flexShrink: 0 },
  big: { fontSize: size.xl },
  err: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s4, backgroundColor: color.bad, color: color.onColour, fontSize: size.sm },
});
