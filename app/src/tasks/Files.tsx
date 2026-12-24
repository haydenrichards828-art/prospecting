// Files on a step (HAY-116, Hayden 14 Dec: "make this look higher quality and better functionally, and think how it looks
// with 5 files"). One row per file like Linear's attachments: a small square tile with the kind (PDF, DOC) or the photo
// itself, the name, the size and day on the right, and the bin. Newest first. Up to 5 show in full; past that the first 4
// show and one row opens the rest. Pick several at once or drop them anywhere on the section; each one shows as a busy
// row until it is in. With no files the section is one row that adds one.
import { flow } from '../ui/motion';
import * as stylex from '@stylexjs/stylex';
import { useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Bin } from '../ui/parts';
import { addFile, removeFile, openFile } from './store';
import type { Flow, Step, WFile } from './logic';

const SHOW = 5;
const kind = (f: { name: string; type?: string }) => { const e = (f.name.split('.').pop() || '').toLowerCase();
  if (/^image\//.test(f.type || '') || /^(jpe?g|png|gif|webp|heic|heif)$/.test(e)) return 'img';
  return ({ pdf: 'PDF', doc: 'DOC', docx: 'DOC', xls: 'XLS', xlsx: 'XLS', csv: 'CSV', txt: 'TXT' } as Record<string, string>)[e] || (e.slice(0, 3).toUpperCase() || 'FILE'); };
const bytes = (n?: number) => !n ? '' : n < 1e3 ? n + ' B' : n < 1e6 ? Math.round(n / 1e3) + ' KB' : (n / 1e6).toFixed(n < 1e7 ? 1 : 0) + ' MB';
const day = (d?: string) => { if (!d) return ''; const t = new Date(d);
  return t.toDateString() === new Date().toDateString() ? 'Today' : t.getDate() + ' ' + t.toLocaleString('en-AU', { month: 'short' }); };

export function StepFiles({ f, x }: { f: Flow; x: Step }) {
  const pick = useRef<HTMLInputElement>(null), [busy, setBusy] = useState<string[]>([]), [over, setOver] = useState(false), [all, setAll] = useState(false);
  const files = [...(x.files || [])].reverse(), n = files.length + busy.length;
  const add = async (list: File[]) => { if (!list.length) return; setBusy(b => [...list.map(l => l.name), ...b]);
    for (const l of list) { try { await addFile(f, x.id, l); } finally { setBusy(b => { const i = b.indexOf(l.name); return i < 0 ? b : [...b.slice(0, i), ...b.slice(i + 1)]; }); } } };
  const shown = all || files.length <= SHOW ? files : files.slice(0, SHOW - 1), more = files.length - shown.length;
  const hasFiles = (e: React.DragEvent) => [...(e.dataTransfer?.types || [])].includes('Files');
  return <div ref={flow} {...stylex.props(s.sec, over && s.over)} onDragOver={e => { if (hasFiles(e)) { e.preventDefault(); setOver(true); } }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
    onDrop={e => { if (!hasFiles(e)) return; e.preventDefault(); setOver(false); add([...e.dataTransfer.files]); }}>
    <div {...stylex.props(s.head)}><span {...stylex.props(s.lab)}>Files</span>{n > 0 && <span {...stylex.props(s.count)}>{n}</span>}<span {...stylex.props(s.grow)} />
      {n > 0 && <button data-hit="" {...stylex.props(s.add)} aria-label="Add files" data-tip="Add files" onClick={() => pick.current?.click()}><Icon name="plus" px={14} /></button>}</div>
    {busy.map((b, i) => <div key={'b' + i + b} {...stylex.props(s.row, s.busyRow)} aria-busy="true"><span {...stylex.props(s.tile, s.pulse)} /><span {...stylex.props(s.name)}>{b}</span><span {...stylex.props(s.meta)}>Adding</span></div>)}
    {shown.map(fl => { const k = kind(fl), img = k === 'img' && fl.url;
      return <div key={fl.path} {...stylex.props(s.row)}>
        <button {...stylex.props(s.open)} onClick={() => openFile(fl)} data-tip={fl.name}>
          <span {...stylex.props(s.tile)}>{img ? <img src={fl.url} alt="" {...stylex.props(s.thumb)} /> : k === 'img' ? <Icon name="image" px={14} /> : <b {...stylex.props(s.ext)}>{k}</b>}</span>
          <span {...stylex.props(s.name)}>{fl.name}</span>
          <span {...stylex.props(s.meta)}>{[bytes(fl.size), day(fl.at)].filter(Boolean).join('  ·  ')}</span></button>
        <Bin small px={14} label={`Remove ${fl.name}`} onClick={() => removeFile(f, x.id, fl as WFile)} /></div>; })}
    {more > 0 && <button {...stylex.props(s.row, s.moreRow)} onClick={() => setAll(true)}><span {...stylex.props(s.tile)}><Icon name="down" px={14} /></span><span {...stylex.props(s.name, s.moreName)}>{more} more</span></button>}
    {all && files.length > SHOW && <button {...stylex.props(s.row, s.moreRow)} onClick={() => setAll(false)}><span {...stylex.props(s.tile)}><Icon name="up" px={14} /></span><span {...stylex.props(s.name, s.moreName)}>Fewer</span></button>}
    {n === 0 && <button {...stylex.props(s.row, s.moreRow, s.addPad)} onClick={() => pick.current?.click()}>
      <span {...stylex.props(s.addBox, x.needs_doc && s.tileNeed)}><Icon name="clip" px={12} /></span><span {...stylex.props(s.name, s.addName)}>Add a file</span>
      {x.needs_doc && <span {...stylex.props(s.need)}>Needed</span>}</button>}
    <input ref={pick} type="file" multiple hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,image/*" onChange={e => { const l = [...(e.target.files || [])]; e.target.value = ''; add(l); }} />
  </div>;
}

const pulse = stylex.keyframes({ '0%': { opacity: 0.4 }, '50%': { opacity: 1 }, '100%': { opacity: 0.4 } });
const s = stylex.create({
  sec: { display: 'flex', flexDirection: 'column', outline: '2px solid transparent', outlineOffset: '2px', transition: 'background-color 150ms ease-out' },
  over: { backgroundColor: color.accentSoft, outlineColor: color.accent },
  head: { display: 'flex', alignItems: 'center', gap: space.s3, height: '28px' },
  lab: { fontSize: size.xs, color: color.text3, fontWeight: 600 },
  count: { fontSize: size.xs, color: color.text3 },
  grow: { flexGrow: 1 },
  add: { width: '28px', height: '28px', display: 'grid', placeItems: 'center', borderWidth: 0, padding: 0, backgroundColor: { default: 'transparent', ':hover': color.hover, ':active': color.raised2 }, color: { default: color.text3, ':hover': color.text1 }, cursor: 'pointer', outline: { default: 'none', ':focus-visible': `2px solid ${color.accent}` } },
  row: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: { default: '40px', '@media (max-width: 700px)': '48px' }, minWidth: 0, borderWidth: 0, borderBottomWidth: { default: '1px', '@media (max-width: 700px)': 0 }, borderBottomStyle: 'solid', borderBottomColor: color.line, padding: 0, backgroundColor: 'transparent', color: color.text1, fontFamily: 'inherit', textAlign: 'left' },
  open: { display: 'flex', alignItems: 'center', gap: space.s3, flexGrow: 1, minWidth: 0, height: { default: '40px', '@media (max-width: 700px)': '48px' }, padding: 0, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover, ':active': color.raised2 }, color: color.text1, fontFamily: 'inherit', textAlign: 'left', cursor: 'pointer', outline: { default: 'none', ':focus-visible': `2px solid ${color.accent}` } },
  moreRow: { cursor: 'pointer', backgroundColor: { default: 'transparent', ':hover': color.hover, ':active': color.raised2 }, outline: { default: 'none', ':focus-visible': `2px solid ${color.accent}` } },
  busyRow: { color: color.text3 },
  tile: { width: { default: '28px', '@media (max-width: 700px)': '34px' }, height: { default: '28px', '@media (max-width: 700px)': '34px' }, flexShrink: 0, display: 'grid', placeItems: 'center', overflow: 'hidden', backgroundColor: color.raised, color: color.text3 },
  tileNeed: { color: color.warnText },
  pulse: { animationName: pulse, animationDuration: '1.2s', animationIterationCount: 'infinite', backgroundColor: color.raised2 },
  thumb: { width: '100%', height: '100%', objectFit: 'cover', display: 'block' },
  ext: { fontSize: { default: '9px', '@media (max-width: 700px)': '11px' }, fontWeight: 600, letterSpacing: '0.02em', color: color.text2 },
  name: { flexGrow: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontSize: size.sm, fontWeight: 600 },
  moreName: { color: color.text2, fontWeight: 500 },
  addName: { color: color.text3, fontWeight: 400 },
  // 14 Dec: the same small outlined square as the checklist's add row
  addPad: { minHeight: { default: '36px', '@media (max-width: 700px)': '48px' }, gap: { default: space.s3, '@media (max-width: 700px)': space.s4 }, paddingInline: { default: space.s2, '@media (max-width: 700px)': 0 }, borderTopWidth: { default: '1px', '@media (max-width: 700px)': 0 }, borderTopStyle: 'solid', borderTopColor: color.line },
  addBox: { width: { default: '18px', '@media (max-width: 700px)': '22px' }, height: { default: '18px', '@media (max-width: 700px)': '22px' }, flexShrink: 0, display: 'grid', placeItems: 'center', borderRadius: 0, boxShadow: `inset 0 0 0 1.5px ${color.line}`, color: color.text3 },
  need: { fontSize: size.xs, fontWeight: 600, color: color.warnText, paddingRight: space.s2 },
  meta: { flexShrink: 0, fontSize: size.xs, color: color.text3, whiteSpace: 'pre', paddingRight: space.s2 },
});
