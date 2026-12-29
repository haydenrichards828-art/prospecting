// Report a problem, as messages (29 Dec, Hayden: "it should be more like a messaging system", after research).
// A new one is one big box in the middle of the page: what it is, where you were (filled in for you), a picture, Send.
// Sent, it is a conversation: yours on the right in blue, Hayden's on the left, and it goes back and forth.
// How urgent came out: developers asked in the study ranked it last of everything in a report, and people find it hard
// to say. What they pressed just before came first, and people leave it out, so Prospect asks for that one thing after.
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon, Bin, Menu } from '../ui/parts';
import { PhonePage } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import { Avatar } from '../tasks/ui';
import { toast, type Raw } from '../live';
import { sup, isNew, markSeen } from './send';

const KINDS: [string, string, string][] = [['problem', 'Problem', 'What went wrong?'], ['idea', 'Idea', "What's your idea?"], ['question', 'Question', 'What do you want to know?']];
const WHERE = ['Calls', 'Pipeline', 'Leads', 'Appraisals', 'Listings', 'Stock', 'Card drops', 'Tasks', 'Stats', 'Settings', 'Something else'];
const PIC: Record<string, string> = { Calls: 'calls', Pipeline: 'pipeline', Leads: 'leads', Appraisals: 'appraisals', Listings: 'listings', Stock: 'stock', 'Card drops': 'drops', Tasks: 'tasks', Stats: 'stats', Settings: 'settings' };   // tools/where_pics.js
const SAY: Record<string, string> = { new: 'Opened again', seen: 'Being looked at', fixed: 'Fixed', closed: 'Closed' };
const TZ = 'Australia/Sydney', day = (t: string) => new Date(t).toLocaleDateString('en-AU', { timeZone: TZ });
const clock = (t: string) => new Date(t).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', timeZone: TZ });
const dayName = (t: string) => day(t) === day(new Date().toISOString()) ? 'Today' : day(t) === day(new Date(Date.now() - 864e5).toISOString()) ? 'Yesterday' : new Date(t).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ });
const brief = (t: string) => day(t) === day(new Date().toISOString()) ? clock(t) : day(t) === day(new Date(Date.now() - 864e5).toISOString()) ? 'Yesterday' : new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', timeZone: TZ });
const first = (t: string) => { const all = String(t || '').split('\n')[0].trim(), w = all.split(/\s+/), o: string[] = []; for (const x of w) { if ([...o, x].join(' ').length > 36) break; o.push(x); }   // whole words that fit, never "..." and never stopping on "my" or "the"
  if (o.length < w.length) while (o.length > 2 && /^(a|an|the|my|our|your|their|to|on|in|of|at|for|with|and|or|but|is|it|its|when|that|have|has|by|from|as|if|i)$/i.test(o[o.length - 1])) o.pop(); return o.join(' ') || w[0].slice(0, 30); };
const msgsOf = (r: Raw): Raw[] => [{ id: 0, at: r.at, who: 'me', body: r.what, has_shot: r.has_shot }, ...(r.msgs || [])];
const newest = (r: Raw) => { const m = msgsOf(r); return m[m.length - 1].at; };
function line(r: Raw) { const last = [...msgsOf(r)].reverse().find(m => m.who !== 'app')!; return last.who === 'status' ? SAY[last.body] : last.who === 'team' ? 'Hayden replied' : 'Sent'; }

const pics = new Map<string, string>();   // pictures already loaded, and the ones just sent
type Draft = { text: string; shot: string | null }; const drafts = new Map<number, Draft>(), none: Draft = { text: '', shot: null };
const keep: { id: number | null; kind: string; screen: string } = { id: null, kind: 'problem', screen: '' };   // null: nothing picked yet, 0: a new one

function Shot({ r, m, onLoad }: { r: Raw; m: Raw; onLoad: () => void }) { const k = `${r.id}:${m.id}`, [src, setSrc] = useState(pics.get(k) || ''), [big, setBig] = useState(false);
  useEffect(() => { if (src) return; let live = true; sup('shot', m.id ? { msg: m.id } : { id: r.id }).then(x => { if (x.shot) { pics.set(k, x.shot); if (live) setSrc(x.shot); } }).catch(() => { /* the words are still there */ }); return () => { live = false; }; }, [k]);   // eslint-disable-line react-hooks/exhaustive-deps
  return src ? <button className="nk-s" data-big={big ? '' : undefined} aria-label={big ? 'Make the screenshot smaller' : 'Make the screenshot bigger'} onClick={() => setBig(!big)}><img src={src} alt="Screenshot" onLoad={onLoad} /></button> : <span className="nk-s nk-w" aria-label="Loading the screenshot" />; }

function Talk({ r, end }: { r: Raw; end: () => void }) { const ms = msgsOf(r), mine = ms.map(m => m.who).lastIndexOf('me'), answered = ms.slice(mine + 1).some(m => m.who === 'team' || m.who === 'status');
  return <div className="nk-t" role="log" aria-label="Messages">{ms.map((m, i) => { const p = ms[i - 1], n = ms[i + 1], fresh = !p || day(p.at) !== day(m.at), me = m.who === 'me';
    return <Fragment key={m.id + ':' + i}>{fresh && <time className="nk-d">{dayName(m.at)}</time>}
      {m.who === 'status' ? <p className="nk-e" data-s={m.body}>{m.body === 'fixed' && <Icon name="check" px={14} />}{SAY[m.body] || m.body}</p>
      : <div className="nk-m" data-me={me ? '' : undefined} data-more={!fresh && p?.who === m.who ? '' : undefined}>
          {!me && <span className="nk-a">{(fresh || p?.who !== m.who) && (m.who === 'team' ? <Avatar name="Hayden" px={28} /> : <i aria-hidden="true"><Icon name="house" px={16} solid /></i>)}</span>}
          <div>{!me && (fresh || p?.who !== m.who) && <b className="nk-n">{m.who === 'team' ? 'Hayden' : 'Prospect'}</b>}
            {m.has_shot && <Shot r={r} m={m} onLoad={end} />}{m.body && <p className="nk-b">{m.body}</p>}
            {(!n || n.who !== m.who || day(n.at) !== day(m.at)) && <small>{m.wait ? 'Sending' : clock(m.at)}{!m.wait && me && i === mine && !answered && r.status === 'new' && ', not seen yet'}</small>}</div></div>}</Fragment>; })}</div>; }

function Box({ d, setD, take, send, busy, big, children, label }: { d: Draft; setD: (d: Draft) => void; take: (f?: File) => void; send: () => void; busy: boolean; big?: boolean; children?: ReactNode; label: string }) { const narrow = useNarrow(), file = useRef<HTMLInputElement>(null), can = d.text.trim() || d.shot;
  return <div className="nk-x" data-big={big ? '' : undefined}>
    {d.shot && <div className="nk-p"><img src={d.shot} alt="Your screenshot" /><Bin onClick={() => setD({ ...d, shot: null })} label="Remove the screenshot" /></div>}
    <textarea aria-label="Message" placeholder={label} rows={1} autoFocus={!narrow} value={d.text} onChange={e => setD({ ...d, text: e.target.value })}
      onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && !e.shiftKey && (!narrow || e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } }} />
    <div className="nk-g"><button className="nk-i" aria-label="Add a screenshot" data-tip="Add a screenshot, or paste one" onClick={() => file.current?.click()}><Icon name="image" px={20} /></button>{children}<i /><button className="ns-send" disabled={busy || !can} onClick={send}>Send</button></div>
    <input ref={file} type="file" accept="image/*" hidden onChange={e => { take(e.target.files?.[0]); e.target.value = ''; }} /></div>; }

export function Messages({ from, device, version }: { from: string; device: string; version: string }) {
  const narrow = useNarrow(), [rows, setRows] = useState<Raw[] | null>(null), [id, setId0] = useState<number | null>(narrow ? null : keep.id ?? 0), [, tick] = useState(0), [kind, setKind0] = useState(keep.kind), [screen, setScreen0] = useState(keep.screen);
  const [busy, setBusy] = useState(false), [wait, setWait] = useState<{ id: number; m: Raw } | null>(null), [over, setOver] = useState(false), [at, setAt] = useState<HTMLElement | null>(null), pane = useRef<HTMLDivElement>(null), asked = useRef(false);
  const setId = (v: number | null) => { keep.id = v; setId0(v); }, setKind = (v: string) => { keep.kind = v; setKind0(v); }, setScreen = (v: string) => { keep.screen = v; setScreen0(v); };
  const load = () => sup('list').then(r => { const l: Raw[] = (r.rows || []).sort((a: Raw, b: Raw) => +new Date(newest(b)) - +new Date(newest(a))); setRows(l); return l; }).catch(() => { setRows(x => x || []); return null; });
  useEffect(() => { load().then(l => { if (l && !l.length && narrow && !asked.current) { asked.current = true; setId(0); } });
    const i = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 20000); return () => clearInterval(i); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const cur = id ? rows?.find(r => r.id === id) : undefined, shown = cur && wait?.id === cur.id ? { ...cur, msgs: [...(cur.msgs || []), wait!.m] } : cur, count = shown?.msgs?.length;
  const d = drafts.get(id || 0) || none, setD = (v: Draft, k = id || 0) => { drafts.set(k, v); tick(n => n + 1); }, now = useRef({ id, setD }); now.current = { id, setD };
  const end = () => { const e = narrow ? pane.current?.closest('[data-page-body]') : pane.current; if (e) e.scrollTop = e.scrollHeight; };
  useLayoutEffect(end, [id, count, cur?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (cur && isNew(cur)) { markSeen(cur); tick(n => n + 1); } }, [cur]);
  const take = (f?: File) => { if (!f || !/^image\//.test(f.type)) return toast('That is not a picture'); const u = URL.createObjectURL(f), img = new Image(), k = now.current.id || 0;
    img.onerror = () => { URL.revokeObjectURL(u); toast("That picture wouldn't open"); };
    img.onload = () => { const z = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * z); c.height = Math.round(img.height * z);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); now.current.setD({ ...(drafts.get(k) || none), shot: c.toDataURL('image/jpeg', 0.8) }, k); }; img.src = u; };
  useEffect(() => { const p = (e: ClipboardEvent) => { if (now.current.id == null) return; const f = [...(e.clipboardData?.files || [])].find(x => /^image\//.test(x.type)); if (f) { e.preventDefault(); take(f); } }; addEventListener('paste', p); return () => removeEventListener('paste', p); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const send = async () => { const was = d, text = d.text.trim(), k = id || 0; if (busy || (!text && !d.shot)) return;
    if (!k && text.length < 3) return toast('Write a few words with it');
    setBusy(true); if (k) { setWait({ id: k, m: { id: 'w', at: new Date().toISOString(), who: 'me', body: text, wait: true } }); setD(none); }
    try { const r = k ? await sup('say', { id: k, what: text, shot: was.shot || undefined })
        : await sup('report', { kind, how_bad: 'normal', screen: screen || from, what: text, shot: was.shot || undefined, device, app_version: version, chat: true });
      if (was.shot) pics.set(k ? `${k}:${r.id}` : `${r.id}:0`, was.shot);
      if (!k) { drafts.delete(0); setKind('problem'); setScreen(''); } await load(); setWait(null); if (!k) setId(r.id); }
    catch (e) { setWait(null); if (!drafts.get(k)?.text) setD(was, k); toast((e as Error).message + '. Your words are kept, try again.'); }
    setBusy(false); };

  const where = screen || from, kinds = <div className="nk-o" role="radiogroup" aria-label="What is it">{KINDS.map(([v, l]) => <button key={v} role="radio" aria-checked={kind === v} onClick={() => setKind(v)}><i>{[false, true].map(on => <Icon key={String(on)} name={v === 'problem' ? 'warn' : v === 'idea' ? 'star' : 'help'} px={18} solid={on} />)}</i>{l}</button>)}</div>;
  // a phone picks the screen from a menu; a computer has room to show them, so it's a picture you press (29 Dec)
  const fresh = <>{kinds}<button className="nk-q" aria-haspopup="menu" aria-label={`Where: ${where}`} onClick={e => setAt(e.currentTarget)}>{where}<Icon name="down" px={16} /></button>
    {at && <Menu at={at} items={WHERE.map(w => ({ v: w, label: w, on: where === w }))} onPick={v => { setScreen(v); setAt(null); }} onClose={() => setAt(null)} />}</>;
  // every heading is there already, one on top of the other, so changing what it is fades from one to the next
  const head = <h2 className="nk-hd">{KINDS.map(x => <span key={x[0]} data-on={x[0] === kind ? '' : undefined} aria-hidden={x[0] !== kind}>{x[2]}</span>)}</h2>;
  const pics10 = <div className="nk-h" role="radiogroup" aria-label="Which screen">{Object.entries(PIC).map(([w, f]) => <button key={w} role="radio" aria-checked={where === w} onClick={() => setScreen(where === w ? 'Something else' : w)}><img src={`../media/where/${f}.webp?v=1`} alt="" decoding="async" /><span>{w}</span></button>)}</div>;
  const list = <><button className="nk-new" aria-current={id === 0 ? 'true' : undefined} onClick={() => setId(0)}><Icon name="plus" px={18} />New message</button>
    <div className="nk-r">{rows?.map(r => <button key={r.id} aria-current={id === r.id ? 'true' : undefined} data-new={isNew(r) ? '' : undefined} onClick={() => setId(r.id)}><b>{first(r.what)}</b><span>{line(r)}<time>{brief(newest(r))}</time></span></button>)}</div></>;
  const box = <Box key={id || 0} {...{ d, setD, take, send, busy }} label={id ? 'Write a message' : 'Write it like a text'} big={!id}>{!id && !narrow && kinds}</Box>;
  if (narrow) return <div className="nk nk-ph">{list}
    {id != null && <PhonePage label={id ? 'Conversation' : 'New message'} title={cur ? `${(KINDS.find(x => x[0] === cur.kind) || KINDS[0])[1]}, ${cur.screen || 'Prospect'}` : 'New message'} onBack={() => setId(null)} foot={<div className="n nk-f" data-new={id ? undefined : ''}>{!id && <div className="nk-g">{fresh}</div>}{box}</div>}>
      <div className="n nk-pg" ref={pane}>{shown ? <Talk r={shown} end={end} /> : !id && head}</div></PhonePage>}</div>;
  return <div className="nk">{!!rows?.length && <aside>{list}</aside>}
    <section data-over={over ? '' : undefined} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }} onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
      {shown ? <><header><b>{(KINDS.find(x => x[0] === shown.kind) || KINDS[0])[1]}</b><span>{shown.screen}</span></header><div className="nk-v" ref={pane}><Talk r={shown} end={end} /></div>{box}</>
        : id ? null : <div className="nk-c">{head}{box}<h3>Which screen?</h3>{pics10}</div>}</section></div>;
}
