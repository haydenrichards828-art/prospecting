// Support (js/51-support.js, js/81-reference.js): How to guides with a short video each, Report a problem straight to
// Hayden (the support function, which files it in Linear), Quick fixes and call screen keys, Reference (a real screen
// with numbered boxes and what each colour and word means), and What's new. Content is the current app's, as data.
import { flow } from '../ui/motion';
import { PhonePage, PRow, Tabs } from '../ui/phone';
import { useNarrow } from '../ui/stack';
import * as stylex from '@stylexjs/stylex';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Back, Bin, Menu } from '../ui/parts';
import { isDemo, toast, API, type Raw } from '../live';
import { OUT } from '../calls/logic';
import D from '../support/data.json';
import G from '../support/guides.json';
import { isNext } from '../next/look';

type Tone = 'accent' | 'later' | 'lead' | 'win' | 'done' | 'bad' | 'nothing' | 'warn' | 'none';
const GT: Tone[] = ['accent', 'later', 'lead', 'win', 'done', 'done', 'bad', 'bad', 'accent', 'win', 'nothing', 'warn', 'bad', 'done', 'lead', 'none', 'bad'];
const FT: Tone[] = ['accent', 'bad', 'done', 'later', 'none'];
const AREA: Record<string, Tone> = { Calls: 'accent', 'Card drops': 'later', Leads: 'win', Pipeline: 'win', Messages: 'nothing', Search: 'done', Support: 'done', Data: 'none', Everywhere: 'none' };
const Tile = ({ icon, tone, big }: { icon: string; tone: Tone; big?: boolean }) => <span {...stylex.props(s.tile, big && s.tileBig, s[(tone + 'T') as 'accentT'])} aria-hidden="true"><Icon name={icon} px={big ? 22 : 16} /></span>;
// the build: the new version's files are named by their contents, so the main file's name says which build this is
const build = (t: string) => (t.match(/index-([\w-]+)\.js/) || [])[1] || '';
const ver = () => build([...document.querySelectorAll('script[src]')].map(e => e.getAttribute('src')).join(' '));

let demoRows: Raw[] | null = null;
async function sup(action: string, body: Raw = {}) {
  if (isDemo()) { await new Promise(r => setTimeout(r, 120)); const rows = demoRows || (demoRows = [
      { id: 4, at: new Date(Date.now() - 20 * 6e4).toISOString(), kind: 'question', how_bad: 'low', screen: 'Messages', what: 'Can texts go out on weekends?', status: 'new' },
      { id: 3, at: new Date(Date.now() - 2 * 36e5).toISOString(), kind: 'problem', how_bad: 'normal', screen: 'Card drops', what: 'Map is slow to load on my phone', status: 'seen' },
      { id: 2, at: new Date(Date.now() - 864e5).toISOString(), kind: 'problem', how_bad: 'annoying', screen: 'Calls', what: 'iD4me opened a holding page', status: 'fixed', reply: 'Fixed, it opens id4me.me now. Thanks!', replied_at: new Date(Date.now() - 80e6).toISOString() },
      { id: 1, at: new Date(Date.now() - 3 * 864e5).toISOString(), kind: 'idea', screen: 'Leads', what: 'Could overdue leads be a red dot?', status: 'fixed', reply: 'Done.' }]);
    if (action === 'list') return { rows }; const row = { id: rows.length + 1, at: new Date().toISOString(), status: 'new', ...body, shot: undefined }; rows.unshift(row); return { ok: true, id: row.id, at: row.at }; }
  let r: Response; try { r = await fetch(API.replace(/\/api$/, '/support'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': localStorage.getItem('dp_token') || '' }, body: JSON.stringify({ action, ...body }) }); }
  catch { throw new Error("Can't reach the server. Check your signal."); }
  const j = await r.json().catch(() => ({ error: 'Server error' })); if (!r.ok) throw new Error(j.error || 'Something went wrong'); return j; }

const TABS: [string, string, string][] = [['how', 'help', 'How to'], ['report', 'send', 'Report a problem'], ['fix', 'warn', 'Quick fixes'], ['ref', 'tag', 'Reference'], ['news', 'star', "What's new"]];
let keep: Raw = { tab: 'how' };   // where she was, kept while the app is open
export function SupportScreen({ from, onGo }: { from: string; onGo: (tab: string) => void }) {
  const [tab, setTab0] = useState<string>(keep.tab), setTab = (t: string) => { keep.tab = t; setTab0(t); };
  useEffect(() => { try { localStorage.setItem('dp_news43', D.news[0].date); } catch { /* private */ } }, []);
  // the guide list can be put away so the video has the whole width (HAY-143, Hayden: "like the list of leads"): the same
  // panel button in the same spot, open or not, and L; it stays how you left it on this device
  const [list, setList0] = useState(() => { try { return localStorage.getItem('dp_guides') !== '0'; } catch { return true; } }), hasList = tab === 'how' || tab === 'ref';
  const setList = (v: boolean) => { setList0(v); try { localStorage.setItem('dp_guides', v ? '1' : '0'); } catch { /* private */ } };
  useEffect(() => { if (!hasList) return; const k = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (e.key !== 'l' || e.metaKey || e.ctrlKey || e.altKey || t.closest?.('input,textarea,select,[contenteditable=true],[role=dialog]')) return; e.preventDefault(); setList(!list); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [hasList, list]);   // eslint-disable-line react-hooks/exhaustive-deps
  const narrow = useNarrow(), view = tab === 'how' ? <How list={list || narrow} onAsk={() => setTab('report')} /> : tab === 'report' ? <Report from={from} /> : tab === 'fix' ? <Fixes onGo={onGo} /> : tab === 'ref' ? <Reference list={list || narrow} /> : <News onGo={onGo} />;
  if (isNext()) return <NextSupport from={from} onGo={onGo} />;
  // phones: the tabs stay, everything under them is one scroll, and a guide or a topic opens as its own page
  if (narrow) return <div {...stylex.props(s.pageN)}><div {...stylex.props(s.tabsN)}><Tabs label="Support" at={tab} onPick={setTab} items={TABS.map(([v, , l]) => ({ v, label: ({ report: 'Report', fix: 'Fixes', news: 'New' } as Record<string, string>)[v] || l }))} /></div><div key={tab} {...stylex.props(s.bodyN)}>{view}</div></div>;
  return <div {...stylex.props(s.page)}>
    <div {...stylex.props(s.tabRow)}>{hasList && <button {...stylex.props(s.listBtn, list && s.listOn)} aria-pressed={list} aria-label={list ? 'Hide the list' : 'Show the list'} data-tip={list ? 'Hide the list (L)' : 'Show the list (L)'} onClick={() => setList(!list)}><Icon name="panel" px={18} /></button>}
    <div role="tablist" aria-label="Support" {...stylex.props(s.tabs)}>{TABS.map(([v, ic, l]) => <button key={v} role="tab" aria-selected={tab === v} {...stylex.props(s.tab, tab === v && s.tabOn)} onClick={() => setTab(v)}><Icon name={ic} />{l}</button>)}</div></div>
    <div {...stylex.props(s.body)}>{view}</div>
  </div>;
}

// ---- The new look (29 Dec, Hayden: "make this more usable, do the whole tab") ----
// Guides, What's new and one blue button for a problem, nothing else (Hayden, 29 Dec: quick fixes and shortcuts came out). Guides are pictures of the app as it is now with the button ringed
// (tools/guides.js takes them by doing the job), in place of videos of the old one.
type Step = [string, number?, number?, number?, number?]; type Gd = { id: string; t: string; s: Step[] };
const GS = G as unknown as [string, Gd[]][], PW = 1300, PH = 731;
const NT: [string, string][] = [['how', 'Guides'], ['news', "What's new"]];
function NextSupport({ from, onGo }: { from: string; onGo: (tab: string) => void }) { const narrow = useNarrow(), [tab, setTab0] = useState<string>(keep.tab === 'report' || NT.some(x => x[0] === keep.tab) ? keep.tab : 'how'), setTab = (t: string) => { keep.tab = t; setTab0(t); };
  return <div className="n ns"><div className="n-dh ns-h"><div role="tablist" aria-label="Support">{NT.map(([v, l]) => <button key={v} role="tab" aria-selected={tab === v} onClick={() => setTab(v)}>{l}</button>)}</div><button className="ns-r" aria-pressed={tab === 'report'} onClick={() => setTab('report')}>{narrow ? 'Report' : 'Report a problem'}</button></div>
    {tab === 'how' ? <NextGuides /> : tab === 'report' ? <div className="ns-b"><Report from={from} /></div> : <NextNews onGo={onGo} />}</div>; }

function NextGuides() { const narrow = useNarrow(), [q, setQ] = useState(''), [id, setId] = useState<string>(keep.gid || (narrow ? '' : GS[0][1][0].id)); useEffect(() => { keep.gid = id; });
  const w = q.toLowerCase().trim(), list = GS.map(([a, gs]) => [a, gs.filter(g => !w || (g.t + ' ' + g.s.map(x => x[0]).join(' ')).toLowerCase().includes(w))] as [string, Gd[]]).filter(x => x[1].length), all = list.flatMap(x => x[1]);
  const cur = GS.flatMap(x => x[1]).find(g => g.id === id), show = cur && (!w || all.includes(cur)) ? cur : narrow ? undefined : all[0];
  const menu = <div className="ns-m"><label className="n-dq"><Icon name="search" px={16} /><input type="search" placeholder="Search guides" aria-label="Search the guides" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setQ(''); }} {...stylex.props(s.sin)} /></label>
    <div className="ns-l">{list.map(([a, gs]) => <section key={a}><h3>{a}</h3>{gs.map(g => <button key={g.id} aria-current={!narrow && g === show || undefined} onClick={() => setId(g.id)}>{g.t}{narrow && <Icon name="chev" px={16} />}</button>)}</section>)}{!list.length && <p className="n-none">No guide for that</p>}</div></div>;
  if (narrow) return <>{menu}{show && <PhonePage label={show.t} title={show.t} onBack={() => setId('')}><div className="n ns-p"><Walk key={show.id} g={show} /></div></PhonePage>}</>;
  return <div className="ns-g">{menu}{show && <div className="ns-d"><h2>{show.t}</h2><Walk key={show.id} g={show} /></div>}</div>; }

// one guide: the picture moves to the press for the step you are on. It goes on by itself until you pick a step
function Walk({ g }: { g: Gd }) { const [at, setAt] = useState(0), [auto, setAuto] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches), box = useRef<HTMLDivElement>(null), [W, setW] = useState(0), [H, setH] = useState(0);
  useEffect(() => { const e = box.current!; const f = () => { setW(e.clientWidth); setH(e.clientHeight); }; f(); const ro = new ResizeObserver(f); ro.observe(e); return () => ro.disconnect(); }, []);
  useEffect(() => { if (!auto || g.s.length < 2) return; const t = setTimeout(() => setAt(a => (a + 1) % g.s.length), 3600); return () => clearTimeout(t); }, [auto, at, g]);
  const z = Math.max(W / PW, H / PH, .8), lim = (v: number, lo: number) => Math.min(0, Math.max(lo, v));
  return <><div ref={box} className="ns-v">{W > 0 && g.s.map(([, x, y, w, h], i) => { const has = x != null, cx = has ? x! + w! / 2 : PW / 2, cy = has ? y! + h! / 2 : PH / 2, tx = lim(W / 2 - cx * z, W - PW * z), ty = lim(H / 2 - cy * z, H - PH * z);
      return <div key={i} data-on={i === at ? '' : undefined} aria-hidden="true" style={{ width: PW, height: PH, transform: `translate(${tx}px, ${ty}px) scale(${z})` }}><img src={`../media/guide/${g.id}-${i + 1}.webp?v=1`} alt="" decoding="async" />{has && <i style={{ left: x! - 6, top: y! - 6, width: w! + 12, height: h! + 12 }} />}</div>; })}</div>
    <ol className="ns-s" data-auto={auto && g.s.length > 1 ? '' : undefined}>{g.s.map((x, i) => <li key={i}><button aria-current={i === at ? 'step' : undefined} onClick={() => { setAuto(false); setAt(i); }}><b>{i + 1}</b><span>{x[0]}</span></button></li>)}</ol></>; }

// What's new: the weeks down the side like the guides, the picked one beside them, pictures first
function NextNews({ onGo }: { onGo: (tab: string) => void }) { const narrow = useNarrow(), N = D.news as Raw[], [at, setAt] = useState(narrow ? -1 : 0), pane = useRef<HTMLDivElement>(null), w = N[at];
  useEffect(() => { pane.current?.scrollTo(0, 0); }, [at]);
  const page = w && <>{(w.items as Raw[]).map((it, j) => <article key={j}>{it.img && <div className="ns-i" data-one={it.img.length === 1 ? '' : undefined}>{it.img.map((n: string) => <img key={n} src={`../media/news/${n}.webp`} alt="" loading="lazy" />)}</div>}<h4>{it.title}</h4><p>{it.text}</p>{it.go && <button className="ns-o" onClick={() => onGo(it.go === 'insights' ? 'stats' : it.go)}>Open it</button>}</article>)}
    {(w.small as string[][]).length > 0 && <ul>{(w.small as string[][]).map(([a, x], j) => <li key={j}><span>{a}</span>{x}</li>)}</ul>}</>;
  const menu = <div className="ns-m ns-w"><div className="ns-l">{N.map((x, i) => <button key={x.date} aria-current={!narrow && i === at || undefined} onClick={() => setAt(i)}><span><b>{x.title}</b><small>{x.date}</small></span>{narrow && <Icon name="chev" px={16} />}</button>)}</div></div>;
  if (narrow) return <>{menu}{w && <PhonePage label={w.title} title={w.title} onBack={() => setAt(-1)}><div className="n ns-p ns-n">{page}</div></PhonePage>}</>;
  return <div className="ns-g">{menu}<div ref={pane} className="ns-d ns-n"><h2>{w.title}</h2>{page}</div></div>; }

// ---- How to ----
type Guide = { t: string; steps: string[]; ic: string; tone: Tone; v?: string };
function hits(q: string): Guide[] { q = q.toLowerCase().trim();
  const g = (D.how as [string, string, string[]][]).map(([t, , steps], i) => ({ t, steps, ic: D.gi[i] || 'help', tone: GT[i] || 'accent', v: D.gv[i] })).filter(x => !q || (x.t + ' ' + x.steps.join(' ')).toLowerCase().includes(q));
  const f = q ? (D.fix as string[][]).map((x, i) => ({ x, i })).filter(({ x }) => (x[1] + ' ' + x[2]).toLowerCase().includes(q)).map(({ x, i }) => ({ t: x[1], steps: [x[2]], ic: x[3], tone: FT[i] })) : [];
  return [...g, ...f]; }
function How({ onAsk, list }: { onAsk: () => void; list: boolean }) {
  const narrow = useNarrow(), [q, setQ] = useState(keep.q || ''), [gt, setGt] = useState<string | null>(narrow ? null : keep.gt || null), l = hits(list ? q : ''), x = l.find(y => y.t === gt) || (narrow ? undefined : l[0]);
  useEffect(() => { keep.q = q; keep.gt = gt; });
  const stuck = <button {...stylex.props(s.row, s.stuck)} onClick={onAsk}><Tile icon="send" tone="bad" /><b>Still stuck? Report it</b></button>;
  if (narrow) return <>
    <label {...stylex.props(s.search, s.searchN)}><Icon name="search" px={16} /><input type="search" placeholder="Search guides" aria-label="Search the guides" value={q} onChange={e => setQ(e.target.value)} {...stylex.props(s.sin)} autoComplete="off" /></label>
    {l.map(y => <button key={y.t} {...stylex.props(s.rowN)} onClick={() => setGt(y.t)}><Tile icon={y.ic} tone={y.tone} /><span {...stylex.props(s.grow, s.min)}>{y.t}</span><Icon name="chev" px={16} /></button>)}
    {!l.length && <div {...stylex.props(s.col, s.padN)}><span {...stylex.props(s.note)}>No guide for that</span>{stuck}</div>}
    {x && <PhonePage label={x.t} title={x.t} onBack={() => setGt(null)}><div {...stylex.props(s.col, s.padN, s.guideN)}>
      {x.v && <video key={x.v} {...stylex.props(s.video)} src={`../media/howto/${x.v}.mp4`} controls controlsList="nodownload noplaybackrate noremoteplayback" disablePictureInPicture muted playsInline loop preload="metadata" aria-label={'Video: ' + x.t} />}
      <div {...stylex.props(s.steps)}>{x.steps.map((y, i) => <div key={i} {...stylex.props(s.step)}><span {...stylex.props(s.num, s[(x.tone + 'T') as 'accentT'])}>{i + 1}</span><span>{y}</span></div>)}</div>{stuck}</div></PhonePage>}
  </>;
  return <div ref={flow} {...stylex.props(s.two, s.howTwo, !list && s.one)}>
    {list && <div {...stylex.props(s.col, s.left)}><label {...stylex.props(s.search)}><Icon name="search" px={14} /><input type="search" placeholder="Search guides" aria-label="Search the guides" value={q} onChange={e => setQ(e.target.value)} {...stylex.props(s.sin)} autoComplete="off" /></label>
      <div {...stylex.props(s.list)}>{l.length ? l.map(y => <button key={y.t} {...stylex.props(s.row, y === x && s.rowOn)} onClick={() => setGt(y.t)} aria-current={y === x || undefined}><Tile icon={y.ic} tone={y.tone} /><span {...stylex.props(s.grow)}><b {...stylex.props(s.block)}>{y.t}</b></span></button>)
        : <><span {...stylex.props(s.note)}>No guide for that</span>{stuck}</>}</div></div>}
    {x && <div {...stylex.props(s.col, s.detail)}><div {...stylex.props(s.gh)}><Tile icon={x.ic} tone={x.tone} big /><h2 {...stylex.props(s.h2)}>{x.t}</h2></div>
      {x.v && <video key={x.v} {...stylex.props(s.video)} src={`../media/howto/${x.v}.mp4`} controls controlsList="nodownload noplaybackrate noremoteplayback" disablePictureInPicture muted playsInline loop preload="metadata" aria-label={'Video: ' + x.t} />}
      <div {...stylex.props(s.steps)}>{x.steps.map((y, i) => <div key={i} {...stylex.props(s.step)}><span {...stylex.props(s.num, s[(x.tone + 'T') as 'accentT'])}>{i + 1}</span><span>{y}</span></div>)}</div>{stuck}</div>}
  </div>;
}

// ---- Report a problem ----
const KIND: [string, string, string, Tone][] = [['problem', 'Problem', 'warn', 'bad'], ['idea', 'Idea', 'star', 'later'], ['question', 'Question', 'help', 'accent']];
const WHERE = isNext() ? ['Calls', 'Leads', 'Appraisals', 'Listings', 'Stock', 'Card drops', 'Tasks', 'Stats', 'Settings', 'Something else'] : ['Calls', 'Leads', 'Appraisals', 'Listings', 'Card drops', 'Messages', 'Stats', 'Settings', 'Something else'];
const URG: [string, string][] = [['low', 'Can wait'], ['normal', 'Normal'], ['urgent', 'Urgent']];
const STAT: Record<string, [string, Tone]> = { fixed: ['Fixed', 'win'], seen: ['Seen', 'later'], new: ['Sent', 'accent'], closed: ['Closed', 'none'] };
const GROUPS: [string, string][] = [['seen', 'In progress'], ['new', 'Waiting'], ['fixed', 'Fixed'], ['closed', 'Closed']];
const seenKey = (r: Raw) => `${r.id}:${r.replied_at || (r.reply || '').length}`;
const seenSet = () => { try { return new Set<string>(JSON.parse(localStorage.getItem('dp_sup_seen') || '[]')); } catch { return new Set<string>(); } };
const when = (t: string) => t ? new Date(t).toLocaleString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Sydney' }) : '';
const short = (t: string, n = 44) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
function Report({ from }: { from: string }) {
  const narrow = useNarrow(), [f, setF] = useState<Raw>(() => keep.rep || { kind: undefined, urg: 'normal', screen: WHERE.includes(from) ? from : '', title: '', what: '', shot: null }), [rows, setRows] = useState<Raw[]>([]), [open, setOpen] = useState<number | null>(null);
  const [menu, setMenu] = useState<{ key: string; at: HTMLElement } | null>(null), [busy, setBusy] = useState(false), [sent, setSent] = useState(false), [, tick] = useState(0), file = useRef<HTMLInputElement>(null);
  useEffect(() => { keep.rep = f; });
  const load = () => sup('list').then(r => setRows(r.rows || [])).catch(() => {});
  useEffect(() => { load(); }, []);
  const take = (fl?: File) => { if (!fl || !/^image\//.test(fl.type)) return toast('That is not a picture'); const u = URL.createObjectURL(fl), img = new Image();
    img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const shot = c.toDataURL('image/jpeg', 0.8);
      setF(x => ({ ...x, shot, shotName: fl.name && !/^image\.(png|jpe?g)$/i.test(fl.name) ? fl.name : 'Pasted screenshot', shotSize: Math.round(shot.length * 0.75) })); }; img.src = u; };
  useEffect(() => { const p = (e: ClipboardEvent) => { const fl = [...(e.clipboardData?.files || [])].find(x => /^image\//.test(x.type)); if (fl) { e.preventDefault(); take(fl); } }; addEventListener('paste', p); return () => removeEventListener('paste', p); }, []);
  const send = async () => { const text = [f.title.trim(), f.what.trim()].filter(Boolean).join('\n\n');
    if (text.length < 3) return toast(f.kind === 'problem' ? 'Write a line about what happened first' : 'Write a line first');
    setBusy(true); try { await sup('report', { kind: f.kind || (isNext() ? 'problem' : undefined), how_bad: f.urg || 'normal', screen: f.screen || from, what: text, shot: f.shot || undefined, device: `${narrow ? 'Phone' : 'Computer'}, ${innerWidth}x${innerHeight}, ${navigator.userAgent.slice(0, 120)}`, app_version: 'v2 ' + ver() }); }
    catch (e) { setBusy(false); return toast((e as Error).message + '. Your words are kept, try again.'); }
    setBusy(false); setF({ kind: 'problem', urg: 'normal', screen: '', title: '', what: '', shot: null }); setSent(true); setTimeout(() => setSent(false), 2500); load(); };
  const seen = seenSet(), unread = (r: Raw) => r.reply && !seen.has(seenKey(r)), cur = rows.find(r => r.id === open);
  useEffect(() => { if (cur?.reply) { try { const st = seenSet(); st.add(seenKey(cur)); localStorage.setItem('dp_sup_seen', JSON.stringify([...st].slice(-200))); } catch { /* private */ } tick(n => n + 1); } }, [open]);   // eslint-disable-line react-hooks/exhaustive-deps
  const chip = (key: string) => { const v = f[key], lab = key === 'kind' ? (KIND.find(k => k[0] === v) || [])[1] : key === 'urg' ? (URG.find(k => k[0] === v) || [])[1] : v;
    return <button key={key} {...stylex.props(s.chip, !v && s.chipNil)} aria-haspopup="menu" aria-label={`${key === 'kind' ? 'What is it' : key === 'urg' ? 'How urgent' : 'Where'}: ${lab || 'not set'}`} onClick={e => setMenu({ key, at: e.currentTarget })}>{key === 'kind' && v && <Icon name={(KIND.find(k => k[0] === v) || [])[2] || 'warn'} />}{lab || (key === 'kind' ? 'Type' : 'Where')}</button>; };
  const kb = (n: number) => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
  return <div {...stylex.props(!narrow && s.two)} data-rep={isNext() && !narrow ? '' : undefined}>
    {isNext() && !narrow ? <NextReport {...{ f, setF, take, send, busy, sent, rows, unread, setOpen, cur }} /> : <div {...stylex.props(s.col, s.form)} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); take(e.dataTransfer.files[0]); }}>
      <input {...stylex.props(s.title)} placeholder={f.kind === 'idea' ? 'Your idea in a few words' : f.kind === 'question' ? 'Your question' : 'What went wrong?'} aria-label="Title" autoComplete="off" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send(); }} />
      <textarea {...stylex.props(s.what)} placeholder={isNext() ? 'What were you doing?' : 'Add more detail…'} aria-label="More detail" value={f.what} onChange={e => setF({ ...f, what: e.target.value })} onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } }} />
      {f.shot ? <div {...stylex.props(s.att)}><img src={f.shot} alt="" {...stylex.props(s.attImg)} /><span {...stylex.props(s.grow)}><b {...stylex.props(s.block)}>{f.shotName || 'Screenshot'}</b><span {...stylex.props(s.dim)}>{kb(f.shotSize || f.shot.length * 0.75)}</span></span><Bin onClick={() => setF({ ...f, shot: null })} label="Remove the screenshot" /></div>
        : <button {...stylex.props(s.drop)} onClick={() => file.current?.click()}><Icon name="image" />{narrow ? 'Add a screenshot' : 'Drop a screenshot, paste it, or browse'}</button>}
      <div {...stylex.props(s.bar)}>{chip('kind')}{chip('screen')}{chip('urg')}<span {...stylex.props(s.grow)} />{isNext() ? <button className="ns-send" data-sent={sent ? '' : undefined} disabled={busy} onClick={send}>{sent ? 'Sent' : 'Send'}</button> : <button {...stylex.props(s.send, sent && s.sent)} disabled={busy} onClick={send} aria-label="Send to Hayden" data-tip="Send (Ctrl Enter)"><Icon name={sent ? 'check' : 'up'} px={16} /></button>}</div>
      <input ref={file} type="file" accept="image/*" hidden onChange={e => { take(e.target.files?.[0]); e.target.value = ''; }} />
      {menu && <Menu at={menu.at} items={(menu.key === 'kind' ? KIND.map(k => ({ v: k[0], label: k[1] })) : menu.key === 'urg' ? URG.map(([v, l]) => ({ v, label: l })) : WHERE.map(w => ({ v: w, label: w }))).map(i => ({ ...i, on: f[menu.key] === i.v }))}
        onPick={v => { setF({ ...f, [menu.key]: v }); setMenu(null); }} onClose={() => setMenu(null)} />}
    </div>}
    {narrow ? <div {...stylex.props(s.repN)}>
      {rows.map(r => <PRow key={r.id} edge={unread(r) ? 'var(--p-accent)' : undefined} name={short(String(r.what || '').split('\n')[0], 64)} right={(STAT[r.status] || STAT.new)[0]} sub={unread(r) ? 'New reply from Hayden' : r.reply ? 'Hayden: ' + r.reply : r.screen || ''} onClick={() => setOpen(r.id)} />)}
      {cur && <PhonePage label="Your report" title="Your report" onBack={() => setOpen(null)}><div {...stylex.props(s.padN, s.threadN)}><Thread r={cur} /></div></PhonePage>}</div>
    : isNext() ? null : <aside {...stylex.props(s.col, s.side)} aria-live="polite">
      {cur ? <><h2 {...stylex.props(s.h2)}><Back onClick={() => setOpen(null)} label="All reports">Your reports</Back></h2><Thread r={cur} /></>
        : rows.length ? <><h2 {...stylex.props(s.h2)}>Your reports <span {...stylex.props(s.dim)}>{rows.length}</span></h2>
          {GROUPS.map(([k, l]) => { const g = rows.filter(r => (STAT[r.status] ? r.status : 'new') === k); return g.length ? <div key={k} {...stylex.props(s.grpBox)}><div {...stylex.props(s.gr)}><b>{l}</b><span {...stylex.props(s.dim)}>{g.length}</span></div>
            {g.map(r => <button key={r.id} {...stylex.props(s.row, unread(r) && s.rowNew)} onClick={() => setOpen(r.id)}><span {...stylex.props(s.dot, s[(STAT[r.status] || STAT.new)[1] + 'B' as 'accentB'])} /><span {...stylex.props(s.grow, s.min)}><b {...stylex.props(s.block, s.ell)}>{short(String(r.what || '').split('\n')[0], 64)}</b>
              {unread(r) ? <span {...stylex.props(s.newR)}>New reply from Hayden</span> : r.reply ? <span {...stylex.props(s.dim, s.block, s.ell)}>Hayden: {short(r.reply, 48)}</span> : null}</span>{r.screen && <span {...stylex.props(s.dim)}>{r.screen}</span>}</button>)}</div> : null; })}</>
        : <FixList />}
    </aside>}
  </div>;
}
// Report a problem on a computer (29 Dec): what kind, the words, and a real place for the picture. Earlier reports open over the picture side
function NextReport({ f, setF, take, send, busy, sent, rows, unread, setOpen, cur }: Raw) { const file = useRef<HTMLInputElement>(null), [over, setOver] = useState(false), [at, setAt] = useState<HTMLElement | null>(null);
  const pick = (key: string, list: readonly (readonly string[])[]) => <div className="nr-o" role="radiogroup" aria-label={key === 'kind' ? 'What is it' : 'How urgent'}>{list.map(([v, l]) => <button key={v} role="radio" aria-checked={(f[key] || (key === 'kind' ? 'problem' : 'normal')) === v} onClick={() => setF({ ...f, [key]: v })}>{l}</button>)}</div>;
  const kind = f.kind || 'problem';
  return <><div className="nr-w" onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } }}>{pick('kind', KIND.map(k => [k[0], k[1]]))}
      <input className="nr-t" placeholder={kind === 'idea' ? "What's your idea?" : kind === 'question' ? "What's your question?" : 'What went wrong?'} aria-label="Title" autoComplete="off" autoFocus value={f.title} onChange={e => setF({ ...f, title: e.target.value })} />
      <textarea className="nr-d" placeholder={kind === 'problem' ? 'What were you doing when it happened?' : 'Tell me more'} aria-label="More detail" value={f.what} onChange={e => setF({ ...f, what: e.target.value })} />
      <div className="nr-g"><button className="nr-m" aria-haspopup="menu" aria-label={`Where: ${f.screen || 'not set'}`} onClick={e => setAt(e.currentTarget)}>{f.screen || 'Where'}<Icon name="down" px={16} /></button>
        {at && <Menu at={at} items={WHERE.map(w => ({ v: w, label: w, on: f.screen === w }))} onPick={v => { setF({ ...f, screen: v }); setAt(null); }} onClose={() => setAt(null)} />}{pick('urg', URG)}<i /><button className="ns-send" data-sent={sent ? '' : undefined} disabled={busy} onClick={send}>{sent ? 'Sent' : busy ? 'Sending' : 'Send'}</button></div></div>
    <div className="nr-s"><div className="nr-p" data-over={over ? '' : undefined} data-has={f.shot ? '' : undefined} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
        {f.shot ? <><img src={f.shot} alt="Your screenshot" /><Bin onClick={() => setF({ ...f, shot: null })} label="Remove the screenshot" /></> : <button onClick={() => file.current?.click()}><Icon name="image" px={28} /><b>Add a screenshot</b><span>Drop it here, paste it or press to choose</span></button>}
        <input ref={file} type="file" accept="image/*" hidden onChange={e => { take(e.target.files?.[0]); e.target.value = ''; }} /></div>
      {rows.length > 0 && <div className="nr-l">{cur ? <><button className="nr-b" onClick={() => setOpen(null)}><Icon name="back" px={16} />Your reports</button><Thread r={cur} /></> : <><h3>Your reports</h3>{rows.map((r: Raw) => <button key={r.id} onClick={() => setOpen(r.id)}><b>{String(r.what || '').split('\n')[0]}</b><span data-new={unread(r) ? '' : undefined}>{unread(r) ? 'New reply' : (STAT[r.status] || STAT.new)[0]}</span></button>)}</>}</div>}</div></>; }
function Thread({ r }: { r: Raw }) { const [kl] = KIND.find(k => k[0] === r.kind)?.slice(1) || ['Problem'], [sw, st] = STAT[r.status] || STAT.new;
  return <div {...stylex.props(s.thread)}><div {...stylex.props(s.tm)}><span {...stylex.props(s.pill)}>{kl}</span><span {...stylex.props(s[(st + 'T') as 'accentT'])}>{sw}</span>{r.screen && <span {...stylex.props(s.dim)}>{r.screen}</span>}</div>
    <div {...stylex.props(s.bub, s.bubMe)}><p {...stylex.props(s.p)}>{r.what}</p><small {...stylex.props(s.small)}>You, {when(r.at)}</small></div>
    {r.reply ? <div {...stylex.props(s.bub)}><p {...stylex.props(s.p)}>{r.reply}</p><small {...stylex.props(s.small)}>Hayden{r.replied_at ? ', ' + when(r.replied_at) : ''}</small></div> : <span {...stylex.props(s.note)}>Hayden hasn't replied yet</span>}</div>; }
const FixList = () => <><h2 {...stylex.props(s.h2)}>Quick fixes</h2>{(D.fix as string[][]).map((x, i) => <div key={x[0]} {...stylex.props(s.row, s.static)}><Tile icon={x[3]} tone={FT[i]} /><span><b {...stylex.props(s.block)}>{x[1]}</b><span {...stylex.props(s.dim)}>{x[2]}</span></span></div>)}</>;

// ---- Quick fixes ----
function Fixes({ onGo }: { onGo: (tab: string) => void }) {
  const narrow = useNarrow(), [live, setLive] = useState<string | null>(null), [net, setNet] = useState<string>(navigator.onLine ? 'Online' : 'Offline'), [done, setDone] = useState<Record<string, string>>({}), mine = ver();
  useEffect(() => { if (isDemo()) { setLive(mine); return; } fetch('./index.html?vc=' + Date.now(), { cache: 'no-store' }).then(r => r.text()).then(t => setLive(build(t))).catch(() => setLive('')); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const flash = (k: string, w: string) => { setDone(d => ({ ...d, [k]: w })); setTimeout(() => setDone(d => { const n = { ...d }; delete n[k]; return n; }), 3000); };
  const run = async (k: string) => { if (k === 'upd') return location.reload(); if (k === 'id4') return onGo('calls'); if (k === 'msg') return onGo('messages');
    if (k === 'pop') { document.querySelectorAll<HTMLElement>('[role=dialog] [aria-label=Close]').forEach(b => b.click()); return flash(k, 'Closed'); }
    if (k === 'net') { const t0 = performance.now(); let ok = navigator.onLine; if (ok) try { if (isDemo()) await new Promise(r => setTimeout(r, 300)); else await fetch('../manifest.webmanifest?vc=' + Date.now(), { cache: 'no-store' }); } catch { ok = false; }
      const w = ok ? (performance.now() - t0 > 1500 ? 'Slow' : 'Online') : 'Offline'; setNet(w); flash(k, w); } };
  const cell = (ic: string, tone: Tone, cap: string, v: string, ok?: boolean | null, onClick?: () => void) => <button {...stylex.props(s.cell)} onClick={onClick} disabled={!onClick}><Tile icon={ic} tone={tone} /><span {...stylex.props(s.grow)}><span {...stylex.props(s.dim, s.block)}>{cap}</span><b>{v}</b></span>{ok != null && <span {...stylex.props(s.pill, ok ? s.winB : s.badB)}>{ok ? 'OK' : 'Check'}</span>}</button>;
  return <div {...stylex.props(s.fx)}>
    <div {...stylex.props(s.cells)}>{live == null ? cell('refresh', 'accent', 'App', 'Checking…') : live && mine && live !== mine ? cell('refresh', 'accent', 'App', 'Update ready', null, () => location.reload()) : cell('refresh', 'accent', 'App', live ? 'Up to date' : 'Not checked', !!live)}
      {cell('wifi', 'later', 'Connection', net, net === 'Online')}{cell('star', 'none', 'Build', mine || 'Preview')}</div>
    <div {...stylex.props(s.list)}>{(D.fix as string[][]).map((x, i) => <div key={x[0]} {...stylex.props(s.row, s.static)}><Tile icon={x[3]} tone={FT[i]} /><span {...stylex.props(s.grow)}><b {...stylex.props(s.block)}>{x[1]}</b><span {...stylex.props(s.dim)}>{x[2]}</span></span>
      <button {...stylex.props(s.fb)} onClick={() => run(x[0])}><Icon name={done[x[0]] ? 'check' : x[5]} />{done[x[0]] || x[6]}</button></div>)}</div>
    {!narrow && <><h3 {...stylex.props(s.h3)}>Call screen keys</h3>
    <div {...stylex.props(s.keys)}>{[['Log the result', OUT.map(o => [o.key, o.label, o.kind])], ...D.keys].map(([h, ks]) => <section key={h as string} {...stylex.props(s.kg)}><h4 {...stylex.props(s.h4)}>{h as string}</h4>
      {(ks as string[][]).map(([k, w, kind]) => <div key={k} {...stylex.props(s.kr)}><kbd {...stylex.props(s.kbd, kind ? s[(kind + 'K') as 'laterK'] : null)}>{k}</kbd><span>{w}</span></div>)}</section>)}</div></>}
  </div>;
}

// ---- Reference (js/81) ----
const PICS: Record<string, [number, string, [string, number, number, number, number][]]> = {
  calls: [0.549, 'make-calls', [['Tap to call', 4.1, 17.5, 73.3, 7.9], ['Type what they say', 4.1, 38.9, 91.8, 42.1], ['Tap what happened', 4.1, 82.6, 91.8, 7.9], ['Next person, nothing saved', 4.1, 91.7, 45.6, 6.2], ['Text, Do not call and more', 50.3, 91.7, 45.6, 6.2]]],
  pipe: [3.31, 'pipeline', [['Want to sell', 0, 0, 31.7, 16.9], ['Visit booked or done', 33.4, 0, 31.7, 16.9], ['For sale with us', 66.7, 0, 31.7, 16.9], ['Red is late, call first', 24.6, 20.5, 5.8, 6.9]]],
  person: [0.504, 'log-a-lead', [['Where they are, tap to move', 4.1, 9, 21, 3.6], ['Call or text them', 0, 19.3, 100, 8], ['Tap a box to fill it in', 4.1, 32.3, 91.8, 24.4], ['Add a note', 4.1, 78, 91.8, 5.7], ['When to call next', 4.1, 92.6, 91.8, 5.7]]],
  open: [0.549, 'buyers', [['Tap to call', 4.1, 16.9, 91.8, 11.1], ['Type what they say', 4.1, 29.6, 91.8, 46.1], ['Tap what happened', 4.1, 77.4, 91.8, 7.9], ['When it is, how many coming', 4.1, 87, 91.8, 2.9], ['Text them the invite', 34.9, 91.5, 30.3, 6.2]]] };
const OUTD: Record<string, string> = { no_answer: 'Next person comes up', not_interested: 'Not selling right now', call_back: 'Pick a time, it comes back then', lead: 'Becomes a lead to follow up', appraisal: 'Books it, adds to Pipeline' };
type RRow = [Tone, string, string, ReactNode?];
const TIMEFRAMES = ['Now', '1 to 3 months', '3 to 6 months', '6 to 12 months', '1 year plus', 'Not sure'];
const SOURCES = ['Calls', 'Card drop', 'Database', 'Referral', 'Open home', 'Door knock', 'Just listed', 'Just sold', 'Social media', 'Website', 'Other'];
const kbs = (...k: string[]) => <span {...stylex.props(s.kbs)}>{k.map(x => <kbd key={x} {...stylex.props(s.kbd)}>{x}</kbd>)}</span>;
const chips = (xs: string[]) => <span {...stylex.props(s.cps)}>{xs.map(x => <i key={x} {...stylex.props(s.cp)}>{x}</i>)}</span>;
function topics(): [string, string, string, Tone, [string, RRow[]][]][] { return [
  ['calls', 'Call results', 'phone', 'accent', [['Results', OUT.map(o => [o.kind as Tone, o.label, OUTD[o.o] || '', <span key="i" {...stylex.props(s.mk, s[(o.kind + 'B') as 'accentB'])}><Icon name={o.icon} /></span>] as RRow)]]],
  ['pipe', 'Pipeline', 'house', 'done', [['In order', ([['accent', 'Lead', 'Wants to sell, follow up'], ['later', 'Appraisal booked', 'Visit booked, on Appraisals'], ['lead', 'Appraisal done', 'Been, waiting on them'], ['win', 'Listed', 'For sale with us'], ['done', 'Sold', 'Done']] as [Tone, string, string][]).map(([t, a, b], i) => [t, a, b, <span key="n" {...stylex.props(s.mk, s[(t + 'B') as 'accentB'])}>{i + 1}</span>] as RRow)],
    ['Off the path', [['none', 'Not ready', 'Not selling yet, back in Leads'], ['none', 'Listed elsewhere', 'Went with another agency'], ['accent', 'Purchased', 'Bought a home'], ['bad', 'Do not contact', 'Never called again']]]]],
  ['person', 'Person details', 'user', 'lead', [['Next contact', [['bad', 'Overdue', 'Past the date, call first'], ['later', 'Today', 'Due today'], ['accent', 'Next 7 days', 'Due in the next 7 days'], ['none', 'Later', 'Not due yet'], ['none', 'No date', 'Needs a date']]],
    ['Timeframe', [['none', '', '', chips(TIMEFRAMES)]]], ['Role', [['later', 'Seller', 'Why, price hoped'], ['done', 'Buyer', 'Budget, beds, suburbs'], ['lead', 'Buying and selling', 'Both'], ['win', 'Investor', ''], ['none', 'Past client', ''], ['none', 'Other', '']]],
    ['Source', [['none', '', '', chips(SOURCES)]]], ['Tags', [['none', 'Your own words', 'Anything else']]]]],
  ['open', 'Open home calls', 'cal', 'later', [['Results', [['win', 'Coming', 'Booked to come'], ['later', 'Maybe', 'Call again closer'], ['nothing', 'No answer', 'Try again'], ['none', "Can't make it", 'Ask about the next one'], ['none', 'Not looking', 'Off this list'], ['none', 'Bought', 'Found a home']]]]],
  ['keys', 'Keyboard', 'key', 'none', [['', [['none', 'Call results', '', kbs('1', '2', '3', '4', '5')], ['none', 'Call', '', kbs('C')], ['none', 'Text', '', kbs('T')], ['none', 'Note', '', kbs('N')], ['none', 'Skip', '', kbs('S')], ['none', 'Copy address', '', kbs('A')], ['none', 'More', '', kbs('M')], ['none', 'Start calling', '', kbs('Enter')], ['none', 'Close', '', kbs('Esc')]]]]]]; }
function Reference({ list }: { list: boolean }) {
  const narrow = useNarrow(), TOPICS = topics().filter(x => !narrow || x[0] !== 'keys'), [openN, setOpenN] = useState(false);
  const [t0, setT] = useState<string>(keep.rt || 'calls'), [q, setQ] = useState(''), [hl, setHl] = useState(-1), [hov, setHov] = useState(-1), [vid, setVid] = useState(false);
  useEffect(() => { keep.rt = t0; });
  useEffect(() => { if (!list) setQ(''); }, [list]);   // a hidden list takes its search with it
  const t = TOPICS.find(x => x[0] === t0) || TOPICS[0], P = PICS[t[0]], on = hov >= 0 ? hov : hl;
  const row = ([tone, a, b, mk]: RRow, i: number) => <div key={i} {...stylex.props(s.rw, s[(tone + 'E') as 'accentE'])}>{mk}{a && <b>{a}</b>}{b && <span {...stylex.props(s.dim)}>{b}</span>}</div>;
  const groups = (gs: [string, RRow[]][]) => gs.map(([h, rs]) => <div key={h} {...stylex.props(s.grpBox)}>{h && <div {...stylex.props(s.gr)}><b>{h}</b></div>}{rs.map(row)}</div>);
  const qq = q.toLowerCase().trim();
  const found = !qq ? null : (() => { const out = TOPICS.map(x => { const rs: RRow[] = []; (PICS[x[0]]?.[2] || []).forEach(p => { if (p[0].toLowerCase().includes(qq)) rs.push(['later', p[0], '']); });
          x[4].forEach(([h, r]) => r.forEach(y => { if ((h + ' ' + y[1] + ' ' + y[2]).toLowerCase().includes(qq)) rs.push(y); })); return rs.length ? <div key={x[0]}>{groups([[x[1], rs]])}</div> : null; }).filter(Boolean);
        return out.length ? out : <span {...stylex.props(s.note)}>Nothing called that</span>; })();
  const topic = <>
        {P && <div {...stylex.props(s.pic, P[0] > 1 && s.picWide)}>
          {vid ? <video {...stylex.props(s.video)} src={`../media/howto/${P[1]}.mp4`} autoPlay controls muted playsInline loop aria-label="Video" />
            : <div {...stylex.props(s.im)} style={{ aspectRatio: String(P[0]) }}><img src={`../media/ref/${t[0]}.webp?v=1`} alt="" decoding="async" {...stylex.props(s.imImg)} />
              {P[2].map((b, i) => <span key={i} {...stylex.props(s.bx, on >= 0 && s.bxDim, on === i && s.bxOn)} style={{ left: b[1] + '%', top: b[2] + '%', width: b[3] + '%', height: b[4] + '%' }}><i {...stylex.props(s.bxN)}>{i + 1}</i></span>)}</div>}
          <div {...stylex.props(s.sl)}>{P[2].map((b, i) => <button key={i} {...stylex.props(s.row, hl === i && s.rowOn)} onClick={() => setHl(hl === i ? -1 : i)} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(-1)}><span {...stylex.props(s.mk, s.accentB)}>{i + 1}</span><b>{b[0]}</b></button>)}
            <button {...stylex.props(s.row)} aria-pressed={vid} onClick={() => setVid(!vid)}><Tile icon={vid ? 'x' : 'play'} tone="win" /><b>{vid ? 'Close video' : 'Watch it'}</b></button></div></div>}
        {groups(t[4])}</>;
  if (narrow) return <>
    <label {...stylex.props(s.search, s.searchN)}><Icon name="search" px={16} /><input type="search" placeholder="Search words" aria-label="Search the reference" value={q} onChange={e => setQ(e.target.value)} {...stylex.props(s.sin)} autoComplete="off" /></label>
    {found ? <div {...stylex.props(s.padN)}>{found}</div> : TOPICS.map(x => <button key={x[0]} {...stylex.props(s.rowN)} onClick={() => { setT(x[0]); setHl(-1); setVid(false); setOpenN(true); }}><Tile icon={x[2]} tone={x[3]} /><span {...stylex.props(s.grow)}>{x[1]}</span><Icon name="chev" px={16} /></button>)}
    {openN && <PhonePage label={t[1]} title={t[1]} onBack={() => setOpenN(false)}><div {...stylex.props(s.col, s.padN, s.guideN)}>{topic}</div></PhonePage>}
  </>;
  return <div ref={flow} {...stylex.props(s.two, !list && s.one)}>
    {list && <div {...stylex.props(s.col, s.left)}><label {...stylex.props(s.search)}><Icon name="search" px={14} /><input type="search" placeholder="Search words" aria-label="Search the reference" value={q} onChange={e => setQ(e.target.value)} {...stylex.props(s.sin)} autoComplete="off" /></label>
      <div {...stylex.props(s.list)}>{TOPICS.map(x => <button key={x[0]} aria-pressed={!qq && x[0] === t[0]} {...stylex.props(s.row, !qq && x[0] === t[0] && s.rowOn)} onClick={() => { setT(x[0]); setQ(''); setHl(-1); setVid(false); }}><Tile icon={x[2]} tone={x[3]} /><b>{x[1]}</b></button>)}</div></div>}
    <div {...stylex.props(s.col, s.detail)}>
      {found || <><div {...stylex.props(s.gh)}><Tile icon={t[2]} tone={t[3]} big /><h2 {...stylex.props(s.h2)}>{t[1]}</h2></div>{topic}</>}
    </div>
  </div>;
}

// ---- What's new ----
function News({ onGo }: { onGo: (tab: string) => void }) {
  return <div {...stylex.props(s.news)}>{(D.news as Raw[]).map((w, i) => { const [hero, ...rest] = w.items as Raw[], intro = ([] as string[]).concat(w.intro);
    const stage = (it: Raw) => <div {...stylex.props(s.stage)} style={{ gridTemplateColumns: `repeat(${it.img.length}, 1fr)` }}>{it.img.map((n: string) => <img key={n} src={`../media/news/${n}.webp`} alt="" loading="lazy" {...stylex.props(s.stImg)} />)}</div>;
    const body = (it: Raw) => <><p {...stylex.props(s.np)}>{it.text}</p>{it.points && <ul {...stylex.props(s.ul)}>{it.points.map(([b, x]: string[]) => <li key={b}><b>{b}.</b> {x}</li>)}</ul>}
      {it.find && <p {...stylex.props(s.np, s.dim)}>Try it: {it.find}.{it.go && <button {...stylex.props(s.link)} onClick={() => onGo(it.go === 'insights' ? 'stats' : it.go === 'drops' ? 'drops' : it.go)}>Open {String(it.find).split(',')[0]}</button>}</p>}</>;
    return <section key={i} {...stylex.props(s.nw)}><div {...stylex.props(s.nd)}><span {...stylex.props(i === 0 ? s.ndOn : s.dim)}>{w.date}</span></div><div {...stylex.props(s.nb)}>
      <h1 {...stylex.props(s.h1)}>{w.title}</h1>{hero?.img && stage(hero)}{intro.map((p, j) => <p key={j} {...stylex.props(s.np)}>{p}</p>)}
      {hero && <article {...stylex.props(s.art)}><h2 {...stylex.props(s.h2)}>{hero.title}</h2>{body(hero)}</article>}
      {rest.map((it, j) => <article key={j} {...stylex.props(s.art)}><h2 {...stylex.props(s.h2)}>{it.title}</h2>{body(it)}{it.img && stage(it)}</article>)}
      {([['Improvements', (w.small as string[][]).filter(x => x[2] !== 'fix')], ['Fixes', (w.small as string[][]).filter(x => x[2] === 'fix')]] as [string, string[][]][]).filter(g => g[1].length).map(([h, xs]) =>
        <details key={h} {...stylex.props(s.det)}><summary {...stylex.props(s.sum)}>{h} <span {...stylex.props(s.dim)}>{xs.length}</span></summary><ul {...stylex.props(s.ul)}>{xs.map(([a, x], j) => <li key={j}><span {...stylex.props(s.area, s[((AREA[a] || 'none') + 'T') as 'accentT'])}>{a}</span>{x}</li>)}</ul></details>)}
    </div></section>; })}</div>;
}

const s = stylex.create({
  // phones
  pageN: { display: 'flex', flexDirection: 'column', height: '100%' }, tabsN: { flexShrink: 0, paddingTop: space.s4, borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line },
  bodyN: { flexGrow: 1, minHeight: 0, overflowY: 'auto', overscrollBehaviorY: 'contain', display: 'flex', flexDirection: 'column', paddingBottom: space.s6 },
  padN: { paddingInline: space.s5 }, guideN: { gap: space.s3, paddingBlock: space.s4 }, threadN: { paddingBlock: space.s5 }, repN: { marginTop: space.s5 },
  searchN: { margin: space.s5, marginBottom: space.s3, height: '44px' },
  rowN: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: '52px', flexShrink: 0, paddingInline: space.s5, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, boxShadow: `inset 0 -1px 0 ${color.line}`, color: color.text1, fontFamily: 'inherit', fontSize: size.md, fontWeight: 500, textAlign: 'left', cursor: 'pointer' },
  page: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, gap: space.s3, padding: space.s4, boxSizing: 'border-box' },
  tabs: { display: 'flex', gap: '2px', flexShrink: 0, overflowX: 'auto', scrollbarWidth: 'none' },   // phone: the tabs slide sideways, never wrap
  tab: { height: '40px', paddingInline: space.s4, flexShrink: 0, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text2, fontSize: size.md, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  tabOn: { backgroundColor: { default: color.accent, ':hover': color.accent }, color: color.onColour },
  body: { flexGrow: 1, minHeight: 0 },
  // the panel button sits left of the tabs, right above the list it shows and hides (HAY-143)
  tabRow: { display: 'flex', gap: '2px', flexShrink: 0, minWidth: 0 },
  listBtn: { width: '40px', height: '40px', flexShrink: 0, display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text2, cursor: 'pointer' },
  listOn: { color: color.text1 },
  one: { gridTemplateColumns: 'minmax(0,1fr)' },
  two: { display: 'grid', gridTemplateColumns: { default: 'minmax(260px, 340px) 1fr', '@media (max-width: 700px)': 'minmax(0,1fr)' }, gap: space.s4, height: '100%', minHeight: 0 },
  // How to: the guide list only as wide as its longest name, the video gets the rest (HAY-143)
  howTwo: { gridTemplateColumns: { default: '248px 1fr', '@media (max-width: 700px)': 'minmax(0,1fr)' } },
  col: { display: 'flex', flexDirection: 'column', gap: '2px', minHeight: 0, minWidth: 0 },
  left: { overflowY: 'auto' }, detail: { overflowY: 'auto', gap: space.s3 }, form: { gap: '2px', padding: { default: 0, '@media (max-width: 700px)': space.s5 } }, side: { overflowY: 'auto', gap: space.s3, padding: space.s4, backgroundColor: color.bg },
  search: { display: 'flex', alignItems: 'center', gap: space.s3, height: '40px', paddingInline: space.s4, backgroundColor: color.surface, color: color.text3, flexShrink: 0 },
  sin: { flexGrow: 1, minWidth: 0, height: '100%', borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.md, fontFamily: 'inherit' },
  list: { display: 'flex', flexDirection: 'column', gap: '2px' },
  row: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '40px', paddingBlock: space.s1, paddingInline: space.s3, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: size.md, flexShrink: 0, width: '100%' },
  rowOn: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  rowNew: { boxShadow: `inset 3px 0 0 ${color.accent}` },
  static: { cursor: 'default', backgroundColor: { default: color.surface, ':hover': color.surface }, paddingBlock: space.s3 },
  stuck: { marginTop: space.s2 },
  tile: { width: { default: '32px', '@media (max-width: 700px)': '24px' }, height: '32px', display: 'grid', placeItems: 'center', flexShrink: 0, backgroundColor: { default: color.raised, '@media (max-width: 700px)': 'transparent' } },
  tileBig: { width: '44px', height: '44px' },
  accentT: { color: color.accentText }, laterT: { color: color.laterText }, leadT: { color: color.leadText }, winT: { color: color.winText }, doneT: { color: color.doneText }, badT: { color: color.badText }, nothingT: { color: color.nothingText }, warnT: { color: color.warnText }, noneT: { color: color.text2 },
  accentB: { backgroundColor: color.accent }, laterB: { backgroundColor: color.later }, leadB: { backgroundColor: color.lead }, winB: { backgroundColor: color.win }, doneB: { backgroundColor: color.done }, badB: { backgroundColor: color.bad }, nothingB: { backgroundColor: color.nothing }, warnB: { backgroundColor: color.warn }, noneB: { backgroundColor: color.raised2 },
  accentE: { boxShadow: `inset 3px 0 0 ${color.accentText}` }, laterE: { boxShadow: `inset 3px 0 0 ${color.laterText}` }, leadE: { boxShadow: `inset 3px 0 0 ${color.leadText}` }, winE: { boxShadow: `inset 3px 0 0 ${color.winText}` }, doneE: { boxShadow: `inset 3px 0 0 ${color.doneText}` }, badE: { boxShadow: `inset 3px 0 0 ${color.badText}` }, nothingE: { boxShadow: `inset 3px 0 0 ${color.nothingText}` }, warnE: { boxShadow: `inset 3px 0 0 ${color.warnText}` }, noneE: { boxShadow: `inset 3px 0 0 ${color.raised2}` },
  laterK: { backgroundColor: color.later, color: color.onColour }, nothingK: { backgroundColor: color.nothing, color: color.onColour }, badK: { backgroundColor: color.bad, color: color.onColour }, leadK: { backgroundColor: color.lead, color: color.onColour }, winK: { backgroundColor: color.win, color: color.onColour },
  grow: { flexGrow: 1 }, min: { minWidth: 0 }, block: { display: 'block' }, ell: { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  dim: { color: color.text2, fontSize: size.sm }, note: { color: color.text3, fontSize: size.sm, padding: space.s3 },
  gh: { display: 'flex', alignItems: 'center', gap: space.s3 },
  h1: { margin: 0, fontSize: size.xl, fontWeight: 600 }, h2: { margin: 0, fontSize: size.md, fontWeight: 600 }, h3: { margin: 0, marginTop: space.s4, fontSize: size.md, fontWeight: 600 }, h4: { margin: 0, fontSize: size.sm, color: color.text2, fontWeight: 600 },
  video: { width: '100%', maxHeight: '52vh', backgroundColor: color.surface, display: 'block' },
  steps: { display: 'flex', flexDirection: 'column', gap: '2px' },
  step: { display: 'flex', alignItems: 'flex-start', gap: space.s3, padding: space.s3, backgroundColor: color.surface, fontSize: size.md, lineHeight: 1.5 },
  num: { width: '24px', height: '24px', display: 'grid', placeItems: 'center', backgroundColor: color.raised, fontSize: size.sm, fontWeight: 600, flexShrink: 0 },
  title: { height: '48px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontWeight: 600, fontFamily: 'inherit' },
  what: { flexGrow: { default: 1, '@media (max-width: 700px)': 0 }, minHeight: '120px', padding: space.s4, borderWidth: 0, outline: 'none', resize: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit', lineHeight: 1.5 },
  drop: { height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text3, fontSize: size.sm, cursor: 'pointer', fontFamily: 'inherit' },
  att: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s3, backgroundColor: color.surface },
  attImg: { width: '48px', height: '48px', objectFit: 'cover' },
  bar: { display: 'flex', alignItems: 'center', gap: '2px', padding: { default: space.s3, '@media (max-width: 700px)': space.s2 }, backgroundColor: color.surface },
  chip: { height: { default: '32px', '@media (max-width: 700px)': '44px' }, paddingInline: space.s3, display: 'inline-flex', alignItems: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  chipNil: { color: color.text3 },
  send: { width: { default: '40px', '@media (max-width: 700px)': '44px' }, height: { default: '40px', '@media (max-width: 700px)': '44px' }, borderRadius: '50%', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, cursor: 'pointer' },
  sent: { backgroundColor: { default: color.win, ':hover': color.win } },
  grpBox: { display: 'flex', flexDirection: 'column', gap: '2px' },
  gr: { display: 'flex', alignItems: 'center', gap: space.s3, height: '28px', fontSize: size.sm },
  dot: { width: '10px', height: '10px', borderRadius: '50%', flexShrink: 0 },
  newR: { display: 'block', fontSize: size.sm, color: color.accentText, fontWeight: 600 },
  thread: { display: 'flex', flexDirection: 'column', gap: space.s3 },
  tm: { display: 'flex', alignItems: 'center', gap: space.s3, fontSize: size.sm },
  pill: { height: '22px', paddingInline: space.s2, display: 'inline-flex', alignItems: 'center', backgroundColor: color.raised2, color: color.onColour, fontSize: size.xs, fontWeight: 600 },
  bub: { alignSelf: 'flex-start', maxWidth: '85%', padding: space.s3, backgroundColor: color.raised },
  bubMe: { alignSelf: 'flex-end', backgroundColor: color.accent, color: color.onColour },
  p: { margin: 0, whiteSpace: 'pre-wrap', lineHeight: 1.5 }, small: { display: 'block', marginTop: space.s1, fontSize: size.xs, opacity: 0.75 },
  fx: { display: 'flex', flexDirection: 'column', gap: space.s3, maxWidth: '980px', height: { default: '100%', '@media (max-width: 700px)': 'auto' }, overflowY: { default: 'auto', '@media (max-width: 700px)': 'visible' }, padding: { default: 0, '@media (max-width: 700px)': space.s5 } },
  cells: { display: 'grid', gridTemplateColumns: { default: 'repeat(3, 1fr)', '@media (max-width: 700px)': 'minmax(0,1fr)' }, gap: '2px' },
  cell: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s3, borderWidth: 0, backgroundColor: color.surface, color: color.text1, textAlign: 'left', fontFamily: 'inherit', fontSize: size.md, cursor: { default: 'pointer', ':disabled': 'default' } },
  fb: { height: { default: '36px', '@media (max-width: 700px)': '44px' }, paddingInline: space.s3, display: 'inline-flex', alignItems: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 },
  keys: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: space.s4 },
  kg: { display: 'flex', flexDirection: 'column', gap: '2px' },
  kr: { display: 'flex', alignItems: 'center', gap: space.s3, padding: space.s2, backgroundColor: color.surface, fontSize: size.sm },
  kbd: { minWidth: '28px', height: '26px', paddingInline: space.s2, display: 'inline-grid', placeItems: 'center', backgroundColor: color.raised2, color: color.text1, fontSize: size.sm, fontWeight: 600, fontFamily: 'inherit' },
  kbs: { display: 'inline-flex', gap: '2px', width: '150px', flexShrink: 0 },
  rw: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: space.s3, minHeight: { default: '40px', '@media (max-width: 700px)': '48px' }, paddingBlock: { default: 0, '@media (max-width: 700px)': space.s2 }, paddingInline: space.s4, backgroundColor: color.surface, fontSize: size.md },
  mk: { width: '28px', height: '28px', display: 'grid', placeItems: 'center', color: color.onColour, fontWeight: 600, fontSize: size.sm, flexShrink: 0 },
  cps: { display: 'flex', flexWrap: 'wrap', gap: '2px', paddingBlock: space.s2 }, cp: { fontStyle: 'normal', height: '24px', paddingInline: space.s2, display: 'inline-flex', alignItems: 'center', backgroundColor: color.raised2, fontSize: size.sm },
  pic: { display: 'grid', gridTemplateColumns: { default: 'minmax(0, 360px) 1fr', '@media (max-width: 700px)': 'minmax(0,1fr)' }, gap: space.s4, alignItems: 'start' },
  picWide: { gridTemplateColumns: '1fr' },
  im: { position: 'relative', width: '100%', backgroundColor: color.surface, overflow: 'hidden' },
  imImg: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' },
  bx: { position: 'absolute', boxShadow: `0 0 0 2px ${color.accent}`, transition: 'opacity 150ms ease-out' },
  bxDim: { opacity: 0.25 }, bxOn: { opacity: 1, boxShadow: `0 0 0 3px ${color.accent}` },
  bxN: { position: 'absolute', top: '-10px', left: '-10px', width: '20px', height: '20px', display: 'grid', placeItems: 'center', backgroundColor: color.accent, color: color.onColour, fontSize: size.xs, fontWeight: 600, fontStyle: 'normal' },
  sl: { display: 'flex', flexDirection: 'column', gap: '2px' },
  news: { height: { default: '100%', '@media (max-width: 700px)': 'auto' }, overflowY: { default: 'auto', '@media (max-width: 700px)': 'visible' }, padding: { default: 0, '@media (max-width: 700px)': space.s5 }, display: 'flex', flexDirection: 'column', gap: space.s6 },
  nw: { display: 'grid', gridTemplateColumns: { default: '160px minmax(0, 760px)', '@media (max-width: 700px)': 'minmax(0,1fr)' }, gap: space.s5 },
  nd: { fontSize: size.sm, paddingTop: space.s1 }, ndOn: { color: color.accentText, fontWeight: 600 },
  nb: { display: 'flex', flexDirection: 'column', gap: space.s3 },
  stage: { display: 'grid', gap: { default: '2px', '@media (max-width: 700px)': space.s3 }, alignItems: { default: null, '@media (max-width: 700px)': 'start' }, backgroundColor: { default: color.surface, '@media (max-width: 700px)': 'transparent' } },
  stImg: { width: '100%', display: 'block' },
  np: { margin: 0, fontSize: size.md, lineHeight: 1.6, color: color.text2 },
  ul: { margin: 0, paddingLeft: space.s5, display: 'flex', flexDirection: 'column', gap: space.s2, fontSize: size.md, lineHeight: 1.5, color: color.text2 },
  art: { display: 'flex', flexDirection: 'column', gap: space.s3, marginTop: space.s3 },
  link: { marginLeft: space.s2, padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.accentText, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: size.sm },
  det: { backgroundColor: color.surface, padding: space.s3 },
  sum: { cursor: 'pointer', fontWeight: 600, paddingBlock: { default: 0, '@media (max-width: 700px)': space.s3 } },
  area: { display: 'inline-block', minWidth: '90px', marginRight: space.s3, fontSize: size.sm, fontWeight: 600 },
});
