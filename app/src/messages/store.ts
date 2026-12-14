// Messages (js/15-inbox.js): one inbox for texts and iMessages, built to be checked a few times a day, not watched.
// Chats come from the inbox function (a linked phone or BlueBubbles on a Mac). New messages are held back until the next
// delivery time; group chats only count when something is for Marlowe; focus hides everything until it ends.
// Settings are kept on the device under the current app's key (dp_msgset) and on the server (prefs), so both match.
import { isDemo, send, type Raw } from '../live';
import { keep, snap, wipe } from '../sync';
import { people } from '../calls/logic';

const KEY = 'dp_msgset';
export const DEF = { deliver: 'three', times: ['09:00', '12:30', '16:00'], urgent: true, focusLen: 60, autoFocus: true, focusUrgent: true,
  rules: { tag: true, name: true, reply: true, all: true, words: false } as Record<string, boolean>, names: ['Marlowe', 'Marl'], words: ['appraisal', 'listing', 'urgent'], groups: {} as Record<string, string> };
export type Set15 = typeof DEF;
export function ms(): Set15 { let o: Raw = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* none */ } return { ...DEF, ...o, rules: { ...DEF.rules, ...(o.rules || {}) } }; }
export function msSave(patch: Partial<Set15>) { const o: Raw = { ...ms(), ...patch }; delete o.bbUrl; delete o.bbPass; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* full */ }
  if (!isDemo()) ib('prefs', { prefs: o }).catch(() => {}); return o as Set15; }
export const ib = (action: string, body: Raw = {}) => send(action, body, { fn: 'inbox' });
const ls = (k: string, v?: string | number) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, String(v)); } catch { /* private */ } return null; };

// ---- delivery times and focus ----
const hm = (s: string) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
export const t15 = (v: string) => { const m = hm(v), h = Math.floor(m / 60), mm = m % 60; return `${h % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`; };
export function slots() { const s = ms(); if (s.deliver === 'hourly') return Array.from({ length: 11 }, (_, i) => String(8 + i).padStart(2, '0') + ':00'); return (s.times || []).slice().sort((a, b) => hm(a) - hm(b)); }
export function lastSlot(now = new Date()) { const s = ms(); if (s.deliver === 'live') return now.getTime();
  const mins = now.getHours() * 60 + now.getMinutes(), sl = slots(); let t: string | null = null; sl.forEach(x => { if (hm(x) <= mins) t = x; });
  const d = new Date(now); if (t == null) { d.setDate(d.getDate() - 1); t = sl[sl.length - 1] || '00:00'; }
  d.setHours(Math.floor(hm(t) / 60), hm(t) % 60, 0, 0); return Math.max(d.getTime(), +(ls('dp_deliv') || 0)); }
export function focus() { const u = +(ls('dp_focus') || 0); if (u && u < Date.now()) { ls('dp_focus', 0); return 0; } return u; }
export function focusStart(mins?: number) { const m = mins || ms().focusLen; ls('dp_focus', m >= 9999 ? Date.now() + 864e5 : Date.now() + m * 60e3); }
export function focusEnd() { ls('dp_focus', 0); }
export const whenTxt = () => { const s = ms(); return s.deliver === 'live' ? 'As they come in' : s.deliver === 'hourly' ? 'Every hour' : slots().map(t15).join(', '); };
export const clock = (ms0: number) => { const d = new Date(ms0), t = t15(`${d.getHours()}:${d.getMinutes()}`), n = new Date(), days = Math.round((+new Date(n.getFullYear(), n.getMonth(), n.getDate()) - +new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return days <= 0 ? t : days === 1 ? 'Yesterday ' + t : days < 7 ? d.toLocaleDateString('en-AU', { weekday: 'short' }) + ' ' + t : d.getDate() + ' ' + d.toLocaleDateString('en-AU', { month: 'short' }) + ' ' + t; };

// ---- who a message is for ----
export type Msg = { who: string; text: string; at: number; mine: boolean; replyMine?: string };
export type Thread = { id: string; group?: boolean; name: string; members?: string; kind?: string; via?: string; lead?: Raw | null; msgs: Msg[]; read?: boolean };
export function forMe(m: Msg, th: Thread): string | false {
  if (m.mine || th.kind === 'auto') return false; if (!th.group) return 'Direct message';
  const s = ms(), mode = s.groups[th.id] || 'needs'; if (mode === 'never') return false; if (mode === 'every') return 'Every message';
  const t = (m.text || '').toLowerCase(), names = (s.names || []).map(n => n.toLowerCase()).filter(Boolean), tagged = names.some(n => t.includes('@' + n));
  if (s.rules.tag && tagged) return 'Tagged you';
  if (s.rules.name && !tagged && names.some(n => new RegExp('\\b' + n.replace(/[^a-z]/g, '') + '\\b').test(t))) return 'Your name is in it';
  if (s.rules.reply && m.replyMine) return 'Replied to you';
  if (s.rules.all && /@(all|everyone)\b/.test(t)) return 'Message to everyone';
  if (s.rules.words && (s.words || []).some(w => w && t.includes(w.toLowerCase()))) return 'Has one of your words';
  return false; }
const urgent = (m: Msg, th: Thread) => !th.group && !!th.lead && /cancel|reschedul|can't make|cant make|running late/i.test(m.text || '');
// held back until the next delivery, unless urgent and allowed through
export function shown(m: Msg, th: Thread) { if (m.mine || m.at <= lastSlot()) return true; const s = ms(); return s.urgent && urgent(m, th) && (!focus() || s.focusUrgent); }
export function info(th: Thread, done: Record<string, number>) { const seen = +(done[th.id] || 0), vis = th.msgs.filter(m => shown(m, th)), waiting = th.msgs.filter(m => !m.mine && !shown(m, th)).length;
  const lastMine = Math.max(0, ...th.msgs.filter(m => m.mine).map(m => m.at)), mine = (m: Msg) => th.group ? !!forMe(m, th) : !m.mine;
  const fm = vis.filter(m => m.at > Math.max(seen, th.group ? 0 : lastMine) && mine(m));
  const hidden = th.group ? vis.filter(m => !m.mine && !forMe(m, th)).length : 0;
  return { vis, waiting, forMe: fm, hidden, badge: th.read ? 0 : fm.length }; }

// ---- data ----
const digits = (p: string) => String(p || '').replace(/\D/g, '').replace(/^61/, '0');
const nice = (a: string) => { const d = digits(a); return /^04\d{8}$/.test(d) ? d.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3') : a; };
const key = (a: string) => { const t = String(a || '').trim(); return t.includes('@') ? t.toLowerCase() : digits(t); };
const isAuto = (a: string) => { const t = String(a || '').trim(); if (!t || t.includes('@')) return false; const d = digits(t); return /[a-z]/i.test(t) || d.length < 8; };
export type Ctx = { leads: Raw[]; rows: Raw[] };
function who(addr: string, srv: Raw, c: Ctx) { const nm = srv?.names?.[key(addr)]; if (nm) return nm; const d = digits(addr); if (!d) return addr || 'Someone';
  const l = c.leads.find(x => digits(x.phone) === d); if (l) return l.name; const r = c.rows.find(x => digits(x.phone) === d); if (r && r.owner_name) return people(r.owner_name)[0] || r.owner_name; return nice(addr); }
const leadFor = (id: number, c: Ctx) => { const l = c.leads.find(x => x.id === id); if (!l) return null;
  return { id: l.id, name: l.name || '', address: [l.address, l.suburb].filter(Boolean).join(', '), stage: l.status || 'Lead', next: l.next_action || (l.follow_up ? 'Follow up ' + new Date(l.follow_up + 'T00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) : ''), phone: l.phone || '' }; };
export type Inbox = { srv: Raw | null; th: Thread[] | null; done: Record<string, number>; at: number; err?: string; openOld?: boolean };
export const box: Inbox = { srv: null, th: null, done: isDemo() ? JSON.parse(ls('dp_ibdone') || '{}') : {}, at: 0 };
export async function load(c: Ctx, force = false): Promise<Thread[] | null> {
  if (!force && box.th && Date.now() - box.at < 60e3) return box.th;
  if (isDemo()) { box.th = box.th || demo(); box.at = Date.now(); return box.th; }
  const d = await ib('load'); box.srv = d; box.at = Date.now();
  if (!d.connected) { box.th = null; wipe('inbox'); return null; }
  if (d.prefs && Object.keys(d.prefs).length) try { localStorage.setItem(KEY, JSON.stringify(d.prefs)); } catch { /* full */ }
  box.done = { ...(d.done || {}) };
  if (d.quiet && (!d.synced_at || Date.now() - Date.parse(d.synced_at) > 10 * 60e3)) ib('sync').then(r => { if (r && !r.skipped) box.at = 0; }).catch(() => {});
  const by: Record<string, Raw[]> = {}; (d.msgs || []).forEach((m: Raw) => (by[m.chat_guid] = by[m.chat_guid] || []).push(m));
  box.th = (d.chats || []).filter((ch: Raw) => by[ch.guid]?.length).map((ch: Raw) => { const mine = new Set(by[ch.guid].filter(m => m.from_me).map(m => m.guid)), mem: string[] = ch.members || [];
    const lead = ch.lead_id ? leadFor(ch.lead_id, c) : null;
    const name = ch.name || (lead && lead.name) || (ch.is_group ? mem.map(a => who(a, d, c).split(' ')[0]).join(', ') : who(mem[0], d, c));
    return { id: ch.guid, group: ch.is_group, name, members: ch.is_group ? (mem.length + 1) + ' people' : '', kind: ch.is_group ? '' : (lead ? 'lead' : isAuto(mem[0]) ? 'auto' : 'person'), lead, via: ch.service || 'iMessage',
      msgs: by[ch.guid].slice().reverse().map((m: Raw) => ({ who: m.from_me ? 'me' : (ch.is_group ? who(m.handle, d, c) : name), mine: !!m.from_me, text: m.body || '', at: Date.parse(m.at), replyMine: m.reply_to && mine.has(m.reply_to) ? 'your message' : '' })) } as Thread; });
  if (box.th) keep('inbox', { th: box.th, done: box.done });
  return box.th; }
// 14 Dec, the device copy: the last chats seen show straight away, the server is read behind them
export function primeInbox() { if (box.th || isDemo()) return; const c = snap<{ th: Thread[]; done: Record<string, number> }>('inbox'); if (c && c.th) { box.th = c.th; box.done = { ...(c.done || {}), ...box.done }; box.at = 0; } }
export function done(id: string) { box.done[id] = Date.now(); if (isDemo()) ls('dp_ibdone', JSON.stringify(box.done)); else ib('done', { chat: id }).catch(() => {}); }

function demo(): Thread[] { const d = new Date(), at = (h: number, m: number, back = 0) => { const x = new Date(d); x.setDate(x.getDate() - back); x.setHours(h, m, 0, 0); return x.getTime(); };
  const msg = (w: string, text: string, a: number, o?: Raw): Msg => ({ who: w, text, at: a, mine: w === 'me', ...(o || {}) });
  return [
    { id: 'g1', group: true, name: 'Dignam sales team', members: '9 people', msgs: [msg('Kate', 'Morning all, coffee run at 8:30 if anyone wants one', at(8, 2)), msg('Sam', 'Flat white please', at(8, 5)), msg('Josh', 'Same for me', at(8, 11)),
      msg('Priya', 'Who has the keys for the Sample Ave open home?', at(8, 40)), msg('Kate', 'On the hook in the back office', at(8, 41)), msg('Josh', '@Marlowe any new appraisals booked from the weekend calls?', at(9, 15)), msg('Sam', 'Nice result on Demo Rd everyone', at(9, 20)),
      msg('me', 'Two so far! Who can take an appraisal Thu at 4pm at 12 Example St?', at(9, 58)), msg('Kate', 'Yes, I can take the Sarah Kim appraisal Thursday', at(10, 4), { replyMine: 'Who can take an appraisal Thu at 4pm' }), msg('Josh', 'Good stuff', at(10, 6))] },
    { id: 'g2', group: true, name: 'Bulli office', members: '14 people', msgs: [msg('Priya', 'Bins go out tonight, whoever is last out', at(7, 48)), msg('Sam', 'Printer is fixed', at(8, 30)), msg('Priya', '@all Office closes at 3pm on Friday for the Christmas party', at(9, 5))] },
    { id: 'g3', group: true, name: 'Open homes roster', members: '6 people', msgs: [msg('Sam', 'Can anyone swap Saturday 11am?', at(7, 12)), msg('Priya', 'I can', at(7, 20)), msg('Kate', 'Updated the roster sheet', at(7, 30))] },
    { id: 'p1', name: 'Josh', kind: 'agent', via: 'iMessage', msgs: [msg('Josh', 'Thanks for Friday’s leads, both picked up', at(16, 10, 3)), msg('Josh', 'Morning! Can you send me the Hart lead before 11?', at(9, 50))] },
    { id: 'p2', name: 'Kate', kind: 'agent', via: 'iMessage', msgs: [msg('me', 'Sarah Kim is booked Thu 4pm', at(15, 25, 3)), msg('Kate', 'Perfect, thank you', at(15, 31, 3))], read: true },
    { id: 'p3', name: 'Sarah Kim', kind: 'lead', via: 'iMessage', lead: { name: 'Sarah Kim', address: '12 Example St, Fairy Meadow', stage: 'Appraisal booked', next: 'Thu, 4pm with Kate', phone: '0491 570 156', ok: 'Yes, on the call Fri' },
      msgs: [msg('me', 'Hi Sarah, lovely chatting today. Your appraisal is locked in for Thursday at 4pm. Kate from Dignam will see you then. Marlowe', at(15, 20, 3)), msg('Sarah Kim', 'Hi Marlowe, is Thursday at 4 still ok? I might be 10 minutes late home from work.', at(9, 42))] },
    { id: 'p4', name: 'Pat Nguyen', kind: 'lead', via: 'SMS', lead: { name: 'Pat Nguyen', address: '7 Sample Ave, Bulli', stage: 'Call back', next: 'Call early February', phone: '0491 570 157', ok: 'Yes, on the call today' }, msgs: [msg('Pat Nguyen', 'Thanks Marlowe, not selling until after Christmas. Try me in Feb.', at(8, 55))] },
    { id: 'p5', name: 'Tom Reid', kind: 'lead', via: 'SMS', lead: { name: 'Tom Reid', address: '9 Demo Rd, Thirroul', stage: 'Appraisal booked', next: 'Tomorrow, 2pm with Kate', phone: '0491 570 158', ok: 'Yes, on the call' }, msgs: [msg('Tom Reid', 'Hi Marlowe, can we reschedule tomorrow? Something came up', Date.now() - 6e5)] },
  ]; }

// Focus starts by itself on the call list and ends when she leaves it, if she wants that (js/15 window.go wrapper)
let auto = false;
export function tabFocus(tab: string) { const s = ms(); if (!s.autoFocus) return;
  if (tab === 'calls' && !focus()) { focusStart(); auto = true; } else if (tab !== 'calls' && auto) { focusEnd(); auto = false; } }
