// Leads (stress test, 12 Dec), built only from the shared parts and Hayden's foundation picks: one line rows 32 high
// as blocks 2px apart, a coloured left edge for when each lead is due, coloured tag blocks, short even width numbers.
// Each group bar folds and unfolds its group (Overdue and Today start open); a long list scrolls (Hayden, 12 Dec:
// the fit to screen arrows under each group were janky, back to the original).
import { animateIn, departing, land } from '../ui/leave';
import { LeadTasks } from '../tasks/LeadTasks';
import { useContext, useEffect, useState } from 'react';
import { useLF, lfCount, lfMatch, clearLF, setLF, LF } from '../leadfilter';
import { FilterPop } from '../ui/pickers';
import { HeadButton } from '../ui/parts';
import { flow } from '../ui/motion';
import { BottomSheet, Detail, Details, PhoneMenu, PhonePage } from '../ui/phone';
import * as stylex from '@stylexjs/stylex';
import { color, size, space } from '../tokens.stylex';
import { type LeadStore, type Raw, toast, isDemo } from '../live';
import { handOver } from '../handover';
import { DetailsForm, TYPES, type Det } from '../ui/details';
import { NotesPanel } from '../ui/notes';
import { HistFilter, callExtras, saleExtras, useHistKind } from '../ui/history';
import { useHome, HistSlot } from './PersonPage';
import { Home, roomsOf } from './Calls';
import stockDemo from '../stock/demo.json';
import { createPortal } from 'react-dom';
import { Matches } from '../ui/matches';
import { matchesFor, newMatches, hasCriteria, pitch, smsLink, type Match } from '../matches';
import { TimeframeEdit, TextEdit, PriceEdit, BuyEdit, showMoney, type BuyRaw } from '../ui/factedit';
import { TagPicker, dayKey } from '../ui/pickers';
import { TimeWheel } from '../ui/wheel';
import { usePipe, loadPipe, appr, apptTxt, sydToISO, sydInput, apprNoResult } from '../pipe';
import { upload, usable, links, bare, type NoteFile } from '../notefiles';
import { DealBlock, ON_DEAL } from '../ui/deal';
import { leadToDeal } from '../ui/addperson';
import { openText, openRefer } from '../ui/textsheet';

import { send } from '../live';
import type { Note } from '../data';
import { type Lead } from '../data';
import { Icon, useAsk, usePanelSize, toggleFull, Known, SectionButton, Menu, TopChip, ToolButton, BuyStrip, GroupBar, LeadHead, LeadRow, Panel, PanelTop, Section, Facts, Empty, SheetRow, useNarrow, type LeadRowData } from '../ui/parts';
import { fmtPh } from '../phone';

type G = Lead['group'];
const GROUPS: [G, string | undefined, boolean][] = [['Overdue', 'var(--p-late)', true], ['Today', 'var(--p-accent)', false], ['Next 7 days', undefined, false], ['Later', undefined, false], ['No date', undefined, false]];

const rowData = (l: Lead): LeadRowData => ({
  name: l.name, tag: l.role === 'Seller' ? 'seller' : l.role === 'Buyer' ? 'buyer' : l.role === 'Buying and selling' ? 'both' : 'plain', tagLabel: l.role, tags: l.tags, photo: l.photo, status: l.status, send: l.send,
  place: [l.address, l.suburb].filter(Boolean).join(', '), about: l.about, meta: [l.timeframe, l.spoke].filter(Boolean).join(' · '),
  next: l.next, when: l.group === 'Overdue' ? undefined : l.when,   // no "days late" (Hayden, 13 Dec): the Overdue group says it
  tone: l.group === 'Overdue' ? 'late' : l.group === 'Today' ? 'today' : undefined, noteAt: l.noteAt, note: l.note });

// the stages, their words and colours, as the current app has them (js/05-messages-sidebar.js LST2, js/91-standard.js STC)
const STAGES: [string, string, string][] = [['Lead', 'Lead', 'var(--p-accentText)'], ['Appraisal Booked', 'Appraisal booked', 'var(--p-laterText)'], ['Appraisal', 'Appraisal done', 'var(--p-nothingText)'],
  ['Listed', 'Listed', 'var(--p-winText)'], ['Sold', 'Sold', 'var(--p-doneText)'], ['Purchased', 'Purchased', 'var(--p-leadText)'], ['Listed Elsewhere', 'Listed elsewhere', 'var(--p-text3)'],
  ['Not Ready', 'Not ready', 'var(--p-text3)'], ['Do Not Contact', 'Do not contact', 'var(--p-badText)']];
const asked92 = new Set<number>();
const DEAL = ['Appraisal Booked', 'Appraisal', 'Listed', 'Sold', 'Listed Elsewhere'];
const DEAL90: Record<string, string> = { 'Appraisal Booked': 'appraisal', Appraisal: 'appraisal', Listed: 'listed', Sold: 'sold', 'Listed Elsewhere': 'listed_other' };   // stages that need their home on the board

export function LeadPanel({ l, store, onClose: close, ctx, onOpen, page }: { l: Lead; store?: LeadStore; onClose: () => void; ctx?: number; onOpen?: (id: number) => void; page?: boolean }) {
  // closing an open person with no follow up date asks for one first, once (js/92 needsDate)
  const onClose = () => { const r = store?.raw(l.id); if (!isDemo() && r && ['Lead', 'Not Ready'].includes(r.status || 'Lead') && !r.follow_up && !asked92.has(l.id)) { asked92.add(l.id);
      const b = [...document.querySelectorAll('aside button, [data-person] button, [data-page] button')].find(x => /^Follow up/.test(x.textContent || '')) as HTMLElement | undefined; if (b) { setMenu({ at: b, kind: 'fu' }); toast('Pick when to follow up'); return; } }
    close(); };
  // possible duplicates show under the name, with Merge (js/92 dupes and merge92)
  const [dupes, setDupes] = useState<Raw[]>([]), [askNode, ask] = useAsk();
  useEffect(() => { setDupes([]); if (isDemo()) return; let gone = false; send('dupes', { id: l.id }, { fn: 'integrations' }).then(x => { if (!gone) setDupes(x.rows || []); }).catch(() => {}); return () => { gone = true; }; }, [l.id]);
  async function merge(b: Raw) { if (!(await ask(`Merge ${b.name || 'them'} into this person?`, 'Merge'))) return;
    try { const r = await send('merge', { a: l.id, b: b.id }, { fn: 'integrations' }); setDupes([]); store?.refresh(); if (r.id && r.id !== l.id) onOpen?.(r.id); toast('Merged'); } catch (e) { toast("Couldn't merge. " + (e as Error).message); } }
  const full = usePanelSize().full, narrow = useNarrow();
  const allTags = [...new Set((store?.data || []).flatMap(x => x.tags || []))].sort((a, b) => a.localeCompare(b));
  const [menu, setMenu] = useState<{ at: HTMLElement; kind: 'stage' | 'pass' | 'role' | 'fu' | 'tag' | 'appt' | 'more' } | null>(null);
  const [editing, setEditing] = useState(false), [draft, setDraft] = useState<Det | null>(null);
  const [was, setWas] = useState(l.id); if (was !== l.id) { setWas(l.id); setEditing(false); setDraft(null); }   // another lead opened: the form closes
  const r0 = store?.raw(l.id);
  const det: Det = r0 ? { name: r0.name || '', phone: r0.phone || '', address: r0.address || '', suburb: r0.suburb || '', lead_type: r0.lead_type || '', source: r0.source === 'Letterbox Drop' ? 'Card Drop' : r0.source || '' }
    : { name: l.name, phone: l.phone, address: l.address, suburb: l.suburb, lead_type: (TYPES.find(t => t[1] === l.role) || [''])[0], source: '' };
  async function saveDet(d: Det) {
    const flat = (x: Det) => JSON.stringify({ ...x, phone: String(x.phone || '').replace(/\s/g, '') });   // spaces the form added to the number are not a change (HAY-123)
    if (flat(d) === flat(det)) { setEditing(false); return; }
    setEditing(false); setDraft(null);
    const lead = Object.fromEntries(Object.entries(d).map(([k, v]) => [k, v || null]));   // an empty box saves as blank, as the current app does
    const ok = await store?.change(l.id, 'save_lead', { id: l.id, lead }, { raw: lead, demo: { name: d.name || d.address || fmtPh(d.phone || '') || 'Unnamed lead', phone: d.phone, address: d.name ? d.address : '', suburb: d.suburb, role: (TYPES.find(t => t[0] === d.lead_type) || [0, l.role])[1] } });
    if (ok) toast('Saved'); else { setDraft(d); setEditing(true); } }   // refused: the form comes back with what was typed
  // notes: the same requests as the current app (lead_note to add, the notes function to edit, delete_lead_note to delete)
  const rawNotes = (): Raw[] => (store?.raw(l.id)?.notes || []) as Raw[];
  const now = () => new Date().toISOString(), today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
  const demoNotes = (list: Note[]) => ({ notes: list, note: list[0]?.body || 'No notes yet', noteAt: list[0]?.at });
  async function addNote(body: string) {
    const ok = await store?.change(l.id, 'lead_note', { id: l.id, body }, { raw: { notes: [{ at: now(), body }, ...rawNotes()], last_contact: today() },
      demo: demoNotes([{ id: -Date.now(), at: 'Today', body }, ...(l.notes || [])]) });
    if (ok && !isDemo()) store?.refresh();   // the new note gets its id, so it can be edited straight away
    return !!ok; }
  async function editNote(n: Note, body: string) {
    if (!body) { toast("A note can't be empty. Delete it instead"); return false; }
    const r = rawNotes().find(x => x.id === n.id) || {};
    return !!(await store?.change(l.id, 'edit_lead_note', { lead_id: l.id, id: n.id, body }, { raw: { notes: [{ ...r, body, at: now() }, ...rawNotes().filter(x => x.id !== n.id)] },
      demo: demoNotes([{ ...n, body, at: 'Today' }, ...(l.notes || []).filter(x => x.id !== n.id)]) })); }
  async function deleteNote(n: Note) {
    const r = rawNotes().find(x => x.id === n.id) || {};
    const ok = await store?.change(l.id, 'delete_lead_note', { id: n.id, lead_id: l.id }, { raw: { notes: rawNotes().filter(x => x.id !== n.id) },
      demo: demoNotes((l.notes || []).filter(x => x.id !== n.id)) });
    if (!ok) return;
    toast('Note deleted', { label: 'Undo', run: async () => {
      if (isDemo()) { store?.change(l.id, 'x', {}, { demo: demoNotes([n, ...(l.notes || []).filter(x => x.id !== n.id)]) }); return; }
      try { await send('add_note', { lead_id: l.id, body: r.body || '', at: r.at || r.created_at, files: (r.files || []).map(({ path, name, type }: Raw) => ({ path, name, type })) }); store?.refresh(); toast('Note back'); }
      catch (e) { toast("Couldn't bring it back. " + (e as Error).message); } } }); }
  // photos and files on notes (js/73-note-files.js): links last a day, so they're fetched each time a lead opens
  const [urls, setUrls] = useState<Record<string, string>>({});
  const hasFiles = (l.notes || []).some(n => n.files?.length);
  useEffect(() => { let gone = false; setUrls({}); if (hasFiles) links(l.id).then(u => { if (!gone) setUrls(u); }).catch(() => {}); return () => { gone = true; }; }, [l.id, hasFiles]);
  async function addFiles(list: FileList | File[], typed: string, n?: Note) {
    const { files, error } = usable(list); if (error) { toast(error); return false; }
    toast(files.length > 1 ? `Adding ${files.length} files…` : /^image/.test(files[0].type) ? 'Adding the photo…' : 'Adding the file…');
    try {
      const up: NoteFile[] = []; for (const f of files) up.push(await upload(l.id, f));
      setUrls(u => ({ ...u, ...Object.fromEntries(up.map(f => [f.path, f.url!])) }));
      if (n) {
        const r = rawNotes().find(x => x.id === n.id) || {};
        const ok = await store?.change(l.id, 'attach', { lead_id: l.id, id: n.id, files: up.map(bare) }, { raw: { notes: [{ ...r, files: [...(r.files || []), ...up.map(bare)], at: now() }, ...rawNotes().filter(x => x.id !== n.id)] },
          demo: demoNotes([{ ...n, files: [...(n.files || []), ...up], at: 'Today' }, ...(l.notes || []).filter(x => x.id !== n.id)]) });
        if (ok) toast('Added to the note'); return !!ok; }
      const ok = await store?.change(l.id, 'add_note', { lead_id: l.id, body: typed, files: up.map(bare) }, { raw: { notes: [{ at: now(), body: typed, files: up.map(bare) }, ...rawNotes()] },
        demo: demoNotes([{ id: -Date.now(), at: 'Today', body: typed, files: up }, ...(l.notes || [])]) });
      if (ok) { toast('Note saved'); if (!isDemo()) store?.refresh(); } return !!ok;
    } catch (e) { toast("Couldn't add that. " + (e as Error).message); return false; } }
  async function removeFile(n: Note, f: NoteFile) {
    const left = (n.files || []).filter(x => x.path !== f.path);
    if (!left.length && !n.body.trim()) return deleteNote(n);   // the only thing on the note: the note goes, with Undo
    const r = rawNotes().find(x => x.id === n.id) || {};
    const ok = await store?.change(l.id, 'unattach', { lead_id: l.id, id: n.id, path: f.path }, { raw: { notes: rawNotes().map(x => x.id === n.id ? { ...r, files: (r.files || []).filter((y: Raw) => y.path !== f.path) } : x) },
      demo: demoNotes((l.notes || []).map(x => x.id === n.id ? { ...x, files: left } : x)) });
    if (!ok) return;
    toast(/^image/.test(f.type) ? 'Photo removed' : 'File removed', { label: 'Undo', run: () => { store?.change(l.id, 'attach', { lead_id: l.id, id: n.id, files: [bare(f)], keep_date: true },
      { raw: { notes: rawNotes().map(x => x.id === n.id ? { ...x, files: [...(x.files || []), bare(f)] } : x) }, demo: demoNotes((l.notes || []).map(x => x.id === n.id ? { ...x, files: [...(x.files || []), f] } : x)) }); } }); }
  // follow up (js/87-lead-head.js): the day saves as a lead change, the time through the integrations function; Undo puts both back
  const r1 = store?.raw(l.id) || {};
  const fuDay: string | undefined = r1.follow_up ? String(r1.follow_up).slice(0, 10) : undefined, fuTime: string | undefined = r1.follow_up_time || undefined;
  const tm = (t?: string | null) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return (h % 12 || 12) + (m ? ':' + String(m).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm'); };
  const dayTxt = (d: string) => d === dayKey(0) ? 'Today' : d === dayKey(1) ? 'Tomorrow' : new Date(d + 'T00:00').toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
  const fuLabel = isDemo() ? l.followUp : fuDay ? dayTxt(fuDay) + (fuTime ? ', ' + tm(fuTime) : '') : undefined;
  async function setFollowUp(day: string | null, time: string | null, undo = true) {
    const prev = { day: fuDay || null, time: fuTime || null }; setMenu(null);
    const ok = await store?.change(l.id, 'save_lead', { id: l.id, lead: { follow_up: day } }, { raw: { follow_up: day, follow_up_time: time },
      demo: { followUp: day ? dayTxt(day) + (time ? ', ' + tm(time) : '') : undefined } });
    if (!ok) return;
    if (!isDemo()) try { await send('fu_time', { id: l.id, time }); } catch (e) { toast("Couldn't save the time. " + (e as Error).message); }
    if (undo) toast(day ? `Follow up saved for ${dayTxt(day)}` : 'Follow up cleared', prev.day ? { label: 'Undo', run: () => setFollowUp(prev.day, prev.time, false) } : undefined); }
  // tags (js/23-leads-pipeline.js): saved through the edits function; removing one can be undone
  const tagsNow = (): string[] => (store?.raw(l.id)?.tags as string[]) || l.tags || [];
  async function saveTags(tags: string[]) { return store?.change(l.id, 'set_tags', { id: l.id, tags }, { raw: { tags }, demo: { tags } }); }
  async function addTag(t: string) { setMenu(null); const have = tagsNow(); if (have.some(x => x.toLowerCase() === t.toLowerCase())) return; await saveTags([...have, t].slice(0, 12)); }
  async function removeTag(t: string) { const before = tagsNow(); if (await saveTags(before.filter(x => x !== t))) toast(`Removed ${t}`, { label: 'Undo', run: () => { saveTags(before); } }); }
  // Seller or buyer (js/87-lead-head.js ty87): Undo on the message
  async function setRole(v: string) { setMenu(null); const prev = store?.raw(l.id)?.lead_type || (TYPES.find(t => t[1] === l.role) || [''])[0];
    if (v === prev) return; const label = (TYPES.find(t => t[0] === v) || [v, v])[1] as Lead['role'];
    const ok = await store?.change(l.id, 'save_lead', { id: l.id, lead: { lead_type: v } }, { raw: { lead_type: v }, demo: { role: label } });
    if (ok) toast('Saved', { label: 'Undo', run: () => { const back = (TYPES.find(t => t[0] === prev) || [prev, l.role])[1] as Lead['role'];
      store?.change(l.id, 'save_lead', { id: l.id, lead: { lead_type: prev || null } }, { raw: { lead_type: prev || null }, demo: { role: back } }); } }); }
  // the appraisal button (js/40-facts.js ff40 and apptLeadGo40): books the home's deal and moves the lead with it
  const pipe = usePipe(), pid = r1.property_id as number | undefined, deal = pid ? pipe.find(x => x.property_id === pid) : pipe.find(x => x.lead_id === l.id);
  const [showDeal, setShowDeal] = useState(false), [was3, setWas3] = useState(l.id); if (was3 !== l.id) { setWas3(l.id); setShowDeal(false); }
  const dealOn = !!deal && (ctx === deal.property_id || ON_DEAL.includes(r1.status) || showDeal);
  const ap = appr(isDemo() ? { status: l.stage } : r1, deal);   // the demo goes through the same rules as real people
  function apTap(at: HTMLElement) {
    if (deal && deal.stage === 'appraisal' && !deal.appt_at && !deal.appraised_on && r1.status !== 'Appraisal' && r1.lead_type !== 'Past Appraisal' && !apprNoResult(deal)) return setMenu({ at, kind: 'appt' });
    if (deal) { setShowDeal(true);   // the deal block shows at the top with its tiles and results
      const done = deal.appraised_on || r1.status === 'Appraisal' || r1.lead_type === 'Past Appraisal' || apprNoResult(deal);
      if (deal.stage === 'appraisal' && !done) return setMenu({ at, kind: 'appt' });   // booked, still to come: change the time
      setTimeout(() => dispatchEvent(new CustomEvent('v2apprform', { detail: deal.property_id })), 60); return; }   // done: How did it go, to edit (Hayden, 14 Dec)
    if (!pid && !isDemo()) return toast('Link a house to this lead first: add it under Appraisals with +');
    if (pid && (r1.status === 'Appraisal' || r1.lead_type === 'Past Appraisal')) {   // done before it was ever booked here: put it in Appraisals, then How did it go
      (async () => { try { await send('set_stage', { property_id: pid, stage: 'appraisal' }); await loadPipe(); setShowDeal(true); setTimeout(() => dispatchEvent(new CustomEvent('v2apprform', { detail: pid })), 120); }
        catch (e) { toast("Couldn't open it. " + (e as Error).message); } })(); return; }
    setMenu({ at, kind: 'appt' }); }
  async function book(local: string | null) {   // no time: booked now, the time added later (the current app's No time)
    setMenu(null); const iso = local ? sydToISO(local) : '', when = iso ? apptTxt(iso) : '', fu = iso ? sydInput(new Date(iso)).slice(0, 10) : dayKey(1);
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
  // What we know (js/40-facts.js): tap a tile to edit it under the tiles; each saves the moment it's picked or saved
  const [fact, setFact] = useState<'tf' | 'mo' | 'pr' | 'buy' | null>(null);
  const [was2, setWas2] = useState(l.id); if (was2 !== l.id) { setWas2(l.id); setFact(null); }
  const TFS: Record<string, string> = { Now: 'Now', '0–1 month': '0–1 mth', '1–3 months': '1–3 mths', '3–6 months': '3–6 mths', '6–12 months': '6–12 mths', '12+ months': '12+ months', Unknown: 'Unknown' };
  const buyRaw: BuyRaw = (r1.buy && typeof r1.buy === 'object' ? r1.buy : {}) as BuyRaw, hasBuy = isDemo() ? !!l.buy : Object.keys(buyRaw).length > 0;
  const known = [!!l.timeframe, !!l.motivation, !!l.theirPrice, hasBuy].filter(Boolean).length;
  async function saveFact(f: Raw, demo: Raw) { setFact(null); await store?.change(l.id, 'save_lead', { id: l.id, lead: f }, { raw: f, demo }); }
  // matching Dignam homes (index.html mcard, js/03 rejectMatch): New marks homes they haven't been shown; opening the lead
  // tells the server they've now been seen (seen_matches), as the current app does
  const listings = store?.listings || [];
  const matches = isDemo() ? [] : matchesFor(r1, listings);
  const [fresh, setFresh] = useState<number[]>([]);
  useEffect(() => { if (isDemo() || !listings.length) return; const ids = newMatches(store?.raw(l.id) || {}, listings).map(x => +x.t.id);
    setFresh(ids); if (ids.length) { send('seen_matches', { id: l.id, ids }).catch(() => {}); } }, [l.id, listings.length]);   // eslint-disable-line react-hooks/exhaustive-deps
  async function noToHome(m: Match) { const prev = (store?.raw(l.id)?.buy || {}) as Raw, buy = { ...prev, no: [...new Set([...(prev.no || []), +m.t.id])] };
    if (await store?.change(l.id, 'save_lead', { id: l.id, lead: { buy } }, { raw: { buy } }))
      toast("Removed. It won't show for them again", { label: 'Undo', run: () => { store?.change(l.id, 'save_lead', { id: l.id, lead: { buy: prev } }, { raw: { buy: prev } }); } }); }
  // 14 Dec: someone in Appraisals or Listings isn't in the Leads list, so remove() quietly did nothing. Their deal goes with them
  // (the same delete as Pipeline's), and anyone else not in the list is deleted straight on the server. Undo works for both.
  async function del() { setEditing(false);
    const dl = deal || pipe.find(x => x.lead_id === l.id);
    if (!isDemo() && (dl || !store?.raw(l.id))) {
      // 14 Dec: gone at once while the server is asked; back with a message if it says no
      const keys = [`lead-${l.id}`, dl && `deal-${dl.property_id}`], req = dl ? send('delete_pipeline', { property_id: dl.property_id, with_lead: true }) : send('delete_lead', { id: l.id });
      close(); await new Promise(r => setTimeout(r, 120));
      let r: Raw; try { r = await departing(keys, req); } catch (e) { toast("Couldn't delete. " + (e as Error).message); return; }
      loadPipe(); store?.refresh();
      toast(`${l.name} deleted`, { label: 'Undo', run: async () => { try { await send('restore_trash', { id: r.trash_id }); loadPipe(); store?.refresh(); animateIn(keys); toast('Brought back'); } catch (e) { toast("Couldn't bring it back. " + (e as Error).message); } } });
      return; }
    // the panel shuts first (without the follow up question) so the row is in view while it leaves
    close(); await new Promise(r => setTimeout(r, 120)); await store?.remove(l.id, l.name); }
  const stage = STAGES.find(x => x[0] === (l.stage || 'Lead')) || STAGES[0];
  function pickStage(v: string) { setMenu(null); if (v === (l.stage || 'Lead')) return;
    // no home linked: the current app opens the add a home form first (js/90-one-stage.js); that form isn't rebuilt yet
    if (DEAL.includes(v) && !l.home && !isDemo()) { const r = store?.raw(l.id); if (!r) return;
      leadToDeal(l.id, r, DEAL90[v], () => { store?.refresh(); loadPipe(); }).then(ok => { if (ok && v === 'Appraisal Booked') send('lead_note', { id: l.id, body: '', status: v }).catch(() => {}); }); return; }
    const r = store?.raw(l.id);
    store?.change(l.id, 'lead_note', { id: l.id, body: '', status: v, next_action: r?.next_action ?? null }, { raw: { status: v }, demo: { stage: v } });
    toast(`Moved to ${STAGES.find(x => x[0] === v)?.[1]}`); land([`lead-${l.id}`]); }
  function pass(v: string) { setMenu(null);
    if (v === 'hand') { const r = store?.raw(l.id); if (r) handOver(r); else toast('Hand over works with real leads'); }
    else { const r = store?.raw(l.id) || {}, who = { name: l.name, phone: r.phone || l.phone, email: r.email, lead_id: l.id, property_id: r.property_id || null, lead: r };
      if (v === 'send') openText(who); else openRefer(who); } }
  // What we know is two sections (Hayden, 14 Dec, option A): Selling, and Buying only when they're buying
  // the person page shows Selling and Buying side by side, always (Hayden, 17 Dec)
  const buyer = l.role === 'Buyer', buying = !!page || buyer || l.role === 'Buying and selling' || l.role === 'Investor' || !!l.buy || fact === 'buy';
      const cell = (k: 'tf' | 'pr', ic: string, lab: string, v?: string) => <button key={k} type="button" data-tip={v ? `${lab}: ${v}` : `Add ${lab.toLowerCase()}`} aria-label={v ? `${lab}: ${v}. Change` : `Add ${lab.toLowerCase()}`} aria-expanded={fact === k}
        {...stylex.props(bw.cell, !v && bw.cellAdd, fact === k && bw.addOn)} onClick={() => setFact(fact === k ? null : k)}><Icon name={ic} px={16} /><span {...stylex.props(bw.cellV)}>{v || <Icon name="plus" px={14} />}</span></button>;
  const sellSec = <>
      {!buyer && <Section title="Selling">
        <div {...stylex.props(bw.strip2)}>{cell('tf', 'clock', 'Timeframe', l.timeframe)}{cell('pr', 'tag', 'Their price', l.theirPrice)}</div>
        {fact !== 'mo' && <button type="button" {...stylex.props(bw.long, !l.motivation && bw.cellAdd)} onClick={() => setFact('mo')} aria-label={l.motivation ? `Motivation: ${l.motivation}. Change` : 'Add motivation'}>
          <span {...stylex.props(bw.longI)}><Icon name="flag" px={16} /></span><span {...stylex.props(bw.longT)}>{l.motivation || 'Motivation'}</span></button>}
        {fact === 'tf' && <TimeframeEdit value={r1.timeframe} onPick={v => saveFact({ timeframe: v }, { timeframe: TFS[v] })} />}
        {fact === 'mo' && <TextEdit value={r1.motivation ?? l.motivation} placeholder="Motivation" onCancel={() => setFact(null)} onSave={v => saveFact({ motivation: v || null }, { motivation: v || undefined })} />}
        {fact === 'pr' && <PriceEdit value={r1.expect_price ? +r1.expect_price : null} onCancel={() => setFact(null)} onSave={v => saveFact({ expect_price: v }, { theirPrice: showMoney(v) || undefined })} />}
        {!buying && <button type="button" {...stylex.props(bw.also)} onClick={() => setFact('buy')}><Icon name="plus" px={14} />Also buying</button>}   {/* inside Selling, not floating */}
      </Section>}
  </>;
  const buySec = <>
      {buying && <Section title="Buying">
        {fact === 'buy' ? <BuyEdit value={buyRaw} onCancel={() => setFact(null)} onSave={b => saveFact({ buy: b }, { wants: Object.keys(b).length ? 'Edited' : undefined })} />
          : l.buy ? <div {...stylex.props(bw.wrap0)} role="button" tabIndex={0} aria-label="Edit what they want to buy" onClick={() => setFact('buy')} onKeyDown={e => { if (e.key === 'Enter') setFact('buy'); }}><BuyStrip b={l.buy} /></div>
          : page ? <>{/* always open on the person page, the same shape as Selling (Hayden, 17 Dec) */}
            <div {...stylex.props(bw.strip2)}>{([['tag', 'Budget'], ['bed', 'Rooms']] as const).map(([ic, lab]) => <button key={ic} type="button" aria-label={`Add ${lab.toLowerCase()}`} data-tip={`Add ${lab.toLowerCase()}`} {...stylex.props(bw.cell, bw.cellAdd)} onClick={() => setFact('buy')}><Icon name={ic} px={16} /><span {...stylex.props(bw.cellV)}><Icon name="plus" px={14} /></span></button>)}</div>
            <button type="button" {...stylex.props(bw.long, bw.cellAdd)} onClick={() => setFact('buy')} aria-label="Add suburbs"><span {...stylex.props(bw.longI)}><Icon name="pin" px={16} /></span><span {...stylex.props(bw.longT)}>Suburbs</span></button></>
          : <button type="button" {...stylex.props(bw.long, bw.cellAdd)} onClick={() => setFact('buy')}><span {...stylex.props(bw.longI)}><Icon name="plus" px={16} /></span><span {...stylex.props(bw.longT)}>What they want</span></button>}
        {/* matching homes sit inside Buying, right under what they want (Hayden, 14 Dec) */}
        {!isDemo() && hasCriteria(r1.buy) && fact !== 'buy' && <div {...stylex.props(bw.matches)}><span {...stylex.props(bw.mLab)}>Matches</span><Matches list={matches} fresh={fresh} loaded={listings.length > 0}
      sms={r1.phone ? m => smsLink(r1.phone, pitch(r1, m.t)) : undefined} onNo={noToHome} /></div>}
      </Section>}
  </>;
  // the person page: Buying the same shape as Selling, always open (two cells and a row), and the matches across the page under both (Hayden, 17 Dec)
  const b0 = l.buy, short = (p?: string) => p ? p.replace(/^\$?([\d.]+)([mk]) to \$([\d.]+)\2$/, '$$$1 to $3$2') : '';
  const rooms = b0 ? [b0.beds && `${b0.beds} bed`, b0.baths && `${b0.baths} bath`, b0.cars && `${b0.cars} car`].filter(Boolean).join(' ') : '';
  const where = b0 ? [b0.type, (b0.suburbs || []).join(', '), ...(b0.musts || [])].filter(Boolean).join(' · ') : '';
  const bcell = (ic: string, lab: string, v?: string) => <button key={ic} type="button" data-tip={v ? `${lab}: ${v}` : `Add ${lab.toLowerCase()}`} aria-label={v ? `${lab}: ${v}. Change` : `Add ${lab.toLowerCase()}`}
    {...stylex.props(bw.cell, !v && bw.cellAdd)} onClick={() => setFact('buy')}><Icon name={ic} px={16} /><span {...stylex.props(bw.cellV)}>{v || <Icon name="plus" px={14} />}</span></button>;
  const buyPage = <Section title="Buying">
    {fact === 'buy' ? <BuyEdit value={buyRaw} onCancel={() => setFact(null)} onSave={b => saveFact({ buy: b }, { wants: Object.keys(b).length ? 'Edited' : undefined })} /> : <>
      <div {...stylex.props(bw.strip2)}>{bcell('tag', 'Budget', short(b0?.price))}{bcell('bed', 'Rooms', rooms)}</div>
      <button type="button" {...stylex.props(bw.long, !where && bw.cellAdd)} onClick={() => setFact('buy')} aria-label={where ? `Wants: ${where}. Change` : 'Add what they want'}>
        <span {...stylex.props(bw.longI)}><Icon name="pin" px={16} /></span><span {...stylex.props(bw.longT)}>{where || 'Type and suburbs'}</span></button></>}
  </Section>;
  const dm = isDemo() && l.buy ? matchesFor({ buy: { min: 1100000, max: 1600000, beds: 3 } }, stockDemo.listings as Raw[]) : null;   // the demo shows what matches look like
  const matchPage = (dm ? dm.length > 0 : hasCriteria(r1.buy)) && fact !== 'buy' && <Section title="Matching Dignam homes">
    <Matches grid list={dm || matches} fresh={fresh} loaded={!!dm || listings.length > 0} sms={r1.phone ? m => smsLink(r1.phone, pitch(r1, m.t)) : undefined} onNo={noToHome} /></Section>;
  // the person page's History: their calls and the office's notes from the home, with their notes (17 Dec)
  const home = useHome(page || narrow ? (pid ?? (isDemo() ? 900 + l.id : null)) : null, { street_address: l.address, suburb: l.suburb }), [hk, setHk] = useHistKind(), histSlot = useContext(HistSlot);
  const histSec = <Section title="History" aside={<HistFilter k={hk} set={setHk} />}>
        <NotesPanel top notes={hk === 'all' || hk === 'notes' ? l.notes || [] : []} extra={[...(hk === 'all' || hk === 'calls' ? callExtras(home) : []), ...(hk === 'all' || hk === 'sales' ? saleExtras(home) : [])]} urls={urls} onAdd={addNote} onEdit={editNote} onDelete={deleteNote} onFiles={addFiles} onRemoveFile={removeFile} /></Section>;
  const pops = <>
    {menu?.kind === 'fu' && <TimeWheel at={menu.at} title="Follow up" auto iso={fuDay && fuTime ? sydToISO(`${fuDay}T${fuTime.slice(0, 5)}`) : undefined} day={fuDay && !fuTime ? fuDay : undefined}
      onClose={() => setMenu(null)} onGo={v => setFollowUp(v.slice(0, 10), v.slice(11, 16))} />}
    {menu?.kind === 'appt' && <TimeWheel at={menu.at} title={`Appraisal with ${l.name.split(/\s*(?:&| and )\s*/)[0].split(' ')[0]}`} iso={deal?.appt_at} onClose={() => setMenu(null)} onGo={book} onSkip={() => book(null)} />}
    {menu?.kind === 'tag' && <TagPicker at={menu.at} have={tagsNow()} all={allTags} onClose={() => setMenu(null)} onSet={tags => { saveTags(tags); }} />}
    {menu?.kind === 'role' && <Menu at={menu.at} onClose={() => setMenu(null)} onPick={setRole} items={TYPES.map(([v, label]) => ({ v, label, on: label === l.role }))} />}
    {menu && (menu.kind === 'stage' || menu.kind === 'pass') && <Menu at={menu.at} onClose={() => setMenu(null)} onPick={menu.kind === 'stage' ? pickStage : pass}
      items={menu.kind === 'stage' ? STAGES.map(([v, label, dot]) => ({ v, label, dot, on: v === (l.stage || 'Lead') })) : [{ v: 'send', label: 'Send info' }, { v: 'hand', label: 'Hand over to another team' }, { v: 'refer', label: 'Refer to an agent' }]} />}
  </>;
  // a phone (25 Dec, Hayden: "too messy, too many components"): the name, then what's known as plain lines, then what was
  // said. What isn't known isn't shown; one line adds it. Everything done now and then is in the menu at the top.
  const [sub, setSub] = useState<'house' | 'match' | 'add' | null>(null); useEffect(() => { setSub(null); }, [l.id]);
  if (narrow && !page) {
    const rm = home ? roomsOf(home).map(([, n, w]) => `${n} ${w}`).join(', ') : '', wants = [short(b0?.price), rooms.replace(/ (?=\d)/g, ', '), b0?.type, ...(b0?.suburbs || []), ...(b0?.musts || [])].filter(Boolean) as string[], wantsBuy = buying || !!wants.length;
    const gaps = [...(buyer ? [] : [!l.timeframe && ['tf', 'Timeframe', 'clock'], !l.theirPrice && ['pr', 'Price they hope for', 'tag'], !l.motivation && ['mo', 'Motivation', 'flag']]), !wantsBuy && ['buy', 'What they want to buy', 'house']].filter(Boolean) as ['tf' | 'mo' | 'pr' | 'buy', string, string][];
    const found = dm || (hasCriteria(r1.buy) ? matches : []), inDeal = dealOn && !!deal, shut = () => setFact(null), nEnt = (l.notes || []).length + callExtras(home).length + saleExtras(home).length;
    const more = (v: string) => { const at = menu!.at; setMenu(null); if (v === 'edit') setEditing(true); else if (v === 'tag') setMenu({ at, kind: 'tag' }); else if (v === 'task') dispatchEvent(new Event('v2starttask')); else pass(v); };
    return <Panel onClose={onClose} label={l.name}>
      <PanelTop name={l.name} role={l.role} status={stage[1]} statusColor={stage[2]} address={[l.address, l.suburb].filter(Boolean).join(', ')} spoke="" phone={l.phone} tags={l.tags} onClose={onClose}
        acts={{ onStatus: at => setMenu({ at, kind: 'stage' }), onRole: at => setMenu({ at, kind: 'role' }), onTag: at => setMenu({ at, kind: 'tag' }) }} tools={<ToolButton icon="more" label="More" onClick={at => setMenu({ at, kind: 'more' })} />} />
      {dupes.length > 0 && <div {...stylex.props(dp.box)}>{dupes.map(d => <div key={d.id} {...stylex.props(dp.row)}><span {...stylex.props(dp.t)}><i {...stylex.props(dp.why)}>{d.why}</i> {d.name}</span><button {...stylex.props(dp.btn)} onClick={() => merge(d)}>Merge</button></div>)}</div>}
      {inDeal && <DealBlock x={deal!} p={r1} onBook={at => setMenu({ at, kind: 'appt' })} onTheirPrice={() => setFact('pr')} onPerson={pt => pt ? store?.patch(l.id, pt) : store?.refresh()} />}
      <Details>
        <Detail label="Follow up" value={fuLabel || 'Set a date'} tone={!fuLabel ? 'add' : l.group === 'Overdue' ? 'late' : undefined} aria={`Follow up: ${fuLabel || 'Set a date'}`} onClick={at => setMenu({ at, kind: 'fu' })} />
        {!inDeal && !buyer && (!deal || deal.stage === 'appraisal') && <Detail label="Appraisal" value={ap.k ? ap.t : 'Book one'} tone={ap.k ? undefined : 'add'} aria={`Appraisal: ${ap.t}`} onClick={apTap} />}
        {!buyer && l.timeframe && <Detail label="Timeframe" value={l.timeframe} aria={`Timeframe: ${l.timeframe}. Change`} onClick={() => setFact('tf')} />}
        {!buyer && l.theirPrice && <Detail label="Price" value={l.theirPrice} aria={`Their price: ${l.theirPrice}. Change`} onClick={() => setFact('pr')} />}
        {!buyer && l.motivation && <Detail label="Motivation" value={l.motivation} aria={`Motivation: ${l.motivation}. Change`} onClick={() => setFact('mo')} />}
        {wantsBuy && <Detail label="Buying" value={wants[0] || 'Add what they want'} sub={wants.slice(1).join(', ') || undefined} tone={wants.length ? undefined : 'add'} aria="What they want to buy. Change" onClick={() => setFact('buy')} />}
        {wantsBuy && found.length > 0 && <Detail label="Matches" value={found.length === 1 ? '1 home' : `${found.length} homes`} chev aria="Matching Dignam homes" onClick={() => setSub('match')} />}
        {home && <Detail label="House" value={rm || 'View'} chev aria="The house" onClick={() => setSub('house')} />}
        {gaps.length > 0 && <Detail label="" value="Add details" tone="add" onClick={() => gaps.length === 1 ? setFact(gaps[0][0]) : setSub('add')} />}
      </Details>
      <LeadTasks address={[l.address, l.suburb].filter(Boolean).join(', ')} property_id={store?.raw(l.id)?.property_id ?? null} />
      <Section title="History" aside={<>{l.spoke}{(nEnt > 4 || hk !== 'all') && <HistFilter k={hk} set={setHk} />}</>}>
        <NotesPanel top notes={hk === 'all' || hk === 'notes' ? l.notes || [] : []} extra={[...(hk === 'all' || hk === 'calls' ? callExtras(home) : []), ...(hk === 'all' || hk === 'sales' ? saleExtras(home) : [])]} urls={urls} onAdd={addNote} onEdit={editNote} onDelete={deleteNote} onFiles={addFiles} onRemoveFile={removeFile} /></Section>
      {sub === 'house' && home && <PhonePage label="The house" title={[l.address, l.suburb].filter(Boolean).join(', ') || 'House'} onBack={() => setSub(null)}><Home r={home} rooms={roomsOf(home)} phone /></PhonePage>}
      {sub === 'match' && <PhonePage label="Matching homes" title="Matching homes" onBack={() => setSub(null)}><div {...stylex.props(bw.pageN)}><Matches list={found} fresh={fresh} loaded={!!dm || listings.length > 0} sms={r1.phone ? m => smsLink(r1.phone, pitch(r1, m.t)) : undefined} onNo={noToHome} /></div></PhonePage>}
      {sub === 'add' && <BottomSheet title="Add details" onClose={() => setSub(null)}>{gaps.map(([k, lab, ic]) => <SheetRow key={k} icon={ic} title={lab} chev onClick={() => { setSub(null); setFact(k); }} />)}</BottomSheet>}
      {fact === 'tf' && <BottomSheet title="Timeframe" onClose={shut}><TimeframeEdit value={r1.timeframe} onPick={v => saveFact({ timeframe: v }, { timeframe: TFS[v] })} /></BottomSheet>}
      {fact === 'mo' && <BottomSheet title="Motivation" onClose={shut}><TextEdit value={r1.motivation ?? l.motivation} placeholder="Motivation" onCancel={shut} onSave={v => saveFact({ motivation: v || null }, { motivation: v || undefined })} /></BottomSheet>}
      {fact === 'pr' && <BottomSheet title="Price they hope for" onClose={shut}><PriceEdit value={r1.expect_price ? +r1.expect_price : null} onCancel={shut} onSave={v => saveFact({ expect_price: v }, { theirPrice: showMoney(v) || undefined })} /></BottomSheet>}
      {fact === 'buy' && <BottomSheet title="What they want to buy" onClose={shut}><BuyEdit value={buyRaw} onCancel={shut} onSave={b => saveFact({ buy: b }, { wants: Object.keys(b).length ? 'Edited' : undefined })} /></BottomSheet>}
      {editing && <BottomSheet title="Their details" onClose={() => { setEditing(false); setDraft(null); }}><DetailsForm start={draft || det} onSave={saveDet} onCancel={() => { setEditing(false); setDraft(null); }} onDelete={del} /></BottomSheet>}
      {menu?.kind === 'more' && <PhoneMenu label="More" onClose={() => setMenu(null)} onPick={more} items={[{ v: 'edit', label: 'Edit their details', icon: 'pencil' }, { v: 'tag', label: 'Add a tag', icon: 'tag' }, { v: 'task', label: 'Start a task', icon: 'check' }, { v: 'send', label: 'Send info', icon: 'msg' }, { v: 'hand', label: 'Hand over to another team', icon: 'users' }, { v: 'refer', label: 'Refer to an agent', icon: 'send' }]} />}
      {pops}{askNode}
    </Panel>; }
  const body = <>
    <PanelTop noClose={page} name={l.name} role={l.role} status={stage[1]} statusColor={stage[2]} address={[l.address, l.suburb].filter(Boolean).join(", ")} spoke={l.spoke} phone={l.phone} followUp={fuLabel} tags={l.tags} onClose={onClose}
      acts={{ extra: l.role !== 'Buyer' && (!deal || deal.stage === 'appraisal') && <TopChip icon="house" label="Appraisal" value={ap.t} onClick={apTap} />,   /* not on a listing or a sale (Hayden, 14 Dec) */ onStatus: at => setMenu({ at, kind: 'stage' }), onRole: at => setMenu({ at, kind: 'role' }), onFollowUp: at => setMenu({ at, kind: 'fu' }), onTag: at => setMenu({ at, kind: 'tag' }), onRemoveTag: removeTag }} tools={<>{!page && <ToolButton icon={full ? 'shrink' : 'grow'} label={full ? 'Make smaller' : 'Full screen'} menu={false} onClick={toggleFull} />}<ToolButton icon="pencil" label="Edit their details" menu={false} on={editing} onClick={() => setEditing(x => !x)} /><ToolButton icon="send" label="Hand over or refer" onClick={at => setMenu({ at, kind: 'pass' })} /></>} />
    {editing && <Section title="Their details"><DetailsForm start={draft || det} onSave={saveDet} onCancel={() => { setEditing(false); setDraft(null); }} onDelete={del} /></Section>}
    {dupes.length > 0 && <div {...stylex.props(dp.box)}>{dupes.map(d => <div key={d.id} {...stylex.props(dp.row)}><span {...stylex.props(dp.t)}><i {...stylex.props(dp.why)}>{d.why}</i> {d.name}</span><button {...stylex.props(dp.btn)} onClick={() => merge(d)}>Merge</button></div>)}</div>}
    {askNode}
    {/* three blocks (Hayden, 14 Dec): their sale (Selling, then the appraisal or listing), their purchase (Buying, then matching homes), the work (Tasks, Notes) */}
    {page ? <><div {...stylex.props(bw.pair, buyer && bw.one)}>{sellSec}{buyPage}</div>{matchPage}</> : sellSec}
    {dealOn && deal && <DealBlock x={deal} p={r1} onBook={at => setMenu({ at, kind: 'appt' })} onTheirPrice={() => setFact('pr')} onPerson={pt => pt ? store?.patch(l.id, pt) : store?.refresh()} />}
    <div {...stylex.props(bw.gap)} />
    {!page && buySec}
    {!page && <div {...stylex.props(bw.gap)} />}
    <LeadTasks address={[l.address, l.suburb].filter(Boolean).join(', ')} property_id={store?.raw(l.id)?.property_id ?? null} />
    {page ? histSlot && createPortal(histSec, histSlot)
      : <Section title="Notes"><NotesPanel notes={l.notes || []} urls={urls} onAdd={addNote} onEdit={editNote} onDelete={deleteNote} onFiles={addFiles} onRemoveFile={removeFile} /></Section>}
    {pops}
  </>;
  return page ? body : <Panel onClose={onClose} label={l.name}>{body}</Panel>;
}

// the list in the order it shows, for the person page's 3 of 12 and J and K (17 Dec)
export const leadOrder = (leads: Lead[]) => { const fl = lfCount() ? leads.filter(lfMatch) : leads; return GROUPS.flatMap(([g]) => fl.filter(l => l.group === g)); };
export function LeadsList({ leads, open, setOpen }: { leads: Lead[]; open: number | null; setOpen: (id: number | null) => void }) {
  const [shut, setShut] = useState<Record<string, boolean>>({ 'Next 7 days': true, Later: true, 'No date': true });
  const wide = open === null;
  useLF(); const fl = lfCount() ? leads.filter(lfMatch) : leads;
  const groups = GROUPS.map(([g]) => { const rows = fl.filter(l => l.group === g); return { g, rows, n: rows.length, open: !shut[g] }; }).filter(x => x.n);
  if (!groups.length) return lfCount() ? <Empty line="No leads match" action="Clear filters" onClick={clearLF} /> : <Empty line="No leads yet" action="Add a lead" />;
  return <div ref={flow}>
    <LeadHead wide={wide} />
    {groups.map(x => { const [, edge, hot] = GROUPS.find(y => y[0] === x.g)!;
      return <div key={x.g} ref={flow}>
        <GroupBar name={x.g} n={x.n} edge={edge} hot={hot} shut={!x.open} onToggle={() => setShut({ ...shut, [x.g]: x.open })} />
        {x.open && x.rows.map(l => <LeadRow key={l.id} row={`lead-${l.id}`} d={rowData(l)} edge={edge} wide={wide} on={open === l.id} onClick={() => setOpen(open === l.id ? null : l.id)} />)}
      </div>; })}
  </div>;
}


const dp = stylex.create({
  box: { display: 'flex', flexDirection: 'column', gap: '2px', paddingInline: space.s5, paddingBottom: space.s3 },
  row: { display: 'flex', alignItems: 'center', gap: space.s3, minHeight: '40px', paddingLeft: space.s4, backgroundColor: color.surface, boxShadow: `inset 3px 0 0 ${color.warn}` },
  t: { flexGrow: 1, minWidth: 0, fontSize: size.sm, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  why: { fontStyle: 'normal', color: color.warnText, fontWeight: 600 },
  btn: { height: '40px', paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.raised2, ':hover': color.raised3 }, color: color.text1, fontSize: size.sm, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
});

// the Filter button above Leads
export function LeadFilterButton({ leads }: { leads: Lead[] }) { useLF(); const [at, setAt] = useState<HTMLElement | null>(null);
  const uniq = (xs: string[]) => [...new Map(xs.filter(Boolean).map(x => [x.trim().toLowerCase(), x.trim()])).values()].sort((a, b) => a.localeCompare(b));
  return <><HeadButton icon="filter" label="Filter" count={lfCount()} onClick={el => setAt(el)} />
    {at && <FilterPop at={at} onClose={() => setAt(null)} onClear={clearLF} groups={[
      { title: 'Type', all: uniq(leads.map(l => l.role)), have: LF.role, onSet: v => setLF('role', v) },
      { title: 'Suburb', all: uniq(leads.map(l => l.suburb)), have: LF.suburb, onSet: v => setLF('suburb', v) },
      { title: 'Tag', all: uniq(leads.flatMap(l => l.tags || [])), have: LF.tag, onSet: v => setLF('tag', v) }]} />}</>; }

const LONG = 14;
const bw = stylex.create({
  gap: { height: space.s4, flexShrink: 0 }, pageN: { paddingInline: space.s5, paddingBlock: space.s4 }, pair: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', alignItems: 'start' }, one: { gridTemplateColumns: 'minmax(0, 1fr)' }, matches: { marginTop: space.s3, display: 'flex', flexDirection: 'column', gap: space.s2 }, mLab: { fontSize: size.sm, fontWeight: 600, color: color.text2 }, alsoWrap: { paddingInline: space.s5, paddingTop: space.s2 },
  strip2: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '2px' }, wrap0: { cursor: 'pointer' },
  also: { width: '100%', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer' },   // a full row like Start a task
  long: { width: '100%', minHeight: '44px', display: 'flex', alignItems: 'center', gap: space.s3, marginTop: '2px', paddingInline: space.s4, paddingBlock: space.s3, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, lineHeight: 1.45, textAlign: 'left', cursor: 'pointer' },
  longI: { flexShrink: 0, display: 'flex', paddingTop: '2px' },
  longT: { minWidth: 0, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }, wrap: { marginTop: '2px', cursor: 'pointer' },
  strip: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '2px' },
  cell: { height: '48px', justifyContent: 'center', minWidth: 0, display: 'flex', alignItems: 'center', gap: space.s3, paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer', textAlign: 'left' },
  cellAdd: { color: color.accentText },
  cellV: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center' },
  adds: { display: 'flex', gap: '2px' }, addsGap: { marginTop: '2px' },
  add: { flex: '1 1 0', minWidth: 0, height: '36px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' },
  addOn: { backgroundColor: { default: color.selected, ':hover': color.selected }, color: color.text1 } });
