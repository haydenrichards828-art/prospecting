// Talking to the support function, and what counts as new. Used by the Support screen and by the menu, which shows a
// number when Hayden has written back (29 Dec: a reply nobody notices is not a conversation).
import { useEffect, useState } from 'react';
import { isDemo, API, type Raw } from '../live';

const ago = (min: number) => new Date(Date.now() - min * 6e4).toISOString();
let demoRows: Raw[] | null = null, nid = 100;
const demo = () => demoRows || (demoRows = [
  { id: 4, at: ago(20), kind: 'question', screen: 'Tasks', what: 'Can texts go out on weekends?', status: 'new', msgs: [] },
  { id: 3, at: ago(130), kind: 'problem', screen: 'Card drops', what: 'The map is slow to load on my phone', status: 'seen', reply: 'Found it. It was loading every suburb at once, so I am changing it to load only the one you picked.', msgs: [
    { id: 1, at: ago(130), who: 'app', body: 'What did you press just before it happened? A screenshot helps too.' }, { id: 2, at: ago(127), who: 'me', body: 'I opened Card drops and picked Thirroul. It sat there for about ten seconds.' },
    { id: 3, at: ago(60), who: 'status', body: 'seen' }, { id: 4, at: ago(42), who: 'team', body: 'Found it. It was loading every suburb at once, so I am changing it to load only the one you picked.' }] },
  { id: 2, at: ago(1500), kind: 'problem', screen: 'Calls', what: 'iD4me opened a holding page', status: 'fixed', reply: 'It opens the right page now. Thanks for telling me.', msgs: [
    { id: 5, at: ago(1500), who: 'app', body: 'What did you press just before it happened? A screenshot helps too.' }, { id: 6, at: ago(1496), who: 'me', body: 'The search button beside the phone number' },
    { id: 7, at: ago(1400), who: 'team', body: 'It opens the right page now. Thanks for telling me.' }, { id: 8, at: ago(1399), who: 'status', body: 'fixed' }] },
  { id: 1, at: ago(4400), kind: 'idea', screen: 'Leads', what: 'Could overdue leads have a red dot?', status: 'fixed', msgs: [{ id: 9, at: ago(4300), who: 'team', body: 'Good idea, done.' }, { id: 10, at: ago(4299), who: 'status', body: 'fixed' }] }]);
export async function sup(action: string, body: Raw = {}) {
  if (isDemo()) { await new Promise(r => setTimeout(r, 120)); const rows = demo(), at = new Date().toISOString();
    if (action === 'list') return { rows: rows.map(r => ({ ...r, msgs: [...(r.msgs || [])] })) }; if (action === 'shot') return { shot: null };
    if (action === 'say') { const r = rows.find(x => x.id === body.id)!, id = ++nid, again = r.status === 'fixed'; r.msgs.push({ id, at, who: 'me', body: body.what, has_shot: !!body.shot }); if (again) { r.status = 'new'; r.msgs.push({ id: ++nid, at, who: 'status', body: 'new' }); } return { ok: true, id, at }; }
    const row = { id: ++nid, at, status: 'new', ...body, shot: undefined, has_shot: !!body.shot, msgs: body.chat && body.kind === 'problem' ? [{ id: ++nid, at, who: 'app', body: body.shot ? 'What did you press just before it happened?' : 'What did you press just before it happened? A screenshot helps too.' }] : [] }; rows.unshift(row); return { ok: true, id: row.id, at }; }
  let r: Response; try { r = await fetch(API.replace(/\/api$/, '/support'), { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': localStorage.getItem('dp_token') || '' }, body: JSON.stringify({ action, ...body }) }); }
  catch { throw new Error("Can't reach the server. Check your signal."); }
  const j = await r.json().catch(() => ({ error: 'Server error' })); if (!r.ok) throw new Error(j.error || 'Something went wrong'); return j; }

// ---- new or not ---- the last thing that came from the other side: a reply, or it was fixed or closed
const KEY = 'dp_sup_seen', EV = 'sup-seen';
const seenSet = () => { try { return new Set<string>(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { return new Set<string>(); } };
const theirs = (r: Raw) => [...(r.msgs || [])].reverse().find((m: Raw) => m.who === 'team' || (m.who === 'status' && (m.body === 'fixed' || m.body === 'closed')));
export const isNew = (r: Raw) => { const m = theirs(r); return !!m && !seenSet().has('m' + m.id); };
export const markSeen = (r: Raw) => { const m = theirs(r); if (!m || !isNew(r)) return; try { const st = seenSet(); st.add('m' + m.id); localStorage.setItem(KEY, JSON.stringify([...st].slice(-200))); } catch { /* private */ } dispatchEvent(new Event(EV)); };
export function useSupportNew(on: boolean) { const [n, setN] = useState(0);
  useEffect(() => { if (!on) return; let live = true, rows: Raw[] = []; const count = () => live && setN(rows.filter(isNew).length);
    const get = () => { if (document.visibilityState === 'visible') sup('list').then(r => { rows = r.rows || []; count(); }).catch(() => { /* next time */ }); };
    const t = setTimeout(get, 4000), i = setInterval(get, 3e5); addEventListener(EV, count); return () => { live = false; clearTimeout(t); clearInterval(i); removeEventListener(EV, count); }; }, [on]);
  return n || undefined; }
