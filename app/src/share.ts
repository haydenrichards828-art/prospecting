// Sharing with other agents (Hayden, 29 Dec): who they are, the words that go to them, and saving it. One request does it all
// on the server (share_save): the task, "With Adam" on the person, and a line in their history. The message opens in the
// phone's own Messages, WhatsApp or the work mailbox, so the agent sends it. No link to Prospect in it while this is in beta.
import { useEffect, useState } from 'react';
import { isDemo, isNet, queue, send, toast, type LeadStore, type Raw } from './live';
import { keep, snap } from './sync';
import { openMail } from './handover';
import { sendSms } from './ui/qr';
import { smsLink } from './matches';
import { fmtPh, phList } from './phone';
import { B, loadBoards, localTask, putFlow } from './tasks/store';
import type { Flow } from './tasks/logic';
import type { Lead, Note } from './data';
import { showMoney } from './ui/factedit';
import { subList } from './suburbs';

export type Way = 'text' | 'whatsapp' | 'email';
export type Mate = { id: number; name: string; job?: string | null; phone?: string | null; email?: string | null; by: Way; outside?: boolean };
export type HomeShare = { id: string; listing_id: number; who: string; why?: string | null; due?: string | null; by?: string | null; created_at: string };
export const ME = 'Marlowe', GROUP: Mate = { id: 0, name: 'A group chat', by: 'whatsapp', outside: true };
export const WAY: Record<Way, string> = { text: 'Text', whatsapp: 'WhatsApp', email: 'Email' };
const DEMO: Mate[] = [{ id: 1, name: 'Adam Cole', job: 'Sales agent', phone: '0491570156', by: 'text' }, { id: 2, name: 'Jess Lin', job: 'Buyers agent', phone: '0491570157', by: 'text' }, { id: 3, name: 'Priya', job: 'Property manager', email: 'priya@example.com', by: 'email' }, { id: 4, name: 'Sarah Lee', job: 'Loans, Coast Mortgage', email: 'sarah@example.com', by: 'email', outside: true }];

// ---- who they are ----
export const D: { people: Mate[]; homes: HomeShare[] } = { people: [], homes: [] };
let loaded = false, going: Promise<void> | null = null; const subs = new Set<() => void>(), tell = () => { if (!isDemo()) keep('share', D); subs.forEach(f => f()); };
export const loadShare = () => going || (going = (async () => { if (isDemo()) { if (!loaded) D.people = DEMO; } else try { const r = await send('share_data', {}); D.people = r.people || []; D.homes = r.homes || []; } catch { /* the saved copy stays */ } loaded = true; tell(); })().finally(() => { going = null; }));
export function useShare() { const [, t] = useState(0);
  if (!loaded && !D.people.length && !isDemo()) { const c = snap<typeof D>('share'); if (c) { D.people = c.people || []; D.homes = c.homes || []; } }
  useEffect(() => { const f = () => t(n => n + 1); subs.add(f); if (!loaded) loadShare(); return () => { subs.delete(f); }; }, []); return D; }
export const mateOf = (who?: string | null) => { const w = (who || '').trim().toLowerCase(); return w ? D.people.find(p => p.name.toLowerCase() === w) || D.people.find(p => p.name.toLowerCase().split(' ')[0] === w) : undefined; };
export const first = (n: string) => n.trim().split(/\s+/)[0];
// Adam, or the whole name when there are two Adams
export const short = (n: string) => D.people.filter(p => first(p.name).toLowerCase() === first(n).toLowerCase()).length > 1 ? n : first(n);
export async function saveMate(p: Partial<Mate> & { name: string; archived?: boolean }): Promise<Mate | null> {
  try { const m = isDemo() ? { by: 'text' as Way, ...p, id: p.id || Date.now() } : (await send('save_share_person', { person: p })).person as Mate;
    D.people = [...D.people.filter(x => x.id !== m.id), ...(p.archived ? [] : [m])].sort((a, b) => a.name.localeCompare(b.name)); tell(); return m; }
  catch (e) { toast((e as Error).message); return null; } }
export const waysOf = (m?: Mate): Way[] => !m ? [] : m === GROUP ? ['whatsapp'] : ([m.email && 'email', m.phone && 'whatsapp', m.phone && 'text'].filter(Boolean) as Way[]).sort((a, b) => +(a === m.by) - +(b === m.by));
export const wayOf = (m?: Mate): Way | null => { const w = waysOf(m); return w.length ? w[w.length - 1] : null; };

// ---- days ----
export const dayAt = (n: number) => new Date(Date.now() + n * 864e5).toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
const noon = (d: string) => new Date(d + 'T12:00:00');
export const gap = (d: string) => Math.round((+noon(d) - +noon(dayAt(0))) / 864e5);
export const dayW = (d: string) => { const n = gap(d); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : noon(d).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', ''); };
export const dayL = (d: string) => { const n = gap(d); return n === 0 || n === 1 ? dayW(d).toLowerCase() : dayW(d); };
const byL = (d: string) => gap(d) === 0 ? ' today' : ` by ${dayL(d)}`;
const WD = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
export const DAY = /\b(?:by |on |next )?(today|tomorrow|next week|(?:sun|mon|tues|wednes|thurs|fri|satur)day)\b/i;
export function dayIn(s: string): string | null { const m = DAY.exec(s); if (!m) return null; const k = m[1].toLowerCase(); if (k === 'today') return dayAt(0); if (k === 'tomorrow') return dayAt(1); if (k === 'next week') return dayAt(7); return dayAt((WD.indexOf(k) - noon(dayAt(0)).getDay() + 7) % 7 || 7); }

// ---- the words ----
export type About = { name: string; phone?: string; address?: string; suburb?: string; lead?: Lead; raw?: Raw; home?: Raw };
export type Part = { k: string; label: string; text: string };
// lines Prospect wrote itself, not something the agent typed
export const SYS = /^(Moved from |Status: |Shared with |Task for |Task done: |Taken back from |Reminded |Done by |Merged with |Sent by |Referred)/;
export const noMsg = (b: string) => b.split('\n\nMessage:\n')[0];
export function partsOf(a: About): Part[] { const l = a.lead, h = a.home, r = a.raw || {};
  if (h) { const rooms = [h.beds && `${h.beds} bed`, h.baths && `${h.baths} bath`, h.cars && `${h.cars} car`].filter(Boolean).join(', ');
    return [{ k: 'ad', label: 'Address', text: `Address: ${[h.address, h.suburb].filter(Boolean).join(', ')}` }, { k: 'pr', label: 'Price', text: h.price_text ? `Price: ${h.price_text}` : '' }, { k: 'ro', label: 'Rooms', text: rooms ? `Rooms: ${rooms}` : '' }, { k: 'ur', label: 'Listing page', text: h.url || '' }].filter(x => x.text); }
  const b = l?.buy, tf = r.timeframe || l?.timeframe, sell = [tf === 'Now' ? 'Ready now' : tf === 'Unknown' ? '' : tf, l?.theirPrice || (r.expect_price && showMoney(+r.expect_price)), r.motivation || l?.motivation].filter(Boolean).join(', ').replace(/–/g, ' to ');
  const buy = b ? [b.price, b.beds && `${b.beds} or more bedrooms`, b.type, subList(b.suburbs).join(', ') + (b.near && b.suburbs?.length ? ' and nearby' : ''), ...(b.musts || [])].filter(Boolean).join(', ') : '';
  const notes = (l?.notes || []).filter(n => n.body.trim() && !SYS.test(n.body)).slice(0, 2).map(n => n.body.trim().replace(/\s+/g, ' ').slice(0, 300)).join(' ');
  const ph = phList(a.phone || '').slice(0, 2).map(p => fmtPh(p) || p).join(' or '), ad = [a.address, a.suburb].filter(Boolean).join(', ');
  return [{ k: 'ph', label: 'Phone', text: ph && `Phone: ${ph}` }, { k: 'ad', label: 'Address', text: ad && `Address: ${ad}` }, { k: 'se', label: 'Selling', text: sell && `Selling: ${sell}` }, { k: 'bu', label: 'Buying', text: buy && `Buying: ${buy}` }, { k: 'no', label: 'Notes', text: notes && `Notes: ${notes}` }].filter(x => x.text) as Part[]; }
export type Why = 'call' | 'take' | 'home' | 'buyer' | 'ask' | 'fyi';
export const WHY: Record<Why, string> = { call: 'Call them', take: 'Take over', home: 'Find them a home', buyer: 'Find a buyer', ask: 'Something else', fyi: 'Just so they know' };
export const whysOf = (a: About): Why[] => a.home ? ['buyer', 'ask', 'fyi'] : ['call', 'take', ...(a.lead?.buy || a.lead?.role === 'Buyer' ? ['home' as Why] : []), 'ask', 'fyi'];
export function opener(a: About, m: Mate | null, why: Why, due: string | null) { const by = due ? byL(due) : '', where = subList(a.lead?.buy?.suburbs)[0] || a.suburb, hi = m === GROUP ? 'Hi all,' : m ? `Hi ${first(m.name)},` : 'Hi,';
  if (m === GROUP) return a.home ? `${hi} we have a home for sale in ${a.suburb}. Does anyone have a buyer?` : why === 'home' ? `${hi} I have a buyer looking around ${where || 'the area'}. Does anyone have something?` : `${hi} I have a ${a.lead?.role === 'Buyer' ? 'buyer' : 'seller'}${a.suburb ? ` in ${a.suburb}` : ''}. Who can help?`;
  return `${hi} ${{ call: `can you call ${a.name}${by}?`, take: `can you take over ${a.name}? Please get in touch${by}.`, home: `can you help ${a.name} find a home? Please get in touch${by}.`, buyer: `do you have a buyer for ${a.name}? Please let me know${by}.`, ask: `can you help me with ${a.name}${by}?`, fyi: `just so you know about ${a.name}.` }[why]}`; }
export const preset = (a: About, m: Mate | null, why: Why): string[] => a.home ? (m === GROUP ? ['pr', 'ro'] : ['ad', 'pr', 'ro', 'ur']) : m === GROUP ? (why === 'home' ? ['bu'] : [])
  : ({ call: ['ph', 'ad', 'no'], take: ['ph', 'ad', 'se', 'bu', 'no'], home: ['ph', 'bu', 'no'], buyer: [], ask: ['ph', 'ad', 'no'], fyi: ['ad', 'se', 'no'] }[why]).filter(k => !(m?.outside && k === 'no'));
export const compose = (a: About, open: string, on: string[]) => [open, partsOf(a).filter(x => on.includes(x.k)).map(x => x.text).join('\n'), ME].filter(Boolean).join('\n\n');
export const taskName = (a: About, why: Why) => ({ call: `Call ${a.name}`, take: `Take over ${a.name}`, home: `Find ${a.name} a home`, buyer: `Find a buyer for ${a.name}`, ask: `Help with ${a.name}`, fyi: '' }[why]);
// "@Adam check if the tenant will stay by Friday" is the task "Check if the tenant will stay"
export function sentence(v: string, toks: string[]) { let s = v.trim(); for (const t of toks) { const e = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); s = s.replace(new RegExp('^(?:and )?@' + e + '\\b[ ,]*', 'i'), '').replace(new RegExp('@' + e, 'gi'), t); }
  const c = s.replace(DAY, '').replace(/\s+([.,?!])/g, '$1').replace(/\s{2,}/g, ' ').replace(/[ ,]+$/, '').trim(); s = (c.length > 6 ? c : s.trim()).replace(/^(?:(?:can|could|would|will) you (?:please )?|please )(?=\S)/i, ''); return s.charAt(0).toUpperCase() + s.slice(1); }
export const askMsg = (a: About | null, m: Mate, say: string, due: string | null) => { const buy = a && /home|buy|suit|find/i.test(say) && partsOf(a).find(x => x.k === 'bu')?.text, ph = a?.phone && /call|ring|phone|text|contact/i.test(say) ? fmtPh(phList(a.phone)[0] || '') : '';
  return [`Hi ${first(m.name)}, ${a ? `about ${[a.name, a.address, a.suburb, ph].filter(Boolean).join(', ')}.` : 'can you help with this?'}${buy ? '\n' + buy : ''}`, say, due ? `Can you do it${byL(due)}?` : '', ME].filter(Boolean).join('\n\n'); };
export const remindMsg = (m: Mate, title: string, about?: string | null) => `Hi ${first(m.name)}, how did you go with this${about && !title.includes(about) ? ` for ${about}` : ''}?\n\n${title}\n\n${ME}`;

const intl = (p: string) => { const d = p.replace(/[^\d+]/g, ''); return d.startsWith('+') ? d.slice(1) : d.startsWith('0') ? '61' + d.slice(1) : d; };
export function openWay(m: Mate, way: Way, msg: string, su: string) {
  if (way === 'text') sendSms(smsLink(m.phone || '', msg));
  else if (way === 'whatsapp') { const u = `https://wa.me/${m === GROUP ? '' : intl(m.phone || '')}?text=${encodeURIComponent(msg)}`, w = window.open(u, '_blank'); if (w) w.opener = null; else location.href = u; }
  else openMail({ to: m.email || '', su, bo: msg, quiet: true }); }

// ---- saving ----
export type Save = { kind: 'share' | 'task' | 'remind' | 'back'; lead?: Lead; leadId?: number; home?: Raw; mate?: Mate; who: string; why?: Why; due?: string | null; by?: string | null; about?: string; note?: string; tasks?: { name: string; who: string }[] };
const sentBy = (due?: string | null, by?: string | null) => { const s = [due && `By ${noon(due).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')}`, by && `sent by ${by === 'whatsapp' ? 'WhatsApp' : by}`].filter(Boolean).join(', '); return s && s[0].toUpperCase() + s.slice(1); };
// the shape next/parts.tsx reads back: what happened, the words, when and how, then the message
export const noteText = (head: string, words: string, due?: string | null, by?: string | null, msg?: string) => [head, words, sentBy(due, by)].filter(Boolean).join('\n') + (msg ? '\n\nMessage:\n' + msg : '');
// saved first, with the message app opened straight after in the same press. Undo takes back the task, the note and who they're with.
export function shareSave(store: LeadStore | null, s: Save, say: string) {
  const id = crypto.randomUUID(), l = s.lead, r = l && store?.raw(l.id), take = s.kind === 'share' && s.why === 'take', back = s.kind === 'back', at = new Date().toISOString();
  const share = { id, kind: s.kind, lead_id: l?.id ?? s.leadId, listing_id: s.home?.id, person_id: s.mate?.id || null, who: s.who, why: s.why, due: s.due, by: s.by, about: s.about, note: s.note, tasks: s.tasks || [] };
  if (s.home) { D.homes = [{ id, listing_id: +s.home.id, who: s.who, why: s.why, due: s.due, by: s.by, created_at: at }, ...D.homes]; tell(); }
  if (isDemo()) { const was = l && { notes: l.notes, note: l.note, noteAt: l.noteAt, with: l.with, followUp: l.followUp, group: l.group, when: l.when }, flows = B.flows;
    const n: Note = { id: -Date.now(), at: 'Today', body: s.note || '' }, notes = s.note ? [n, ...(l?.notes || [])] : l?.notes;
    if (l) store?.change(l.id, 'x', {}, { demo: { notes, ...(s.note ? { note: noMsg(s.note).replace(/\s+/g, ' '), noteAt: 'Today' } : {}), ...(take ? { with: s.who, followUp: undefined, group: 'With other agents' } : back ? { with: undefined, followUp: dayW(dayAt(1)), group: 'Next 7 days' } : {}) } }, true);
    if (back) B.flows.filter(f => f.lead_id === l?.id && f.status === 'running' && f.steps[0]?.who === s.who).forEach(f => putFlow({ ...f, status: 'archived' })); (s.tasks || []).forEach(t => localTask(t.name, t.who, s.due, l?.id, s.about));
    return toast(say, { label: 'Undo', run: () => { if (l && was) store?.change(l.id, 'x', {}, { demo: was }, true); B.flows = flows; putFlow(flows[0]); D.homes = D.homes.filter(x => x.id !== id); tell(); } }); }
  const patch: Raw = l && r ? { ...(s.note ? { notes: [{ at, body: s.note }, ...(r.notes || [])] } : {}), ...(take ? { with_who: s.who, follow_up: null, follow_up_time: null } : back ? { with_who: null, follow_up: r.follow_up || dayAt(1) } : {}) } : {};
  if (l) store?.patch(l.id, patch);
  const again = () => { store?.refresh(); loadBoards(); };
  const sent = send('share_save', { share }, { op: id, keepalive: true, known: true }).then(x => { (x.workflows as Flow[] || []).forEach(putFlow); again(); return true; }).catch(e => {
    if (isNet(e)) { queue({ action: 'share_save', body: { share }, op: id, fn: 'extra', ...(l ? { lead: l.id, patch } : {}), label: say }); toast('No signal. Saved on this device, it will send when you are back online'); return false; }
    if (s.home) { D.homes = D.homes.filter(x => x.id !== id); tell(); } again(); toast("Didn't save. " + (e as Error).message); return false; });
  toast(say, { label: 'Undo', run: async () => { if (!(await sent)) return toast("That one can't be undone yet"); try { await send('share_undo', { id }, { known: true }); D.homes = D.homes.filter(x => x.id !== id); tell(); again(); } catch (e) { toast("Couldn't undo. " + (e as Error).message); } } }); }
