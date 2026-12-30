// Messages (js/15-inbox.js, js/19-phone-link.js, index.html viewMessages): chats on the left, the chat or Needs you in
// the middle, a lead's details on the right. Not connected: connect the phone (or a Mac). Scheduled texts one click away.
import { isNext } from '../next/look';
import { cachedRead, readNow } from '../reads';
import { QR, desk } from '../ui/qr';
import { flow, mo, out as exits, useBoth } from '../ui/motion';
import * as stylex from '@stylexjs/stylex';
import { B, Bit, Foot, In, Tile, Two } from '../next/pop';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { color, size, space } from '../tokens.stylex';
import { Icon, Back, Sheet, SheetRow, Skeleton, useAsk, useNarrow } from '../ui/parts';
import { BarButton, PhonePage } from '../ui/phone';
import { isDemo, send, toast, type Raw } from '../live';
import { smsLink } from '../matches';
import { useCalls } from '../calls/store';
import { Count } from '../ui/count';
import { draft as halfTyped, useDraft, useKept } from '../ui/keep';
import { cameBack } from '../ui/leave';
import { Marked } from '../ui/marked';
import { onDay } from '../live';
import { box, load, done, primeInbox, ms, msSave, info, forMe, focus, focusEnd, clock, t15, ib, type Thread, type Ctx } from '../messages/store';
import { fmtPh } from '../phone';

const KIND: Record<string, string> = { all: 'All', unread: 'Unread', groups: 'Groups', leads: 'Leads' };
const MODES: Record<string, string> = { needs: 'Only when it needs me', every: 'Every message', never: 'Never' };
const HUE = ['lead', 'win', 'later', 'nothing', 'bad'] as const;
const hue = (n: string) => { let h = 0; for (const c of String(n || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return HUE[(h >>> 9) % HUE.length]; };
const ini = (n: string) => String(n || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const days = (ms0: number) => { const d = new Date(ms0), n = new Date(); return Math.round((+new Date(n.getFullYear(), n.getMonth(), n.getDate()) - +new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); };
const hhmm = (ms0: number) => { const d = new Date(ms0); return t15(`${d.getHours()}:${d.getMinutes()}`); };
const wt = (ms0: number) => { const n = days(ms0), d = new Date(ms0); return n <= 0 ? hhmm(ms0) : n === 1 ? 'Yesterday' : n < 7 ? d.toLocaleDateString('en-AU', { weekday: 'long' }) : d.toLocaleDateString('en-AU', { day: 'numeric', month: 'numeric', year: 'numeric' }); };
const dayChip = (ms0: number) => { const n = days(ms0), d = new Date(ms0); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? d.toLocaleDateString('en-AU', { weekday: 'long' }) : d.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }); };
const digits = (p: string) => String(p || '').replace(/\D/g, '').replace(/^61/, '0');
const Av = ({ t, small, mid }: { t: { name: string; group?: boolean }; small?: boolean; mid?: boolean }) => <span {...stylex.props(m.av, small && m.avSm, mid && m.avMid, t.group ? m.avG : m[hue(t.name)], !t.group && m['a_' + hue(t.name) as 'a_lead'])} aria-hidden="true">{t.group ? <Icon name="users" px={small ? 14 : 18} /> : ini(t.name)}</span>;

// the templates open above the box, so they grow upwards from it
const UP = { transformOrigin: '0 100%' } as React.CSSProperties;
export function MessagesScreen({ leads, onLead }: { leads: Raw[]; onLead: (id: number) => void }) {
  const calls = useCalls(), ctx: Ctx = { leads, rows: calls.rows || [] };
  const [templates, setTpl] = useState<Raw[]>(() => readNow<Raw>('templates')?.rows || []);
  useEffect(() => { if (!isDemo()) cachedRead<Raw>('templates', () => send('templates', {})).then(t => setTpl(t.rows || [])).catch(() => {}); }, []);
  primeInbox();
  const [th, setTh] = useState<Thread[] | null | undefined>(box.th === null ? undefined : box.th), [err, setErr] = useState(''), [, tick] = useState(0);
  const [view, setView] = useState<'needs' | 'chat' | 'old'>(() => { const o = box.openOld; box.openOld = false; return o ? 'old' : 'needs'; }), [sel, setSel] = useState<string | null>(null), [f, setF] = useState('all'), [q, setQ] = useState(''), [all, setAll] = useState(false), [draft, setDraft] = useDraft(sel ? 'chat:' + sel : ''), [setup, setSetup] = useState<'' | 'phone' | 'mac'>(''), [ppl, setPpl] = useState(false);
  const refresh = (force = false) => load(ctx, force).then(x => { setTh(x); setErr(''); }).catch(e => { if (box.th) return; setErr((e as Error).message); setTh(null); });   // a saved copy on screen stays put
  useEffect(() => { refresh(); const t = window.setInterval(() => { if (!document.hidden && !document.querySelector('[role=dialog]:not(.toast)')) { box.at = 0; refresh(); } }, 15e3), back = () => { if (!document.hidden) { box.at = 0; refresh(); } }; document.addEventListener('visibilitychange', back); addEventListener('v2msgs', back); return () => { clearInterval(t); document.removeEventListener('visibilitychange', back); removeEventListener('v2msgs', back); }; }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const msRef = useRef<HTMLDivElement>(null), both = useBoth(msRef, flow);
  useEffect(() => { if (msRef.current) msRef.current.scrollTop = msRef.current.scrollHeight; }, [sel, th, all]);
  const narrow = useNarrow(), [pm, setPm] = useState(false), chats = useKept('chats', flow), wasSel = useRef<string | null>(null);
  useLayoutEffect(() => { if (narrow && !sel && wasSel.current) cameBack(['chat-' + wasSel.current]); wasSel.current = sel; }, [sel, narrow]);   // a computer keeps the open chat lit
  // the newest message stays in view when the keyboard comes up or the box you type in grows
  useEffect(() => { const e = msRef.current; if (!e || !narrow) return; let end = true; const on = () => { end = e.scrollHeight - e.scrollTop - e.clientHeight < 60; }; e.addEventListener('scroll', on, { passive: true });
    const ro = new ResizeObserver(() => { if (end) e.scrollTop = e.scrollHeight; }); ro.observe(e); return () => { ro.disconnect(); e.removeEventListener('scroll', on); }; }, [narrow, sel]);
  if (view === 'old') return narrow ? <PhonePage label="Scheduled texts" title="Scheduled texts" onBack={() => setView('needs')}><Scheduled onBack={() => setView('needs')} bare /></PhonePage> : <Scheduled onBack={() => setView('needs')} />;
  if (th === undefined) return <Skeleton rows={8} />;
  if (!th) return <div {...stylex.props(m.empty)}>
    {err ? <><b {...stylex.props(m.emptyT)}>Messages couldn’t load</b><span {...stylex.props(m.dim)}>{err}</span><div {...stylex.props(m.row2)}><button {...stylex.props(m.grey)} onClick={() => setSetup('mac')}>Check the connection</button><button {...stylex.props(m.blue)} onClick={() => refresh(true)}>Try again</button></div></>
      : <><b {...stylex.props(m.emptyT)}>Get replies to your texts right here</b>
        <div {...stylex.props(m.row2)}><button {...stylex.props(m.big)} onClick={() => setSetup('phone')}><Icon name="phone" px={16} /><b>I have an iPhone</b><span {...stylex.props(m.dim)}>Texts and iMessages</span></button>
          <button {...stylex.props(m.big)} onClick={() => setSetup('phone')}><Icon name="phone" px={16} /><b>I have an Android</b><span {...stylex.props(m.dim)}>Texts and WhatsApp</span></button></div>
        <div {...stylex.props(m.row2)}><button {...stylex.props(m.grey)} onClick={() => setSetup('mac')}>Use a Mac instead</button><button {...stylex.props(m.grey)} onClick={() => setView('old')}>Scheduled texts</button></div></>}
    {setup === 'phone' && <PhoneSetup onClose={() => { setSetup(''); refresh(true); }} />}
    {setup === 'mac' && <MacSetup onClose={() => { setSetup(''); refresh(true); }} />}
  </div>;

  const fo = focus(), s = ms(), rows = th.map(t => ({ t, ...info(t, box.done) })), byId = Object.fromEntries(rows.map(x => [x.t.id, x]));
  const acts: { th: Thread; m: Raw; why: string }[] = []; rows.forEach(x => !x.t.read && x.forMe.forEach(mm => acts.push({ th: x.t, m: mm, why: x.t.group ? String(forMe(mm, x.t)) : (x.t.via === 'SMS' ? 'Text' : 'Direct message') })));
  acts.sort((a, b) => b.m.at - a.m.at);
  const quiet = rows.reduce((n, x) => n + x.hidden, 0), unread = rows.filter(x => !fo && x.badge > 0).length;
  const last = (x: typeof rows[number]) => x.vis[x.vis.length - 1] || x.t.msgs[x.t.msgs.length - 1];
  const kindOk = (x: typeof rows[number], k: string) => k === 'unread' ? x.badge > 0 : k === 'groups' ? !!x.t.group : k === 'leads' ? x.t.kind === 'lead' : true;
  const list = rows.filter(x => kindOk(x, f)).filter(x => { const qq = q.trim().toLowerCase(); return !qq || (x.t.name + ' ' + (x.t.lead?.address || '') + ' ' + x.vis.map(mm => mm.text).join(' ')).toLowerCase().includes(qq); })
    .sort((a, b) => ((last(b) || {}).at || 0) - ((last(a) || {}).at || 0));
  const cur = view === 'chat' && sel ? byId[sel] : null;
  // phones: the chats, or one chat (or Needs you) full width with a back button, as iMessage and WhatsApp
  const midOn = !narrow || !!cur || pm, back = () => { setPm(false); setView('needs'); setSel(null); };
  const open = (id: string) => { setView('chat'); setSel(id); setAll(false); };   // half typed words stay with their chat (ui/keep.ts)
  const markDone = (id: string) => { done(id); tick(n => n + 1); };
  const cycle = (id: string) => { const k = ['needs', 'every', 'never'], c = s.groups[id] || 'needs', nx = k[(k.indexOf(c) + 1) % 3]; msSave({ groups: { ...s.groups, [id]: nx } }); toast('Notify me: ' + MODES[nx].toLowerCase()); tick(n => n + 1); };
  async function sendMsg() { const txt = draft.trim(); if (!txt || (txt[0] === '/' && !txt.includes(' '))) return toast('Write a message first'); if (!cur) return;
    // no Mac: her own phone has to send it, so its Messages app opens with the words ready and the chat here keeps a copy
    if (!isDemo() && box.srv?.mode === 'phone') { const to = cur.t.id.replace(/^ph:/, ''); if (!/^0\d{9}$/.test(to)) return toast('No number for them, reply from the phone');
      if (desk()) return toast('Open Prospect on your phone to send this'); location.href = smsLink(to, txt); ib('phone_sent', { phone: to, text: txt, name: cur.t.name }).catch(() => {});
      cur.t.msgs.push({ who: 'me', mine: true, text: txt, at: Date.now() }); setDraft(''); return markDone(cur.t.id); }
    try { if (!isDemo()) await ib('send', { chat: cur.t.id, text: txt }); } catch (e) { return toast((e as Error).message); }
    cur.t.msgs.push({ who: 'me', mine: true, text: txt, at: Date.now() }); setDraft(''); markDone(cur.t.id); }   // the bubble rising in is the answer; a message on top of the box you're typing in only got in the way (24 Dec)
  const tps = templates.map(x => ({ n: x.name, b: x.body })).concat([{ n: 'Running late', b: 'Sorry, running about 10 minutes late. Marlowe' }, { n: 'On it', b: 'On it, I will let you know by lunch.' }]);
  const menu = draft[0] === '/' && !draft.includes(' '), hits = menu ? tps.filter(x => !draft.slice(1) || x.n.toLowerCase().includes(draft.slice(1).toLowerCase())) : [];
  const useTpl = (x: { b: string }) => { const fn = String(cur?.t.name || '').split(' ')[0]; setDraft(x.b.replace(/\{first_name\}/g, fn).replace(/\{address\}/g, cur?.t.lead?.address || 'your place')); };

  return <div {...stylex.props(m.page, !narrow && cur?.t.kind === 'lead' && cur.t.lead && m.page3, narrow && m.pageN)}>
    <nav {...stylex.props(m.left)} aria-label="Chats">
      {(!narrow || fo > 0) && <div {...stylex.props(m.lh)}><b {...stylex.props(m.lt)}>Chats</b>{fo > 0 && <><span {...stylex.props(m.fo)}>Focus until {clock(fo)}</span><button {...stylex.props(m.sm)} onClick={() => { focusEnd(); tick(n => n + 1); }}>End</button></>}</div>}
      <label {...stylex.props(m.search)}><Icon name="search" px={14} /><input type="search" placeholder="Search or find a chat" aria-label="Search chats" value={q} onChange={e => setQ(e.target.value)} {...stylex.props(m.sIn)} autoComplete="off" /></label>
      <div role="group" aria-label="Show" {...stylex.props(m.chips)}>{Object.keys(KIND).filter(k => k === 'all' || k === 'unread' || rows.some(x => kindOk(x, k))).map(k =>
        <button key={k} data-hit="" aria-pressed={f === k} {...stylex.props(m.chip, f === k && m.chipOn)} onClick={() => setF(k)}>{KIND[k]}{k === 'unread' && unread > 0 ? ` ${unread}` : ''}</button>)}</div>
      <button {...stylex.props(m.need, view === 'needs' && m.rowOn)} onClick={() => { setView('needs'); setSel(null); setPm(true); }}><Icon name="flag" /><b {...stylex.props(m.grow)}>Needs you</b><Count n={fo ? 0 : acts.length} xs={m.badge} /></button>
      <div ref={chats} {...stylex.props(m.list)}>{list.map(x => { const t = x.t, half = cur?.t.id === t.id ? '' : halfTyped('chat:' + t.id).replace(/^\/\S*$/, ''), mode = t.group ? (s.groups[t.id] || 'needs') : '', b = !fo && x.badge > 0, lm = last(x);
        return <button key={t.id} data-back={'chat-' + t.id} {...stylex.props(m.chat, cur?.t.id === t.id && m.rowOn)} onClick={() => open(t.id)} aria-current={cur?.t.id === t.id || undefined}><Av t={t} />
          <span {...stylex.props(m.cb)}><span {...stylex.props(m.ct)}><b {...stylex.props(m.grow, b && m.bold)}><Marked t={t.name} q={q} /></b>{lm && <time data-tip={onDay(new Date(lm.at).toISOString())} {...stylex.props(m.time, b && m.timeOn)}>{wt(lm.at)}</time>}</span>
            <span {...stylex.props(m.ct)}><span {...stylex.props(m.pv)}>{half ? <><b {...stylex.props(m.half)}>Draft</b> {half}</> : <Marked q={q} t={lm ? (lm.mine ? 'You: ' : t.group ? String(lm.who).split(' ')[0] + ': ' : '') + lm.text : (t.members || t.via || '')} />}</span>
              {mode === 'never' && <span {...stylex.props(m.dim)} role="img" aria-label="Muted"><Icon name="ban" px={14} /></span>}<Count n={b ? x.badge : 0} xs={m.badge} label={`${x.badge} for you`} /></span></span></button>; })}
        {!list.length && <span {...stylex.props(m.note)}>{q ? 'No chats match that' : f === 'unread' ? 'Nothing unread' : 'No chats here yet'}</span>}</div>
      <button {...stylex.props(m.need)} onClick={() => setView('old')}><Icon name="clock" /><span {...stylex.props(m.grow)}>Scheduled texts</span></button>
      <button {...stylex.props(m.need)} onClick={() => setPpl(true)}><Icon name="users" /><span {...stylex.props(m.grow)}>Agents and others</span></button>{ppl && <PeopleSheet onClose={() => setPpl(false)} />}
    </nav>
    {midOn && (() => {
      const needs = <div {...stylex.props(m.ms, narrow && m.msList)}>{fo ? <span {...stylex.props(m.note)}>{acts.length} waiting until focus ends</span> : acts.length ? acts.map((a, i) => <button key={i} {...stylex.props(m.act)} onClick={() => open(a.th.id)}>
            <Av t={a.th.group ? { name: a.m.who } : a.th} /><span {...stylex.props(m.cb)}><span {...stylex.props(m.ct)}><b>{a.m.who}</b><span {...stylex.props(m.dim)}>{a.th.group ? a.th.name + ', ' : ''}{clock(a.m.at)}</span>{a.th.group && <span {...stylex.props(m.why)}>{a.why}</span>}</span><span {...stylex.props(m.pv)}>{a.m.text}</span></span></button>)
          : <span {...stylex.props(m.note)}>All caught up</span>}
          {quiet > 0 && <span {...stylex.props(m.note)}>{quiet} group message{quiet === 1 ? '' : 's'} kept quiet</span>}</div>;
      if (!cur) return narrow ? <PhonePage label="Needs you" title="Needs you" onBack={back}>{needs}</PhonePage> : <section {...stylex.props(m.mid)} aria-label="Needs you"><div {...stylex.props(m.hd)}><h2 {...stylex.props(m.h2)}>Needs you</h2></div>{needs}</section>;
      const t = cur.t, mode = t.group ? (s.groups[t.id] || 'needs') : '', filt = t.group && !all && mode !== 'every', ph = t.kind === 'lead' && t.lead?.phone;
          const out: React.ReactNode[] = []; let hid = 0, prev: Raw | null = null, pday = ''; const flush = () => { if (hid) { out.push(<div key={'h' + out.length} {...stylex.props(m.day)}><button {...stylex.props(m.sm)} onClick={() => setAll(true)}>{hid} message{hid === 1 ? '' : 's'} hidden, show</button></div>); hid = 0; prev = null; } };
          cur.vis.forEach((mm, i) => { const why = t.group ? forMe(mm, t) : false, dk = new Date(mm.at).toDateString();
            if (dk !== pday) { flush(); out.push(<div key={'d' + i} {...stylex.props(m.day)}><span data-tip={onDay(new Date(mm.at).toLocaleDateString('en-CA'))} {...stylex.props(m.dayChip)}>{dayChip(mm.at)}</span></div>); pday = dk; prev = null; }
            if (filt && !mm.mine && !why) { hid++; return; } flush();
            const first = !prev || prev.mine !== mm.mine || prev.who !== mm.who || mm.at - prev.at > 6e5; prev = mm;
            out.push(<div key={i} {...stylex.props(m.bu, mm.mine && m.buMe, first && m.buFirst)}>{t.group && !mm.mine && (first ? <Av t={{ name: mm.who }} small /> : <span {...stylex.props(m.avSp)} />)}
              <div {...stylex.props(m.bb, mm.mine ? m.bbMe : m.bbTh, first && (mm.mine ? m.tailMe : m.tailTh), !!why && m.bbTag)}>{t.group && !mm.mine && first && <b {...stylex.props(m.who)}>{mm.who}</b>}{why && t.group && <span {...stylex.props(m.why)}>{why}</span>}
                {mm.replyMine && <span {...stylex.props(m.reply)}><b>You</b> {mm.replyMine}</span>}<span {...stylex.props(m.tx)}>{mm.text}</span><span data-tip={onDay(new Date(mm.at).toISOString())} {...stylex.props(m.tm)}>{hhmm(mm.at)}</span></div></div>); });
          flush();
          const about = t.group ? t.members : t.kind === 'lead' && t.lead ? [t.lead.stage, t.via].filter(Boolean).join(', ') : t.via, bell = `Notifications for this group: ${MODES[mode]}. Click to change.`;
          const head = <button {...stylex.props(m.hw)} onClick={() => t.lead?.id && onLead(+t.lead.id)} disabled={!t.lead?.id}><Av t={t} mid={narrow} /><span {...stylex.props(m.hwT)}><h2 {...stylex.props(m.h2, narrow && m.ell)}>{t.name}</h2><span {...stylex.props(m.dim, narrow && m.ell)}>{about}</span></span></button>;
          const stream = <div ref={both} data-scene={t.id} data-from="below" {...stylex.props(m.ms, narrow && m.msN)}>{out}{cur.waiting > 0 && <span {...stylex.props(m.note)}>{cur.waiting} more at the next delivery</span>}</div>;
          const box2 = <div {...stylex.props(m.cp, narrow && m.cpN)}>{menu && <div ref={exits.pop} style={UP} {...stylex.props(m.menu, mo.pop)} role="menu">{hits.length ? hits.map((x, i) => <button key={i} role="menuitem" {...stylex.props(m.mi)} onClick={() => useTpl(x)}><b>{x.n}</b><span {...stylex.props(m.dim)}>{x.b}</span></button>) : <span {...stylex.props(m.note)}>No template called that</span>}</div>}
              <button data-hit="" {...stylex.props(m.tile)} aria-label="Templates" data-tip="Templates" onClick={() => setDraft(menu ? '' : '/')}><Icon name="plus" /></button>
              <textarea {...stylex.props(m.in)} rows={1} placeholder="Type a message" aria-label={'Message to ' + t.name} value={draft} onChange={e => setDraft(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && (matchMedia('(min-width:900px)').matches || e.metaKey || e.ctrlKey)) { e.preventDefault(); sendMsg(); } }} />
              <button data-hit="" {...stylex.props(m.tile, m.send)} aria-label="Send" data-tip="Send" onMouseDown={e => { if (narrow) e.preventDefault(); }} onClick={sendMsg}><Icon name="send" /></button></div>;   // the keyboard stays up after sending on a phone
          if (narrow) return <PhonePage label="Conversation" title={head} onBack={back} still foot={box2} actions={<>
              {ph && <a {...stylex.props(m.barA)} href={'tel:' + digits(ph)} aria-label={'Call ' + t.name}><Icon name="phone" px={20} /></a>}
              {t.group && <BarButton icon={mode === 'never' ? 'ban' : 'flag'} label={bell} on={mode === 'every'} onClick={() => cycle(t.id)} />}
              {cur.badge > 0 && <BarButton icon="check" label="Mark done" onClick={() => markDone(t.id)} />}</>}>{stream}</PhonePage>;
          return <section {...stylex.props(m.mid)} aria-label="Conversation"><div {...stylex.props(m.hd)}>{head}
              <span {...stylex.props(m.grow)} />{ph && <a {...stylex.props(m.tile)} href={'tel:' + digits(ph)} aria-label={'Call ' + t.name} data-tip="Call"><Icon name="phone" /></a>}
              {t.group && <button {...stylex.props(m.tile)} onClick={() => cycle(t.id)} data-tip="Notifications for this group" aria-label={bell}><Icon name={mode === 'never' ? 'ban' : 'flag'} /></button>}
              {cur.badge > 0 && <button {...stylex.props(m.tile)} onClick={() => markDone(t.id)} data-tip="Mark done" aria-label="Mark done"><Icon name="check" /></button>}</div>
            {stream}{box2}</section>; })()}
    {!narrow && cur?.t.kind === 'lead' && cur.t.lead && <aside {...stylex.props(m.side)} aria-label="Lead details">
      <div {...stylex.props(m.card)}><span {...stylex.props(m.av, m.avBig, m[hue(cur.t.name)], m['a_' + hue(cur.t.name) as 'a_lead'])} aria-hidden="true">{ini(cur.t.name)}</span><b {...stylex.props(m.cardName)}>{cur.t.lead.name || cur.t.name}</b><span {...stylex.props(m.dim)}>{cur.t.lead.stage}</span>
        <div {...stylex.props(m.acts)}>{cur.t.lead.phone && <a {...stylex.props(m.actT)} href={'tel:' + digits(cur.t.lead.phone)}><Icon name="phone" px={16} /><span>Call</span></a>}
          {cur.t.lead.id && <button {...stylex.props(m.actT)} onClick={() => onLead(+cur.t.lead!.id)}><Icon name="user" px={16} /><span>Lead</span></button>}</div></div>
      <div {...stylex.props(m.facts)}>{([['Address', cur.t.lead.address], ['Next step', cur.t.lead.next], ['Phone', fmtPh(cur.t.lead.phone || '')], ['OK to message', cur.t.lead.ok]] as [string, string][]).filter(x => x[1]).map(([k, v]) => <div key={k} {...stylex.props(m.fact)}><span {...stylex.props(m.dim)}>{k}</span><span>{v}</span></div>)}</div></aside>}
  </div>;
}

// Scheduled texts (index.html viewMessages, markSent, cancelMsg)
const ST: Record<string, [string, string]> = { scheduled: ['Scheduled', 'later'], ready: ['Ready to send', 'win'], awaiting_sms_setup: ['Ready to send', 'win'], sent: ['Sent', 'win'], failed: ['Failed', 'bad'], failed_no_phone: ['No phone', 'bad'], cancelled: ['Cancelled', 'none'], cancelled_opted_out: ['Opted out', 'bad'] };
// the Messages tab went (Hayden, 29 Dec): these are reached from Settings, Scheduled and sent texts
export const ScheduledTexts = ({ onBack }: { onBack: () => void }) => <Scheduled onBack={onBack} />;
function Scheduled({ onBack, bare }: { onBack: () => void; bare?: boolean }) {
  const [rows, setRows] = useState<Raw[] | null>(null);
  const load2 = () => (isDemo() ? Promise.resolve({ rows: [] }) : send('messages', {})).then(r => setRows(r.rows || [])).catch(e => { toast((e as Error).message); setRows([]); });
  useEffect(() => { load2(); }, []);
  const markSent = async (id: number) => { try { await send('mark_sent', { id }); toast('Marked as sent'); load2(); } catch (e) { toast((e as Error).message); } };
  const cancel = async (id: number) => { try { await send('cancel_message', { id }); toast('Message cancelled'); load2(); } catch (e) { toast((e as Error).message); } };
  const fmt = (d: string) => new Date(d).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  return <div {...stylex.props(m.old)}>
    {!bare && <h2 {...stylex.props(m.h2, m.oldHd)}><Back onClick={onBack} label="Back to Settings">{isNext() ? 'Settings' : 'Scheduled texts'}</Back></h2>}
    {rows === null ? <Skeleton rows={4} /> : !rows.length ? <span {...stylex.props(m.note)}>No messages yet</span> : rows.map(x => { const p = x.properties || {}, st = ST[x.status] || [x.status, 'none'];
      return <div key={x.id} {...stylex.props(m.sch)}><div {...stylex.props(m.ct)}><b {...stylex.props(m.grow)}>{p.owner_name || 'Owner unknown'}</b><span {...stylex.props(m.dim)}>{fmt(x.send_at)}</span></div>
        <span {...stylex.props(m.dim)}>{[[p.house_number, p.street].filter(Boolean).join(' '), p.suburb].filter(Boolean).join(', ')}</span><span {...stylex.props(m.tx)}>{x.body}</span>
        <div {...stylex.props(m.ct)}><span {...stylex.props(m.stTag, m[st[1] as 'win'])}>{st[0]}</span><span {...stylex.props(m.grow)} />
          {['scheduled', 'ready'].includes(x.status) && <button {...stylex.props(m.sm)} onClick={() => cancel(x.id)}>Cancel</button>}
          {x.status === 'ready' && (p.phone ? <a {...stylex.props(m.sm, m.smBlue)} href={smsLink(p.phone, x.body)} onClick={() => setTimeout(() => markSent(x.id), 1500)}>Send</a> : <span {...stylex.props(m.dim)}>No phone yet</span>)}</div></div>; })}
  </div>;
}

// Connect your phone (js/19 phoneSetup): get a link, copy it, follow the steps; the box turns green on the first message
// the code on a computer opens phone.html on the phone, with the link's key in it (js/19 page)
const phonePage = (kind: string, u: string) => { const b = new URL('../', location.href).href, k = (String(u).match(/[?&]p=(\w+)/) || [])[1] || ''; return b + 'phone.html#' + new URLSearchParams({ t: kind, k }); };
export function PhoneSetup({ onClose }: { onClose: () => void }) {
  const [kind, setKind] = useState<'' | 'iphone' | 'android'>(''), [url, setUrl] = useState(''), [last, setLast] = useState<Raw | null>(null), [askNode, ask] = useAsk();
  useEffect(() => { if (!kind || isDemo()) return; let gone = false;
    ib('phone_setup', { kind }).then(async r => { if (gone) return; setUrl(r.url); try { await navigator.clipboard.writeText(r.url); } catch { /* copy by hand */ } }).catch(e => toast((e as Error).message));
    const t0 = Date.now(), iv = window.setInterval(async () => { if (Date.now() - t0 > 20 * 60e3) return clearInterval(iv); try { const d = await ib('load'); if (d.phone?.last) setLast(d.phone); } catch { /* next time */ } }, 5000);
    return () => { gone = true; clearInterval(iv); }; }, [kind]);
  const off = async () => { if (!(await ask('Stop messages coming in from your phone?', 'Turn off'))) return; try { await ib('phone_off'); } catch (e) { return toast((e as Error).message); } toast('Turned off'); onClose(); };
  if (!kind) return <Sheet title="Connect your phone" onClose={onClose}>
    <Two n={1} {...stylex.props(m.row2)}><B k="row" {...stylex.props(m.big)} onClick={() => setKind('iphone')}><Tile><Icon name="phone" px={16} /></Tile><b>iPhone</b><Bit as="span" c="np-end" {...stylex.props(m.dim)}>Texts and iMessages</Bit></B>
      <B k="row" {...stylex.props(m.big)} onClick={() => setKind('android')}><Tile><Icon name="phone" px={16} /></Tile><b>Android</b><Bit as="span" c="np-end" {...stylex.props(m.dim)}>Texts and WhatsApp</Bit></B></Two></Sheet>;
  const f = kind === 'android' ? 'android' : 'iphone';
  return <Sheet title={kind === 'iphone' ? 'Connect your iPhone' : 'Connect your Android'} onClose={onClose} onBack={() => setKind('')}>
    {desk() && url && <Bit c="np-qr" {...stylex.props(m.qrRow)}><QR text={phonePage(kind, url)} /><b>Scan with your phone</b></Bit>}
    {kind === 'android' && <video {...stylex.props(m.video)} src={`../media/phone-${f}.mp4?v=3`} poster={`../media/phone-${f}.jpg?v=3`} autoPlay muted playsInline controls />}
    {kind === 'iphone' ? <Bit as="ol" c="np-ul" {...stylex.props(m.steps)}><li>In Shortcuts, tap Automation, then +, then Message.</li><li>Tap Message Contains and type one space. Choose Run Immediately, then Next.</li><li>Tap New Blank Automation and add Get Contents of URL. Paste your link as the URL.</li>
        <li>Tap the arrow. Set Method to POST and Request Body to JSON.</li><li>Add a Text field called app with the value iphone.</li><li>Add a Text field called from: Shortcut Input, then tap it and pick Sender.</li><li>Add a Text field called text: Shortcut Input, then tap it and pick Content.</li><li>Press play, tap Always Allow, then Done.</li></Bit>
      : <Bit as="ol" c="np-ul" {...stylex.props(m.steps)}><li>Get Message487 and open it.</li><li>Paste your link. The token is the word prospect.</li><li>Leave the phone as it is: it works in the background.</li></Bit>}
    <Foot {...stylex.props(m.row2)}><B k="no" {...stylex.props(m.grey)} onClick={async () => { if (url) { try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch { toast(url); } } }}>Copy my link again</B>
      {kind === 'android' && <Bit as="a" c="np-b np-go" {...stylex.props(m.blue, m.linkBtn)} href="https://github.com/andre487/AndroidMessage487/releases/latest/download/message487.apk" target="_blank" rel="noopener">Get Message487</Bit>}</Foot>
    <Bit c="np-n" {...stylex.props(m.status, !!last && m.statusOn)} role="status">{last ? `Connected. Last heard from your phone ${clock(Date.parse(last.last))}.` : 'Waiting for the first message…'}</Bit>
    <Foot only><B k="del" {...stylex.props(m.grey)} onClick={off}>Turn this off</B></Foot>{askNode}</Sheet>;
}
// People who aren't leads but whose messages should come in: other agents, solicitors (29 Dec)
function PeopleSheet({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<Raw[] | null>(isDemo() ? [] : null), [name, setName] = useState(''), [phone, setPhone] = useState(''), [busy, setBusy] = useState(false), [askNode, ask] = useAsk();
  useEffect(() => { if (!isDemo()) ib('people').then(r => setRows(r.rows || [])).catch(e => { toast((e as Error).message); setRows([]); }); }, []);
  const add = async () => { if (!name.trim()) return toast('Add their name'); if (!/^0\d{9}$/.test(digits(phone))) return toast('Add their full phone number'); setBusy(true);
    try { setRows(isDemo() ? [...(rows || []), { id: Date.now(), name, phone: digits(phone) }] : (await ib('person_add', { name: name.trim(), phone })).rows); setName(''); setPhone(''); } catch (e) { toast((e as Error).message); } setBusy(false); };
  const drop = async (x: Raw) => { if (!(await ask(`Stop messages from ${x.name}?`, 'Remove'))) return; try { setRows(isDemo() ? (rows || []).filter(r => r.id !== x.id) : (await ib('person_remove', { id: x.id })).rows); } catch (e) { toast((e as Error).message); } };
  return <Sheet title="Agents and others" onClose={onClose}>
    <In {...stylex.props(m.input)} placeholder="Name" aria-label="Name" hint="As it's saved in the phone" autoComplete="off" value={name} onChange={e => setName(e.target.value)} />
    <In {...stylex.props(m.input)} type="tel" placeholder="Mobile" aria-label="Mobile" autoComplete="off" value={phone} onChange={e => setPhone(e.target.value)} />
    <Foot cancel={onClose} {...stylex.props(m.row2)}><B k="go" {...stylex.props(m.blue)} disabled={busy} onClick={add}>Add</B></Foot>
    {(rows || []).map(x => <SheetRow key={x.id} icon="user" tone="plain" title={x.name} sub={fmtPh(x.phone)} onClick={() => drop(x)} />)}{askNode}</Sheet>;
}
// Connect your Mac (js/15 set15Mac): BlueBubbles server address and password, kept on the server
export function MacSetup({ onClose }: { onClose: () => void }) {
  const on = !!box.srv?.connected, [u, setU] = useState(''), [p, setP] = useState(''), [busy, setBusy] = useState(false);
  const save = async () => { if (!u.trim() || !p) return toast('Add the address and the password'); setBusy(true);
    try { const r = await ib('setup', { url: u.trim(), pass: p }); toast(r.hook_ok ? `Connected to your Mac${r.synced ? ', ' + r.synced.messages + ' messages from the last week' : ''}` : 'Connected. One more step to get messages instantly, see Connect your Mac in Settings'); box.th = null; box.at = 0; onClose(); }
    catch (e) { setBusy(false); toast((e as Error).message); } };
  const dis = async () => { try { await ib('disconnect'); } catch (e) { return toast((e as Error).message); } box.th = null; box.srv = null; toast('Disconnected'); onClose(); };
  return <Sheet title="Connect your Mac" onClose={onClose}>
    {on && <Bit c="np-n" {...stylex.props(m.status, m.statusOn)}>Connected{box.srv?.last_hook ? `. Last message arrived ${clock(Date.parse(box.srv.last_hook))}` : ''}</Bit>}
    <In {...stylex.props(m.input)} type="url" placeholder="Server address" aria-label="Server address" autoComplete="off" value={u} onChange={e => setU(e.target.value)} />
    <In {...stylex.props(m.input)} type="password" placeholder="Password" aria-label="Password" autoComplete="off" value={p} onChange={e => setP(e.target.value)} />
    <Foot cancel={onClose} {...stylex.props(m.row2)}>{on && <B k="no" {...stylex.props(m.grey)} onClick={dis}>Disconnect</B>}{box.srv?.hook_url && <B k="no" {...stylex.props(m.grey)} onClick={() => navigator.clipboard.writeText(box.srv!.hook_url).then(() => toast('Copied'))}>Copy webhook address</B>}
      <B k="go" {...stylex.props(m.blue)} disabled={busy} onClick={save}>{busy ? 'Connecting…' : 'Save and test'}</B></Foot></Sheet>;
}

const m = stylex.create({
  qrRow: { display: 'flex', alignItems: 'center', gap: space.s4, padding: space.s4, backgroundColor: color.surface, fontSize: size.sm },
  page: { display: 'grid', gridTemplateColumns: '340px minmax(0,1fr)', gap: '2px', height: '100%', minHeight: 0, backgroundColor: color.line },
  page3: { gridTemplateColumns: '340px minmax(0,1fr) 280px' },
  pageN: { gridTemplateColumns: 'minmax(0,1fr)' },
  // phones: the list and the chat are pages of their own, the chat runs edge to edge like the phone's own messages app
  msN: { paddingInline: space.s4, paddingBlock: space.s4 }, msList: { padding: 0, gap: 0, overflowY: 'visible' }, cpN: { backgroundColor: color.bg, paddingBlock: space.s3, paddingInline: space.s4 },
  hwT: { minWidth: 0, display: 'block' }, ell: { display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }, avMid: { width: '34px', height: '34px', fontSize: size.xs },
  barA: { width: '44px', height: '44px', display: 'grid', placeItems: 'center', color: color.text1 },
  oldHd: { display: 'flex', alignItems: 'center', height: '44px', paddingInline: space.s5 },
  left: { display: 'flex', flexDirection: 'column', gap: '2px', minHeight: 0, backgroundColor: color.bg },
  lh: { display: 'flex', alignItems: 'center', gap: space.s3, height: '44px', paddingInline: space.s5, flexShrink: 0 },
  lt: { flexGrow: 1, fontSize: size.md }, fo: { color: color.accentText, fontSize: size.sm },
  search: { display: 'flex', alignItems: 'center', gap: space.s3, height: { default: '36px', '@media (max-width: 700px)': '40px' }, marginInline: { default: space.s4, '@media (max-width: 700px)': space.s5 }, marginTop: { default: space.s2, '@media (max-width: 700px)': space.s4 }, marginBottom: { default: space.s2, '@media (max-width: 700px)': space.s4 }, paddingInline: space.s4, borderRadius: '18px', backgroundColor: color.surface, color: color.text3, flexShrink: 0 },
  sIn: { flexGrow: 1, minWidth: 0, height: '100%', borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.md, fontFamily: 'inherit' },
  chips: { display: 'flex', gap: { default: space.s2, '@media (max-width: 700px)': space.s1 }, paddingInline: { default: space.s4, '@media (max-width: 700px)': space.s5 }, paddingBottom: { default: space.s3, '@media (max-width: 700px)': space.s2 }, flexShrink: 0 },
  chip: { height: { default: '30px', '@media (max-width: 700px)': '32px' }, paddingInline: { default: space.s4, '@media (max-width: 700px)': '11px' }, borderWidth: 0, borderRadius: { default: '15px', '@media (max-width: 700px)': '18px' }, backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': 'transparent' }, color: { default: color.text2, '@media (max-width: 700px)': color.text3 }, fontSize: size.sm, fontWeight: { default: 600, '@media (max-width: 700px)': 500 }, cursor: 'pointer', fontFamily: 'inherit' },
  chipOn: { backgroundColor: { default: color.accent, ':hover': color.accent, '@media (max-width: 700px)': color.raised }, color: { default: color.onColour, '@media (max-width: 700px)': color.text1 } },
  need: { display: 'flex', alignItems: 'center', gap: { default: space.s3, '@media (max-width: 700px)': space.s4 }, height: { default: '44px', '@media (max-width: 700px)': '48px' }, paddingInline: space.s5, borderWidth: 0, borderBottomWidth: { default: 0, '@media (max-width: 700px)': '1px' }, borderBottomStyle: 'solid', borderBottomColor: color.line, backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': color.bg }, color: color.text1, fontSize: size.md, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 },
  list: { flexGrow: 1, minHeight: 0, overflowY: 'auto', overscrollBehaviorY: 'contain', display: 'flex', flexDirection: 'column', gap: { default: '2px', '@media (max-width: 700px)': 0 } },
  chat: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: { default: '64px', '@media (max-width: 700px)': '68px' }, paddingInline: space.s5, borderWidth: 0, borderBottomWidth: { default: 0, '@media (max-width: 700px)': '1px' }, borderBottomStyle: 'solid', borderBottomColor: color.line, backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': color.bg }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 },
  rowOn: { backgroundColor: { default: color.selected, ':hover': color.selected, '@media (max-width: 700px)': color.bg } },
  cb: { display: 'flex', flexDirection: 'column', gap: space.s1, minWidth: 0, flexGrow: 1 },
  ct: { display: 'flex', alignItems: 'center', gap: space.s3, minWidth: 0 },
  grow: { flexGrow: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  bold: { fontWeight: 600 }, block: { display: 'block' },
  time: { fontSize: size.xs, color: color.text3, flexShrink: 0 }, timeOn: { color: { default: color.accentText, '@media (max-width: 700px)': color.text3 }, fontWeight: { default: 600, '@media (max-width: 700px)': 400 } },
  pv: { flexGrow: 1, minWidth: 0, fontSize: size.sm, color: color.text2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  half: { color: color.accentText, fontWeight: 600 },
  badge: { minWidth: { default: '20px', '@media (max-width: 700px)': '18px' }, height: { default: '20px', '@media (max-width: 700px)': '18px' }, paddingInline: { default: '6px', '@media (max-width: 700px)': '5px' }, borderRadius: '10px', display: 'grid', placeItems: 'center', backgroundColor: color.accent, color: color.onColour, fontSize: size.xs, fontWeight: 600, flexShrink: 0, boxSizing: 'border-box' },
  av: { width: '44px', height: '44px', borderRadius: '50%', display: 'grid', placeItems: 'center', flexShrink: 0, color: color.onColour, fontSize: size.sm, fontWeight: 600 },
  avBig: { width: '72px', height: '72px', fontSize: size.xl },
  buFirst: { marginTop: space.s3 }, buMe: { alignSelf: 'flex-end' },
  tailMe: { borderTopRightRadius: '4px' }, tailTh: { borderTopLeftRadius: '4px' },
  card: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: space.s2, paddingTop: space.s4 },
  cardName: { fontSize: size.xl, textAlign: 'center' },
  acts: { display: 'flex', gap: space.s3, marginTop: space.s3 },
  actT: { width: '72px', height: '56px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px', borderWidth: 0, borderRadius: '12px', backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontSize: size.xs, fontWeight: 600, textDecoration: 'none', cursor: 'pointer', fontFamily: 'inherit' },
  facts: { display: 'flex', flexDirection: 'column', gap: space.s3, padding: space.s4, borderRadius: '12px', backgroundColor: color.surface },
  avSm: { width: '28px', height: '28px', fontSize: { default: '11px', '@media (max-width: 700px)': '12px' } }, avSp: { width: '28px', flexShrink: 0 },
  avG: { backgroundColor: { default: color.raised2, '@media (max-width: 700px)': color.surface }, color: color.text2 },
  // phones (25 Dec): a dark tile with the letters in their colour, like the icons in Settings, so a list of names isn't a row of bright balls
  a_lead: { backgroundColor: { default: color.lead, '@media (max-width: 700px)': color.surface }, color: { default: color.onColour, '@media (max-width: 700px)': color.leadText } }, a_win: { backgroundColor: { default: color.win, '@media (max-width: 700px)': color.surface }, color: { default: color.onColour, '@media (max-width: 700px)': color.winText } }, a_later: { backgroundColor: { default: color.later, '@media (max-width: 700px)': color.surface }, color: { default: color.onColour, '@media (max-width: 700px)': color.laterText } }, a_nothing: { backgroundColor: { default: color.nothing, '@media (max-width: 700px)': color.surface }, color: { default: color.onColour, '@media (max-width: 700px)': color.nothingText } }, a_bad: { backgroundColor: { default: color.bad, '@media (max-width: 700px)': color.surface }, color: { default: color.onColour, '@media (max-width: 700px)': color.badText } }, a_none: { backgroundColor: { default: color.none, '@media (max-width: 700px)': color.surface }, color: { default: color.onColour, '@media (max-width: 700px)': color.noneText } },
  lead: { backgroundColor: color.lead }, win: { backgroundColor: color.win }, later: { backgroundColor: color.later }, nothing: { backgroundColor: color.nothing }, bad: { backgroundColor: color.bad }, none: { backgroundColor: color.none },
  mid: { display: 'flex', flexDirection: 'column', minHeight: 0, minWidth: 0, backgroundColor: color.bg },
  hd: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '64px', paddingInline: space.s5, backgroundColor: color.surface, flexShrink: 0 },
  hw: { minWidth: 0, display: 'flex', alignItems: 'center', gap: space.s4, padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' },
  h2: { margin: 0, fontSize: size.md, fontWeight: 600 },
  tile: { width: '40px', height: '40px', borderRadius: '50%', display: 'grid', placeItems: 'center', borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, cursor: 'pointer', flexShrink: 0 },
  send: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  ms: { flexGrow: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px', paddingBlock: space.s5, paddingInline: space.s6 },
  act: { display: 'flex', alignItems: 'center', gap: space.s4, minHeight: { default: '64px', '@media (max-width: 700px)': '68px' }, paddingInline: { default: space.s4, '@media (max-width: 700px)': space.s5 }, borderWidth: 0, borderBottomWidth: { default: 0, '@media (max-width: 700px)': '1px' }, borderBottomStyle: 'solid', borderBottomColor: color.line, borderRadius: { default: '12px', '@media (max-width: 700px)': 0 }, backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': color.bg }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0 },
  why: { fontSize: size.xs, fontWeight: 600, color: color.accentText },
  day: { display: 'flex', justifyContent: 'center', paddingBlock: space.s2 },
  dayChip: { paddingInline: space.s4, height: '26px', borderRadius: '13px', display: 'grid', placeItems: 'center', backgroundColor: color.raised, color: color.text2, fontSize: size.xs, fontWeight: 600 },
  bu: { display: 'flex', alignItems: 'flex-end', gap: space.s3, maxWidth: { default: '65%', '@media (max-width: 700px)': '80%' } },
  bb: { position: 'relative', display: 'flex', flexDirection: 'column', gap: '2px', paddingBlock: '7px', paddingInline: '12px', borderRadius: '18px', fontSize: size.md, lineHeight: 1.35 },
  bbMe: { backgroundColor: color.accent, color: color.onColour }, bbTh: { backgroundColor: color.raised, color: color.text1 }, bbTag: { boxShadow: `inset 0 0 0 2px ${color.accentText}` },
  who: { fontSize: size.xs, color: color.accentText },
  reply: { fontSize: size.xs, opacity: 0.8, borderLeftWidth: '2px', borderLeftStyle: 'solid', borderLeftColor: 'currentColor', paddingLeft: space.s3 },
  tx: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }, tm: { fontSize: size.xs, opacity: 0.65, alignSelf: 'flex-end' },
  cp: { position: 'relative', display: 'flex', alignItems: 'flex-end', gap: space.s3, paddingBlock: space.s4, paddingInline: space.s5, backgroundColor: color.surface, flexShrink: 0 },
  in: { flexGrow: 1, minHeight: '40px', maxHeight: '132px', fieldSizing: 'content', resize: 'none', paddingBlock: '9px', paddingInline: space.s5, borderWidth: 0, borderRadius: '20px', outline: 'none', backgroundColor: color.raised, color: color.text1, fontSize: size.md, fontFamily: 'inherit', lineHeight: 1.4, boxSizing: 'border-box' },
  menu: { position: 'absolute', left: space.s5, right: space.s5, bottom: '100%', maxHeight: '260px', overflowY: 'auto', backgroundColor: color.raised, borderRadius: '12px', display: 'flex', flexDirection: 'column' },
  mi: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: space.s1, paddingBlock: space.s3, paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.raised2 }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit' },
  side: { display: 'flex', flexDirection: 'column', gap: space.s4, padding: space.s5, backgroundColor: color.bg, overflowY: 'auto' },
  fact: { display: 'flex', flexDirection: 'column', gap: space.s1, fontSize: size.md },
  dim: { color: color.text3, fontSize: size.sm },
  note: { color: color.text3, fontSize: size.sm, padding: space.s4, textAlign: 'center' },
  empty: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: space.s4, padding: space.s5, maxWidth: '640px' }, emptyT: { fontSize: size.md },
  row2: { display: 'flex', gap: '2px', width: '100%' },
  big: { flex: '1 1 0', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: space.s2, padding: space.s5, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', fontSize: size.md },
  grey: { flex: '1 1 0', height: '44px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  blue: { flex: '1 1 0', height: '44px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  fixed: { flex: 'none' },
  linkBtn: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s3, textDecoration: 'none' },
  sm: { height: { default: '32px', '@media (max-width: 700px)': '40px' }, paddingInline: space.s4, borderWidth: 0, borderRadius: { default: '16px', '@media (max-width: 700px)': '20px' }, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', display: 'inline-flex', alignItems: 'center', textDecoration: 'none' },
  smBlue: { backgroundColor: { default: color.accent, ':hover': color.accentHover }, color: color.onColour },
  old: { display: 'flex', flexDirection: 'column', gap: '2px', maxWidth: '760px' },
  sch: { display: 'flex', flexDirection: 'column', gap: space.s2, padding: space.s5, backgroundColor: color.surface },
  stTag: { paddingInline: space.s3, height: '22px', display: 'grid', placeItems: 'center', color: color.onColour, fontSize: size.xs, fontWeight: 600 },
  video: { width: '100%', maxHeight: '360px', backgroundColor: color.surface },
  steps: { margin: 0, paddingBlock: space.s3, paddingLeft: space.s7, paddingRight: space.s4, backgroundColor: color.surface, fontSize: size.sm, lineHeight: 1.6 },
  status: { minHeight: '44px', display: 'flex', alignItems: 'center', paddingInline: space.s4, backgroundColor: color.surface, color: color.text2, fontSize: size.sm },
  statusOn: { backgroundColor: color.win, color: color.onColour },
  input: { height: '44px', paddingInline: space.s4, borderWidth: 0, outline: 'none', backgroundColor: color.surface, boxShadow: { default: 'none', ':focus': `inset 3px 0 0 ${color.accent}` }, color: color.text1, fontSize: size.md, fontFamily: 'inherit' },
});
