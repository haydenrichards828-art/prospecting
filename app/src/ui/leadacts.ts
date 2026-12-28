// What you can do to a person, in one place, so their page, a right click on their row and the bar for several people all do
// exactly the same thing and send the same requests (25 Dec; the page had these to itself before).
import { departing, comeBack, land, animateIn, animateOut } from './leave';
import { isDemo, send, toast, type LeadStore, type Raw } from '../live';
import { apptTxt, loadPipe, pipeCache, sydInput, sydToISO } from '../pipe';
import { leadToDeal } from './addperson';
import { dayKey } from './pickers';
import type { Lead, Note } from '../data';

// the stages, their words and colours, as the current app has them (js/05-messages-sidebar.js LST2, js/91-standard.js STC)
export const STAGES: [string, string, string][] = [['Lead', 'Lead', 'var(--p-accentText)'], ['Appraisal Booked', 'Appraisal booked', 'var(--p-laterText)'], ['Appraisal', 'Appraisal done', 'var(--p-nothingText)'],
  ['Listed', 'Listed', 'var(--p-winText)'], ['Sold', 'Sold', 'var(--p-doneText)'], ['Purchased', 'Purchased', 'var(--p-leadText)'], ['Listed Elsewhere', 'Listed elsewhere', 'var(--p-text3)'],
  ['Not Ready', 'Not ready', 'var(--p-text3)'], ['Do Not Contact', 'Do not contact', 'var(--p-badText)']];
const DEAL90: Record<string, string> = { 'Appraisal Booked': 'appraisal', Appraisal: 'appraisal', Listed: 'listed', Sold: 'sold', 'Listed Elsewhere': 'listed_other' };   // stages that need their home on the board
const word = (v: string) => STAGES.find(x => x[0] === v)?.[1] || v;
export const dealOf = (l: Lead, store?: LeadStore) => { const pid = store?.raw(l.id)?.property_id as number | undefined, pipe = pipeCache(); return pid ? pipe.find(x => x.property_id === pid) : pipe.find(x => x.lead_id === l.id); };
export const who = (l: Lead, r: Raw = {}) => ({ name: l.name, phone: r.phone || l.phone, email: r.email, lead_id: l.id, property_id: r.property_id || null, lead: r });

// ---- follow up (js/87-lead-head.js): the day saves as a lead change, the time through the integrations function ----
const tm = (t?: string | null) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm'); };
export const dayTxt = (d: string) => d === dayKey(0) ? 'Today' : d === dayKey(1) ? 'Tomorrow' : new Date(d + 'T00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
export const fuTxt = (day?: string | null, time?: string | null) => day ? dayTxt(day) + (time ? ', ' + tm(time) : '') : undefined;
async function putFollowUp(store: LeadStore, l: Lead, day: string | null, time: string | null, demo = fuTxt(day, time)) {
  const ok = await store.change(l.id, 'save_lead', { id: l.id, lead: { follow_up: day } }, { raw: { follow_up: day, follow_up_time: time }, demo: { followUp: demo } }, true);
  if (ok && !isDemo()) try { await send('fu_time', { id: l.id, time }); } catch (e) { toast("Couldn't save the time. " + (e as Error).message); }
  return ok; }
const fuWas = (store: LeadStore, l: Lead) => { const r = store.raw(l.id); return { day: r?.follow_up ? String(r.follow_up).slice(0, 10) : null, time: (r?.follow_up_time as string) || null, demo: l.followUp }; };
export async function followUp(store: LeadStore, ls: Lead[], day: string | null, time: string | null) {
  const was = ls.map(l => fuWas(store, l)), ok = await each(ls, l => putFollowUp(store, l, day, time)); if (!ok.some(Boolean)) return;
  toast(ls.length > 1 ? `Follow up for ${ls.length} people: ${day ? dayTxt(day) : 'cleared'}` : day ? `Follow up saved for ${dayTxt(day)}` : 'Follow up cleared',
    { label: 'Undo', run: () => { ls.forEach((l, i) => { if (ok[i]) putFollowUp(store, l, was[i].day, was[i].time, was[i].demo); }); } }); }

// a few at a time, so fifty people don't mean fifty requests at once
async function each<T>(ls: Lead[], go: (l: Lead) => Promise<T>): Promise<T[]> { const out: T[] = []; for (let i = 0; i < ls.length; i += 4) out.push(...await Promise.all(ls.slice(i, i + 4).map(go))); return out; }

// ---- tags ----
export const tagsOf = (store: LeadStore | undefined, l: Lead): string[] => (store?.raw(l.id)?.tags as string[]) || l.tags || [];
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
export const saveTags = (store: LeadStore | undefined, l: Lead, tags: string[], own?: boolean) => store?.change(l.id, 'set_tags', { id: l.id, tags }, { raw: { tags }, demo: { tags } }, own);
// several people: only what was ticked or unticked changes, each keeps the rest of their own
export async function tagMany(store: LeadStore, ls: Lead[], add: string[], cut: string[]) {
  const was = ls.map(l => tagsOf(store, l)), next = was.map(t => [...t.filter(x => !cut.some(c => same(c, x))), ...add.filter(a => !t.some(x => same(x, a)))].slice(0, 12)), hit = ls.filter((_, i) => next[i].join('|') !== was[i].join('|'));
  if (!hit.length) return; await each(hit, async l => saveTags(store, l, next[ls.indexOf(l)], true));
  toast(`${add[0] ? 'Tagged' : 'Untagged'} ${hit.length === 1 ? hit[0].name : hit.length + ' people'}: ${add[0] || cut[0]}`, { label: 'Undo', run: () => { hit.forEach(l => { saveTags(store, l, was[ls.indexOf(l)], true); }); } }); }

// what kind of person, from the lists' tag chip (the person page's own setRole does the same)
const KIND: [string, string][] = [['Potential Vendor', 'Seller'], ['Buyer', 'Buyer'], ['Buyer/Vendor', 'Buying and selling'], ['Investor', 'Investor'], ['Past Client', 'Past client'], ['Other', 'Other']];
export async function setRoleOf(store: LeadStore, l: Lead, v: string) { const nm = (x: string) => (KIND.find(t => t[0] === x) || [x, l.role])[1] as Lead['role'], prev = store.raw(l.id)?.lead_type || (KIND.find(t => t[1] === l.role) || [''])[0]; if (v === prev) return;
  const put = (x: string) => store.change(l.id, 'save_lead', { id: l.id, lead: { lead_type: x || null } }, { raw: { lead_type: x || null }, demo: { role: nm(x) } }, true);
  if (await put(v)) toast('Saved', { label: 'Undo', run: () => { put(prev); } }); }

// ---- stage ----
const setStatus = (store: LeadStore, l: Lead, v: string) => store.change(l.id, 'save_lead', { id: l.id, lead: { status: v } }, { raw: { status: v }, demo: { stage: v } }, true);
// spoke: picked on their page, which the current app counts as speaking to them today. From a list it only moves them, so "Spoke 3
// months ago" stays true for people nobody has rung
export function moveTo(store: LeadStore | undefined, ls: Lead[], v: string, spoke?: boolean) { if (!store) return; const l = ls[0], one = ls.length === 1;
  // no home linked: the current app opens the add a home form first (js/90-one-stage.js)
  if (one && DEAL90[v] && !l.home && !isDemo()) { const r = store.raw(l.id); if (!r) return;
    leadToDeal(l.id, r, DEAL90[v], () => { store.refresh(); loadPipe(); }).then(ok => { if (ok && v === 'Appraisal Booked') send('lead_note', { id: l.id, body: '', status: v }).catch(() => {}); }); return; }
  const was = ls.map(x => String((isDemo() ? x.stage : store.raw(x.id)?.status) || 'Lead')), go = ls.filter((_, i) => was[i] !== v); if (!go.length) return;
  each(go, x => spoke ? store.change(x.id, 'lead_note', { id: x.id, body: '', status: v, next_action: store.raw(x.id)?.next_action ?? null }, { raw: { status: v }, demo: { stage: v } }, true) : setStatus(store, x, v));
  toast(one ? `Moved to ${word(v)}` : `${go.length} people moved to ${word(v)}`, { label: 'Undo', run: () => { go.forEach(x => { setStatus(store, x, was[ls.indexOf(x)]); }); land(go.map(x => `lead-${x.id}`)); } });
  land(go.map(x => `lead-${x.id}`)); }

// ---- book an appraisal (js/40-facts.js ff40): no time means booked now, the time added later ----
const demoNotes = (list: Note[]) => ({ notes: list, note: list[0]?.body || 'No notes yet', noteAt: list[0]?.at });
export async function bookAppraisal(store: LeadStore | undefined, l: Lead, deal: Raw | undefined, pid: number | undefined, local: string | null) {
  const iso = local ? sydToISO(local) : '', when = iso ? apptTxt(iso) : '', fu = iso ? sydInput(new Date(iso)).slice(0, 10) : dayKey(1);
  const body = iso ? `Appraisal booked for ${when}` : 'Appraisal booked, time not set yet';
  if (isDemo()) { store?.change(l.id, 'x', {}, { demo: { stage: 'Appraisal Booked', next: 'Confirm appraisal', ...demoNotes([{ id: -Date.now(), at: 'Today', body }, ...(l.notes || [])]) } }); toast(iso ? 'Appraisal booked ' + when : 'Appraisal booked. Add the time from Appraisals'); return; }
  try {
    if (!deal || deal.stage !== 'appraisal') await send('set_stage', { property_id: pid, stage: 'appraisal' });
    if (iso) await send('set_appt', { property_id: pid, appt_at: iso });
  } catch (e) { toast("Couldn't book it. " + (e as Error).message); return; }
  const ok = await store?.change(l.id, 'lead_note', { id: l.id, body: '', status: 'Appraisal Booked', next_action: 'Confirm Appraisal', follow_up: fu },
    { raw: { status: 'Appraisal Booked', next_action: 'Confirm Appraisal', follow_up: fu } });
  try { await send('add_note', { lead_id: l.id, body }); } catch { /* the booking stands; the note is a nicety */ }
  if (!ok) toast("Booked, but the lead didn't update"); else toast(iso ? 'Appraisal booked ' + when : 'Appraisal booked. Add the time from Appraisals');
  loadPipe(); store?.refresh(); }

// ---- delete: into the bin on the server, with Undo. Someone's deal goes with them ----
export async function removeMany(store: LeadStore, ls: Lead[]) {
  const deals = ls.map(l => dealOf(l, store)), keys = ls.map((l, i) => [`lead-${l.id}`, deals[i] && `deal-${deals[i]!.property_id}`]), named = ls.length === 1 ? ls[0].name : `${ls.length} people`;
  if (isDemo()) { await animateOut(keys.flat()); store.take(ls.map(l => l.id)); toast(`${named} deleted`, { label: 'Undo', run: () => { ls.forEach(l => store.put(l)); animateIn(keys.flat()); } }); return; }
  const got = await departing(keys.flat(), Promise.allSettled(ls.map((l, i) => deals[i] ? send('delete_pipeline', { property_id: deals[i]!.property_id, with_lead: true }) : send('delete_lead', { id: l.id }))));
  const no = got.map((g, i) => g.status === 'rejected' ? i : -1).filter(i => i >= 0), bins = got.flatMap(g => g.status === 'fulfilled' ? [g.value.trash_id] : []);
  if (no.length) { comeBack(no.flatMap(i => keys[i])); toast(no.length === ls.length ? "Couldn't delete. " + ((got[no[0]] as PromiseRejectedResult).reason as Error).message : `${no.length} didn't delete and are back in the list`); }
  loadPipe(); store.refresh(); if (!bins.length) return;
  toast(bins.length === ls.length ? `${named} deleted` : `${bins.length} deleted`, { label: 'Undo', run: async () => { try { for (const id of bins) await send('restore_trash', { id }); loadPipe(); store.refresh(); animateIn(keys.flat()); toast('Brought back'); } catch (e) { toast("Couldn't bring them back. " + (e as Error).message); } } }); }
