// Pipeline board (13 Dec), rebuilt from the current one (js/07-crm-callsheets.js board3 and the modules that wrap it:
// 08 search, 25 peek, 26 drag, 71 cards, 83 scroll and sort, 90 one stage, 91 role tags). Three columns, Leads, Appraisals
// and Listings, each holding everyone in it and scrolling on its own. Each column has its search, its sort (kept per column
// on this device, shared with the current app) and its add. A card opens the person. Drag a card to another column to
// move them along; the requests are the current app's, word for word.
import { land } from '../ui/leave';
import { carry, flow, EASE, type Carry } from '../ui/motion';
import { edgeScroll } from '../ui/drag';
import { holdScroll, useStay } from '../ui/keep';
import { Marked } from '../ui/marked';
import * as stylex from '@stylexjs/stylex';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { color, size, space, radius } from '../tokens.stylex';
import { Icon, Menu, TagRow, useAsk, type TagKind, useNarrow } from '../ui/parts';
import { aerial, dayK3, dueIn, isDemo, money, send, toast, todayKey, type LeadStore, type Raw } from '../live';
import { loadPipe, setStage, usePipe } from '../pipe';
import type { Lead } from '../data';
import { openAdd, leadToDeal } from '../ui/addperson';
import { fmtPh } from '../phone';
import { exact, soldOf, useSales } from '../sold';
import { isNext, useNext } from '../next/look';
import { countF, pipeFits, useF } from '../next/filter';
import { shortAddr } from '../next/parts';

type K = 'ld' | 'ap' | 'ls' | 'sd';
export type Pick = { lead?: number; deal?: number };
type Card = { k: K; id: number; name: string; addr: string; photo?: string; key: string; tone: '' | 'od' | 'td'; sub: string; role?: Lead['role']; lead?: Lead; x?: Raw; r?: Raw; find: string; digits: string };

const TZ = 'Australia/Sydney';
const ROLE: Record<string, Lead['role']> = { 'Potential Vendor': 'Seller', Buyer: 'Buyer', 'Buyer/Vendor': 'Buying and selling', Investor: 'Investor', 'Past Client': 'Past client', Other: 'Other' };
const tagOf = (r: Lead['role']): TagKind => r === 'Seller' ? 'seller' : r === 'Buyer' ? 'buyer' : r === 'Buying and selling' ? 'both' : 'plain';
const syd = (d: string | number) => new Date(d).toLocaleDateString('en-CA', { timeZone: TZ });
const dd = (a: string | number, b: string | number) => Math.round((Date.parse(syd(a)) - Date.parse(syd(b))) / 864e5);
const tm = (d: string) => new Date(d).toLocaleTimeString('en-AU', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).replace(':00', '').replace(/\s/g, '').toLowerCase();
const noDay = (k: string) => dayK3(k).replace(/^\w+ /, '');
// an appraisal's card line (js/07 apK and js/39 apprCard39): when it is, or once it has a result, what to do next and the price gap
function apprLine(x: Raw): [string, '' | 'od' | 'td', string] {
  if (x.appraised_on) {
    const today = todayKey(), top = +(x.appr_high || x.appr_low) || 0, hope = +x.expect_price || 0;
    let k: [string, '' | 'od' | 'td'] | null = null;
    if (x.decide_by && x.decide_by < today) k = [`Decision was due ${noDay(x.decide_by)}`, 'od'];
    else if (x.fu_at) { const n = dueIn(syd(x.fu_at)) ?? 0; k = [n < 0 ? 'Follow up overdue' : n === 0 ? 'Follow up today' : n === 1 ? 'Follow up tomorrow' : 'Follow up ' + dayK3(syd(x.fu_at)).split(' ')[0], n < 0 ? 'od' : n === 0 ? 'td' : '']; }
    else if (+x.fu_step >= 4) k = ['List, lose or set a date', 'td'];
    else if (x.decide_by) k = ['Deciding by ' + noDay(x.decide_by), ''];
    const range = x.appr_low && x.appr_high && +x.appr_low !== +x.appr_high ? `${money(+x.appr_low)} to ${money(+x.appr_high)}` : (x.appr_high || x.appr_low) ? money(+(x.appr_high || x.appr_low)) : '';
    const sub = top && hope ? (hope - top <= 0 ? 'Hope within our price' : `Hopes ${money(hope - top)} over`) : range;
    return [...(k || ['Appraised ' + noDay(x.appraised_on), '']), sub] as [string, '' | 'od' | 'td', string]; }
  if (x.appt_at ? Date.parse(x.appt_at) < Date.now() : Date.now() - Date.parse(x.appraisal_at || x.updated_at || 0) > 2 * 864e5) return ['Needs a result', 'od', ''];
  if (!x.appt_at) return ['Book a time', 'td', ''];
  const g = dd(x.appt_at, Date.now()), day = new Date(x.appt_at).toLocaleDateString('en-AU', { timeZone: TZ, day: 'numeric', month: 'short' });
  return g < 0 ? ['Was ' + day, 'od', ''] : g === 0 ? ['Today ' + tm(x.appt_at), 'td', ''] : g === 1 ? ['Tomorrow ' + tm(x.appt_at), '', ''] : g < 7 ? [new Date(x.appt_at).toLocaleDateString('en-AU', { timeZone: TZ, weekday: 'short' }) + ' ' + tm(x.appt_at), '', ''] : [day + ' ' + tm(x.appt_at), '', ''];
}
// no status words on the cards (Hayden, 11 Dec): late, today, book a time and days on market show as the edge colour only
const QUIET = /^(overdue|today|book a time|set a time|needs a result|was .*|listed( today)?|\d+ days? on market|follow up (overdue|late|today))$/i;

// each column's orders (js/83-board-scroll.js), kept on this device under the same key as the current app
const OPTS: Record<K, [string, string][]> = {
  ld: [['due', 'Follow up date'], ['ready', 'Ready soonest'], ['new', 'Newest first'], ['name', 'Name A to Z'], ['name-d', 'Name Z to A'], ['sub', 'Suburb A to Z'], ['sub-d', 'Suburb Z to A']],
  ap: [['due', 'Appointment'], ['price', 'Price high to low'], ['price-d', 'Price low to high'], ['name', 'Name A to Z'], ['name-d', 'Name Z to A'], ['sub', 'Suburb A to Z'], ['sub-d', 'Suburb Z to A']],
  sd: [['sold', 'Newest first'], ['price', 'Price high to low'], ['price-d', 'Price low to high'], ['name', 'Name A to Z'], ['name-d', 'Name Z to A'], ['sub', 'Suburb A to Z'], ['sub-d', 'Suburb Z to A']],
  ls: [['dom', 'Days on market'], ['price', 'Price high to low'], ['price-d', 'Price low to high'], ['name', 'Name A to Z'], ['name-d', 'Name Z to A'], ['sub', 'Suburb A to Z'], ['sub-d', 'Suburb Z to A']] };
const READY: Record<string, number> = { Now: 0, '0–1 month': 1, '0-1 month': 1, '1–3 months': 2, '1-3 months': 2, '3–6 months': 3, '3-6 months': 3, '6–12 months': 4, '6-12 months': 4, '12+ months': 5 };
function sortKey(c: Card, how: string): string | number | null {
  const l = c.r, x = c.x, t = (v: unknown) => { const s = String(v || '').trim(); return s ? s.toLowerCase() : null; };
  if (how === 'name') { const real = c.name.trim(); return real && !/^\d/.test(real) && real !== 'Owner unknown' ? real.toLowerCase() : null; }
  if (how === 'sub') return t(l ? l.suburb : x ? x.suburb : c.lead?.suburb);
  if (how === 'new') { const d = Date.parse((l && l.created_at) || ''); return isNaN(d) ? null : -d; }
  if (how === 'ready') return l && READY[l.timeframe] != null ? READY[l.timeframe] * 1e5 + (l.follow_up ? Date.parse(l.follow_up) / 864e5 % 1e5 : 99999) : null;
  if (how === 'price') { const v = x ? +(x.expect_price || x.appr_high || x.appr_low || x.price) || 0 : 0; return v ? -v : null; }
  if (how === 'dom') { const d = x ? Date.parse(x.listed_at || x.updated_at || '') : NaN; return isNaN(d) ? null : d; }
  if (how === 'sold') { const d = x ? Date.parse(soldOf(x).d || x.sold_at || '') : NaN; return isNaN(d) ? null : -d; }
  if (how === 'due') return (l ? l.follow_up : x ? x.appt_at : null) || null;
  return null; }
function sorted(cs: Card[], how: string) { const desc = how.endsWith('-d'), base = how.replace(/-d$/, ''), ks = new Map(cs.map(c => [c, sortKey(c, base)]));
  return cs.slice().sort((a, b) => { const x = ks.get(a), y = ks.get(b); if (x == null || y == null) return x == y ? 0 : x == null ? 1 : -1; const r = x < y ? -1 : x > y ? 1 : 0; return desc ? -r : r; }); }
let SORTS: Record<string, string> = {}; try { SORTS = JSON.parse(localStorage.getItem('dp_sort83') || '{}'); } catch { /* none saved */ }

// a lead's address split the way the server wants a home (js/09 addrParts6)
function addrParts(l: Raw): Raw { let a = String(l.address || '').trim(), sub = String(l.suburb || '').trim();
  if (a.includes(',')) { const ps = a.split(','); a = ps[0].trim(); if (!sub) sub = ps.slice(1).join(',').trim(); }
  const u = a.match(/^(?:unit\s*|u\s*)?(\d+[a-z]?)\s*\/\s*(\d+[a-z]?(?:-\d+[a-z]?)?)\s+(.+)$/i); if (u) return { unit: u[1], house_number: u[2], street: u[3], suburb: sub };
  const n = a.match(/^(\d+[a-z]?(?:-\d+[a-z]?)?)\s+(.+)$/i); return n ? { house_number: n[1], street: n[2], suburb: sub } : { house_number: '', street: a, suburb: sub }; }
const LSRC: Record<string, string> = { 'Card Drop': 'card_drop', 'Cold Call': 'calls', 'Just Listed': 'just_listed', 'Just Sold': 'just_sold', 'Open Home': 'open_home', Database: 'crm', Referral: 'referral', 'Door Knock': 'door_knock', 'Letterbox Drop': 'card_drop', 'Social Media': 'social', Website: 'website' };
// the parts not rebuilt yet open in the current app (js/96-open-link.js), so nothing is lost on the way

// cards stretch so a column shows only whole cards, no gap and no half card at the bottom (Hayden, 13 Dec)
// cards keep their own height; only the few px left over are shared out so the last one ends at the bottom
// 14 Dec: one card height for the whole board. Each column used to fit on its own and a column whose cards already
// fitted was skipped, so Leads stretched to the bottom while Appraisals kept smaller cards and a gap. Now every column
// gets the same height, worked out from the tallest card anywhere and the space a column has.
const lists = (el: HTMLElement) => { const root = el.closest('[data-col]')?.parentElement; return root ? [...root.querySelectorAll<HTMLElement>('[data-fit]')] : [el]; };
const kidsOf = (el: HTMLElement) => [...el.children].filter(c => (c as HTMLElement).tagName === 'BUTTON' || (c as HTMLElement).getAttribute('role') === 'button') as HTMLElement[];
const fit = (el: HTMLElement) => { const all = lists(el); all.forEach(x => x.style.removeProperty('--card-h'));
  const cs = getComputedStyle(el), GAP = parseFloat(cs.rowGap) || 0, top = parseFloat(cs.paddingTop) || 0, h = el.clientHeight - top;
  // HAY-147: the most common card height sets the step; a card that needs more (a long name, many tags) keeps it, never cut
  const hs = all.flatMap(x => kidsOf(x).slice(0, 12).map(c => c.offsetHeight)).filter(Boolean), cnt = new Map<number, number>(); hs.forEach(v => cnt.set(v, (cnt.get(v) || 0) + 1));
  const nat = hs.length ? [...cnt].sort((p, q) => q[1] - p[1] || q[0] - p[0])[0][0] : 0; if (!nat || h <= 0) return;
  const n = Math.max(1, Math.floor((h + GAP) / (nat + GAP))), ch = ((h - (n - 1) * GAP) / n).toFixed(2) + 'px';
  all.forEach(x => x.style.setProperty('--card-h', ch)); };
const fitObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(es => es.forEach(e => fit(e.target as HTMLElement))) : null;
const fitMut = typeof MutationObserver !== 'undefined' ? new MutationObserver(ms => new Set(ms.map(m => m.target as HTMLElement)).forEach(fit)) : null;
const fitCards = (el: HTMLDivElement | null) => { if (!el) return; fitObs?.observe(el); fitMut?.observe(el, { childList: true }); const end = flow(el), kept = holdScroll(el, 'board:' + el.closest<HTMLElement>('[data-col]')?.dataset.col); return () => { fitObs?.unobserve(el); end?.(); kept(); }; };   // cards glide as others come and go
export function Board({ store, pick, setPick, onGo }: { store: LeadStore; pick: Pick; setPick: (p: Pick) => void; onGo: (tab: 'leads' | 'appraisal' | 'listed' | 'sold') => void }) {
  const pipe = usePipe(), next = useNext(), [askNode, ask] = useAsk(); useF(); useSales(next);
  const [q, setQ] = useStay<Record<K, string>>('board:q', { ld: '', ap: '', ls: '', sd: '' }), [qOpen, setQOpen] = useState<Record<K, boolean>>({ ld: false, ap: false, ls: false, sd: false });   // what you searched is still there when you come back
  const [sorts, setSorts] = useState<Record<string, string>>(SORTS), [menu, setMenu] = useState<{ k: K; at: HTMLElement } | null>(null);
  useEffect(() => { loadPipe(); }, []);
  const people = useMemo(() => [...(store.data || []), ...store.more], [store.data, store.more]);
  const personOf = (x: Raw) => { const all = store.all(); const r = (x.lead_id && all.find(l => l.id === x.lead_id)) || all.find(l => l.property_id === x.property_id);
    if (!r && x.lead_id) { const lead = people.find(p => p.id === x.lead_id); return lead ? { r: { id: lead.id } as Raw, lead } : null; }
    return r ? { r, lead: people.find(p => p.id === r.id) } : null; };

  const cards = useMemo(() => {
    const ld: Card[] = (store.data || []).map(l => { const r = store.raw(l.id);
      return { k: 'ld', id: l.id, name: l.name, addr: [l.address, l.suburb].filter(Boolean).join(', ') || (l.phone ? fmtPh(l.phone) : ''), photo: l.photo, key: '', sub: '',
        tone: l.group === 'Overdue' ? 'od' : l.group === 'Today' ? 'td' : '', role: l.role, lead: l, r, find: [l.name, r?.name, r?.address ?? l.address, l.suburb].join(' ').toLowerCase(), digits: String(l.phone || '').replace(/\D/g, '') }; });
    const base = isDemo() ? ld : ld.slice().sort((a, b) => String(a.r?.follow_up || '9999').localeCompare(String(b.r?.follow_up || '9999')));
    const deal = (x: Raw, k: K): Card => { const who = personOf(x), first = (String(x.lead_name || x.owner_name || '').split(/\s*(?:\/|;)\s*/)[0] || '').replace(/\([^)]*\)/g, ' ').replace(/\b(?:Mr|Mrs|Ms|Miss|Dr)\b\.*/g, ' ').replace(/\s+/g, ' ').trim();
      const [key, tone, sub] = k === 'ap' ? apprLine(x) : ['', '' as const, ''];
      const role = who ? (who.r.lead_type ? ROLE[who.r.lead_type] : undefined) : x.demo ? 'Seller' : undefined;
      return { k, id: x.property_id, name: x.lead_name || first || 'Owner unknown', addr: [x.street_address, x.suburb].filter(Boolean).join(', '), photo: aerial(x), key: QUIET.test(key.trim()) ? '' : key, tone, sub, role, x, r: who?.r, lead: who?.lead,
        find: [x.owner_name, x.street_address, x.suburb].join(' ').toLowerCase(), digits: String(x.phone || '').replace(/\D/g, '') }; };
    return { ld: base, ap: pipe.filter(x => x.stage === 'appraisal').map(x => deal(x, 'ap')), ls: pipe.filter(x => x.stage === 'listed').map(x => deal(x, 'ls')), sd: next ? pipe.filter(x => x.stage === 'sold').map(x => deal(x, 'sd')) : [] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.data, store.more, pipe, next]);

  const shown = (k: K) => { const s = q[k].trim().toLowerCase(), d = s.replace(/\D/g, '');
    const list = s ? cards[k].filter(c => c.find.includes(s) || (d.length >= 3 && c.digits.includes(d))) : cards[k];
    return sorted(next && countF('board') ? list.filter(c => pipeFits('board', { role: c.role, suburb: c.x?.suburb || c.lead?.suburb, tags: c.lead?.tags })) : list, sorts[k] || OPTS[k][0][0]); };
  const pickSort = (k: K, v: string) => { const n = { ...sorts, [k]: v }; setSorts(n); SORTS = n; try { localStorage.setItem('dp_sort83', JSON.stringify(n)); } catch { /* private mode */ } setMenu(null); };

  // opening a card: a lead opens them; a deal opens the person on it (js/91 pipeSheet), or its own sheet in the current app
  // (Hayden, 14 Dec) tapping someone goes straight to their tab (Leads, Appraisals or Listings) with them open
  const open = (c: Card) => { onGo(c.k === 'ld' ? 'leads' : c.k === 'ap' ? 'appraisal' : c.k === 'sd' ? 'sold' : 'listed'); if (c.k === 'ld') return setPick({ lead: c.id });
    if (c.lead) return setPick({ lead: c.lead.id, deal: c.id });
    setPick({ deal: c.id }); };   // a deal with nobody on it opens its own panel (DealPanel), no longer the current app

  // a drop (js/07 drop3, js/09 leadMove6, js/18 the add form when the address can't be read)
  async function drop(c: Card, to: K, fly: Carry) {
    if (c.k === to) return fly?.home();
    const keys = [c.k === 'ld' ? `lead-${c.id}` : `deal-${c.id}`, c.k === 'ld' && c.r?.property_id && `deal-${c.r.property_id}`, c.k !== 'ld' && c.r?.id && `lead-${c.r.id}`].filter(Boolean) as string[];
    // the card flies from the hand to its new slot; when the move has to ask or wait first it goes home, and glows where it lands later
    const slot = () => keys.map(k => document.querySelector<HTMLElement>(`[data-col="${to}"] [data-row~="${k}"]`)).find(Boolean); let landed = false;
    if (fly) fly.into(slot, () => { landed = true; }, () => { if (!landed) land(keys, to); }); else land(keys, to);
    if (c.k === 'ld') { const l = c.r || {}, stage = to === 'ap' ? 'appraisal' : to === 'sd' ? 'sold' : 'listed';
      if (to !== 'ap' && to !== 'ls' && to !== 'sd') return;
      if (l.property_id) return setStage(l.property_id, stage, ask, () => store.refresh());
      await leadToDeal(c.id, l, stage, () => { store.refresh(); loadPipe(); }); return; }
    if (to === 'ld') { const x = c.x || {};
      if (x.lead_id) return setPick({ lead: x.lead_id });
      if (isDemo()) return setPick({ deal: c.id });
      try { const r = await send('make_lead', { property_id: c.id }); store.refresh(); setPick({ lead: r.lead_id }); } catch (e) { toast((e as Error).message); } return; }
    return setStage(c.id, to === 'ap' ? 'appraisal' : to === 'sd' ? 'sold' : 'listed', ask, () => store.refresh()); }

  const drag = useDrag(drop);
  // (Hayden, 14 Dec, option C) a person opens beside the column you tapped: that column moves to the left and stays, the person fills the rest
  const [openK, setOpenK] = useState<K | null>(null), wide = typeof matchMedia === 'undefined' || !matchMedia('(max-width: 700px)').matches;
  const anyOpen = !!(pick.lead || pick.deal); useEffect(() => { if (!anyOpen) setOpenK(null); }, [anyOpen]);
  const kOpen = wide && anyOpen ? (openK || (pick.deal ? (shown('ls').some(c => c.id === pick.deal) ? 'ls' : 'ap') : 'ld')) : null;
  const room = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const el = room.current, rs = document.documentElement.style; if (!el) { ['--pop-l', '--pop-t', '--pop-r', '--pop-b'].forEach(v => rs.removeProperty(v)); return; }
    const put = () => { const r = el.getBoundingClientRect(); rs.setProperty('--pop-l', r.left + 'px'); rs.setProperty('--pop-t', r.top + 'px'); rs.setProperty('--pop-r', innerWidth - r.right + 'px'); rs.setProperty('--pop-b', innerHeight - r.bottom + 'px'); };
    put(); const ro = new ResizeObserver(put); ro.observe(el); addEventListener('resize', put); return () => { ro.disconnect(); removeEventListener('resize', put); ['--pop-l', '--pop-t', '--pop-r', '--pop-b'].forEach(v => rs.removeProperty(v)); }; }, [kOpen]);
  // (HAY-111) search lives in the column's top bar: the title stays, the box fills the space beside it (on a phone Sort and + step aside while searching)
  const finding = (k: K) => qOpen[k] || !!q[k], shut = (k: K) => { setQ({ ...q, [k]: '' }); setQOpen(o => ({ ...o, [k]: false })); };
  const COLS: [K, string, string, string][] = [['ld', 'Leads', 'Find a lead', 'lead'], ['ap', 'Appraisals', 'Find an appraisal', 'appraisal'], ['ls', 'Listings', 'Find a listing', 'listed']];
  const HEAD: Record<K, [string, 'hLead' | 'hWin' | 'hLater']> = { ld: ['user', 'hLead'], ap: ['house', 'hWin'], ls: ['star', 'hLater'], sd: ['check', 'hWin'] };
  if (next) return <div className="n n-bd">{[...COLS, ['sd', 'Sold', 'Find a sale', 'sold'] as [K, string, string, string]].map(([k, title, find]) => { const list = shown(k), how = sorts[k] || OPTS[k][0][0], hl = (OPTS[k].find(o => o[0] === how) || OPTS[k][0])[1];
      return <section key={k} data-col={k} className="n-col" data-over={drag.over === k ? '' : undefined}><div className="n-ch">
          {finding(k) ? <><input autoFocus type="text" inputMode="search" enterKeyHint="search" placeholder={find} aria-label={find} value={q[k]} autoComplete="off" onChange={e => setQ({ ...q, [k]: e.target.value })} onBlur={() => { if (!q[k]) shut(k); }} onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); shut(k); } }} /><button className="n-ic" data-on="" aria-label="Close search" onMouseDown={e => e.preventDefault()} onClick={() => shut(k)}><Icon name="x" px={16} /></button></>
            : <><button onClick={() => onGo(k === 'ld' ? 'leads' : k === 'ap' ? 'appraisal' : k === 'sd' ? 'sold' : 'listed')}>{title}</button><button className="n-ic" aria-label={find} data-tip={find} onClick={() => setQOpen({ ...qOpen, [k]: true })}><Icon name="search" px={16} /></button></>}
          <button className="n-ic" data-on={how !== OPTS[k][0][0] ? '' : undefined} aria-label={'Sort: ' + hl} data-tip={'Sort: ' + hl} aria-haspopup="menu" onClick={e => setMenu({ k, at: e.currentTarget })}><Icon name="sort" px={16} /></button></div>
        <div ref={flow} className="n-cl">{list.map(c => <NextCard key={c.k + c.id} c={c} q={q[k]} lifted={drag.card === c} onOpen={() => { if (!drag.justDropped()) open(c); }} onDown={e => drag.down(e, c)} />)}{!list.length && <p className="n-none">{q[k] || countF('board') ? 'No one matches' : 'Nothing here yet'}</p>}</div></section>; })}
    {drag.ghost}{menu && <Menu at={menu.at} items={OPTS[menu.k].map(([v, label]) => ({ v, label, on: (sorts[menu.k] || OPTS[menu.k][0][0]) === v }))} onPick={v => pickSort(menu.k, v)} onClose={() => setMenu(null)} />}{askNode}</div>;
  return <div {...stylex.props(b.board, !!kOpen && b.boardOpen)}>
    {COLS.filter(([k]) => !kOpen || k === kOpen).map(([k, title, find, add]) => { const list = shown(k), how = sorts[k] || OPTS[k][0][0], hl = (OPTS[k].find(o => o[0] === how) || OPTS[k][0])[1];
      return <section key={k} data-col={k} {...stylex.props(b.col, drag.over === k && b.over)}>
        <div {...stylex.props(b.head)}>
          <button {...stylex.props(b.title)} onClick={() => onGo(k === 'ld' ? 'leads' : k === 'ap' ? 'appraisal' : 'listed')}>
            <i {...stylex.props(b.hTile, b[HEAD[k][1]])}><Icon name={HEAD[k][0]} px={14} /></i>{title}</button>
          {finding(k) ? <label {...stylex.props(b.find)}>
            <input autoFocus type="text" inputMode="search" enterKeyHint="search" placeholder="Find" aria-label={find} value={q[k]} {...stylex.props(b.input)} onChange={e => setQ({ ...q, [k]: e.target.value })}
              onBlur={() => { if (!q[k]) shut(k); }} onKeyDown={e => { if (e.key === 'Escape') shut(k); }} autoComplete="off" />
            <button {...stylex.props(b.shut)} aria-label="Close search" data-tip="Close search" onMouseDown={e => e.preventDefault()} onClick={() => shut(k)}><Icon name="x" px={16} /></button></label>
          : <><span {...stylex.props(b.grow)} />
          <button {...stylex.props(b.tile)} aria-label={find} data-tip={find} onClick={() => setQOpen({ ...qOpen, [k]: true })}><Icon name="search" /></button></>}
          <button {...stylex.props(b.tile, how !== OPTS[k][0][0] && b.tileOn, finding(k) && b.narrowHide)} aria-label={'Sort: ' + hl} data-tip={'Sort: ' + hl} aria-haspopup="menu" onClick={e => setMenu({ k, at: e.currentTarget })}><Icon name="sort" /></button>
          {/* no + per column: the + at the top adds anything (Hayden, 14 Dec) */}
        </div>
        <div ref={fitCards} data-fit {...stylex.props(b.list)}>
          {list.map(c => <CardView key={c.k + c.id} c={c} q={q[k]} on={c.k === 'ld' ? pick.lead === c.id && !pick.deal : pick.deal === c.id} lifted={drag.card === c} onOpen={() => { if (!drag.justDropped()) open(c); }} onDown={e => drag.down(e, c)} />)}
          {!list.length && <p {...stylex.props(b.none)}>{q[k] ? 'No one matches' : 'Nothing here yet'}</p>}
        </div>
      </section>; })}
    {kOpen && <div ref={room} {...stylex.props(b.room)} />}
    {drag.ghost}
    {menu && <Menu at={menu.at} items={OPTS[menu.k].map(([v, label]) => ({ v, label, on: (sorts[menu.k] || OPTS[menu.k][0][0]) === v }))} onPick={v => pickSort(menu.k, v)} onClose={() => setMenu(null)} />}
    {askNode}
  </div>;
}

// HAY-147 (Hayden: make this cleaner; "see everything, nothing squashed or half showing"; then "plan this methodically"):
// one layout for every card in every column, so the eye reads the board as a grid. Three lines, all on one left edge and
// top aligned, so names line up across the columns: the name, the whole address, then what's next (coloured when late or
// today), the price gap and every tag. Nothing sits on the right of the words any more, so a card with a photo reads the
// same as one without. The house photo is a square the full height of the card, flush to the left edge (25 Dec).
// the new board's card (28 Dec): photo, name, street, and a red dot when they're overdue. Point at it for what's next
function NextCard({ c, q, lifted, ghost, onOpen, onDown }: { c: Card; q?: string; lifted?: boolean; ghost?: boolean; onOpen?: () => void; onDown?: (e: React.PointerEvent) => void }) { const [ok, setOk] = useState(true), so = c.k === 'sd' && c.x ? soldOf(c.x) : null, addr = shortAddr(c.x?.street_address || c.lead?.address || c.addr), tip = [c.key, c.sub].filter(Boolean).join(' · ');
  return <div className="n-cd" data-row={ghost ? undefined : c.k === 'ld' ? `lead-${c.id}` : `deal-${c.id}${c.r?.id ? ' lead-' + c.r.id : ''}`} data-lift={lifted ? '' : undefined} data-ghost={ghost ? '' : undefined} role="button" tabIndex={0} aria-label={`${c.name}, ${c.addr}${c.role ? ', ' + c.role : ''}${c.tone === 'od' ? ', overdue' : ''}`} onClick={onOpen} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen?.(); } }} onPointerDown={onDown}>
    <i><Icon name="house" px={16} />{c.photo && ok && <img src={c.photo} alt="" loading="lazy" draggable={false} onError={() => setOk(false)} />}</i>
    <span><b><Marked t={c.name} q={q} /></b>{so?.price ? <s>{exact(so.price)}</s> : c.tone === 'od' && <span className="n-od" data-tip={tip || 'Overdue'} />}</span><small data-tip={c.tone !== 'od' && tip ? tip : undefined}>{addr ? <Marked t={addr} q={q} /> : '\u00a0'}</small></div>; }
function CardView({ c, q, on, lifted, ghost, onOpen, onDown }: { c: Card; q?: string; on?: boolean; lifted?: boolean; ghost?: boolean; onOpen?: () => void; onDown?: (e: React.PointerEvent) => void }) {
  const tags = [...(c.role ? [{ kind: tagOf(c.role), label: c.role }] : []), ...(c.lead?.tags || []).map(t => ({ kind: 'own' as const, label: t }))];
  const [pic, setPic] = useState(!!c.photo);
  return <div data-row={c.k === 'ld' ? `lead-${c.id}` : `deal-${c.id}${c.r?.id ? ' lead-' + c.r.id : ''}`} role="button" tabIndex={0} aria-label={`${c.name}, ${c.addr}${c.role ? ', ' + c.role : ''}`} {...stylex.props(b.card, c.tone === 'od' && b.late, c.tone === 'td' && b.today, on && b.on, lifted && b.src, ghost && b.ghost, pic && b.withPic)}
    onClick={onOpen} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen?.(); } }} onPointerDown={onDown}>
    <span {...stylex.props(b.stack)}>
      <span {...stylex.props(b.name)}><Marked t={c.name} q={q} /></span>
      <span {...stylex.props(b.addr)}>{c.addr ? <Marked t={c.addr} q={q} /> : '\u00a0'}</span>
      <span {...stylex.props(b.meta)}>
        {c.key && <b {...stylex.props(b.key, c.tone === 'od' && b.keyLate, c.tone === 'td' && b.keyToday)}>{c.key}</b>}
        {c.sub && <span {...stylex.props(b.sub)}>{c.sub}</span>}
        {tags.length > 0 && <TagRow items={tags} flat wrap />}</span>
    </span>
    {pic && <img {...stylex.props(b.photo, c.tone === 'od' && b.photoLate, c.tone === 'td' && b.photoToday)} src={c.photo} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setPic(false)} />}
  </div>;
}

// drag (js/26-board-drag.js): the card lifts exactly where you grab it and follows one to one. Mouse: press and move.
// Touch: press and hold a moment, then move (a quick swipe still scrolls). Let go over another column to move it there.
function useDrag(onDrop: (c: Card, to: K, fly: Carry) => void) {
  const float = useRef<HTMLDivElement>(null), lift1 = useCallback((el: HTMLDivElement | null) => { float.current = el; (el?.firstElementChild as HTMLElement | null)?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.02)' }], { duration: 120, easing: EASE }); }, []);
  const [st, setSt] = useState<{ card: Card; r: DOMRect; x0: number; y0: number; x: number; y: number; over: K | null } | null>(null);
  const ref = useRef<{ card: Card; el: HTMLElement; pid: number; touch: boolean; x0: number; y0: number; live: boolean; timer?: number; over: K | null } | null>(null), skip = useRef(0), at = useRef<[number, number] | null>(null), goes = useRef<ReturnType<typeof edgeScroll> | null>(null);
  useEffect(() => () => goes.current?.stop(), []);
  const colAt = (x: number, y: number, from: K) => { const c = document.elementFromPoint(x, y)?.closest('[data-col]') as HTMLElement | null, k = c?.dataset.col as K | undefined; return k && k !== from ? k : null; };
  // hold a card near the end of a column and the column keeps going; which column it's over is worked out again as it does
  useEffect(() => {
    const going = goes.current ||= edgeScroll(() => { const s = ref.current; if (!s?.live || !at.current) return; const o = colAt(at.current[0], at.current[1], s.card.k); if (o !== s.over) { s.over = o; setSt(p => p && { ...p, over: o }); } });
    const lift = (x: number, y: number) => { const s = ref.current; if (!s) return; s.live = true; clearTimeout(s.timer); getSelection()?.removeAllRanges(); try { navigator.vibrate?.(8); } catch { /* none */ }
      setSt({ card: s.card, r: s.el.getBoundingClientRect(), x0: s.x0, y0: s.y0, x, y, over: null }); };
    const move = (e: PointerEvent) => { const s = ref.current; if (!s || e.pointerId !== s.pid) return;
      if (!s.live) { const far = Math.hypot(e.clientX - s.x0, e.clientY - s.y0); if (s.touch ? far > 10 : far > 5) { if (s.touch) { clearTimeout(s.timer); ref.current = null; } else lift(e.clientX, e.clientY); } return; }
      e.preventDefault(); at.current = [e.clientX, e.clientY]; going.at(e.clientX, e.clientY); s.over = colAt(e.clientX, e.clientY, s.card.k); setSt(p => p && { ...p, x: e.clientX, y: e.clientY, over: s.over }); };
    const end = (e: PointerEvent, cancel = false) => { const s = ref.current; if (!s || e.pointerId !== s.pid) return; clearTimeout(s.timer); ref.current = null; going.stop();
      if (!s.live) return; e.preventDefault(); skip.current = performance.now(); const fly = carry(float.current, s.el); setSt(null); if (!cancel && s.over) onDrop(s.card, s.over, fly); else fly?.home(); };
    const up = (e: PointerEvent) => end(e), cancel = (e: PointerEvent) => end(e, true);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && ref.current?.live) { const fly = carry(float.current, ref.current.el); ref.current = null; going.stop(); setSt(null); fly?.home(); } };
    const tm = (e: TouchEvent) => { if (ref.current?.live) e.preventDefault(); };
    addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', cancel); addEventListener('keydown', key);
    document.addEventListener('touchmove', tm, { passive: false });
    return () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); removeEventListener('keydown', key); document.removeEventListener('touchmove', tm); }; }, [onDrop]);
  const down = (e: React.PointerEvent, card: Card) => { if (ref.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const touch = e.pointerType !== 'mouse'; ref.current = { card, el: e.currentTarget as HTMLElement, pid: e.pointerId, touch, x0: e.clientX, y0: e.clientY, live: false, over: null };
    if (touch) { const x = e.clientX, y = e.clientY; ref.current.timer = window.setTimeout(() => { if (ref.current && !ref.current.live) { ref.current.live = true; setSt({ card, r: ref.current.el.getBoundingClientRect(), x0: x, y0: y, x, y, over: null }); try { navigator.vibrate?.(8); } catch { /* none */ } } }, 300); } };
  const ghost = st && <div ref={lift1} aria-hidden="true" {...stylex.props(b.float)} style={{ left: st.r.left, top: st.r.top, width: st.r.width, height: st.r.height, transform: `translate3d(${st.x - st.x0}px,${st.y - st.y0}px,0)` }}>{isNext() ? <NextCard c={st.card} ghost /> : <CardView c={st.card} ghost />}</div>;
  return { down, ghost, card: st?.card, over: st?.over ?? null, justDropped: () => performance.now() - skip.current < 400 };
}

const b = stylex.create({
  board: { display: 'grid', gridTemplateColumns: { default: 'repeat(3, minmax(232px, 1fr))', '@media (max-width: 599px)': 'repeat(3, calc(100% - 28px))' },   // 14 Dec: on a phone one whole column at a time, swipe for the next (its edge peeks in)
  gap: 0, height: '100%', minHeight: 0, overflowX: 'auto', overflowY: 'hidden', scrollSnapType: 'x mandatory', userSelect: 'none' },
  boardOpen: { gridTemplateColumns: 'minmax(232px, calc(100% / 3)) minmax(0, 1fr)' },
  room: { borderLeftWidth: '1px', borderLeftStyle: 'solid', borderLeftColor: color.line },
  col: { display: 'flex', flexDirection: 'column', minHeight: 0, minWidth: 0, borderLeftWidth: { default: 0, ':not(:first-child)': '1px' }, borderLeftStyle: 'solid', borderLeftColor: color.line,   // thin lines between columns, one board (Hayden, 14 Dec)
    scrollSnapAlign: 'start', transition: 'background-color 150ms ease-out' },
  over: { backgroundColor: color.accentSoft },
  head: { display: 'flex', alignItems: 'center', gap: { default: '2px', '@media (max-width: 700px)': 0 }, height: { default: '40px', '@media (max-width: 700px)': '44px' }, paddingLeft: space.s5, paddingRight: { default: '2px', '@media (max-width: 700px)': '6px' }, backgroundColor: color.surface, flexShrink: 0 },
  hTile: { width: { default: '24px', '@media (max-width: 700px)': '16px' }, height: '24px', display: 'grid', placeItems: 'center', color: color.onColour, flexShrink: 0 },
  hLead: { backgroundColor: { default: color.lead, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.leadText } }, hWin: { backgroundColor: { default: color.win, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.winText } }, hLater: { backgroundColor: { default: color.later, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.laterText } },
  title: { display: 'inline-flex', alignItems: 'center', gap: space.s3, height: '40px', flexShrink: 0, whiteSpace: 'nowrap', padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: { default: color.text1, ':hover': color.accentText }, fontSize: size.md, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' },
  grow: { flexGrow: 1 },
  tile: { width: { default: '36px', '@media (max-width: 700px)': '44px' }, height: { default: '36px', '@media (max-width: 700px)': '44px' }, display: 'grid', placeItems: 'center', borderWidth: 0, borderRadius: radius.control, backgroundColor: { default: color.raised2, ':hover': color.raised3, '@media (max-width: 700px)': 'transparent' }, color: color.text1, cursor: 'pointer', flexShrink: 0 },
  tileOn: { backgroundColor: { default: color.accent, ':hover': color.accentHover, '@media (max-width: 700px)': 'transparent' }, color: { default: color.onColour, '@media (max-width: 700px)': color.accentText } },
  add: {},   // + is grey like Find and Sort: one blue button on the screen, the + at the top (Hayden, 14 Dec)
  narrowHide: { display: { default: 'grid', '@media (max-width: 700px)': 'none' } },
  find: { display: 'flex', alignItems: 'center', gap: space.s3, flexGrow: 1, minWidth: 0, height: '36px', marginLeft: space.s3, paddingLeft: space.s4, backgroundColor: color.surface, boxShadow: `inset 3px 0 0 ${color.accent}`, color: color.accentText, cursor: 'text' },
  shut: { width: '36px', height: '36px', display: 'grid', placeItems: 'center', padding: 0, borderWidth: 0, backgroundColor: { default: 'transparent', ':hover': color.hover }, color: { default: color.text3, ':hover': color.text1 }, cursor: 'pointer', flexShrink: 0 },
  input: { flexGrow: 1, minWidth: 0, height: '100%', borderWidth: 0, outline: 'none', backgroundColor: 'transparent', color: color.text1, fontSize: size.md, fontFamily: 'inherit' },
  list: { flexGrow: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', overscrollBehavior: 'contain' },
  card: { position: 'relative', display: 'flex', alignItems: 'flex-start', gap: space.s4, minHeight: 'var(--card-h, 52px)', boxSizing: 'border-box', overflow: 'hidden', paddingBlock: space.s3, flexShrink: 0, paddingInline: space.s5,
    borderBottomWidth: '1px', borderBottomStyle: 'solid', borderBottomColor: color.line, backgroundColor: { default: 'transparent', ':hover': color.hover, ':active': color.raised }, cursor: 'pointer', touchAction: { default: 'pan-y', '@media (max-width: 700px)': 'auto' }, outlineOffset: '-2px' },
  withPic: { paddingLeft: 'calc(var(--card-h, 76px) + 12px)' },   // room for the square photo flush on the left, plus the 12 gap (Hayden, 25 Dec: photos on the left)
  late: { boxShadow: `inset 3px 0 0 ${color.late}` },
  photoLate: { borderLeftWidth: '3px', borderLeftStyle: 'solid', borderLeftColor: color.late }, photoToday: { borderLeftWidth: '3px', borderLeftStyle: 'solid', borderLeftColor: color.accent },   // the status edge stays on the photo's left side
  today: { boxShadow: `inset 3px 0 0 ${color.accent}` },
  on: { backgroundColor: { default: color.selected, ':hover': color.selected } },
  src: { opacity: 0.35 },
  ghost: { backgroundColor: { default: color.raised2, ':hover': color.raised3 }, transform: 'scale(1.02)', boxShadow: `0 10px 28px ${color.shade}`, cursor: 'grabbing' },
  float: { position: 'fixed', zIndex: 80, pointerEvents: 'none', willChange: 'transform' },
  photo: { position: 'absolute', top: 0, left: 0, bottom: 0, boxSizing: 'border-box', width: 'auto', height: '100%', aspectRatio: '1 / 1', objectFit: 'cover', backgroundColor: color.raised },
  stack: { display: 'flex', flexDirection: 'column', minWidth: 0, flexGrow: 1 },
  name: { minWidth: 0, fontSize: size.md, fontWeight: 600, lineHeight: '20px', overflowWrap: 'anywhere', color: color.text1 },
  addr: { fontSize: size.sm, lineHeight: '18px', color: color.text2, overflowWrap: 'anywhere' },
  meta: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: space.s4, minWidth: 0, minHeight: '18px', marginTop: '2px' },
  key: { flexShrink: 0, fontSize: size.sm, lineHeight: '18px', fontWeight: 600, color: color.text1, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' },
  keyLate: { color: color.lateText }, keyToday: { color: color.accentText },
  sub: { fontSize: size.sm, lineHeight: '18px', fontWeight: 500, color: color.text2 },
  none: { margin: 0, padding: space.s5, color: color.text3, fontSize: size.sm },
});
