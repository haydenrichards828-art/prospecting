// Notes on a lead, as the current app has them (js/46, 67, 85): newest first, the latest three showing and the rest behind
// "Show N earlier notes"; a pencil and a bin on each note; Delete has no question, Undo on the message brings it back;
// an edited note takes today's date and moves to the top; phone numbers in a note can be tapped to call.
// One box at the bottom to add a note: it grows as you type, Save appears once there are words, Ctrl or Cmd and Enter saves.
import { flow } from './motion';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Bin, Menu, useNarrow } from './parts';
import type { Note } from '../data';
import { born, same, type NoteFile } from '../notefiles';
import { onDay } from '../live';
import { sweep } from './parts';
import { useDraft } from './keep';

const s = stylex.create({
  list: { display: 'flex', flexDirection: 'column', gap: space.s1 },
  item: { display: 'flex', flexDirection: 'column', gap: space.s2, paddingBlock: space.s3, paddingInline: space.s4, backgroundColor: color.surface },
  meta: { display: 'flex', alignItems: 'center', gap: space.s3, height: '24px' },
  dot: { width: '6px', height: '6px', borderRadius: '3px', backgroundColor: color.accentText, flexShrink: 0 },
  when: { fontSize: size.xs, fontWeight: 600, color: color.text3, flexGrow: 1 },
  year: { fontSize: size.xs, fontWeight: 600, color: color.text3, paddingTop: space.s3, paddingBottom: space.s1, paddingInline: space.s4 },
  lab: { fontSize: size.sm, color: { default: color.accentText, '@media (max-width: 700px)': color.text1 }, fontWeight: { default: null, '@media (max-width: 700px)': 500 } }, edge: { boxShadow: { default: `inset 3px 0 0 ${color.accent}`, '@media (max-width: 700px)': 'none' }, position: 'relative', paddingBlock: { default: space.s3, '@media (max-width: 700px)': space.s4 }, paddingLeft: { default: space.s4, '@media (max-width: 700px)': '42px' }, '::before': { content: { default: null, '@media (max-width: 700px)': '""' }, position: 'absolute', left: '17px', top: '20px', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: color.accentText } }, whenH: { marginLeft: 0 },
  thumbs: { display: 'flex', flexWrap: 'wrap', gap: space.s1 },
  thumb: { position: 'relative', width: '64px', height: '64px', backgroundColor: color.raised, display: 'block' },
  img: { width: '64px', height: '64px', objectFit: 'cover', display: 'block' },
  going: { opacity: 0.5 }, lift: { transition: 'opacity 200ms ease-out' }, line: { position: 'absolute', left: 0, bottom: 0, width: '100%', height: '3px', backgroundColor: color.accentText, transformOrigin: '0 0', transition: 'transform 120ms linear, opacity 200ms ease-out' }, lineOff: { opacity: 0 },
  chip: { position: 'relative', display: 'inline-flex', alignItems: 'center', gap: space.s2, height: '32px', paddingLeft: space.s3, paddingRight: '32px', backgroundColor: color.raised, color: color.text1, fontSize: size.sm, textDecoration: 'none', maxWidth: '100%' },
  chipName: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  x: { position: 'absolute', top: 0, right: 0, width: { default: '24px', '@media (max-width: 700px)': '32px' }, height: { default: '24px', '@media (max-width: 700px)': '32px' }, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.shade, ':hover': color.bad }, color: color.onColour, cursor: 'pointer', padding: 0 },
  link: { color: color.accentText, textDecoration: 'underline', textUnderlineOffset: '2px' },
  drop: { outlineWidth: '2px', outlineStyle: 'dashed', outlineColor: color.accent, outlineOffset: '-2px' },
  composeRow: { display: 'flex', alignItems: 'flex-end', backgroundColor: { default: color.raised, '@media (max-width: 700px)': color.surface }, boxShadow: { default: `inset 3px 0 0 ${color.accent}`, '@media (max-width: 700px)': { default: 'none', ':focus-within': `inset 2px 0 0 ${color.accent}` } }, paddingLeft: '3px' },
  boxPlain: { borderLeftWidth: 0, paddingLeft: '9px', backgroundColor: { default: 'transparent', ':focus': 'transparent' } },
  send: { width: { default: '40px', '@media (max-width: 700px)': '44px' }, height: { default: '40px', '@media (max-width: 700px)': '44px' }, flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, cursor: 'pointer' },
  clip: { width: { default: '40px', '@media (max-width: 700px)': '44px' }, height: { default: '40px', '@media (max-width: 700px)': '44px' }, flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text2, cursor: 'pointer' },
  tool: { width: '28px', height: '24px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: { default: color.text3, ':hover': color.text1 }, cursor: 'pointer' },
  body: { fontSize: size.md, color: color.text1, lineHeight: 1.45, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
  tel: { color: color.accentText, textDecoration: 'none', fontWeight: 600 },
  more: { height: { default: '32px', '@media (max-width: 700px)': '44px' }, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  box: { width: '100%', boxSizing: 'border-box', minHeight: '40px', resize: 'none', overflow: 'hidden', paddingBlock: '10px', paddingInline: '9px', borderWidth: 0, borderLeftWidth: '3px',   // 3 + 9: words 12px in, like every block borderLeftStyle: 'solid',
    borderLeftColor: { default: color.lineStrong, ':hover': color.text3, ':focus': color.accent }, outline: 'none', backgroundColor: { default: color.bg, ':focus': color.side },
    color: color.text1, fontSize: size.md, fontFamily: 'inherit', lineHeight: 1.45 },
  compose: { display: 'flex', flexDirection: 'column', gap: space.s1, marginTop: space.s1 },
  bar: { display: 'flex', gap: space.s1, justifyContent: 'flex-end' },
  btn: { height: { default: '32px', '@media (max-width: 700px)': '44px' }, flexGrow: { default: null, '@media (max-width: 700px)': 1 }, paddingInline: space.s4, borderWidth: 0, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  grey: { backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1 },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});

// a box that grows with its words
function Grow({ value, onChange, label, autoFocus, onKey, plain }: { value: string; onChange: (v: string) => void; label: string; autoFocus?: boolean; onKey: (e: React.KeyboardEvent) => void; plain?: boolean }) {
  const r = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = r.current; if (!t) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }, [value]);
  useEffect(() => { if (autoFocus && r.current) { r.current.focus(); const n = r.current.value.length; r.current.setSelectionRange(n, n); } }, [autoFocus]);
  return <textarea ref={r} rows={1} {...stylex.props(s.box, plain && s.boxPlain)} value={value} placeholder={label} aria-label={label} onChange={e => onChange(e.target.value)} onKeyDown={onKey} />;
}

// phone numbers become call links, the same pattern the current app uses
// and web links open in a new tab, shown without https:// and www
const RX = /((?:\+?61\s?|0)(?:4\d{2}|[2378])[\s.]?\d{3,4}[\s.]?\d{3,4})\b|\b(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]|www\.[^\s<]+[^\s<.,;:!?)\]'"])/g;
export function withPhones(t: string): ReactNode[] {
  const out: ReactNode[] = []; let last = 0;
  for (const m of t.matchAll(RX)) { out.push(t.slice(last, m.index)); const k = m.index;
    if (m[1]) out.push(<a key={k} {...stylex.props(s.tel)} href={`tel:${m[1].replace(/[^\d+]/g, '')}`}>{m[1]}</a>);
    else { const u = m[2], href = /^www\./.test(u) ? 'https://' + u : u; out.push(<a key={k} {...stylex.props(s.link)} href={href} target="_blank" rel="noopener noreferrer">{u.replace(/^https?:\/\/(www\.)?/, '').replace(/^www\./, '').slice(0, 60)}</a>); }
    last = (m.index || 0) + m[0].length; }
  out.push(t.slice(last)); return out;
}

export function Files({ files, urls, onRemove }: { files: NoteFile[]; urls: Record<string, string>; onRemove: (f: NoteFile) => void }) {
  return <div {...stylex.props(s.thumbs)}>{files.map(f => { const url = f.url || urls[f.path], up = f.going != null, k = same.get(f.path) || f.path, bar = (up || same.has(f.path)) && <i aria-hidden="true" {...stylex.props(s.line, !up && s.lineOff)} style={{ transform: `scaleX(${up ? Math.max(.04, f.going!) : 1})` }} />, x = !up && <button {...stylex.props(s.x)} aria-label={`Remove ${f.name}`} data-tip="Remove" onClick={e => { e.preventDefault(); onRemove(f); }}><Icon name="x" px={14} /></button>;
    return /^image\//.test(f.type)
      ? <a key={k} {...(url ? stylex.props(s.thumb) : sweep(stylex.props(s.thumb)))} href={up ? undefined : url || undefined} target="_blank" rel="noopener noreferrer" aria-label={up ? `${f.name}, adding` : f.name} data-going={up ? '' : undefined}>{url && <img {...stylex.props(s.img, s.lift, up && s.going)} src={url} alt={f.name} loading={up || same.has(f.path) ? undefined : 'lazy'} />}{bar}{x}</a>
      : <a key={k} {...stylex.props(s.chip)} href={up ? undefined : url || undefined} target="_blank" rel="noopener noreferrer" data-going={up ? '' : undefined}><Icon name="clip" px={14} /><span {...stylex.props(s.chipName, s.lift, up && s.going)}>{f.name}</span>{bar}{x}</a>; })}</div>;
}
export function pick(go: (fs: FileList) => void) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,application/pdf'; i.multiple = true; i.onchange = () => i.files && go(i.files); i.click(); }

// extra: other things that happened (calls, office notes) slotted in by date; top: the note box first (the person page's History, 17 Dec)
export type Extra = { iso: string | null; key: string; node: ReactNode };
// k: whose notes these are, so words half typed for them are still there when you come back
export function NotesPanel({ k: whose, notes, urls = {}, onAdd, onEdit, onDelete, onFiles, onRemoveFile, extra, top }: { k: string; notes: Note[]; urls?: Record<string, string>; onAdd: (body: string) => Promise<boolean>; onEdit: (n: Note, body: string) => Promise<boolean>; onDelete: (n: Note) => void;
  onFiles: (files: FileList | File[], typed: string, note?: Note) => Promise<boolean>; onRemoveFile: (n: Note, f: NoteFile) => void; extra?: Extra[]; top?: boolean }) {
  const [over, setOver] = useState(false), narrow = useNarrow(), [menu, setMenu] = useState<{ at: HTMLElement; n: Note; k: string } | null>(null);
  async function files(fs: FileList | File[], n?: Note) { const typed = n ? '' : draft.trim(); if (!n) setDraft(''); const ok = await onFiles(fs, typed, n); if (!ok && !n) setDraft(typed); }
  const [draft, setDraft] = useDraft(whose), [edit, setEdit] = useState<{ key: string; body: string } | null>(null), [all, setAll] = useState(false), [busy, setBusy] = useState(false);
  // a note keeps its place on screen while its photos go up and when the server names it
  const key = (n: Note, i: number) => { const f = n.files?.[0]; return f && (f.going != null && n.id == null ? f.path : born.get(f.path)) || String(n.id ?? 'x' + i); };
  const t = (x: string | null | undefined) => x ? Date.parse(x) || 0 : 0;
  // a note with only a short date ("29 Nov", the demo) is put in this year, or last year if that's still to come
  const nt = (n: Note) => { if (n.iso) return t(n.iso); const y = new Date().getFullYear(), d = Date.parse(`${n.at} ${y}`); return isNaN(d) ? Date.now() : d > Date.now() + 864e5 ? Date.parse(`${n.at} ${y - 1}`) : d; };
  const merged: (Note | Extra)[] = extra ? [...notes, ...extra].sort((a, b) => ('node' in b ? t(b.iso) : nt(b)) - ('node' in a ? t(a.iso) : nt(a))) : notes;
  // undated office notes go last under No date, not 1970 (Hayden, 17 Dec)
  const yearOf = (x: Note | Extra) => 'node' in x ? (x.iso && t(x.iso) ? String(new Date(t(x.iso)).getFullYear()) : 'No date') : String(new Date(nt(x)).getFullYear());
  const lim = extra ? 8 : 3, shown = all ? merged : merged.slice(0, lim);
  async function add() { const b = draft.trim(); if (!b || busy) return; setBusy(true); setDraft(''); const ok = await onAdd(b); if (!ok) setDraft(b); setBusy(false); }
  async function save(n: Note) { if (!edit) return; const b = edit.body.trim(); if (b === (n.body || '').trim()) { setEdit(null); return; } setEdit(null); const ok = await onEdit(n, b); if (!ok) setEdit({ key: String(n.id), body: b }); }
  const saveKey = (go: () => void, stop?: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); go(); } if (e.key === 'Escape' && stop) { e.preventDefault(); stop(); } };
  const compose = <div {...stylex.props(s.compose, over && s.drop)} onDragOver={e => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); setOver(true); } }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }} onDrop={e => { setOver(false); if (e.dataTransfer.files.length) { e.preventDefault(); files(e.dataTransfer.files); } }}
      onPaste={e => { const fs = [...e.clipboardData.files]; if (fs.length) { e.preventDefault(); files(fs); } }}>
      {/* one box (Hayden, 13 Dec: it looked like two mismatched pieces): the words, the clip and, once there is text, a blue Save
          tile, all inside one filled block with the blue edge. Ctrl or Cmd Enter saves, Escape clears. */}
      <div {...stylex.props(s.composeRow)}><Grow value={draft} onChange={setDraft} label="Add a note" onKey={saveKey(add, () => setDraft(''))} plain />
        <button {...stylex.props(s.clip)} aria-label="Add a photo or file" data-tip="Photo or file" onClick={() => pick(fs => files(fs))}><Icon name="clip" px={16} /></button>
        {draft.trim() && <button {...stylex.props(s.send)} aria-label="Save note" data-tip="Save note" onClick={add}><Icon name="check" px={16} /></button>}</div>
    </div>;
  const renderNote = (n: Note, k: string, on: boolean) => <div key={k} {...stylex.props(s.item, !!extra && s.edge)}>
        <span {...stylex.props(s.meta)}>{extra ? <><b {...stylex.props(s.lab)}>Note</b><span {...stylex.props(s.when, s.whenH)}><span data-tip={onDay(n.iso) || undefined}>{n.at}</span></span></> : <><i {...stylex.props(s.dot)} /><span {...stylex.props(s.when)}><span data-tip={onDay(n.iso) || undefined}>{n.at}</span></span></>}
          {/* phones: one button, the three choices in a sheet; side by side they were too small for a thumb */}
          {n.id != null && !on && narrow && <button data-hit="" {...stylex.props(s.tool)} aria-label="Note options" onClick={e => setMenu({ at: e.currentTarget, n, k })}><Icon name="more" px={16} /></button>}
          {n.id != null && !on && !narrow && <><button {...stylex.props(s.tool)} aria-label="Add a photo or file to this note" data-tip="Add a photo or file" onClick={() => pick(fs => files(fs, n))}><Icon name="clip" px={14} /></button><button {...stylex.props(s.tool)} aria-label="Edit note" data-tip="Edit note" onClick={() => setEdit({ key: k, body: n.body })}><Icon name="pencil" px={14} /></button>
            <Bin small onClick={() => onDelete(n)} label="Delete note" px={14} /></>}</span>
        {on ? <><Grow value={edit!.body} onChange={v => setEdit({ key: k, body: v })} label="Edit note" autoFocus onKey={saveKey(() => save(n), () => setEdit(null))} />
          <div {...stylex.props(s.bar)}><button {...stylex.props(s.btn, s.grey)} onClick={() => setEdit(null)}>Cancel</button><button {...stylex.props(s.btn, s.blue)} onClick={() => save(n)}>Save</button></div></>
          : n.body.trim() && <span {...stylex.props(s.body)}>{withPhones(n.body)}</span>}
        {!!n.files?.length && <Files files={n.files} urls={urls} onRemove={f => onRemoveFile(n, f)} />}
      </div>;
  return <div ref={flow} {...stylex.props(s.list)}>
    {top && compose}
    {/* flatMap: one flat list, so taking a note out leaves the others as they are (nested lists were rebuilt each time) */}
    {shown.flatMap((x, i) => { const yr = extra ? yearOf(x) : 0, prev = i && extra ? shown[i - 1] : null, py = prev ? yearOf(prev) : String(new Date().getFullYear());
      // a year line where the year changes, so the calls around each sale read together (Hayden, 17 Dec)
      const line = extra && yr !== py && <div key={'y' + yr} {...stylex.props(s.year)}>{yr}</div>;
      if ('node' in x) return [line, <div key={'e' + x.key}>{x.node}</div>]; const n = x, k = key(n, i), on = edit?.key === k;
      return [line, renderNote(n, k, on)]; })}
    {!all && merged.length > lim && <button {...stylex.props(s.more)} onClick={() => setAll(true)}>Show {merged.length - lim} earlier{extra ? '' : ' note' + (merged.length - lim > 1 ? 's' : '')}</button>}
    {!top && compose}
    {menu && <Menu at={menu.at} onClose={() => setMenu(null)} items={[{ v: 'edit', label: 'Edit' }, { v: 'file', label: 'Add a photo or file' }, { v: 'del', label: 'Delete' }]}
      onPick={v => { const { n, k } = menu; setMenu(null); if (v === 'edit') setEdit({ key: k, body: n.body }); else if (v === 'file') pick(fs => files(fs, n)); else onDelete(n); }} />}
  </div>;
}
