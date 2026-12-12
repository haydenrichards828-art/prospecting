// Notes on a lead, as the current app has them (js/46, 67, 85): newest first, the latest three showing and the rest behind
// "Show N earlier notes"; a pencil and a bin on each note; Delete has no question, Undo on the message brings it back;
// an edited note takes today's date and moves to the top; phone numbers in a note can be tapped to call.
// One box at the bottom to add a note: it grows as you type, Save appears once there are words, Ctrl or Cmd and Enter saves.
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon } from './parts';
import type { Note } from '../data';

const s = stylex.create({
  list: { display: 'flex', flexDirection: 'column', gap: space.s1 },
  item: { display: 'flex', flexDirection: 'column', gap: space.s2, paddingBlock: space.s3, paddingInline: space.s4, backgroundColor: color.surface },
  meta: { display: 'flex', alignItems: 'center', gap: space.s3, height: '24px' },
  dot: { width: '6px', height: '6px', borderRadius: '3px', backgroundColor: color.accentText, flexShrink: 0 },
  when: { fontSize: size.xs, fontWeight: 600, color: color.text3, flexGrow: 1 },
  files: { fontSize: size.xs, color: color.text3 },
  tool: { width: '28px', height: '24px', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: { default: color.text3, ':hover': color.text1 }, cursor: 'pointer' },
  body: { fontSize: size.md, color: color.text1, lineHeight: 1.45, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
  tel: { color: color.accentText, textDecoration: 'none', fontWeight: 600 },
  more: { height: '32px', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  box: { width: '100%', boxSizing: 'border-box', minHeight: '40px', resize: 'none', overflow: 'hidden', paddingBlock: '10px', paddingInline: space.s3, borderWidth: 0, borderLeftWidth: '3px', borderLeftStyle: 'solid',
    borderLeftColor: { default: color.lineStrong, ':hover': color.text3, ':focus': color.accent }, outline: 'none', backgroundColor: { default: color.bg, ':focus': color.side },
    color: color.text1, fontSize: size.md, fontFamily: 'inherit', lineHeight: 1.45 },
  compose: { display: 'flex', flexDirection: 'column', gap: space.s1, padding: space.s3, backgroundColor: color.surface, marginTop: space.s1 },
  bar: { display: 'flex', gap: space.s1, justifyContent: 'flex-end' },
  btn: { height: '32px', paddingInline: space.s4, borderWidth: 0, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer' },
  grey: { backgroundColor: { default: color.raised, ':hover': color.raised2 }, color: color.text1 },
  blue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
});

// a box that grows with its words
function Grow({ value, onChange, label, autoFocus, onKey }: { value: string; onChange: (v: string) => void; label: string; autoFocus?: boolean; onKey: (e: React.KeyboardEvent) => void }) {
  const r = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const t = r.current; if (!t) return; t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }, [value]);
  useEffect(() => { if (autoFocus && r.current) { r.current.focus(); const n = r.current.value.length; r.current.setSelectionRange(n, n); } }, [autoFocus]);
  return <textarea ref={r} rows={1} {...stylex.props(s.box)} value={value} placeholder={label} aria-label={label} onChange={e => onChange(e.target.value)} onKeyDown={onKey} />;
}

// phone numbers become call links, the same pattern the current app uses
const PH = /((?:\+?61\s?|0)(?:4\d{2}|[2378])[\s.]?\d{3,4}[\s.]?\d{3,4})\b/g;
function withPhones(t: string): ReactNode[] {
  const out: ReactNode[] = []; let last = 0;
  for (const m of t.matchAll(PH)) { out.push(t.slice(last, m.index)); out.push(<a key={m.index} {...stylex.props(s.tel)} href={`tel:${m[1].replace(/[^\d+]/g, '')}`}>{m[1]}</a>); last = (m.index || 0) + m[1].length; }
  out.push(t.slice(last)); return out;
}

export function NotesPanel({ notes, onAdd, onEdit, onDelete }: { notes: Note[]; onAdd: (body: string) => Promise<boolean>; onEdit: (n: Note, body: string) => Promise<boolean>; onDelete: (n: Note) => void }) {
  const [draft, setDraft] = useState(''), [edit, setEdit] = useState<{ key: string; body: string } | null>(null), [all, setAll] = useState(false), [busy, setBusy] = useState(false);
  const key = (n: Note, i: number) => String(n.id ?? 'x' + i);
  const shown = all ? notes : notes.slice(0, 3);
  async function add() { const b = draft.trim(); if (!b || busy) return; setBusy(true); setDraft(''); const ok = await onAdd(b); if (!ok) setDraft(b); setBusy(false); }
  async function save(n: Note) { if (!edit) return; const b = edit.body.trim(); if (b === (n.body || '').trim()) { setEdit(null); return; } setEdit(null); const ok = await onEdit(n, b); if (!ok) setEdit({ key: String(n.id), body: b }); }
  const saveKey = (go: () => void, stop?: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); go(); } if (e.key === 'Escape' && stop) { e.preventDefault(); stop(); } };
  return <div {...stylex.props(s.list)}>
    {shown.map((n, i) => { const k = key(n, i), on = edit?.key === k;
      return <div key={k} {...stylex.props(s.item)}>
        <span {...stylex.props(s.meta)}><i {...stylex.props(s.dot)} /><span {...stylex.props(s.when)}>{n.at}</span>
          {n.files ? <span {...stylex.props(s.files)}>{n.files} file{n.files > 1 ? 's' : ''}</span> : null}
          {n.id != null && !on && <><button {...stylex.props(s.tool)} aria-label="Edit note" title="Edit note" onClick={() => setEdit({ key: k, body: n.body })}><Icon name="pencil" px={14} /></button>
            <button {...stylex.props(s.tool)} aria-label="Delete note" title="Delete note" onClick={() => onDelete(n)}><Icon name="bin" px={14} /></button></>}</span>
        {on ? <><Grow value={edit!.body} onChange={v => setEdit({ key: k, body: v })} label="Edit note" autoFocus onKey={saveKey(() => save(n), () => setEdit(null))} />
          <div {...stylex.props(s.bar)}><button {...stylex.props(s.btn, s.grey)} onClick={() => setEdit(null)}>Cancel</button><button {...stylex.props(s.btn, s.blue)} onClick={() => save(n)}>Save</button></div></>
          : <span {...stylex.props(s.body)}>{withPhones(n.body)}</span>}
      </div>; })}
    {!all && notes.length > 3 && <button {...stylex.props(s.more)} onClick={() => setAll(true)}>Show {notes.length - 3} earlier note{notes.length - 3 > 1 ? 's' : ''}</button>}
    <div {...stylex.props(s.compose)}>
      <Grow value={draft} onChange={setDraft} label={notes.length ? 'Add a note' : 'What did they say?'} onKey={saveKey(add)} />
      {draft.trim() && <div {...stylex.props(s.bar)}><button {...stylex.props(s.btn, s.grey)} onClick={() => setDraft('')}>Clear</button><button {...stylex.props(s.btn, s.blue)} onClick={add}>Save note</button></div>}
    </div>
  </div>;
}
