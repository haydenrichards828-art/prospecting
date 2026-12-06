// ---------- Messages: one inbox for iMessage and texts, built to be checked a few times a day, not watched ----------
// Group chats only count when something is for Marlowe (tagged, her name, a reply to her, @all, her words).
// New messages are held back until the next delivery time she picks in Settings (every hour, three set times, or live).
// Focus sessions hide every alert while messages keep arriving quietly underneath.
// Live messages come from BlueBubbles running on her Mac (free). The Mac posts each new message to the inbox function on the
// server, the app reads from there, sends through there, and texts with a lead count as contact that day but stay out of the lead's notes (24 Nov).
// Settings and Mark done are kept on the server so the phone and laptop match. #demo shows example chats.

const MS15_KEY = 'dp_msgset';
const MS15_DEF = { deliver: 'three', times: ['09:00', '12:30', '16:00'], urgent: true, focusLen: 60, autoFocus: true, focusUrgent: true,
  rules: { tag: true, name: true, reply: true, all: true, words: false }, names: ['Marlowe', 'Marl'], words: ['appraisal', 'listing', 'urgent'],
  groups: {} };
// the Mac password used to be kept in the browser; it now lives on the server only
try { const o = JSON.parse(localStorage.getItem('dp_msgset') || '{}'); if (o.bbPass || o.bbUrl){ delete o.bbPass; delete o.bbUrl; localStorage.setItem('dp_msgset', JSON.stringify(o)); } } catch {}
function ms15(){ let o = {}; try { o = JSON.parse(localStorage.getItem(MS15_KEY) || '{}'); } catch {} return Object.assign({}, MS15_DEF, o, { rules: Object.assign({}, MS15_DEF.rules, o.rules || {}) }); }
function ms15Save(patch){ const o = Object.assign(ms15(), patch); delete o.bbUrl; delete o.bbPass; try { localStorage.setItem(MS15_KEY, JSON.stringify(o)); } catch {}
  if (!DEMO) ib15('prefs', { prefs: o }).catch(() => {}); return o; }
const INBOX15 = API.replace(/\/api$/, '/inbox');
async function ib15(action, body){ const r = await fetch(INBOX15, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': S.token || '' }, body: JSON.stringify(Object.assign({ action }, body || {})) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Messages had a problem'); return j; }
function ls15(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, String(v)); } catch {} return null; }

// ---------- delivery times and focus ----------
const hm15 = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };
function slots15(){ const s = ms15(); if (s.deliver === 'hourly') return Array.from({ length: 11 }, (_, i) => String(8 + i).padStart(2, '0') + ':00'); return (s.times || []).slice().sort((a, b) => hm15(a) - hm15(b)); }
// the last delivery time that has passed (as a timestamp)
function lastSlot15(now = new Date()){
  const s = ms15(); if (s.deliver === 'live') return now.getTime();
  const mins = now.getHours() * 60 + now.getMinutes(), sl = slots15(); let t = null;
  sl.forEach(x => { if (hm15(x) <= mins) t = x; });
  const d = new Date(now); if (t == null){ d.setDate(d.getDate() - 1); t = sl[sl.length - 1] || '00:00'; }
  d.setHours(Math.floor(hm15(t) / 60), hm15(t) % 60, 0, 0);
  return Math.max(d.getTime(), +(ls15('dp_deliv') || 0));
}
function nextSlot15(now = new Date()){ const s = ms15(); if (s.deliver === 'live') return null; const mins = now.getHours() * 60 + now.getMinutes();
  const n = slots15().find(x => hm15(x) > mins); return n ? t15(n) : (slots15()[0] ? 'tomorrow ' + t15(slots15()[0]) : null); }
const t15 = v => { const m = hm15(v), h = Math.floor(m / 60), mm = m % 60; return `${h % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`; };
function focus15(){ const u = +(ls15('dp_focus') || 0); if (u && u < Date.now()){ ls15('dp_focus', 0); return 0; } return u; }
function focusStart15(mins){ const m = mins || ms15().focusLen; ls15('dp_focus', m === 'end' || m >= 9999 ? Date.now() + 864e5 : Date.now() + m * 60e3); }
function focusEnd15(){ ls15('dp_focus', 0); }
const clock15 = ms => { const d = new Date(ms), t = t15(`${d.getHours()}:${d.getMinutes()}`), n = new Date(), days = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return days <= 0 ? t : days === 1 ? 'Yesterday ' + t : days < 7 ? d.toLocaleDateString('en-AU', { weekday: 'short' }) + ' ' + t : d.getDate() + ' ' + d.toLocaleDateString('en-AU', { month: 'short' }) + ' ' + t; };

// ---------- who a message is for ----------
function forMe15(m, th){
  if (m.mine || th.kind === 'auto') return false; if (!th.group) return true;
  const s = ms15(), mode = s.groups[th.id] || 'needs'; if (mode === 'never') return false; if (mode === 'every') return true;
  const t = (m.text || '').toLowerCase(), names = (s.names || []).map(n => n.toLowerCase()).filter(Boolean);
  const tagged = names.some(n => t.includes('@' + n));
  if (s.rules.tag && tagged) return 'Tagged you';
  if (s.rules.name && !tagged && names.some(n => new RegExp('\\b' + n.replace(/[^a-z]/g, '') + '\\b').test(t))) return 'Your name is in it';
  if (s.rules.reply && m.replyMine) return 'Replied to you';
  if (s.rules.all && /@(all|everyone)\b/.test(t)) return 'Message to everyone';
  if (s.rules.words && (s.words || []).some(w => w && t.includes(w.toLowerCase()))) return 'Has one of your words';
  return false;
}
const urgent15 = (m, th) => !th.group && th.lead && /cancel|reschedul|can't make|cant make|running late/i.test(m.text || '');
// held back until the next delivery, unless urgent and allowed through
function shown15(m, th){ if (m.mine || m.at <= lastSlot15()) return true; const s = ms15(); return s.urgent && urgent15(m, th) && (!focus15() || s.focusUrgent); }

// ---------- data ----------
function demo15(){ const d = new Date(), at = (h, m, back = 0) => { const x = new Date(d); x.setDate(x.getDate() - back); x.setHours(h, m, 0, 0); return x.getTime(); };
  const msg = (who, text, a, o) => Object.assign({ who, text, at: a, mine: who === 'me' }, o || {});
  return [
    { id: 'g1', group: true, name: 'Dignam sales team', members: '9 people', msgs: [
      msg('Kate', 'Morning all, coffee run at 8:30 if anyone wants one', at(8, 2)), msg('Sam', 'Flat white please', at(8, 5)), msg('Josh', 'Same for me', at(8, 11)),
      msg('Priya', 'Who has the keys for the Sample Ave open home?', at(8, 40)), msg('Kate', 'On the hook in the back office', at(8, 41)),
      msg('Josh', '@Marlowe any new appraisals booked from the weekend calls?', at(9, 15)), msg('Sam', 'Nice result on Demo Rd everyone', at(9, 20)),
      msg('me', 'Two so far! Who can take an appraisal Thu at 4pm at 12 Example St?', at(9, 58)),
      msg('Kate', 'Yes, I can take the Sarah Kim appraisal Thursday', at(10, 4), { replyMine: 'Who can take an appraisal Thu at 4pm' }), msg('Josh', 'Good stuff', at(10, 6))] },
    { id: 'g2', group: true, name: 'Bulli office', members: '14 people', msgs: [
      msg('Priya', 'Bins go out tonight, whoever is last out', at(7, 48)), msg('Sam', 'Printer is fixed', at(8, 30)), msg('Priya', '@all Office closes at 3pm on Friday for the Christmas party', at(9, 5))] },
    { id: 'g3', group: true, name: 'Open homes roster', members: '6 people', msgs: [
      msg('Sam', 'Can anyone swap Saturday 11am?', at(7, 12)), msg('Priya', 'I can', at(7, 20)), msg('Kate', 'Updated the roster sheet', at(7, 30))] },
    { id: 'p1', name: 'Josh', kind: 'agent', via: 'iMessage', msgs: [msg('Josh', 'Thanks for Friday’s leads, both picked up', at(16, 10, 3)), msg('Josh', 'Morning! Can you send me the Hart lead before 11?', at(9, 50))] },
    { id: 'p2', name: 'Kate', kind: 'agent', via: 'iMessage', msgs: [msg('me', 'Sarah Kim is booked Thu 4pm', at(15, 25, 3)), msg('Kate', 'Perfect, thank you', at(15, 31, 3))], read: true },
    { id: 'p3', name: 'Sarah Kim', kind: 'lead', via: 'iMessage', lead: { name: 'Sarah Kim', address: '12 Example St, Fairy Meadow', stage: 'Appraisal booked', next: 'Thu, 4pm with Kate', phone: '0491 570 156', ok: 'Yes, on the call Fri' },
      msgs: [msg('me', 'Hi Sarah, lovely chatting today. Your appraisal is locked in for Thursday at 4pm. Kate from Dignam will see you then. Marlowe', at(15, 20, 3)), msg('Sarah Kim', 'Hi Marlowe, is Thursday at 4 still ok? I might be 10 minutes late home from work.', at(9, 42))] },
    { id: 'p4', name: 'Pat Nguyen', kind: 'lead', via: 'SMS', lead: { name: 'Pat Nguyen', address: '7 Sample Ave, Bulli', stage: 'Call back', next: 'Call early February', phone: '0491 570 157', ok: 'Yes, on the call today' },
      msgs: [msg('Pat Nguyen', 'Thanks Marlowe, not selling until after Christmas. Try me in Feb.', at(8, 55))] },
    { id: 'p5', name: 'Tom Reid', kind: 'lead', via: 'SMS', lead: { name: 'Tom Reid', address: '9 Demo Rd, Thirroul', stage: 'Appraisal booked', next: 'Tomorrow, 2pm with Kate', phone: '0491 570 158', ok: 'Yes, on the call' },
      msgs: [msg('Tom Reid', 'Hi Marlowe, can we reschedule tomorrow? Something came up', Date.now() - 6e5)] }
  ]; }
const digits15 = p => String(p || '').replace(/\D/g, '').replace(/^61/, '0');
function leadFor15(id){ const l = (S.leads || []).find(x => x.id === id); if (!l) return null;
  return { id: l.id, name: l.name || '', address: [l.address, l.suburb].filter(Boolean).join(', '), stage: l.status || 'Lead', next: l.next_action || (l.follow_up ? 'Follow up ' + dayMon(l.follow_up) : ''), phone: l.phone || '' }; }
const nice15 = a => { const d = digits15(a); return /^04\d{8}$/.test(d) ? d.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3') : a; };
// a name for a phone number: a lead, or someone in today's list, else the number
const key15 = a => { const t = String(a || '').trim(); return t.includes('@') ? t.toLowerCase() : digits15(t); };
// verification codes, bank alerts and marketing come from short numbers or names, never a real phone
const auto15 = a => { const t = String(a || '').trim(); if (!t || t.includes('@')) return false; const d = digits15(t); return /[a-z]/i.test(t) || d.length < 8; };
function who15(addr){ const nm = S.ib?.srv?.names?.[key15(addr)]; if (nm) return nm; const d = digits15(addr); if (!d) return addr || 'Someone';
  const l = (S.leads || []).find(x => digits15(x.phone) === d); if (l) return l.name;
  const r = (S.rows || []).find(x => digits15(x.phone) === d); if (r && r.owner_name) return people(r.owner_name)[0] || r.owner_name; return nice15(addr); }
async function live15(){ if (!S.leads) await loadLeads().catch(() => {});
  const d = await ib15('load'); S.ib.srv = d;
  if (!d.connected) return null;
  if (d.prefs && Object.keys(d.prefs).length) try { localStorage.setItem(MS15_KEY, JSON.stringify(d.prefs)); } catch {}
  S.ib.done = Object.assign({}, d.done || {});
  if (d.quiet && (!d.synced_at || Date.now() - Date.parse(d.synced_at) > 10 * 60e3)) ib15('sync').then(r => { if (r && !r.skipped && S.tab === 'messages'){ S.ib.at = 0; view15(); } }).catch(() => {});
  const by = {}; (d.msgs || []).forEach(m => (by[m.chat_guid] = by[m.chat_guid] || []).push(m));
  return (d.chats || []).filter(c => by[c.guid]?.length).map(c => { const mine = new Set(by[c.guid].filter(m => m.from_me).map(m => m.guid)), mem = c.members || [];
    const lead = c.lead_id ? leadFor15(c.lead_id) : null;
    const name = c.name || (lead && lead.name) || (c.is_group ? mem.map(a => who15(a).split(' ')[0]).join(', ') : who15(mem[0]));
    return { id: c.guid, group: c.is_group, name, members: c.is_group ? (mem.length + 1) + ' people' : '', kind: c.is_group ? '' : (lead ? 'lead' : auto15(mem[0]) ? 'auto' : 'person'), lead, via: c.service || 'iMessage',
      msgs: by[c.guid].slice().reverse().map(m => ({ who: m.from_me ? 'me' : (c.is_group ? who15(m.handle) : name), mine: m.from_me, text: m.body || '', at: Date.parse(m.at), replyMine: m.reply_to && mine.has(m.reply_to) ? 'your message' : '' })) }; });
}
async function load15(force){ S.ib = S.ib || { view: 'needs', sel: null, all: false, open: { c: true }, draft: '', done: DEMO ? JSON.parse(ls15('dp_ibdone') || '{}') : {} };
  if (!force && S.ib.th && Date.now() - S.ib.at < 60e3) return S.ib.th;
  if (DEMO) S.ib.th = S.ib.th || demo15(); else S.ib.th = await live15();
  S.ib.at = Date.now(); return S.ib.th; }

// ---------- working out what shows ----------
function info15(th){ const seen = +(S.ib.done[th.id] || 0);
  const vis = th.msgs.filter(m => shown15(m, th));
  const waiting = th.msgs.filter(m => !m.mine && !shown15(m, th)).length;
  const lastMine = Math.max(0, ...th.msgs.filter(m => m.mine).map(m => m.at));
  const forMe = vis.filter(m => m.at > Math.max(seen, th.group ? 0 : lastMine) && forMe15(m, th));
  const hidden = th.group ? vis.filter(m => !m.mine && !forMe15(m, th)).length : 0;
  return { vis, waiting, forMe, hidden, badge: th.read ? 0 : forMe.length }; }

// ---------- the page ----------
const IC15 = { at: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8', moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  bell: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0', grp: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6',
  mute: 'M8.7 3.6A6 6 0 0 1 18 8c0 3 .6 5 1.3 6.5M17 17H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0M2 2l20 20',
  plus: 'M12 5v14M5 12h14', srch: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M20 20l-4-4', back: 'M19 12H5M11 18l-6-6 6-6',
  send: 'M4 12l16-8-6 16-2.5-6.5L4 12', call: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z',
  chk: 'M20 6L9 17l-5-5' };
const i15 = (n, s = 16) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC15[n]}"/></svg>`;
const ini15 = n => String(n || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
// WhatsApp look (6 Dec): round avatars, last message under the name, green unread counts, bubbles, day chips
// avatar colours are the app's five result colours (tint behind, light text on top), so Messages uses the same palette as every other screen
const WAC15 = ['ld', 'ap', 'cb', 'na', 'ns'];
const hue15 = n => { let h = 0; for (const c of String(n || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return WAC15[h % WAC15.length]; };
const av15 = (t, cls = '') => t.group ? `<span class="wa15 g ${cls}" aria-hidden="true">${i15('grp', 20)}</span>` : `<span class="wa15 ${cls}" style="--c:var(--${hue15(t.name)});--ct:var(--${hue15(t.name)}T)" aria-hidden="true">${ini15(t.name)}</span>`;
const avw15 = (who, cls = '') => `<span class="wa15 ${cls}" style="--c:var(--${hue15(who)});--ct:var(--${hue15(who)}T)" aria-hidden="true">${ini15(who)}</span>`;
const days15 = ms => { const d = new Date(ms), n = new Date(); return Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); };
const hhmm15 = ms => { const d = new Date(ms); return t15(`${d.getHours()}:${d.getMinutes()}`); };
// list time: 9:58am, Yesterday, Wednesday, 2/12/2026
const wt15 = ms => { const n = days15(ms), d = new Date(ms); return n <= 0 ? hhmm15(ms) : n === 1 ? 'Yesterday' : n < 7 ? d.toLocaleDateString('en-AU', { weekday: 'long' }) : d.toLocaleDateString('en-AU', { day: 'numeric', month: 'numeric', year: 'numeric' }); };
// the chip between days in a chat
const day15 = ms => { const n = days15(ms), d = new Date(ms); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? d.toLocaleDateString('en-AU', { weekday: 'long' }) : d.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }); };
const tick15 = '<svg class="tk15" width="16" height="12" viewBox="0 0 16 12" aria-label="Sent"><path d="M2 6.5l3.5 3.5L14 1.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const KIND15 = { all: 'All', unread: 'Unread', groups: 'Groups', leads: 'Leads' };
function kindOk15(x, f){ const t = x.t; return f === 'unread' ? x.badge > 0 : f === 'groups' ? t.group : f === 'leads' ? t.kind === 'lead' : f === 'team' ? t.kind === 'agent' : true; }
// search the list without redrawing it, so typing never loses its place
function q15(v){ S.ib.q = v; const q = v.trim().toLowerCase(); let n = 0;
  document.querySelectorAll('.ib15 .wr15').forEach(b => { const on = !q || b.dataset.s.includes(q); b.hidden = !on; if (on) n++; });
  const e = document.getElementById('nq15'); if (e) e.hidden = !q || n > 0; }
function key15d(e){ if (e.key === 'Enter' && !e.shiftKey && (desk2() || e.metaKey || e.ctrlKey)){ e.preventDefault(); send15(); } }
function grow15(ta){ ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 132) + 'px'; }
const MODES15 = { needs: 'Only when it needs me', every: 'Every message', never: 'Never' };

(function css15(){ if (document.getElementById('css15')) return; const st = document.createElement('style'); st.id = 'css15'; st.textContent = `
.ib15{display:grid;grid-template-columns:260px minmax(0,1fr) auto;height:calc(100vh - 120px);min-height:520px;margin:calc(var(--px)*-1);margin-top:0;border-top:1px solid var(--line2)}
.ib15.noside{grid-template-columns:260px minmax(0,1fr)}
.ib15 .il{background:var(--panel);border-right:1px solid var(--line2);overflow-y:auto;padding:12px 8px 24px}
.ib15 .ic{display:flex;flex-direction:column;min-width:0;background:var(--base)}
.ib15 .ip{width:280px;background:var(--panel);border-left:1px solid var(--line2);overflow-y:auto;padding:24px 20px}
.ib15 .dbox{margin:0 0 4px;padding:0 4px 0 10px;min-height:34px;border-radius:6px;background:none;border:0;display:flex;flex-direction:column;gap:6px}
.ib15 .dbox.fo{background:none}
.ib15 .dbox b{font-size:13px;line-height:18px;font-weight:400;color:var(--t2);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ib15 .dbox.fo b{color:#93c0ff}.ib15 .dbox span{font-size:12px;line-height:16px;color:var(--t2)}
.ib15 .dbox .sm{height:24px;min-height:0;min-width:0;padding:0 8px;flex:none;border-color:#2c333d;font-weight:600}.ib15 .dbox.fo .sm{border-color:#2f5fbf}
.ib15 .dbox div{display:flex;gap:10px;align-items:center}
.ib15 .sm{height:30px;padding:0 10px;border-radius:6px;border:1px solid #636b79;background:transparent;color:var(--t1);font-size:12px;font-weight:600;cursor:pointer}
.ib15 .ln{font-size:12px;font-weight:600;color:var(--accT);background:none;border:0;padding:0;cursor:pointer}
.ib15 .rw{width:100%;display:flex;align-items:center;gap:10px;min-height:32px;padding:0 10px;border:0;border-radius:4px;background:transparent;color:var(--t2);font-size:14px;text-align:left;cursor:pointer}
.ib15 .rw:hover{background:var(--sub)}.ib15 .rw.on{background:#162544;color:var(--t1)}.ib15 .rw.b{color:var(--t1);font-weight:700}.ib15 .rw.mu{color:var(--t3)}
.ib15 .rw .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ib15 .av{flex:0 0 20px;height:20px;border-radius:4px;background:#363e4b;color:#fff;font-size:12px;line-height:20px;font-weight:600;text-align:center}
.ib15 .av.ag{background:#2563eb}.ib15 .av.big{flex-basis:36px;height:36px;border-radius:8px;font-size:13px;line-height:36px}
.ib15 .bd{min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:999px;background:var(--acc);color:#fff;font-size:12px;line-height:20px;font-weight:600;text-align:center}
.ib15 .sec{margin-top:14px}.ib15 .sec>button{display:flex;align-items:center;gap:6px;height:28px;padding:0 6px;border:0;background:none;color:var(--t2);font-size:13px;font-weight:600;cursor:pointer}
.ib15 .hd{padding:12px 24px;border-bottom:1px solid var(--line2);background:var(--panel);display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between}
.ib15 .hd h2{margin:0;font-size:20px;line-height:26px}.ib15 .hd p{margin:2px 0 0;font-size:13px;color:var(--t2)}
.ib15 .seg{display:flex;background:#2a303a;border-radius:8px;padding:4px}.ib15 .seg button{height:30px;padding:0 12px;border:0;border-radius:6px;background:none;color:var(--t2);font-size:13px;font-weight:600;cursor:pointer}
.ib15 .seg button.on{background:var(--panel);color:var(--t1)}
.ib15 .ob{height:36px;padding:0 12px;border-radius:8px;border:1px solid #636b79;background:none;color:var(--t1);font-size:13px;font-weight:600;cursor:pointer;display:flex;align-items:center;gap:6px}
.ib15 .ms{flex:1;overflow-y:auto;padding:14px 0}
.ib15 .m{display:flex;gap:12px;padding:8px 24px}.ib15 .m.me4{background:#162544}
.ib15 .m .who{font-weight:700}.ib15 .m .tm{font-size:12px;color:var(--t3);margin-left:8px}.ib15 .m .tg{font-size:12px;font-weight:600;color:var(--accT);margin-left:8px}
.ib15 .m .tx{margin-top:2px;white-space:pre-wrap;overflow-wrap:anywhere}.ib15 .m .rp{font-size:12px;color:var(--t3)}
.ib15 .men{background:var(--acc);color:#fff;font-weight:600;padding:0 4px;border-radius:4px}
.ib15 .fold{display:flex;align-items:center;gap:12px;padding:6px 24px}.ib15 .fold i{flex:1;height:1px;background:#363e4b}
.ib15 .fold button{height:30px;padding:0 12px;border-radius:8px;border:1px solid #2c333d;background:var(--panel);color:var(--t2);font-size:13px;cursor:pointer}
.ib15 .note{margin:0 auto 8px;max-width:480px;padding:0 24px;font-size:13px;color:var(--t2);text-align:center}
.ib15 .cp{position:relative;padding:4px 24px 18px}.ib15 .box{border:1px solid #636b79;border-radius:8px;background:#1a1f26}
.ib15 .box textarea{display:block;width:100%;box-sizing:border-box;resize:none;padding:12px 14px;border:0;background:transparent;color:var(--t1);font:inherit;min-height:66px;outline:none}
.ib15 .cb15{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:6px 8px 6px 10px;border-top:1px solid var(--line2)}
.ib15 .cb15 span{font-size:12px;color:var(--t3)}
.ib15 .menu{position:absolute;left:24px;right:24px;bottom:100%;margin-bottom:4px;padding:8px;border-radius:12px;background:#1a1f26;border:1px solid #2c333d;box-shadow:0 8px 24px rgba(0,0,0,.45);max-height:260px;overflow-y:auto}
.ib15 .menu button{display:block;width:100%;padding:8px;border:0;border-radius:6px;background:none;color:var(--t1);text-align:left;cursor:pointer}.ib15 .menu button:hover{background:var(--sub)}
.ib15 .menu small{display:block;color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ib15 .act{width:100%;display:flex;gap:12px;align-items:flex-start;padding:14px 16px;margin-bottom:8px;border-radius:12px;border:1px solid var(--line2);background:#1a1f26;color:var(--t1);text-align:left;cursor:pointer}
.ib15 .act .k{font-size:12px;font-weight:600;color:var(--accT)}.ib15 .act .w{font-size:12px;color:var(--t3);margin-left:8px}
.ib15 .act .x{display:block;color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ib15 .quiet{margin-top:8px;padding:14px 16px;border-radius:12px;border:1px dashed #636b79;display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center}
.ib15 dl{margin:0;display:flex;flex-direction:column;gap:14px}.ib15 dt{font-size:12px;font-weight:600;color:var(--t3)}.ib15 dd{margin:2px 0 0}
.ib15 .empty15{max-width:520px;margin:48px auto;padding:0 24px;color:var(--t2)}
.ib15 .empty15 h2{color:var(--t1);font-size:20px;margin:0 0 8px}.ib15 .empty15 ol{padding-left:20px;line-height:22px}
@media (max-width:899px){.ib15,.ib15.noside{grid-template-columns:minmax(0,1fr);height:auto;margin:0}.ib15 .il,.ib15 .ic,.ib15 .ip{width:auto;border:0}
 .ib15.chat .il{display:none}.ib15:not(.chat) .ic,.ib15:not(.chat) .ip{display:none}.ib15 .ms{min-height:50vh}}

/* WhatsApp look (6 Dec): familiar for anyone who uses WhatsApp */
@media (min-width:900px){.ib15{grid-template-rows:minmax(0,1fr);min-height:0}.ib15 .il,.ib15 .ic,.ib15 .ms,.ib15 .ip{min-height:0}}
@media (max-width:899px){.ib15:not(.chat) .il{overflow:visible}}
@media (min-width:900px) and (max-width:1199px){.ib15{grid-template-columns:300px minmax(0,1fr) auto}.ib15.noside{grid-template-columns:300px minmax(0,1fr)}.ib15 .ch15{gap:6px}.ib15 .ch15 button{padding:0 10px}.ib15 aside.ip[aria-label="Lead details"]{display:none}}
@media (min-width:1200px){.ib15{grid-template-columns:340px minmax(0,1fr) auto}.ib15.noside{grid-template-columns:340px minmax(0,1fr)}}
.ib15{--wg:var(--accT);--wgt:color-mix(in srgb,var(--acc) 22%,#151a21);--wgb:color-mix(in srgb,var(--acc) 55%,#151a21);--wout:var(--wgt);--win:#2a303a;--wtx:#f2f4f7;--ldT:var(--accT);--apT:var(--ok)}
.ib15 .vh15{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.ib15 .wl15{padding:12px 0 16px;display:flex;flex-direction:column}
.ib15 .wl15>.lh15{flex-direction:row;align-items:center;gap:10px;min-height:44px;margin:0 16px 8px 20px;padding:0}
.ib15 .lh15 .sm{height:32px;min-height:0;padding:0 12px;border-radius:999px}.ib15 .lh15 h2{flex:1;margin:0;font-size:20px;line-height:28px;font-weight:700;color:var(--t1)}.ib15 .lh15 b{flex:none;max-width:50%}
.ib15 .sr15b{display:flex;align-items:center;gap:14px;height:40px;margin:0 16px 12px;padding:0 16px;border-radius:999px;background:var(--rowbg);color:var(--t3);cursor:text;flex:none}
.ib15 .sr15b input{flex:1;min-width:0;height:40px;min-height:0;padding:0;border:0;background:transparent;color:var(--t1);font:inherit;font-size:14px;outline:none}
.ib15 .ch15{display:flex;gap:8px;margin:0 16px 8px;flex:none}
.ib15 .ch15 button{height:32px;min-height:0;padding:0 12px;white-space:nowrap;border-radius:999px;border:1px solid var(--line2);background:transparent;color:var(--t2);font-size:13px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
.ib15 .ch15 button:hover{background:var(--sub)}.ib15 .ch15 button.on{background:var(--wgt);border-color:transparent;color:var(--wg)}
.ib15 .ch15 i{font-style:normal;font-size:12px;color:inherit;opacity:.8}
.ib15 .wl15>.rw,.ib15 .wl15>.two41{margin:0 8px}
.ib15 .wl15 .two41{flex-direction:column;gap:0}
.ib15 .wl15>.rw,.ib15 .wl15 .two41 .rw{min-height:52px;padding:0 12px 0 20px;gap:22px;border-radius:12px;font-size:14px;color:var(--t1)}
.ib15 .wl15>.rw svg,.ib15 .wl15 .two41 .rw svg{display:block;flex:none;width:32px;height:32px;padding:8px;box-sizing:border-box;border-radius:999px;background:var(--wgt);color:var(--wg)}
.ib15 .wl15 .two41 .rw .nm{flex:1}.ib15 .wl15>.rw.on,.ib15 .wl15 .two41 .rw.on{background:var(--btn)}.ib15 .wl15 .rw .bd{background:var(--acc);color:#fff}
.ib15 .wls15{flex:none;margin-top:4px;display:flex;flex-direction:column;gap:2px}
.ib15 .wr15{width:calc(100% - 16px);margin:0 8px;min-height:72px;display:flex;align-items:center;gap:14px;padding:0 0 0 12px;border:0;border-radius:12px;background:transparent;color:var(--t1);text-align:left;cursor:pointer}
.ib15 .wr15[hidden]{display:none}
.ib15 .wr15:hover{background:var(--sub)}.ib15 .wr15.on{background:var(--btn)}
.ib15 .wb15{flex:1;min-width:0;padding:0 12px 0 0;display:flex;flex-direction:column;gap:2px}
.ib15 .wt15,.ib15 .wp15{display:flex;align-items:center;gap:8px;min-width:0}
.ib15 .wt15 b{flex:1;min-width:0;font-size:16px;line-height:22px;font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ib15 .wt15 time{flex:none;font-size:12px;color:var(--t3)}.ib15 .wr15.un .wt15 time{color:var(--wg);font-weight:600}.ib15 .wr15.on .wt15 time{color:var(--t2)}.ib15 .wr15.on.un .wt15 time{color:var(--wg)}
.ib15 .pv15{flex:1;min-width:0;font-size:14px;line-height:20px;color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ib15 .pv15 .tk15{vertical-align:-1px;margin-right:2px;color:var(--t3)}
.ib15 .bd15{flex:none;min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:999px;background:var(--acc);color:#fff;font-size:12px;line-height:20px;font-weight:600;text-align:center}
.ib15 .mi15{flex:none;color:var(--t3);display:flex}
.ib15 .wa15{flex:none;width:48px;height:48px;border-radius:999px;background:color-mix(in srgb,var(--c,#2a303a) 20%,#151a21);color:var(--ct,var(--t2));font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;letter-spacing:.02em}
.ib15 .wa15.g{background:#2a303a;color:var(--t2)}
.ib15 .wa15.md{width:40px;height:40px;font-size:14px}.ib15 .wa15.sm{width:28px;height:28px;font-size:12px}.ib15 .wa15.md svg{width:20px;height:20px}.ib15 .wa15.sm svg{width:16px;height:16px}
.ib15 .wl15 .sec{margin:8px 8px 0}
.ib15 .ms .act{align-items:center}.ib15 .ms .act .wa15{width:40px;height:40px;font-size:14px}
/* chat header */
.ib15 .hd15{flex-wrap:nowrap;gap:8px;padding:8px 16px;min-height:64px;box-sizing:border-box;background:var(--panel)}
.ib15 .hw15{flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:0;border:0;background:none;color:inherit;text-align:left;font:inherit}
.ib15 button.hw15{cursor:pointer}
.ib15 .hn15{min-width:0;display:flex;flex-direction:column}
.ib15 .hd15 h2{font-size:16px;line-height:22px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ib15 .hd15 p{margin:0;font-size:13px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ib15 .ha15{display:flex;align-items:center;gap:4px;flex:none}.ib15 .ha15 .ob{width:40px;height:40px;min-height:0;padding:0;justify-content:center;font-size:0;gap:0;border:0;border-radius:999px;background:none;color:var(--t2)}.ib15 .ha15 .ob svg{width:20px;height:20px}.ib15 .ha15 .ob:hover{background:var(--sub);color:var(--t1)}
.ib15 .ic15{width:40px;height:40px;flex:none;border-radius:999px;border:0;background:none;color:var(--t2);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;text-decoration:none}
.ib15 .ic15:hover{background:var(--sub);color:var(--t1)}
/* messages */
.ib15 .ic:has(.wm15){background:var(--base) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240' fill='none' stroke='%23ffffff' stroke-opacity='.06' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M22 44l18-15 18 15v20H22z M34 64V52h12v12'/%3E%3Cpath d='M150 20a9 9 0 1 1 0 18 9 9 0 0 1 0-18m6 15l18 18m-6-6l5-5m-1 11l5-5'/%3E%3Cpath d='M196 96h28v20h-16l-8 7v-7h-4z'/%3E%3Cpath d='M92 120v42m0-42h34v20H92'/%3E%3Cpath d='M30 150a14 14 0 0 1 28 0c0 10-14 24-14 24s-14-14-14-24m14 0v.1'/%3E%3Cpath d='M180 176c2 9 9 16 18 18l4-4 7 3v7c-17 0-31-14-31-31h7l3 7z'/%3E%3Cpath d='M92 24h22v28H92zm5 7h12m-12 6h12m-12 6h7'/%3E%3Cpath d='M118 200l6 6 12-12'/%3E%3Cpath d='M20 214h30v14H20zm6-4v4m18-4v4'/%3E%3C/svg%3E") repeat}
.ib15 .wm15{background:none;padding:12px 6% 16px;display:flex;flex-direction:column}
.ib15 .dy15{display:flex;justify-content:center;margin:10px 0 6px}
.ib15 .dy15 span,.ib15 .dy15 button{padding:4px 12px;border-radius:8px;background:#1a1f26;color:var(--t2);font-size:12px;line-height:18px;font-weight:600;border:0}
.ib15 .dy15 button{cursor:pointer;color:var(--t1)}.ib15 .dy15 button:hover{background:var(--btn)}
.ib15 .bu15{display:flex;align-items:flex-start;gap:8px;margin-top:2px}.ib15 .bu15.f{margin-top:10px}
.ib15 .bu15.me{justify-content:flex-end}
.ib15 .sp15a{flex:none;width:28px}
.ib15 .bb15{position:relative;max-width:min(65%,560px);padding:6px 10px 8px;border-radius:8px;background:var(--win);color:var(--wtx);font-size:14px;line-height:20px;overflow-wrap:anywhere}
.ib15 .bu15.me .bb15{background:var(--wout)}
.ib15 .bu15.f.th .bb15::before,.ib15 .bu15.f.me .bb15::before{content:"";position:absolute;top:0;width:16px;height:12px;background:inherit}
.ib15 .bu15.f.th .bb15::before{left:-8px;clip-path:polygon(0 0,100% 0,100% 100%,50% 100%)}.ib15 .bu15.f.me .bb15::before{right:-8px;clip-path:polygon(0 0,100% 0,50% 100%,0 100%)}
.ib15 .bu15.gp .bb15{max-width:min(calc(65% - 36px),560px)}
.ib15 .nm15{display:block;font-size:13px;line-height:18px;font-weight:600;margin-bottom:2px}
.ib15 .tg15{display:inline-block;margin:0 0 4px;padding:0 6px;border-radius:4px;background:var(--wgt);color:var(--wg);font-size:12px;line-height:18px;font-weight:600}
.ib15 .tx15{white-space:pre-wrap}
.ib15 .bb15 .men{background:none;padding:0;color:var(--accT);font-weight:600}
.ib15 .sp15{display:inline-block;width:52px;height:1px}.ib15 .sp15.k{width:72px}
.ib15 .tm15{position:absolute;right:8px;bottom:4px;display:flex;align-items:center;gap:4px;font-size:12px;line-height:16px;color:var(--t2);white-space:nowrap}
.ib15 .rq15{margin:2px 0 6px;padding:4px 8px 4px 10px;border-radius:4px;background:#111419;border-left:4px solid var(--wgb);display:flex;flex-direction:column;font-size:13px;line-height:18px}
.ib15 .rq15 b{color:var(--wg);font-weight:600}.ib15 .rq15 span{color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* composer */
.ib15 .cp15{position:relative;display:flex;align-items:flex-end;gap:4px;margin:0 16px 16px;padding:4px;border:0;border-radius:26px;background:var(--rowbg)}
.ib15 .cp15 .menu{left:0;right:0}
.ib15 .pl15,.ib15 .sd15{flex:none;width:44px;height:44px;border-radius:999px;border:0;display:flex;align-items:center;justify-content:center;cursor:pointer}
.ib15 .pl15{background:none;color:var(--t2)}.ib15 .pl15:hover{background:var(--sub);color:var(--t1)}
.ib15 .sd15{background:var(--acc);color:#fff}.ib15 .sd15:hover{filter:brightness(1.1)}.ib15 .cp15:has(textarea:placeholder-shown) .sd15{background:none;color:var(--t2)}
.ib15 .in15{flex:1;min-width:0;padding:0 4px}
.ib15 .in15 textarea{display:block;width:100%;box-sizing:border-box;resize:none;height:44px;min-height:44px;max-height:132px;padding:12px 0;border:0;background:transparent;color:var(--t1);font:inherit;font-size:16px;line-height:20px;outline:none}
.ib15 .cp15:focus-within,.ib15 .sr15b:focus-within{box-shadow:inset 0 0 0 2px var(--wg)}
.ib15 .in15 textarea:focus-visible,.ib15 .sr15b input:focus-visible{outline:none!important}
@media (max-width:899px){.ib15 .wl15>.rw.on,.ib15 .wl15 .two41 .rw.on{background:none}.ib15 .lh15 h2{display:none}.ib15 .lh15 b{max-width:none;flex:1}.ib15 .wl15>.lh15{margin-left:16px}
 .ib15.chat{height:var(--wh15,calc(100dvh - 120px));min-height:0}.ib15.chat .ic{min-height:0;height:100%}.ib15.chat .ms{min-height:0;flex:1}.ib15.chat .ip{display:none}
 .ib15 .wm15{padding:8px 12px 12px}.ib15 .bb15{max-width:82%}.ib15 .bu15.gp .bb15{max-width:calc(82% - 36px)}.ib15 .hd15{padding:6px 8px 6px 4px}.ib15 .cp15{margin:0 8px 8px}}
`; document.head.appendChild(st); })();

function parts15(t){ return esc(t).replace(/@(\w+)/g, (x, n) => (/^(all|everyone)$/i.test(n) || (ms15().names || []).some(k => k.toLowerCase() === n.toLowerCase())) ? `<span class="men">${x}</span>` : x); }

async function view15(){
  const m = $('#main'); if (!m) return;
  let th; try { th = await load15(); } catch (e) { th = undefined; S.ib.err = e.message; }
  m.className = 'v2main old'; m.style.padding = '';
  if (!th){ m.innerHTML = `<div class="ib15" style="display:block"><div class="empty15">${S.ib.err ? `<h2>Messages couldn’t load</h2><p>${esc(S.ib.err)}</p><button class="b2 pri" onclick="S.ib.th=null;S.ib.err='';render()">Try again</button> <button class="b2" onclick="set15Mac()">Check the connection</button>` :
    `<h2>Connect your Mac to see your messages here</h2><p>Prospect reads and sends your iMessages and texts through your own Mac, for free. It takes about 15 minutes, once.</p>
     <ol><li>On your Mac, install BlueBubbles from bluebubbles.app and sign in with your Apple ID.</li><li>On your iPhone, open Settings, Apps, Messages, Text Message Forwarding, and turn on your Mac. That lets texts to Android phones go through too.</li>
     <li>In BlueBubbles, set a password and turn on the free Cloudflare link. Copy the address it shows. If the address changes after a restart, Prospect follows it by itself.</li><li>Set your Mac to never sleep (System Settings, Energy).</li><li>Paste the address and password into Prospect. You only do this once, it works on every device after that.</li></ol>
     <button class="b2 pri" onclick="set15Mac()">Paste the address</button> <button class="b2" onclick="S.msgOld=1;go('messages')">Scheduled texts</button>`}</div></div>`; return; }
  const ib = S.ib, f = focus15(), s = ms15();
  const all = th.map(t => Object.assign({ t }, info15(t)));
  const byId = Object.fromEntries(all.map(x => [x.t.id, x]));
  const waiting = all.reduce((n, x) => n + x.waiting, 0);
  const acts = []; all.forEach(x => !x.t.read && x.forMe.forEach(mm => acts.push({ th: x.t, m: mm, why: x.t.group ? forMe15(mm, x.t) : (x.t.via === 'SMS' ? 'Text' : 'Direct message') })));
  acts.sort((a, b) => b.m.at - a.m.at);
  const quiet = all.reduce((n, x) => n + x.hidden, 0);
  const nxt = nextSlot15();
  const dTitle = f ? `Focus until ${clock15(f)}` : waiting ? `${waiting} waiting${nxt ? ', next ' + nxt : ''}` : (nxt ? `Next delivery ${nxt}` : 'Live');
  const dBtn = f ? `<button class="sm" onclick="focusEnd15();render()">End</button>` : waiting ? `<button class="sm" onclick="ls15('dp_deliv',Date.now());render()">Show</button>` : `<button class="sm" onclick="focusPick15()">Focus</button>`;
  const sel = ib.view === 'chat' ? byId[ib.sel] : null;
  const fk = KIND15[ib.f] ? ib.f : 'all', unread = all.filter(x => !f && x.badge > 0).length;
  const last = x => x.vis[x.vis.length - 1] || x.t.msgs[x.t.msgs.length - 1];
  const row = x => { const t = x.t, mode = t.group ? (s.groups[t.id] || 'needs') : '', mu = mode === 'never', on = sel && sel.t.id === t.id, b = !f && x.badge > 0, lm = last(x);
    const pv = lm ? `${lm.mine ? tick15 + 'You: ' : t.group ? esc(String(lm.who).split(' ')[0]) + ': ' : ''}${esc(lm.text)}` : esc(t.members || t.via || '');
    const srch = esc((t.name + ' ' + (t.lead?.address || '') + ' ' + x.vis.map(m => m.text).join(' ')).toLowerCase().slice(0, 3000));
    return `<button class="wr15${on ? ' on' : ''}${b ? ' un' : ''}${mu ? ' mu' : ''}" data-s="${srch}" onclick="open15('${esc(t.id)}')"${on ? ' aria-current="true"' : ''}>${av15(t)}
      <span class="wb15"><span class="wt15"><b>${esc(t.name)}</b>${lm ? `<time>${wt15(lm.at)}</time>` : ''}</span>
      <span class="wp15"><span class="pv15">${pv}</span>${mu ? `<span class="mi15" role="img" aria-label="Muted">${i15('mute', 16)}</span>` : ''}${b ? `<span class="bd15" aria-label="${x.badge} for you">${x.badge}</span>` : ''}</span></span></button>`; };
  const list = all.filter(x => kindOk15(x, fk)).sort((a, b) => ((last(b) || {}).at || 0) - ((last(a) || {}).at || 0));
  const chip = k => (k === 'all' || k === 'unread' || all.some(x => kindOk15(x, k))) ? `<button class="${fk === k ? 'on' : ''}" aria-pressed="${fk === k}" onclick="S.ib.f='${k}';render()">${KIND15[k]}${k === 'unread' && unread ? ` <i>${unread}</i>` : ''}</button>` : '';
  const left = `<div class="il wl15"><div class="dbox lh15${f ? ' fo' : ''}"><h2>Chats</h2><b>${dTitle}</b>${dBtn}</div>
   <label class="sr15b">${i15('srch', 16)}<span class="vh15">Search chats</span><input type="search" placeholder="Search or find a chat" value="${esc(ib.q || '')}" oninput="q15(this.value)" autocomplete="off"></label>
   <div class="ch15" role="group" aria-label="Show">${Object.keys(KIND15).map(chip).join('')}</div>
   <button class="rw${ib.view === 'needs' ? ' on' : ''} b" onclick="S.ib.view='needs';render()">${i15('at')}<span class="nm">Needs you</span>${!f && acts.length ? `<span class="bd">${acts.length}</span>` : ''}</button>
   <div class="wls15">${list.map(row).join('') || `<p class="note" style="margin:24px 0">${fk === 'unread' ? 'Nothing unread' : 'No chats here yet'}</p>`}<p class="note" id="nq15" hidden style="margin:24px 0">No chats match that</p></div><div class="sec"><button onclick="S.msgOld=1;render()">${ic2('clock', 14)}Scheduled texts</button></div></div>`;
  let mid = '', side = '';
  if (!sel){
    mid = `<div class="hd"><h2>Needs you</h2></div>
     <div class="ms" style="padding:20px 24px">${f ? `<p class="note">${acts.length} waiting until focus ends</p>` : acts.length ? acts.map(a => `<button class="act" onclick="open15('${esc(a.th.id)}')">${a.th.group ? avw15(a.m.who) : av15(a.th)}<span style="min-width:0;flex:1"><span><b>${esc(a.m.who)}</b><span class="w">${a.th.group ? esc(a.th.name) + ', ' : ''}${clock15(a.m.at)}</span>${a.th.group ? `<span class="k" style="margin-left:8px">${esc(a.why)}</span>` : ''}</span><span class="x">${esc(a.m.text)}</span></span></button>`).join('') : `<p class="note" style="margin-top:40px">All caught up</p>`}
     ${quiet ? '' : '<!--'}<p class="note" style="margin-top:12px">${quiet} group message${quiet === 1 ? '' : 's'} kept quiet</p>${quiet ? '' : '-->'}</div>`;
  } else {
    const t = sel.t, mode = t.group ? (s.groups[t.id] || 'needs') : '', filt = t.group && !ib.all && mode !== 'every';
    let out = [], hid = 0, prev = null, pday = null; const flush = () => { if (hid){ out.push(`<div class="dy15"><button onclick="S.ib.all=true;render()">${hid} message${hid === 1 ? '' : 's'} hidden, show</button></div>`); hid = 0; prev = null; } };
    sel.vis.forEach(mm => { const why = t.group ? forMe15(mm, t) : false; if (filt && !mm.mine && !why){ hid++; return; } flush();
      const dk = new Date(mm.at).toDateString(); if (dk !== pday){ out.push(`<div class="dy15"><span>${day15(mm.at)}</span></div>`); pday = dk; prev = null; }
      const first = !prev || prev.mine !== mm.mine || prev.who !== mm.who || mm.at - prev.at > 6e5; prev = mm;
      const nm = t.group && !mm.mine && first ? `<b class="nm15" style="color:var(--${hue15(mm.who)}T)">${esc(mm.who)}</b>` : '';
      out.push(`<div class="bu15 ${mm.mine ? 'me' : 'th'}${first ? ' f' : ''}${why ? ' tg' : ''}${t.group && !mm.mine ? ' gp' : ''}">${t.group && !mm.mine ? (first ? avw15(mm.who, 'sm') : '<span class="sp15a"></span>') : ''}<div class="bb15">${nm}${why ? `<span class="tg15">${esc(why)}</span>` : ''}${mm.replyMine ? `<div class="rq15"><b>You</b><span>${esc(mm.replyMine)}</span></div>` : ''}<span class="tx15">${parts15(mm.text)}</span><span class="sp15${mm.mine ? ' k' : ''}"></span><span class="tm15">${hhmm15(mm.at)}${mm.mine ? tick15 : ''}</span></div></div>`); });
    flush();
    if (sel.waiting) out.push(`<p class="note" style="margin-top:12px">${sel.waiting} more at the next delivery</p>`);
    const tps = (S.templates || []).map(x => ({ n: x.name, b: x.body })).concat([{ n: 'Running late', b: 'Sorry, running about 10 minutes late. Marlowe' }, { n: 'On it', b: 'On it, I will let you know by lunch.' }]);
    const d = ib.draft || '', menu = d[0] === '/' && !d.includes(' '), q = d.slice(1).toLowerCase(), hits = menu ? tps.filter(x => !q || x.n.toLowerCase().includes(q)) : [];
    S.ib.tps = hits;
    const sub = t.group ? esc(t.members) : t.kind === 'lead' && t.lead ? esc([t.lead.stage, t.via].filter(Boolean).join(', ')) : esc(t.via), ph = t.kind === 'lead' && t.lead && t.lead.phone;
    const who = `${av15(t, 'md')}<span class="hn15"><h2>${esc(t.name)}</h2><p>${sub}</p></span>`;
    mid = `<div class="hd hd15">${desk2() ? '' : `<button class="ic15" aria-label="Back to chats" onclick="S.ib.view='needs';S.ib.sel=null;render()">${i15('back', 22)}</button>`}${t.kind === 'lead' && t.lead?.id ? `<button class="hw15" onclick="openLead(${+t.lead.id})" aria-label="Open ${esc(t.name)}">${who}</button>` : `<div class="hw15">${who}</div>`}
     <div class="ha15">${ph ? `<a class="ic15" href="tel:${esc(digits15(ph))}" aria-label="Call ${esc(t.name)}" title="Call">${i15('call', 20)}</a>` : ''}${t.group ? `<button class="ob" onclick="mode15('${esc(t.id)}')" title="Notifications for this group" aria-label="Notifications for this group: ${MODES15[mode]}. Click to change.">${i15(mode === 'never' ? 'mute' : 'bell')}<span class="hide15">${MODES15[mode]}</span></button>` : ''}
     ${sel.badge ? `<button class="ob" onclick="done15('${esc(t.id)}')" title="Mark done">${i15('chk')}<span class="hide15">Mark done</span></button>` : ''}</div></div>
     <div class="ms wm15" id="ms15">${out.join('')}</div>
     <div class="cp cp15">${menu ? `<div class="menu"><b style="display:block;padding:4px 8px;font-size:12px;color:var(--t2)">Templates</b>${hits.length ? hits.map((x, i) => `<button onclick="tp15(${i})"><b>${esc(x.n)}</b><small>${esc(x.b)}</small></button>`).join('') : '<p style="margin:6px 8px;color:var(--t2)">No template called that.</p>'}</div>` : ''}
      <button class="pl15" aria-label="Templates" title="Templates" onclick="draft15(menu15() ? '' : '/', 1)">${i15('plus', 24)}</button>
      <div class="in15"><label for="ib15d" class="vh15">Message to ${esc(t.name)}</label><textarea id="ib15d" rows="1" placeholder="Type a message" oninput="grow15(this);draft15(this.value)" onkeydown="key15d(event)">${esc(d)}</textarea></div>
      <button class="sd15" aria-label="Send" title="Send" onclick="send15()">${i15('send', 22)}</button></div>`;
    if (t.kind === 'lead' && t.lead){ const l = t.lead;
      side = `<aside class="ip" aria-label="Lead details"><div style="display:flex;gap:12px;align-items:center;margin-bottom:20px">${av15(t)}<div><b style="font-size:16px">${esc(l.name || t.name)}</b><div style="font-size:13px;color:var(--t2)">${esc(l.stage)}</div></div></div>
       <dl>${[['Address', l.address], ['Next step', l.next], ['Phone', l.phone], ['OK to message', l.ok]].filter(x => x[1]).map(x => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>
       <div style="display:flex;flex-direction:column;gap:8px;margin-top:20px">${l.phone ? `<a class="b2 pri" href="tel:${esc(digits15(l.phone))}">${ic2('phone', 16)}Call</a>` : ''}${l.id ? `<button class="b2" onclick="openLead(${+l.id})">Open lead</button>` : ''}</div></aside>`; }
  }
  m.innerHTML = `<div class="ib15${sel ? ' chat' : ''}${side ? '' : ' noside'}">${left}<section class="ic" aria-label="${sel ? 'Conversation' : 'Needs you'}">${mid}</section>${side}</div>`;
  const ms = $('#ms15'); if (ms) ms.scrollTop = ms.scrollHeight;
  if (sel){ const ta = $('#ib15d'); if (ta) grow15(ta); if (ta && ib.focusDraft){ ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ib.focusDraft = 0; } }
}
const menu15 = () => { const d = S.ib.draft || ''; return d[0] === '/' && !d.includes(' '); };
function open15(id){ S.ib.view = 'chat'; S.ib.sel = id; S.ib.all = false; S.ib.draft = ''; render(); }
function draft15(v, refocus){ const was = (S.ib.draft || '')[0] === '/' && !(S.ib.draft || '').includes(' '); S.ib.draft = v; const now = v[0] === '/' && !v.includes(' ');
  if (refocus || was || now){ S.ib.focusDraft = 1; view15(); } }
function tp15(i){ const x = (S.ib.tps || [])[i]; if (!x) return; const th = (S.ib.th || []).find(t => t.id === S.ib.sel) || {}; const fn = String(th.name || '').split(' ')[0];
  S.ib.draft = x.b.replace(/\{first_name\}/g, fn).replace(/\{address\}/g, th.lead?.address || 'your place'); S.ib.focusDraft = 1; view15(); }
function done15(id){ S.ib.done[id] = Date.now(); if (DEMO) ls15('dp_ibdone', JSON.stringify(S.ib.done)); else ib15('done', { chat: id }).catch(() => {}); render(); }
function mode15(id){ const s = ms15(), k = ['needs', 'every', 'never'], cur = s.groups[id] || 'needs', nx = k[(k.indexOf(cur) + 1) % 3];
  ms15Save({ groups: Object.assign({}, s.groups, { [id]: nx }) }); toast('Notify me: ' + MODES15[nx].toLowerCase()); render(); }
async function send15(){ const txt = (S.ib.draft || '').trim(); if (!txt || (txt[0] === '/' && !txt.includes(' '))) return toast('Write a message first');
  const th = (S.ib.th || []).find(t => t.id === S.ib.sel); if (!th) return;
  if (S.ib.sending) return; S.ib.sending = 1;
  try { if (!DEMO) await ib15('send', { chat: th.id, text: txt }); }
  catch (e) { S.ib.sending = 0; return toast(e.message); }
  S.ib.sending = 0;
  th.msgs.push({ who: 'me', mine: true, text: txt, at: Date.now() }); S.ib.draft = ''; done15(th.id); toast('Sent to ' + th.name); }

// Messages replaces the old Texts page; the scheduled texts list stays one click away
window.viewMessages = (function(orig){ return async function(){ if (S.msgOld){ S.msgOld = 0; await orig(); $('#main')?.insertAdjacentHTML('afterbegin', `<button class="b2" style="margin-bottom:12px" onclick="render()">${ic2('back', 16)}Back to messages</button>`); return; } return view15(); }; })(window.viewMessages);
window.tabName = (function(orig){ return function(){ return !S.searching && S.tab === 'messages' ? 'Messages' : orig(); }; })(window.tabName);
// Messages sits under Card drops (30 Nov)
if (!SIDE.some(x => x[0] === 'messages')) { const i = SIDE.findIndex(x => x[0] === 'drops'); SIDE.splice(i >= 0 ? i + 1 : SIDE.length, 0, ['messages', 'Messages', 'msg']); }
if (!TB2.some(x => x[0] === 'messages')) TB2.splice(TB2.findIndex(x => x[0] === 'more'), 0, ['messages', 'Messages', 'msg']);
// refresh every minute while Messages is open, so deliveries and focus endings show without a tap
setInterval(() => { if (S.tab === 'messages' && !S.msgOld && !document.querySelector('#ov.show') && document.activeElement?.id !== 'ib15d') { if (S.ib) S.ib.at = 0; view15().catch(() => {}); } }, 60e3);
// Focus starts by itself while she is on the call list, if she wants that
window.go = (function(orig){ return function(t, ...a){ const s = ms15(); if (s.autoFocus){ if (t === 'calls' && !focus15()){ focusStart15(); S.ibAuto = 1; } else if (t !== 'calls' && S.ibAuto){ focusEnd15(); S.ibAuto = 0; } } return orig(t, ...a); }; })(window.go);

// ---------- Settings: everything for Messages in one section ----------
function whenTxt15(){ const s = ms15(); return s.deliver === 'live' ? 'As they come in' : s.deliver === 'hourly' ? 'Every hour' : slots15().map(t15).join(', '); }
window.viewSettings = (function(orig){ return async function(){ await orig(); const m = $('#main'); if (!m || S.tab !== 'settings') return; const s = ms15();
  const val = v => `<span class="sv2">${esc(v)}${chev2()}</span>`;
  const html = `<div class="set2"><div class="sth2">Messages</div><div class="g2">${[
    row2('var(--acc)', 'msg', 'Connect your Mac', '', val(S.ib?.srv ? (S.ib.srv.connected ? 'Connected' : 'Not set up') : 'Check'), 'set15Mac()'),
    row2('var(--acc)', 'clock', 'When messages are delivered', '', val(whenTxt15()), 'set15When()'),
    row2('#0d9488', 'users', 'Group chats', '', val('Only when it needs me'), 'set15Groups()')].join('')}</div></div>`;
  const texts = [...m.querySelectorAll('.sth2')].find(x => x.textContent === 'Texts'); if (texts) texts.parentElement.insertAdjacentHTML('beforebegin', html); else m.querySelector('.setw2')?.insertAdjacentHTML('beforeend', html); }; })(window.viewSettings);
const sw15 = (id, on, t, sub) => `<label style="display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid var(--line2);cursor:pointer"><input type="checkbox" id="${id}" ${on ? 'checked' : ''} style="width:20px;height:20px;margin:2px 0 0;accent-color:var(--acc);flex:none"><span><b style="display:block">${t}</b><span style="font-size:13px;color:var(--t2)">${sub}</span></span></label>`;
function set15Mac(){ const on = S.ib?.srv?.connected, hk = S.ib?.srv && S.ib.srv.hook_ok === false;
  openSheet2('Connect your Mac', `<p class="hint2">From BlueBubbles on your Mac: the server address and the password you set. Both are kept on Prospect's server, not on this phone or laptop, so you only do this once.</p>
  ${on ? `<p class="hint2" style="color:var(--good)">Connected.${S.ib.srv.last_hook ? ' Last message arrived ' + clock15(Date.parse(S.ib.srv.last_hook)) + '.' : ''}</p>` : ''}
  ${hk ? `<p class="hint2">Your Mac isn't sending new messages straight here yet, so Prospect checks every 10 minutes instead. To fix it, in BlueBubbles open API and Webhooks, add a webhook, and paste the address from "Copy webhook address".</p>` : ''}
  <div class="fg2 one"><label><span>Server address</span><input id="bb_u" type="url" placeholder="https://something.trycloudflare.com" autocomplete="off"></label><label><span>Password</span><input id="bb_p" type="password" autocomplete="off"></label></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><button class="b2 pri wide2b" id="bb_go" onclick="save15Mac()">Save and test</button>${on ? '<button class="b2" onclick="dis15()">Disconnect</button>' : ''}${(S.ibHook || S.ib?.srv?.hook_url) ? '<button class="b2" onclick="navigator.clipboard.writeText(S.ibHook || S.ib.srv.hook_url).then(()=>toast(\'Copied\'))">Copy webhook address</button>' : ''}</div>`); }
async function save15Mac(){ const u = $('#bb_u').value.trim(), pw = $('#bb_p').value; if (!u || !pw) return toast('Add the address and the password');
  const btn = $('#bb_go'); if (btn){ btn.disabled = true; btn.textContent = 'Connecting, this can take a minute'; }
  try { const r = await ib15('setup', { url: u, pass: pw }); S.ibHook = r.hook_url || null;
    toast(r.hook_ok ? `Connected to your Mac${r.synced ? ', ' + r.synced.messages + ' messages from the last week' : ''}` : 'Connected. One more step to get messages instantly, see Connect your Mac in Settings'); }
  catch (e) { if (btn){ btn.disabled = false; btn.textContent = 'Save and test'; } return toast(e.message); }
  S.ib = null; closeOv(); render(); }
async function dis15(){ try { await ib15('disconnect'); } catch (e) { return toast(e.message); } S.ib = null; closeOv(); toast('Disconnected'); render(); }
function set15When(){ const s = ms15(), r = (k, t, sub) => `<label style="display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid var(--line2);cursor:pointer"><input type="radio" name="dl15" value="${k}" ${s.deliver === k ? 'checked' : ''} style="width:20px;height:20px;margin:2px 0 0;accent-color:var(--acc);flex:none"><span><b style="display:block">${t}</b><span style="font-size:13px;color:var(--t2)">${sub}</span></span></label>`;
  openSheet2('When messages are delivered', `<p class="hint2">Inside Prospect, new messages only show and count at these times. Your iPhone still alerts as normal, so turn Messages alerts off on the phone if you want the quiet.</p>
   ${r('hourly', 'Every hour', 'On the hour, 8am to 6pm.')}${r('three', 'At set times', 'Morning, midday and afternoon by default. Change the times below.')}${r('live', 'As they come in', 'Shows straight away in Prospect.')}
   <div class="fg2" style="margin-top:8px">${[0, 1, 2, 3].map(i => `<label><span>Time ${i + 1}</span><input type="time" id="dt15_${i}" value="${esc((s.times || [])[i] || '')}"></label>`).join('')}</div>
   ${sw15('ur15', s.urgent, 'Let urgent lead messages straight through', 'A lead writing cancel, reschedule or running late shows in Prospect straight away.')}
   <button class="b2 pri wide2b" style="margin-top:12px" onclick="save15When()">Save</button>`); }
function save15When(){ const d = document.querySelector('input[name=dl15]:checked')?.value || 'three'; const times = [0, 1, 2, 3].map(i => $('#dt15_' + i).value).filter(Boolean);
  if (d === 'three' && !times.length) return toast('Add at least one time'); ms15Save({ deliver: d, times, urgent: $('#ur15').checked }); closeOv(); toast('Saved'); render(); }
function set15Focus(){ const s = ms15(), L = [[30, '30 min'], [60, '1 hour'], [120, '2 hours'], [9999, 'Until I end it']];
  openSheet2('Focus sessions', `<p class="hint2">Prospect shows no new messages until it ends. They keep coming in quietly and are waiting for you. Your iPhone is not affected.</p>
   <div class="fg2 one"><label><span>Default length</span><select id="fl15">${L.map(([v, l]) => `<option value="${v}" ${+s.focusLen === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
   ${sw15('af15', s.autoFocus, 'Start focus when I open the call list', 'Ends when you leave the call list.')}${sw15('fu15', s.focusUrgent, 'Still let urgent lead messages through', 'Off means Prospect stays completely quiet.')}
   <div style="display:flex;gap:8px;margin-top:12px"><button class="b2 pri wide2b" onclick="save15Focus()">Save</button><button class="b2" onclick="save15Focus(1)">Start one now</button></div>`); }
// Focus (1 Dec): pick how long when you start it, so Settings needs no Focus page. Tapping a length starts it.
function focusPick15(){ const s = ms15(), L = [[30, '30 min'], [60, '1 hour'], [120, '2 hours'], [9999, 'Until I end it']];
  openSheet2('Focus', `<p class="hint2">New messages wait quietly until it ends.</p>
   <div class="fp15">${L.map(([v, l]) => `<button class="${+s.focusLen === v ? 'on' : ''}" onclick="ms15Save({focusLen:${v}});focusStart15(${v});closeOv();toast('Focus on');render()">${l}</button>`).join('')}</div>
   <div class="g2">${[['autoFocus', 'Start by itself on the call list'], ['focusUrgent', 'Let urgent lead messages through']].map(([k, t]) => `<button class="ft15" role="switch" aria-checked="${!!s[k]}" onclick="const on=this.getAttribute('aria-checked')!=='true';this.setAttribute('aria-checked',on);this.querySelector('.sw2').classList.toggle('on',on);ms15Save({${k}:on})"><span>${t}</span><span class="sw2 ${s[k] ? 'on' : ''}"><i></i></span></button>`).join('')}</div>`); }
function save15Focus(now){ ms15Save({ focusLen: +$('#fl15').value, autoFocus: $('#af15').checked, focusUrgent: $('#fu15').checked }); if (now) focusStart15(); closeOv(); toast(now ? 'Focus on' : 'Saved'); render(); }
function set15Groups(){ const s = ms15(), r = s.rules;
  openSheet2('Group chats', `<p class="hint2">Messages from just you always count. In groups, these are the only things that do. Change a single group with the bell at the top of that chat.</p>
   ${sw15('gt15', r.tag, 'Someone tags me', 'The normal way people get your attention.')}${sw15('gn15', r.name, 'My name is in the message', 'Catches people who type your name without tagging you.')}
   <div class="fg2 one" style="margin:0 0 8px 32px"><label><span>Names</span><input id="gnm15" value="${esc((s.names || []).join(', '))}"></label></div>
   ${sw15('gr15', r.reply, 'Someone replies to my message', 'So answers to your questions always reach you.')}${sw15('ga15', r.all, 'Someone writes @all or @everyone', 'Office notices like closures and meeting changes.')}
   ${sw15('gw15', r.words, 'A message has one of my words', 'Off by default, busy groups use these a lot.')}
   <div class="fg2 one" style="margin:0 0 8px 32px"><label><span>Words</span><input id="gwd15" value="${esc((s.words || []).join(', '))}"></label></div>
   <button class="b2 pri wide2b" style="margin-top:12px" onclick="save15Groups()">Save</button>`); }
function save15Groups(){ const list = v => v.split(',').map(x => x.trim()).filter(Boolean);
  ms15Save({ rules: { tag: $('#gt15').checked, name: $('#gn15').checked, reply: $('#gr15').checked, all: $('#ga15').checked, words: $('#gw15').checked }, names: list($('#gnm15').value), words: list($('#gwd15').value) });
  closeOv(); toast('Saved'); render(); }
