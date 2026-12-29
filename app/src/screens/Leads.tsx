// Leads (stress test, 12 Dec), built only from the shared parts and Hayden's foundation picks: one line rows 32 high
// as blocks 2px apart, a coloured left edge for when each lead is due, coloured tag blocks, short even width numbers.
// Each group bar folds and unfolds its group (Overdue and Today start open); a long list scrolls (Hayden, 12 Dec:
// the fit to screen arrows under each group were janky, back to the original).
import { Tabs } from '../ui/phone';
import { animateIn, arrived, departing } from '../ui/leave';
import { LeadTasks } from '../tasks/LeadTasks';
import { useContext, useEffect, useRef, useState } from 'react';
import { useLF, lfCount, lfMatch, clearLF, setLF, LF } from '../leadfilter';
import { FilterPop } from '../ui/pickers';
import { HeadButton } from '../ui/parts';
import { flow } from '../ui/motion';
import * as stylex from '@stylexjs/stylex';
import { color, size, space } from '../tokens.stylex';
import { type LeadStore, type Raw, toast, isDemo, onDay } from '../live';
import { bookAppraisal, followUp, fuTxt, moveTo, saveTags as putTags, STAGES } from '../ui/leadacts';
import { PickedBar } from '../ui/rowtools';
import { pickedNow, pickRow, usePicked } from '../ui/picked';
import { setDraft as keepDraft, useStay } from '../ui/keep';
import { remember } from '../undo';
import { handOver } from '../handover';
import { DetailsForm, TYPES, type Det } from '../ui/details';
import { NotesPanel } from '../ui/notes';
import { HistFilter, callExtras, saleExtras, useHistKind } from '../ui/history';
import { useNewHome, useHome, HistSlot } from './PersonPage';
import { Home, roomsOf, HouseShot } from './Calls';
import stockDemo from '../stock/demo.json';
import { createPortal } from 'react-dom';
import { Matches } from '../ui/matches';
import { matchesFor, newMatches, hasCriteria, pitch, smsLink, type Match } from '../matches';
import { TimeframeEdit, TextEdit, PriceEdit, BuyEdit, showMoney, type BuyRaw } from '../ui/factedit';
import { TagPicker } from '../ui/pickers';
import { TimeWheel } from '../ui/wheel';
import { usePipe, loadPipe, appr, sydToISO, apprNoResult } from '../pipe';
import { upload, usable, waiting, links, bare, born, same, type NoteFile } from '../notefiles';
import { DealBlock, ON_DEAL, type DealParts } from '../ui/deal';
import { NextPerson, tel1 } from '../next/Person';
import { isNext, useNext } from '../next/look';
import { Groups, LeadTags, chipsOf, shortAddr, type RowD } from '../next/parts';
import { openText, openRefer } from '../ui/textsheet';

import { send } from '../live';
import type { Note } from '../data';
import { type Lead } from '../data';
import { Icon, useAsk, usePanelSize, toggleFull, Known, SectionButton, Menu, TopChip, ToolButton, BuyStrip, GroupBar, LeadHead, LeadRow, Panel, PanelTop, Section, Facts, Empty, useNarrow, type LeadRowData } from '../ui/parts';
import { fmtPh } from '../phone';

type G = Lead['group'];
type Pane = 'me' | 'deal' | 'match' | 'house' | 'hist';
const GROUPS: [G, string | undefined, boolean][] = [['Overdue', 'var(--p-late)', true], ['Today', 'var(--p-accent)', false], ['Next 7 days', undefined, false], ['Later', undefined, false], ['With other agents', undefined, false], ['No date', undefined, false]];

const rowData = (l: Lead): LeadRowData => ({
  name: l.name, tag: l.role === 'Seller' ? 'seller' : l.role === 'Buyer' ? 'buyer' : l.role === 'Buying and selling' ? 'both' : 'plain', tagLabel: l.role, tags: l.tags, photo: l.photo, status: l.status, send: l.send,
  place: [l.address, l.suburb].filter(Boolean).join(', '), about: l.about, meta: l.timeframe, spoke: l.spoke, spokeAt: l.spokeAt, noteIso: l.noteIso,
  next: l.next, when: l.group === 'Overdue' ? undefined : l.when,   // no "days late" (Hayden, 13 Dec): the Overdue group says it
  tone: l.group === 'Overdue' ? 'late' : l.group === 'Today' ? 'today' : undefined, noteAt: l.noteAt, note: l.note });

const asked92 = new Set<number>();
// photos and files on their way up: on a new note, or added to one that's there
type Going = { k: string; n?: Note; body: string; files: NoteFile[]; lead: number };
export function LeadPanel({ l, store, onClose: close, ctx, onOpen, page }: { l: Lead; store?: LeadStore; onClose: () => void; ctx?: number; onOpen?: (id: number) => void; page?: boolean }) {
  // closing an open person with no follow up date asks for one first, once (js/92 needsDate)
  const onClose = () => { const r = store?.raw(l.id); if (!isDemo() && r && ['Lead', 'Not Ready'].includes(r.status || 'Lead') && !r.follow_up && !r.with_who && !asked92.has(l.id)) { asked92.add(l.id);
      const b = [...document.querySelectorAll('aside button, [data-person] button')].find(x => /^Follow up/.test(x.textContent || '')) as HTMLElement | undefined; if (b) { setMenu({ at: b, kind: 'fu' }); toast('Pick when to follow up'); return; } }
    close(); };
  // possible duplicates show under the name, with Merge (js/92 dupes and merge92)
  const [dupes, setDupes] = useState<Raw[]>([]), [askNode, ask] = useAsk();
  useEffect(() => { setDupes([]); if (isDemo()) return; let gone = false; send('dupes', { id: l.id }, { fn: 'integrations' }).then(x => { if (!gone) setDupes(x.rows || []); }).catch(() => {}); return () => { gone = true; }; }, [l.id]);
  async function merge(b: Raw) { if (!(await ask(`Merge ${b.name || 'them'} into this person?`, 'Merge'))) return;
    try { const r = await send('merge', { a: l.id, b: b.id }, { fn: 'integrations' }); setDupes([]); store?.refresh(); if (r.id && r.id !== l.id) onOpen?.(r.id); toast('Merged'); } catch (e) { toast("Couldn't merge. " + (e as Error).message); } }
  const full = usePanelSize().full, narrow = useNarrow(), next = useNext();
  const allTags = [...new Set((store?.data || []).flatMap(x => x.tags || []))].sort((a, b) => a.localeCompare(b));
  const [menu, setMenu] = useState<{ at: HTMLElement; kind: 'stage' | 'pass' | 'role' | 'fu' | 'tag' | 'appt' } | null>(null);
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
  async function addNote(body: string) { const nid = -Date.now();
    const ok = await store?.change(l.id, 'lead_note', { id: l.id, body }, { raw: { notes: [{ at: now(), body }, ...rawNotes()], last_contact: today() },
      demo: demoNotes([{ id: nid, at: 'Today', body }, ...(l.notes || [])]) }, true);
    if (ok && !isDemo()) store?.refresh();   // the new note gets its id, so it can be edited straight away
    // Ctrl Z takes it off again and puts the words back in the box. The server names it a moment later, so it's found by its words
    if (ok) remember(async () => { const n: Raw | undefined = isDemo() ? { id: nid } : rawNotes().find(x => x.id != null && String(x.body || '').trim() === body.trim()); if (!n) return toast("That one can't be undone");
      if (await store?.change(l.id, 'delete_lead_note', { id: n.id, lead_id: l.id }, { raw: { notes: rawNotes().filter(x => x.id !== n.id) }, demo: demoNotes(l.notes || []) }, true)) keepDraft('note:' + l.id, body); });
    return !!ok; }
  async function editNote(n: Note, body: string) {
    if (!body) { toast("A note can't be empty. Delete it instead"); return false; }
    const r = rawNotes().find(x => x.id === n.id) || {};
    return !!(await store?.change(l.id, 'edit_lead_note', { lead_id: l.id, id: n.id, body }, { raw: { notes: [{ ...r, body, at: now() }, ...rawNotes().filter(x => x.id !== n.id)] },
      demo: demoNotes([{ ...n, body, at: 'Today' }, ...(l.notes || []).filter(x => x.id !== n.id)]) })); }
  async function deleteNote(n: Note) {
    const r = rawNotes().find(x => x.id === n.id) || {};
    const ok = await store?.change(l.id, 'delete_lead_note', { id: n.id, lead_id: l.id }, { raw: { notes: rawNotes().filter(x => x.id !== n.id) },
      demo: demoNotes((l.notes || []).filter(x => x.id !== n.id)) }, true);
    if (!ok) return;
    toast('Note deleted', { label: 'Undo', run: async () => {
      if (isDemo()) { store?.change(l.id, 'x', {}, { demo: demoNotes([n, ...(l.notes || []).filter(x => x.id !== n.id)]) }); return; }
      try { await send('add_note', { lead_id: l.id, body: r.body || '', at: r.at || r.created_at, files: (r.files || []).map(({ path, name, type }: Raw) => ({ path, name, type })) }); store?.refresh(); toast('Note back'); }
      catch (e) { toast("Couldn't bring it back. " + (e as Error).message); } } }); }
  // rang and nobody picked up: kept as a note, without counting as speaking to them (the notes function leaves last spoke alone)
  async function noAnswer(more: string) { const body = 'No answer' + (more ? '. ' + more : ''), ok = await store?.change(l.id, 'add_note', { lead_id: l.id, body, files: [] }, { raw: { notes: [{ at: now(), body }, ...rawNotes()] }, demo: demoNotes([{ id: -Date.now(), at: 'Today', body }, ...(l.notes || [])]) }, true);
    if (ok && !isDemo()) store?.refresh(); if (ok) toast('No answer', { label: 'Undo', run: async () => { const n: Raw | undefined = isDemo() ? undefined : rawNotes().find(x => x.id != null && String(x.body || '').trim() === body); if (isDemo()) { store?.change(l.id, 'x', {}, { demo: demoNotes(l.notes || []) }); return; } if (!n) return toast("That one can't be undone"); store?.change(l.id, 'delete_lead_note', { id: n.id, lead_id: l.id }, { raw: { notes: rawNotes().filter(x => x.id !== n.id) } }, true); } }); return !!ok; }
  // not ready, with the day to try again: one save, one Undo
  async function notReady(day: string | null) { const was = { status: r1.status || 'Lead', follow_up: (r1.follow_up as string) || null }, put = (f: Raw, stage?: string, fu?: string) => store?.change(l.id, 'save_lead', { id: l.id, lead: f }, { raw: f, demo: { stage, followUp: fu } }, true);
    if (await put({ status: 'Not Ready', follow_up: day }, 'Not Ready', fuTxt(day))) toast('Not ready' + (day ? '. Follow up ' + fuTxt(day) : ''), { label: 'Undo', run: () => { put(was, l.stage, l.followUp); } }); }
  // photos and files on notes (js/73-note-files.js): links last a day, so they're fetched each time a lead opens
  const [urls, setUrls] = useState<Record<string, string>>({}), [going, setGoing] = useState<Going[]>([]);
  const hasFiles = (l.notes || []).some(n => n.files?.length);
  useEffect(() => { let gone = false; setUrls({}); if (hasFiles) links(l.id).then(u => { if (!gone) setUrls(u); }).catch(() => {}); return () => { gone = true; }; }, [l.id, hasFiles]);
  async function addFiles(list: FileList | File[], typed: string, n?: Note) {
    const { files, error } = usable(list); if (error) { toast(error); return false; }
    // on the note straight away, faint with a line filling under it, then solid: no message needed to say it's happening
    const show = files.map(waiting), slot = { k: show[0].path, n, body: typed, files: show, lead: l.id }; setGoing(g => [slot, ...g]);
    const step = (p: string, v: number) => setGoing(g => g.map(x => x.k === slot.k ? { ...x, files: x.files.map(f => f.path === p ? { ...f, going: v } : f) } : x)), done = () => setGoing(g => g.filter(x => x.k !== slot.k));
    try {
      const up: NoteFile[] = []; for (const [i, f] of files.entries()) { const u = await upload(l.id, f, v => step(show[i].path, v)); u.url = show[i].url; same.set(u.path, show[i].path); step(show[i].path, 1); up.push(u); }
      if (!n) born.set(up[0].path, slot.k);
      setUrls(u => ({ ...u, ...Object.fromEntries(up.map(f => [f.path, f.url!])) }));
      if (n) {
        const r = rawNotes().find(x => x.id === n.id) || {};
        done(); const ok = await store?.change(l.id, 'attach', { lead_id: l.id, id: n.id, files: up.map(bare) }, { raw: { notes: [{ ...r, files: [...(r.files || []), ...up.map(bare)], at: now() }, ...rawNotes().filter(x => x.id !== n.id)] },
          demo: demoNotes([{ ...n, files: [...(n.files || []), ...up], at: 'Today' }, ...(l.notes || []).filter(x => x.id !== n.id)]) });
        return !!ok; }
      done(); const ok = await store?.change(l.id, 'add_note', { lead_id: l.id, body: typed, files: up.map(bare) }, { raw: { notes: [{ at: now(), body: typed, files: up.map(bare) }, ...rawNotes()] },
        demo: demoNotes([{ id: -Date.now(), at: 'Today', body: typed, files: up }, ...(l.notes || [])]) });
      if (ok && !isDemo()) store?.refresh(); return !!ok;
    } catch (e) { done(); toast("Couldn't add that. " + (e as Error).message); return false; } }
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
  const fuLabel = isDemo() ? l.followUp : fuTxt(fuDay, fuTime);
  const setFollowUp = (day: string | null, time: string | null) => { setMenu(null); if (store) followUp(store, [l], day, time); };
  // tags (js/23-leads-pipeline.js): saved through the edits function; removing one can be undone
  const tagsNow = (): string[] => (store?.raw(l.id)?.tags as string[]) || l.tags || [];
  const saveTags = (tags: string[], own?: boolean) => putTags(store, l, tags, own);
  async function addTag(t: string) { setMenu(null); const have = tagsNow(); if (have.some(x => x.toLowerCase() === t.toLowerCase())) return; await saveTags([...have, t].slice(0, 12)); }
  async function removeTag(t: string) { const before = tagsNow(); if (await saveTags(before.filter(x => x !== t), true)) toast(`Removed ${t}`, { label: 'Undo', run: () => { saveTags([...tagsNow().filter(x => x !== t), t], true); } }); }
  // Seller or buyer (js/87-lead-head.js ty87): Undo on the message
  async function setRole(v: string) { setMenu(null); const prev = store?.raw(l.id)?.lead_type || (TYPES.find(t => t[1] === l.role) || [''])[0];
    if (v === prev) return; const label = (TYPES.find(t => t[0] === v) || [v, v])[1] as Lead['role'];
    const ok = await store?.change(l.id, 'save_lead', { id: l.id, lead: { lead_type: v } }, { raw: { lead_type: v }, demo: { role: label } }, true);
    if (ok) toast('Saved', { label: 'Undo', run: () => { const back = (TYPES.find(t => t[0] === prev) || [prev, l.role])[1] as Lead['role'];
      store?.change(l.id, 'save_lead', { id: l.id, lead: { lead_type: prev || null } }, { raw: { lead_type: prev || null }, demo: { role: back } }, true); } }); }
  // the appraisal button (js/40-facts.js ff40 and apptLeadGo40): books the home's deal and moves the lead with it
  const pipe = usePipe(), pid = r1.property_id as number | undefined, deal = pid ? pipe.find(x => x.property_id === pid) : pipe.find(x => x.lead_id === l.id);
  const [showDeal, setShowDeal] = useState(false), [pane, setPane] = useState<Pane | null>(null), [was3, setWas3] = useState(l.id); if (was3 !== l.id) { setWas3(l.id); setShowDeal(false); setPane(null); }
  const dealOn = !!deal && (ctx === deal.property_id || ON_DEAL.includes(r1.status) || showDeal);
  const ap = appr(isDemo() ? { status: l.stage } : r1, deal);   // the demo goes through the same rules as real people
  function apTap(at: HTMLElement) {
    if (narrow && deal) setPane('deal');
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
  const book = (local: string | null) => { setMenu(null); bookAppraisal(store, l, deal, pid, local); };   // no time: booked now, the time added later (the current app's No time)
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
    if (await store?.change(l.id, 'save_lead', { id: l.id, lead: { buy } }, { raw: { buy } }, true))
      toast("Removed. It won't show for them again", { label: 'Undo', run: () => { const cur = (store?.raw(l.id)?.buy || {}) as Raw, back = { ...cur, no: (cur.no || []).filter((x: number) => x !== +m.t.id) }; store?.change(l.id, 'save_lead', { id: l.id, lead: { buy: back } }, { raw: { buy: back } }, true); } }); }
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
  const pickStage = (v: string) => { setMenu(null); if (v !== (l.stage || 'Lead')) moveTo(store, [l], v, true); };
  function pass(v: string) { setMenu(null);
    if (v === 'edit') { setEditing(true); setPane('me'); }
    else if (v === 'hand') { const r = store?.raw(l.id); if (r) handOver(r); else toast('Hand over works with real leads'); }
    else { const r = store?.raw(l.id) || {}, who = { name: l.name, phone: r.phone || l.phone, email: r.email, lead_id: l.id, property_id: r.property_id || null, lead: r };
      if (v === 'send') openText(who); else openRefer(who); } }
  // What we know is two sections (Hayden, 14 Dec, option A): Selling, and Buying only when they're buying
  // the person page shows Selling and Buying side by side, always (Hayden, 17 Dec)
  const buyer = l.role === 'Buyer', buying = !!page || narrow || buyer || l.role === 'Buying and selling' || l.role === 'Investor' || !!l.buy || fact === 'buy';
      const cell = (k: 'tf' | 'pr', ic: string, lab: string, v?: string) => <button key={k} type="button" data-tip={v ? `${lab}: ${v}` : `Add ${lab.toLowerCase()}`} aria-label={v ? `${lab}: ${v}. Change` : `Add ${lab.toLowerCase()}`} aria-expanded={fact === k}
        {...stylex.props(bw.cell, !v && bw.cellAdd, fact === k && bw.addOn)} onClick={() => setFact(fact === k ? null : k)}><Icon name={ic} px={16} /><span {...stylex.props(bw.cellV, narrow && !v && bw.word)}>{v || (narrow ? lab.replace('Their price', 'Price') : <Icon name="plus" px={14} />)}</span></button>;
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
            <div {...stylex.props(bw.strip2)}>{([['tag', 'Budget'], ['bed', 'Rooms']] as const).map(([ic, lab]) => <button key={ic} type="button" aria-label={`Add ${lab.toLowerCase()}`} data-tip={`Add ${lab.toLowerCase()}`} {...stylex.props(bw.cell, bw.cellAdd)} onClick={() => setFact('buy')}><Icon name={ic} px={16} /><span {...stylex.props(bw.cellV, narrow && bw.word)}>{narrow ? lab : <Icon name="plus" px={14} />}</span></button>)}</div>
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
    {...stylex.props(bw.cell, !v && bw.cellAdd)} onClick={() => setFact('buy')}><Icon name={ic} px={16} /><span {...stylex.props(bw.cellV, narrow && !v && bw.word)}>{v || (narrow ? lab : <Icon name="plus" px={14} />)}</span></button>;
  const buyPage = <Section title="Buying">
    {fact === 'buy' ? <BuyEdit value={buyRaw} onCancel={() => setFact(null)} onSave={b => saveFact({ buy: b }, { wants: Object.keys(b).length ? 'Edited' : undefined })} /> : <>
      <div {...stylex.props(bw.strip2)}>{bcell('tag', 'Budget', short(b0?.price))}{bcell('bed', 'Rooms', rooms)}</div>
      <button type="button" {...stylex.props(bw.long, !where && bw.cellAdd)} onClick={() => setFact('buy')} aria-label={where ? `Wants: ${where}. Change` : 'Add what they want'}>
        <span {...stylex.props(bw.longI)}><Icon name="pin" px={16} /></span><span {...stylex.props(bw.longT)}>{where || 'Type and suburbs'}</span></button></>}
  </Section>;
  const dm = isDemo() && l.buy ? matchesFor({ buy: { min: 1100000, max: 1600000, beds: 3 } }, stockDemo.listings as Raw[]) : null;   // the demo shows what matches look like
  const matchPage = (dm ? dm.length > 0 : hasCriteria(r1.buy)) && fact !== 'buy' && <Section title="Matching Dignam homes">
    <Matches grid={!narrow} list={dm || matches} fresh={fresh} loaded={!!dm || listings.length > 0} sms={r1.phone ? m => smsLink(r1.phone, pitch(r1, m.t)) : undefined} onNo={noToHome} /></Section>;
  const noteList = (): Note[] => { const mine = going.filter(g => g.lead === l.id), add = (n: Note) => { const g = mine.filter(x => x.n && x.n.id === n.id); return g.length ? { ...n, files: [...(n.files || []), ...g.flatMap(x => x.files)] } : n; };
    return [...mine.filter(g => !g.n).map(g => ({ at: 'Today', iso: now(), body: g.body, files: g.files })), ...(l.notes || []).map(add)]; };
  // the person page's History: their calls and the office's notes from the home, with their notes (17 Dec)
  const home = useHome(page || narrow ? (pid ?? (next && deal ? deal.property_id : null) ?? (isDemo() ? 900 + l.id : null)) : null, { street_address: l.address, suburb: l.suburb }), [hk, setHk] = useHistKind(), histSlot = useContext(HistSlot);
  const fresh1 = useNewHome(home, l.address, l.suburb), house = fresh1.moved ? fresh1.row : home;
  const histSec = <Section title="History" aside={<HistFilter k={hk} set={setHk} />}>
        <NotesPanel k={'note:' + l.id} top notes={hk === 'all' || hk === 'notes' ? noteList() : []} extra={[...(hk === 'all' || hk === 'calls' ? callExtras(home) : []), ...(hk === 'all' || hk === 'sales' ? saleExtras(home) : [])]} urls={urls} onAdd={addNote} onEdit={editNote} onDelete={deleteNote} onFiles={addFiles} onRemoveFile={removeFile} /></Section>;
  // phones (25 Dec): the computer's panels one at a time behind a joined bar, the same bar as a call
  const deadl = dealOn && !!deal, panes = [{ v: 'me', label: 'Person' }, ...(deadl ? [{ v: 'deal', label: deal!.stage === 'appraisal' ? 'Appraisal' : deal!.stage === 'sold' ? 'Sale' : 'Listing' }] : []), ...(matchPage ? [{ v: 'match', label: 'Matches' }] : []), ...(home ? [{ v: 'house', label: 'House' }] : []), { v: 'hist', label: 'History' }] as { v: Pane; label: string }[];
  const at0 = pane || (deadl && ctx === deal!.property_id ? 'deal' : 'me'), at = panes.some(x => x.v === at0) ? at0 : 'me';
  const menus = <>
    {menu?.kind === 'fu' && <TimeWheel at={menu.at} title="Follow up" auto iso={fuDay && fuTime ? sydToISO(`${fuDay}T${fuTime.slice(0, 5)}`) : undefined} day={fuDay && !fuTime ? fuDay : undefined}
      onClose={() => setMenu(null)} onGo={v => setFollowUp(v.slice(0, 10), v.slice(11, 16))} />}
    {menu?.kind === 'appt' && <TimeWheel at={menu.at} title={`Appraisal with ${l.name.split(/\s*(?:&| and )\s*/)[0].split(' ')[0]}`} iso={deal?.appt_at} onClose={() => setMenu(null)} onGo={book} onSkip={() => book(null)} />}
    {menu?.kind === 'tag' && (next && store ? <LeadTags at={menu.at} l={l} store={store} all={allTags} onClose={() => setMenu(null)} /> : <TagPicker at={menu.at} have={tagsNow()} all={allTags} onClose={() => setMenu(null)} onSet={tags => { saveTags(tags); }} />)}
    {menu?.kind === 'role' && <Menu at={menu.at} onClose={() => setMenu(null)} onPick={setRole} items={TYPES.map(([v, label]) => ({ v, label, on: label === l.role }))} />}
    {menu && (menu.kind === 'stage' || menu.kind === 'pass') && <Menu at={menu.at} onClose={() => setMenu(null)} onPick={menu.kind === 'stage' ? pickStage : pass}
      items={menu.kind === 'stage' ? STAGES.map(([v, label, dot]) => ({ v, label, dot, on: v === (l.stage || 'Lead') })) : [...(narrow ? [{ v: 'edit', label: 'Edit their details' }] : []), { v: 'send', label: 'Send info' }, { v: 'hand', label: 'Hand over to another team' }, { v: 'refer', label: 'Refer to an agent' }]} />}
  </>;
  // the new look (28 Dec): the same person, everything above still does the work, laid out in next/Person.tsx
  if (next && (page || narrow) && store) { const view = (d?: DealParts) => <NextPerson l={l} store={store} r={r1} home={home} house={house} moved={fresh1.moved} deal={deal} d={d} notes={noteList()} urls={urls} addNote={addNote} editNote={editNote} deleteNote={deleteNote} addFiles={addFiles} removeFile={removeFile}
      dupes={dupes} merge={merge} stage={[stage[1], stage[2]]} openMenu={(at, kind) => setMenu({ at, kind })} pass={pass} editing={editing} setEditing={setEditing} form={<DetailsForm start={draft || det} onSave={saveDet} onCancel={() => { setEditing(false); setDraft(null); }} onDelete={del} />}
      det={det} del={del} ap={ap.t} apTap={apTap} canAppraise={l.role !== 'Buyer' && (!deal || deal.stage === 'appraisal')} followUp={fuLabel} fuDay={fuDay} saveFact={saveFact} buy={buyRaw} matches={dm || matches} fresh={fresh} noToHome={noToHome} sms={r1.phone ? m => smsLink(r1.phone, pitch(r1, m.t)) : undefined}
      noAnswer={noAnswer} notReady={notReady} />;
    const inner = <>{deal && dealOn ? <DealBlock x={deal} p={r1.last_contact || !l.spokeAt ? r1 : { ...r1, last_contact: l.spokeAt }} onBook={at => setMenu({ at, kind: 'appt' })} onPerson={pt => pt ? store.patch(l.id, pt) : store.refresh()} render={view} /> : view()}{askNode}{menus}</>;
    return page ? inner : <Panel onClose={onClose} label={l.name}>{inner}</Panel>; }
  const body = <>
    <PanelTop noClose={page} name={l.name} role={l.role} status={stage[1]} statusColor={stage[2]} address={[l.address, l.suburb].filter(Boolean).join(", ")} spoke={l.spoke} spokeAt={l.spokeAt} phone={l.phone} followUp={fuLabel} tags={l.tags} onClose={onClose} shot={narrow && home ? <HouseShot r={home} onClick={() => setPane('house')} /> : undefined} mid={narrow ? <Tabs label="This person" at={at} onPick={setPane} items={panes} /> : undefined} facts={!narrow || at === 'me'}
      acts={{ extra: l.role !== 'Buyer' && (!deal || deal.stage === 'appraisal') && <TopChip icon="house" label="Appraisal" value={ap.t} onClick={apTap} />,   /* not on a listing or a sale (Hayden, 14 Dec) */ onStatus: at => setMenu({ at, kind: 'stage' }), onRole: at => setMenu({ at, kind: 'role' }), onFollowUp: at => setMenu({ at, kind: 'fu' }), onTag: at => setMenu({ at, kind: 'tag' }), onRemoveTag: removeTag }} tools={<>{!page && !narrow && <ToolButton icon={full ? 'shrink' : 'grow'} label={full ? 'Make smaller' : 'Full screen'} menu={false} onClick={toggleFull} />}{narrow ? <ToolButton icon="more" label="Edit, send or hand over" onClick={at => setMenu({ at, kind: 'pass' })} /> : <><ToolButton icon="pencil" label="Edit their details" menu={false} on={editing} onClick={() => { setEditing(x => !x); setPane('me'); }} /><ToolButton icon="send" label="Hand over or refer" onClick={at => setMenu({ at, kind: 'pass' })} /></>}</>} />
    {(!narrow || at === 'me') && <>
    {editing && <Section title="Their details"><DetailsForm start={draft || det} onSave={saveDet} onCancel={() => { setEditing(false); setDraft(null); }} onDelete={del} /></Section>}
    {dupes.length > 0 && <div {...stylex.props(dp.box)}>{dupes.map(d => <div key={d.id} {...stylex.props(dp.row)}><span {...stylex.props(dp.t)}><i {...stylex.props(dp.why)}>{d.why}</i> {d.name}</span><button {...stylex.props(dp.btn)} onClick={() => merge(d)}>Merge</button></div>)}</div>}
    {askNode}
    {/* three blocks (Hayden, 14 Dec): their sale (Selling, then the appraisal or listing), their purchase (Buying, then matching homes), the work (Tasks, Notes) */}
    {page ? <><div {...stylex.props(bw.pair, buyer && bw.one)}>{sellSec}{buyPage}</div>{matchPage}</> : narrow ? <>{sellSec}{buyPage}</> : sellSec}</>}
    {narrow && at === 'match' && matchPage}
    {dealOn && deal && (!narrow || at === 'deal') && <DealBlock x={deal} p={r1.last_contact || !l.spokeAt ? r1 : { ...r1, last_contact: l.spokeAt }} onBook={at => setMenu({ at, kind: 'appt' })} onTheirPrice={() => setFact('pr')} onPerson={pt => pt ? store?.patch(l.id, pt) : store?.refresh()} />}
    {!narrow && <div {...stylex.props(bw.gap)} />}
    {!page && !narrow && buySec}
    {!page && !narrow && <div {...stylex.props(bw.gap)} />}
    {/* phones (24 Dec): the same one page as a computer (Hayden, 17 Dec: "the information about a lead is separated"): what was said and every call and sale together, then their tasks, then the house */}
    {narrow && at === 'hist' && histSec}
    {(!narrow || at === 'me') && <LeadTasks address={[l.address, l.suburb].filter(Boolean).join(', ')} property_id={store?.raw(l.id)?.property_id ?? null} />}
    {narrow && home && at === 'house' && <Home r={home} rooms={roomsOf(home)} page phone />}
    {page ? histSlot && createPortal(histSec, histSlot) : narrow ? null
      : <Section title="Notes"><NotesPanel k={'note:' + l.id} notes={noteList()} urls={urls} onAdd={addNote} onEdit={editNote} onDelete={deleteNote} onFiles={addFiles} onRemoveFile={removeFile} /></Section>}
    {menus}
  </>;
  return page ? body : <Panel onClose={onClose} label={l.name}>{body}</Panel>;
}

// the list in the order it shows, for the person page's 3 of 12 and J and K (17 Dec)
export const leadOrder = (leads: Lead[]) => { const fl = lfCount() ? leads.filter(lfMatch) : leads; return GROUPS.flatMap(([g]) => fl.filter(l => l.group === g)); };
// someone just added: their group opens if it was folded and their row glows, so you see where they went (Hayden, 25 Dec, from
// Linear's list). Asked for from App, which knows who was added; the row itself turns up a moment later with the next read
const added = { id: 0, at: 0 }; const addTell = new Set<() => void>();
export const showAdded = (id: number) => { added.id = id; added.at = Date.now(); addTell.forEach(f => f()); arrived([`lead-${id}`]); };
export function LeadsList({ leads, open, setOpen, store }: { leads: Lead[]; open: number | null; setOpen: (id: number | null) => void; store: LeadStore }) {
  useNext(); const [shut, setShut] = useStay<Record<string, boolean>>('leads:shut', { 'Next 7 days': true, Later: true, 'No date': true }), narrow = useNarrow(), picked = usePicked();
  const wide = open === null, [, tell] = useState(0); useEffect(() => { const f = () => tell(n => n + 1); addTell.add(f); return () => { addTell.delete(f); }; }, []);
  const fresh = Date.now() - added.at < 5000 ? leads.find(l => l.id === added.id)?.group : undefined, folded = !!fresh && !!shut[fresh]; useEffect(() => { if (folded) setShut({ ...shut, [fresh!]: false }); }, [folded]);   // eslint-disable-line react-hooks/exhaustive-deps
  useLF(); const fl = lfCount() ? leads.filter(lfMatch) : leads;
  const groups = GROUPS.map(([g]) => { const rows = fl.filter(l => l.group === g); return { g, rows, n: rows.length, open: !shut[g] }; }).filter(x => x.n);
  if (!groups.length) return lfCount() ? <Empty line="No leads match" action="Clear filters" onClick={clearLF} /> : <Empty line="No leads yet" action="Add a lead" />;
  const order = groups.flatMap(x => x.open ? x.rows.map(l => l.id) : []), mine = picked.size ? fl.filter(l => picked.has(l.id)) : [];
  const hit = (e: React.MouseEvent | undefined, id: number) => { if (!narrow && e && (e.shiftKey || e.metaKey || e.ctrlKey || pickedNow().size)) return pickRow(id, order, e.shiftKey); setOpen(open === id ? null : id); };
  if (isNext()) return <div className="n n-list" style={{ display: 'flex', flexDirection: 'column' }}><div style={{ flexGrow: 1 }}><Groups k="leads:" store={store} groups={GROUPS.map(([g]) => ({ name: g, rows: fl.filter(l => l.group === g).map((l): RowD => { const r = store.raw(l.id), tel = tel1((r?.phone as string) || l.phone);
      return { k: 'l' + l.id, row: `lead-${l.id}`, photo: l.photo, name: l.name, addr: [l.address && shortAddr(l.address), l.suburb].filter(Boolean).join(', '), chips: [...(l.stage === 'Sold' || l.stage === 'Purchased' ? [{ label: l.stage, dot: STAGES.find(x => x[0] === l.stage)![2] }] : []), ...chipsOf(l)], lead: l, said: (l.note !== 'No notes yet' && l.note) || l.about || undefined, sub: l.spoke, subAt: l.spokeAt, on: open === l.id || picked.has(l.id), open: e => hit(e, l.id), call: tel ? { label: `Call ${l.name}`, href: 'tel:' + tel, go: () => setOpen(l.id) } : undefined }; }) }))} /></div>{mine.length > 0 && !narrow && <PickedBar ls={mine} store={store} />}</div>;
  return <div {...stylex.props(li.page)}><div ref={flow} {...stylex.props(li.list)}>
    <LeadHead wide={wide} />
    {groups.map(x => { const [, edge, hot] = GROUPS.find(y => y[0] === x.g)!;
      return <div key={x.g} ref={flow}>
        <GroupBar name={x.g} n={x.n} edge={edge} hot={hot} shut={!x.open} onToggle={() => setShut({ ...shut, [x.g]: x.open })} />
        {x.open && x.rows.map(l => <LeadRow key={l.id} row={`lead-${l.id}`} d={rowData(l)} edge={edge} wide={wide} on={open === l.id || picked.has(l.id)} onClick={e => hit(e, l.id)} />)}
      </div>; })}
  </div>{mine.length > 0 && !narrow && <PickedBar ls={mine} store={store} />}</div>;
}
const li = stylex.create({ page: { display: 'flex', flexDirection: 'column', minHeight: '100%' }, list: { flexGrow: 1 } });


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
  gap: { height: space.s4, flexShrink: 0 }, pair: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', alignItems: 'start' }, one: { gridTemplateColumns: 'minmax(0, 1fr)' }, matches: { marginTop: space.s3, display: 'flex', flexDirection: 'column', gap: space.s2 }, mLab: { fontSize: size.sm, fontWeight: 600, color: color.text2 }, alsoWrap: { paddingInline: space.s5, paddingTop: space.s2 },
  strip2: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: { default: '2px', '@media (max-width: 700px)': '1px' }, backgroundColor: { default: null, '@media (max-width: 700px)': color.line } }, one1: { display: 'flex', flexDirection: 'column', gap: '1px', backgroundColor: color.line }, wrap0: { cursor: 'pointer' },
  // a phone has no hover to say what an empty cell is for, so it says it in a word
  word: { fontWeight: 400 },
  also: { width: '100%', height: { default: '36px', '@media (max-width: 700px)': '44px' }, display: 'flex', alignItems: 'center', justifyContent: { default: 'center', '@media (max-width: 700px)': 'flex-start' }, paddingInline: { default: null, '@media (max-width: 700px)': 0 }, gap: space.s2, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover, '@media (max-width: 700px)': 'transparent' }, color: color.accentText, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer' },   // a full row like Start a task
  long: { width: '100%', display: 'flex', alignItems: 'center', gap: space.s3, marginTop: { default: '2px', '@media (max-width: 700px)': '-7px' }, minHeight: { default: '44px', '@media (max-width: 700px)': '48px' }, paddingInline: space.s4, paddingBlock: space.s3, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, lineHeight: 1.45, textAlign: 'left', cursor: 'pointer' },
  longI: { flexShrink: 0, display: 'flex', paddingTop: '2px' },
  longT: { minWidth: 0, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }, wrap: { marginTop: '2px', cursor: 'pointer' },
  strip: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '2px' },
  cell: { height: '48px', justifyContent: { default: 'center', '@media (max-width: 700px)': 'flex-start' }, minWidth: 0, display: 'flex', alignItems: 'center', gap: space.s3, paddingInline: space.s4, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.text1, fontFamily: 'inherit', fontSize: size.sm, fontWeight: { default: 600, '@media (max-width: 700px)': 500 }, cursor: 'pointer', textAlign: 'left' },
  cellAdd: { color: { default: color.accentText, '@media (max-width: 700px)': color.text3 } },
  cellV: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center' },
  adds: { display: 'flex', gap: '2px' }, addsGap: { marginTop: '2px' },
  add: { flex: '1 1 0', minWidth: 0, height: '36px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: space.s2, paddingInline: space.s2, borderWidth: 0, backgroundColor: { default: color.surface, ':hover': color.hover }, color: color.accentText, fontFamily: 'inherit', fontSize: size.sm, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' },
  addOn: { backgroundColor: { default: color.selected, ':hover': color.selected }, color: color.text1 } });
