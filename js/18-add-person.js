// ---------- One "Add a person" form for every kind of person (24 Nov) ----------
// There were three add forms (call back, new lead, appraisal or listing). Now one form: pick what they are first, then
// only the details that matter for that show. Every Add button opens it with the right choice already picked.
(function(){
// (1 Dec) Five choices that match the pipeline: To call (a cold call for later), Lead (selling or buying), Appraisal,
// Listing, Sold. How keen is gone; every new lead starts as Warm.
const KINDS = [
  ['callback', 'To call', 'phone', 'Someone to cold call later. They come up in Call backs on the day you pick.'],
  ['lead', 'Lead', 'lead', 'Interested in selling or buying. Goes into Leads with a follow up date.'],
  ['appraisal', 'Appraisal', 'appr', 'An appraisal is booked. Goes into Appraisals.'],
  ['listed', 'Listing', 'star', 'Signed with Dignam. Goes into Listings.'],
  ['sold', 'Sold', 'tag', 'Sold through Dignam. Goes into Sold.']];
const LEADSRC = { referral: 'Referral', card_drop: 'Card Drop', open_home: 'Open Home', crm: 'Database' };
const SRC = Object.entries(typeof SOURCES !== 'undefined' ? SOURCES : {}).filter(([k]) => k !== 'calls').map(([k, l]) => [k, l, LEADSRC[k] || l]);
const FU = [['Tomorrow', 1], ['3 days', 3], ['1 week', 7], ['1 month', 30]], TEMP = ['Hot', 'Warm', 'Nurture', 'Cold'];
const IC = n => { try { const s = ic2(n, 16); return s && s.length > 20 ? s : ic2('clock', 16); } catch { return ''; } };
const chips = (id, items, onKey, cur, extra = '') => `<div class="ch16 ${extra}" id="${id}">${items.map(([v, l]) => `<button type="button" class="${String(v) === String(cur) ? 'on' : ''}" onclick="AD16.pick('${id}',this,'${onKey}','${v}')">${l}</button>`).join('')}</div>`;

function open(kind){ const side = kind === 'buyer' ? 'buyer' : 'seller'; if (kind === 'seller' || kind === 'buyer') kind = 'lead';
  S.ad16 = { kind: kind || 'callback', side, when: null, fu: 3, temp: 'Warm', src: null, tf: null, tags: [], beds: null, subs: [], pid: null, suburb: null };
  openSheet2('Add a person', `<div class="ad16">
    <div class="kd16" role="tablist" aria-label="What are they">${KINDS.map(([k, l, ic]) => `<button role="tab" type="button" data-k="${k}" aria-selected="${k === S.ad16.kind}" class="${k === S.ad16.kind ? 'on' : ''}" onclick="AD16.kind('${k}')">${IC(ic)}<span>${l}</span></button>`).join('')}</div>
    <div id="ad_sideslot"></div>
    <div class="gr16 r3_16 one16">
      <label class="fl2"><input id="ap_name" autocomplete="off" placeholder="Name" aria-label="Name"></label>
      <label class="fl2"><input id="ap_phone" inputmode="tel" placeholder="Phone" aria-label="Phone" autocomplete="off" onblur="AD16.dupe()"></label>
      <label class="fl2 aw16"><input id="ap_addr" autocomplete="off" placeholder="Address" aria-label="Address" role="combobox" aria-autocomplete="list" aria-controls="ad_hits" aria-expanded="false" oninput="AD16.find(this.value)" onkeydown="AD16.key(event)"><div id="ad_hits" class="qhits2" role="listbox"></div></label>
      <input type="hidden" id="ap_sub">
      <div id="ad_dupe" class="sp16"></div>
      <div id="ad_link" class="sp16"></div>
    </div>
    <datalist id="sublist16">${(typeof SUBURBS !== 'undefined' ? SUBURBS : []).map(s => `<option value="${esc(s)}">`).join('')}</datalist>
    <div id="ad_more"></div>
    <button class="b2 pri" id="ap_go" onclick="AD16.save()"></button></div>`);
  kind16(S.ad16.kind); setTimeout(() => $('#ap_name')?.focus(), 60); }

function kind16(k){ const a = S.ad16; a.kind = k;
  document.querySelectorAll('.kd16 button').forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  document.querySelectorAll('.kd16 button').forEach(b => b.title = KINDS.find(x => x[0] === b.dataset.k)[3]);
  const note = ph => `<label class="fl2"><textarea id="ap_note" rows="1" data-grow placeholder="Notes (optional)" aria-label="Notes"></textarea></label>`;
  // where from is a short dropdown so the form fits on one screen
  const src = () => `<label class="fl2"><span>Source</span><select id="ad_src" onchange="S.ad16.src=this.value||null"><option value="">Not sure</option>${SRC.map(s => `<option value="${s[0]}"${s[0] === a.src ? ' selected' : ''}>${esc(s[1])}</option>`).join('')}</select></label>`;
  const fu = () => `<div class="fl2">Follow up${chips('ad_fu', FU.map(([l, d]) => [d, l]), 'fu', a.fu, 'g4')}</div>`;
  // (5 Dec, HAY-20) everything a lead is sorted by sits in the form: stage (the choices at the top), selling or
  // buying, follow up, timeframe, source and tags. Timeframe and source are optional; tap again to clear.
  const tf = () => `<label class="fl2"><span>Timeframe</span><select id="ad_tf" onchange="S.ad16.tf=this.value||null"><option value="">Not sure</option>${TF20.map(([v, l]) => `<option value="${v}"${v === a.tf ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`;
  const noteL = () => `<label class="fl2"><textarea id="ap_note" rows="1" data-grow placeholder="Notes" aria-label="Notes"></textarea></label>`;
  const tags = () => `<div class="fl2 aw16"><input id="ad_tag" list="ad_tl" maxlength="30" autocomplete="off" placeholder="Tags, press Enter" aria-label="Tags" onkeydown="AD16.tagKey(event)">
      <datalist id="ad_tl">${tagList20().map(t => `<option value="${esc(t)}">`).join('')}</datalist><div class="ch16 wrap tg20" id="ad_tags"></div></div>`;
  const side = `<div class="ch16 sd16" id="ad_side">${[['seller', 'Selling'], ['buyer', 'Buying'], ['both', 'Both']].map(([v, l]) => `<button type="button" class="${a.side === v ? 'on' : ''}" onclick="AD16.side('${v}')">${l}</button>`).join('')}</div>`;
  let h = '';
  if (k === 'callback') h = `<div class="fl2">Call them back in${chips('ad_when', LATER.map(([l, m]) => [m, l]), 'when', a.whenM, 'g4')}
      <label class="pd16"><span>Or pick a date</span><input type="date" id="ad_date" onchange="AD16.date(this.value)"></label></div>${note('Sold 12 Smith St in November, wants a check in')}`;
  if (k === 'lead' && a.side === 'seller') h = `<div class="gr16 ld20">${fu()}${tf()}${src()}</div><div class="gr16 nt16">${tags()}${noteL()}</div>`;
  // buyer: two fields per row so it fits on one screen
  if (k === 'lead' && (a.side === 'buyer' || a.side === 'both')) h = `<div class="gr16 bd20"><label class="fl2"><input id="ad_max" inputmode="decimal" placeholder="Budget up to" aria-label="Budget up to, like 900k"></label>
      <div class="fl2 aw16"><input id="ad_subq" placeholder="Suburbs they want" aria-label="Suburbs they want" autocomplete="off" oninput="AD16.subq(this.value)"><div id="ad_subhits" class="qhits2"></div><div class="ch16 wrap" id="ad_subs"></div></div></div>
      <div class="gr16 bf16"><div class="fl2">Bedrooms${chips('ad_beds', [[1, '1+'], [2, '2+'], [3, '3+'], [4, '4+']], 'beds', a.beds, 'g4')}</div>${fu()}</div>
      <div class="gr16 b20">${tf()}${src()}</div><div class="gr16 nt16">${tags()}${noteL()}</div>`;
  // selling or buying sits right under the choices, before the name
  const slot = $('#ad_sideslot'); if (slot) slot.innerHTML = k === 'lead' ? side : '';
  if (k === 'appraisal') h = when16() + src();
  if (k === 'listed' || k === 'sold') h = src();
  $('#ad_more').innerHTML = h; subs16(); tags20();
  $('#ap_go').textContent = { callback: 'Add to call backs', lead: a.side === 'buyer' ? 'Add buyer lead' : a.side === 'both' ? 'Add lead' : 'Add seller lead', appraisal: 'Add to Appraisals', listed: 'Add to Listings', sold: 'Add to Sold' }[k];
  const ao = $('#ap_addr'); if (ao) ao.placeholder = k === 'lead' && a.side === 'buyer' ? 'Address (optional)' : 'Address'; }
// Appraisal time without typing (1 Dec): the browser's date box wanted mm/dd/yyyy typed in and wouldn't let you
// delete. Now: tap a day (the next two weeks), tap a time, fine tune the minutes. Tap a picked day again to clear it.
const DN = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], MN = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const HRS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const hl = h => (h % 12 || 12) + (h < 12 ? 'am' : 'pm');
function when16(){ const a = S.ad16, t0 = new Date(sydInput(new Date()).slice(0, 10) + 'T12:00:00');
  const days = [...Array(14)].map((_, i) => { const d = new Date(t0.getTime() + i * 864e5), k = d.toISOString().slice(0, 10);
    return [k, i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `${DN[d.getDay()]} ${d.getDate()}`, `${DN[d.getDay()]} ${d.getDate()} ${MN[d.getMonth()]}`]; });
  return `<div class="fl2 wh16"><span>When <em class="op16">optional, you can set it later</em><em class="whv16" id="ad_whv">${a.apD ? '' : 'Not set'}</em></span>
    <div class="ws16" id="ad_days">${days.map(([k, l, full]) => `<button type="button" class="${a.apD === k ? 'on' : ''}" data-k="${k}" aria-label="${full}" onclick="AD16.apDay('${k}')">${l}</button>`).join('')}</div>
    <div class="ws16" id="ad_hrs">${HRS.map(h => `<button type="button" class="${a.apH === h ? 'on' : ''}" data-k="${h}" onclick="AD16.apHr(${h})">${hl(h)}</button>`).join('')}</div>
    <div class="ch16 mn16" id="ad_min">${[0, 15, 30, 45].map(m => `<button type="button" class="${(a.apM || 0) === m ? 'on' : ''}" onclick="AD16.apMin(${m})">:${String(m).padStart(2, '0')}</button>`).join('')}</div>
    <input type="hidden" id="ad_appt" value=""></div>`; }
function apSync(){ const a = S.ad16, v = $('#ad_appt'), out = $('#ad_whv'); if (!v) return;
  document.querySelectorAll('#ad_days button').forEach(b => b.classList.toggle('on', b.dataset.k === a.apD));
  document.querySelectorAll('#ad_hrs button').forEach(b => b.classList.toggle('on', +b.dataset.k === a.apH));
  document.querySelectorAll('#ad_min button').forEach(b => b.classList.toggle('on', b.textContent === ':' + String(a.apM || 0).padStart(2, '0')));
  if (!a.apD){ v.value = ''; out.textContent = 'Not set'; return; }
  const h = a.apH == null ? 10 : a.apH, m = a.apM || 0; v.value = `${a.apD}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const d = new Date(a.apD + 'T12:00:00'); out.textContent = `${DN[d.getDay()]} ${d.getDate()} ${MN[d.getMonth()]}, ${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''}${h < 12 ? 'am' : 'pm'}`; }
function apDay(k){ const a = S.ad16; a.apD = a.apD === k ? null : k; if (a.apD && a.apH == null) a.apH = 10; apSync(); }
function apHr(h){ const a = S.ad16; a.apH = h; if (!a.apD) a.apD = $('#ad_days button')?.dataset.k; apSync(); }
function apMin(m){ S.ad16.apM = m; apSync(); }
function side16(v){ S.ad16.side = v; kind16('lead'); }

const TF20 = [['Now', 'Now'], ['0–1 month', '0–1 month'], ['1–3 months', '1–3 months'], ['3–6 months', '3–6 months'], ['6–12 months', '6–12 months'], ['12+ months', '12+ months']];
function tagList20(){ const n = new Map(); for (const l of [...(S.leads || []), ...(S.leadsMore || [])]) for (const t of l.tags || []) n.set(t, (n.get(t) || 0) + 1);
  return [...n.entries()].sort((x, y) => y[1] - x[1]).map(x => x[0]).slice(0, 40); }
function tags20(){ const b = $('#ad_tags'); if (b) b.innerHTML = (S.ad16.tags || []).map((t, i) => `<button type="button" class="on" aria-label="Remove tag ${esc(t)}" onclick="S.ad16.tags.splice(${i},1);AD16.tags()">${esc(t)} ×</button>`).join(''); }
function tagAdd(){ const i = $('#ad_tag'), a = S.ad16; if (!i) return; const v = i.value.trim().replace(/\s+/g, ' ').slice(0, 30); i.value = '';
  if (v && a.tags.length < 12 && !a.tags.some(t => t.toLowerCase() === v.toLowerCase())) a.tags.push(v); tags20(); }
function tagKey(e){ if (e.key === 'Enter' || e.key === ','){ e.preventDefault(); tagAdd(); } else if (e.key === 'Backspace' && !e.target.value && S.ad16.tags.length){ S.ad16.tags.pop(); tags20(); } }
function pick(id, btn, key, v){ const a = S.ad16, on = btn.classList.contains('on'), optional = ['src', 'beds'].includes(key);
  document.querySelectorAll('#' + id + ' button').forEach(b => b.classList.remove('on'));
  if (on && optional){ a[key] = null; return; } btn.classList.add('on');
  if (key === 'when'){ a.whenM = +v; a.when = monthsAhead(+v); const d = $('#ad_date'); if (d) d.value = ''; $('.pd16')?.classList.remove('on'); return; }
  a[key] = ['fu', 'beds'].includes(key) ? +v : v; }
function date(v){ const a = S.ad16; a.when = v ? sydToISO(v + 'T10:00') : null; a.whenM = null; document.querySelectorAll('#ad_when button').forEach(b => b.classList.remove('on')); $('.pd16')?.classList.toggle('on', !!v); }

// address: find the house in the property register as you type; picking it links them and fills the suburb
let ft = 0;
// a suburb typed at the end of the address ("12 Smith St Thirroul")
function subOf(t){ const l = t.toLowerCase().replace(/[,\s]+$/, ''); return (typeof SUBURBS !== 'undefined' ? SUBURBS : []).filter(x => l.endsWith(' ' + x.toLowerCase()) || l.endsWith(',' + x.toLowerCase())).sort((x, y) => y.length - x.length)[0] || null; }
function find(v){ clearTimeout(ft); const a = S.ad16; a.pid = null; a.hi = -1; $('#ap_sub').value = ''; $('#ad_link').innerHTML = ''; $('#ap_addr').parentElement.classList.remove('lk16'); $('#ap_addr').title = ''; const q0 = v.trim(); if (q0.length < 4){ $('#ad_hits').innerHTML = ''; $('#ap_addr').setAttribute('aria-expanded', 'false'); return; }
  const sub = subOf(q0), q = sub ? q0.slice(0, q0.toLowerCase().lastIndexOf(sub.toLowerCase())).replace(/[,\s]+$/, '') : q0;
  ft = setTimeout(async () => { let r; try { r = await api('search', { q: q.length >= 3 ? q : q0 }); } catch { return; } if ($('#ap_addr')?.value.trim() !== q0) return;
    const same = p => !sub || String(p.suburb || '').toLowerCase() === sub.toLowerCase();
    const props = (r.props || []).filter(same).slice(0, 6), leads = (r.leads || []).slice(0, 2); a.hits = props; $('#ap_addr').setAttribute('aria-expanded', String(!!(props.length || leads.length)));
    $('#ad_hits').innerHTML = leads.map(l => `<button type="button" class="dup" onclick="closeOv();openLead(${l.id})">${ic2('lead', 16)}<span><b>Already a lead: ${esc(leadTitle(l))}</b><em>${esc([l.address, l.suburb].filter(Boolean).join(', '))}. Open them</em></span></button>`).join('')
      + props.map((p, i) => `<button type="button" role="option" data-i="${i}" onclick="AD16.link(${i})">${ic2('house', 16)}<span><b>${esc(String(p.street_address || '').trim())}, ${esc(nice16(p.suburb || ''))}</b><em>${esc(p.owner_name || 'Owner not known')}${p.is_lead ? ', already a lead' : ''}</em></span></button>`).join(''); }, 250); }
function link(i){ const a = S.ad16, p = (a.hits || [])[i]; if (!p) return; a.pid = p.id; a.suburb = p.suburb || '';
  $('#ap_addr').value = String(p.street_address || '').trim() + (a.suburb ? ', ' + nice16(a.suburb) : ''); $('#ap_sub').value = a.suburb; $('#ad_hits').innerHTML = ''; $('#ap_addr').setAttribute('aria-expanded', 'false');
  if (!$('#ap_name').value.trim() && p.owner_name) $('#ap_name').value = people(p.owner_name)[0] || p.owner_name;
  if (!$('#ap_phone').value.trim() && p.phone) $('#ap_phone').value = fmtPh2(p.phone);
  // linked: a small tick inside the box instead of a whole extra line
  const w = $('#ap_addr').parentElement; w.classList.add('lk16'); $('#ap_addr').title = 'Linked to the home on file'; }
const nice16 = t => String(t).toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
function key(e){ const bs = [...document.querySelectorAll('#ad_hits button')]; if (!bs.length) return; const a = S.ad16;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); a.hi = ((a.hi ?? -1) + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; bs.forEach((b, i) => b.classList.toggle('hi', i === a.hi)); bs[a.hi].scrollIntoView({ block: 'nearest' }); }
  else if (e.key === 'Enter' && a.hi >= 0){ e.preventDefault(); bs[a.hi].click(); }
  else if (e.key === 'Escape'){ $('#ad_hits').innerHTML = ''; } }
async function dupe(){ const v = ($('#ap_phone')?.value || '').replace(/\D/g, ''), box = $('#ad_dupe'); if (!box) return; if (v.length < 8){ box.innerHTML = ''; return; }
  let r; try { r = await api('search', { q: v }); } catch { return; } const l = (r.leads || [])[0];
  box.innerHTML = l ? `<button type="button" class="qdup2" onclick="closeOv();openLead(${l.id})">${ic2('warn', 16)} ${esc(leadTitle(l))} already has this number. Open them instead</button>` : ''; }
function subq(v){ const q = v.trim().toLowerCase(), box = $('#ad_subhits'); if (!q){ box.innerHTML = ''; return; }
  box.innerHTML = SUBURBS.filter(x => x.toLowerCase().includes(q) && !S.ad16.subs.includes(x)).slice(0, 5).map(x => `<button type="button" onclick="S.ad16.subs.push('${esc(x)}');$('#ad_subq').value='';$('#ad_subhits').innerHTML='';AD16.subs()">${esc(x)}</button>`).join(''); }
function subs16(){ const b = $('#ad_subs'); if (b) b.innerHTML = S.ad16.subs.map((x, i) => `<button type="button" class="on" onclick="S.ad16.subs.splice(${i},1);AD16.subs()">${esc(x)} ×</button>`).join(''); }

async function save(){ const a = S.ad16, v = id => ($('#' + id)?.value || '').trim(), name = v('ap_name'), phone = v('ap_phone'), note = v('ap_note');
  let addr = v('ap_addr'), sub = v('ap_sub') || a.suburb || '';
  const typed = subOf(addr); if (!sub && typed) sub = typed;
  if (sub){ const i = addr.toLowerCase().lastIndexOf(String(sub).toLowerCase()); if (i > 0) addr = addr.slice(0, i).replace(/[,\s]+$/, ''); }
  const pe = phone && phoneProblem(phone); if (pe) return phoneBad($('#ap_phone'), pe);
  const hasNo = /^\s*(\w+\s*\/\s*)?\d+\w?\s+\S/.test(addr), b = $('#ap_go'), label = b.textContent;
  const busy = on => { b.disabled = on; b.textContent = on ? 'Adding…' : label; };
  if (a.kind === 'callback'){
    if (!name && !phone) return phoneBad($('#ap_name'), 'Add their name or phone number.');
    if (!hasNo) return phoneBad($('#ap_addr'), 'Start with the house number, like 12 Smith Street.');
    if (!sub) return phoneBad($('#ap_addr'), 'Pick the address from the list, or add the suburb at the end.');
    if (!a.when) return toast('Pick when to call them back');
    busy(true); try { await api('add_person', { name, phone, address: addr, suburb: sub, callback_at: a.when, notes: note }); } catch (e){ busy(false); return toast(e.message); }
    closeOv(); try { await loadCallbacks(); if (S.tab === 'calls') drawList(); } catch {} return toast(`${name || 'They'} will come up as a call back on ${longLab(a.when)}`); }
  if (a.kind === 'lead'){ const kindL = a.side;
    if (!name && !phone && !addr) return phoneBad($('#ap_name'), 'Add a name, phone or address.');
    const src = SRC.find(s => s[0] === a.src);
    const lead = { name: name || null, phone: phone ? phone.replace(/[^\d+]/g, '') : null, address: addr || null, suburb: sub || null, lead_type: kindL === 'buyer' ? 'Buyer' : kindL === 'both' ? 'Buyer/Vendor' : 'Potential Vendor', source: src ? src[2] : null, temperature: 'Warm', follow_up: addDaysKey(a.fu || 3) };   // 11 Dec: everyone gets a follow up date
    if (a.tf) lead.timeframe = a.tf; tagAdd();
    if (kindL === 'buyer' || kindL === 'both'){ const buy = {}, mx = qaMoney(v('ad_max')); if (mx) buy.max = mx; if (a.beds) buy.beds = a.beds; if (a.subs.length) buy.suburbs = a.subs; if (Object.keys(buy).length) lead.buy = buy; }
    busy(true); try { const r = await api('save_lead', { lead, property_id: a.pid || undefined }); if (note) await api('lead_note', { id: r.id, body: note, follow_up: lead.follow_up });
      if (a.tags.length) try { await api('set_tags', { id: r.id, tags: a.tags }); } catch {}
      await loadLeads(); closeOv(); if (S.tab === 'leads') drawLeads(); if (S.tab === 'pipeline') render(); toast2(r.existing ? 'Already a lead, updated' : `Added ${name || addr || 'lead'}`, 'Open', () => openLead(r.id)); }
    catch (e){ busy(false); toast(e.message); } return; }
  // appraisal, listing or sold (a sold home is added as a listing, then marked sold)
  if (a.kind === 'sold') a.after = 'sold';
  const m = addr.match(/^\s*((?:\w+\s*\/\s*)?\d+[a-z]?(?:-\d+[a-z]?)?)\s+(.+)$/i);
  if (!m) return phoneBad($('#ap_addr'), 'Start with the house number, like 12 Smith Street.');
  if (!sub) return phoneBad($('#ap_addr'), 'Pick the address from the list, or add the suburb at the end.');
  const body = { house_number: m[1].replace(/\s+/g, ''), street: m[2], suburb: sub, owner_name: name, phone, stage: a.kind === 'appraisal' ? 'appraisal' : 'listed', source: a.src || 'other', lead_id: a.lead_id || undefined };
  busy(true); try { const r = await api('add_pipeline', body); if (a.after && r && r.property_id) await api('set_stage', { property_id: r.property_id, stage: a.after }); const at = v('ad_appt'); if (at && r && r.property_id) try { await api('set_appt', { property_id: r.property_id, appt_at: sydToISO(at) }); } catch {}
    closeOv(); toast({ listed: 'Added to Listings', sold: 'Added to Sold' }[a.kind] || 'Added to Appraisals'); S.leads = null; render(); }
  catch (e){ busy(false); toast(e.message); } }

window.AD16 = { key, open, tags: tags20, tagAdd, tagKey, kind: kind16, side: side16, apDay, apHr, apMin, pick, date, find, link, dupe, subq, subs: subs16, save };
// Every Add button opens the one form, with the matching choice picked
window.addPerson2 = () => open('callback');
window.quickAdd2 = () => open('seller');
window.openAddPipe = function(kind){ return open(kind === 'listed' ? 'listed' : 'appraisal'); };
// Moving a lead into Appraisals or Listings when their address isn't complete: the same form, with the lead filled in
window.leadMove6 = (function(o){ return async function(id, stage){ const l = (S.leads || []).find(x => x.id === id); if (!l) return;
  const p = addrParts6(l); if (l.property_id || (p.house_number && p.street && p.suburb)) return o.apply(this, arguments);
  closeOv(); const first = stage === 'appraisal' ? 'appraisal' : 'listed'; open(first);
  Object.assign(S.ad16, { lead_id: id, after: first === stage ? null : stage, src: LSRC6[l.source] || null });
  const set = (sel, v) => { const i = $(sel); if (i && v) i.value = v; };
  set('#ap_name', l.name); set('#ap_phone', l.phone); set('#ap_addr', [[p.house_number, p.street].filter(Boolean).join(' '), p.suburb && nice16(p.suburb)].filter(Boolean).join(', ')); set('#ap_sub', p.suburb);
  kind16(first); $('#ap_go').textContent = first === 'listed' ? 'Move to Listings' : 'Move to Appraisals'; const sel = $('#ad_src'); if (sel) sel.value = S.ad16.src || ''; }; })(window.leadMove6);
})();

// ---------- WhatsApp beside Text and Email in the message sheet (24 Nov) ----------
// Opens WhatsApp (phone app, desktop app or web) with the message typed in; she presses send. Works on iPhone, Android and computers.
(function(){
const intl = p => { let d = String(p || '').replace(/[^\d+]/g, ''); if (d.startsWith('+')) return d.slice(1); if (d.startsWith('0')) return '61' + d.slice(1); return d; };
window.waLink = (phone, body) => `https://wa.me/${intl(phone)}?text=${encodeURIComponent(body)}`;
window.sendInfo = (function(o){ return async function(...a){ const r = await o.apply(this, a); const w = S.sw, row = document.querySelector('#sheet .sw2');
  if (w && w.phone && row && !row.querySelector('.wa18')){ const b = document.createElement('button'); b.className = 'b2 wa18'; b.innerHTML = `${ic2('msg', 20)}WhatsApp`; b.onclick = () => swSend('whatsapp');
    const copy = [...row.children].find(x => /Copy/.test(x.textContent)); row.insertBefore(b, copy || null); }
  return r; }; })(window.sendInfo);
window.swSend = (function(o){ return async function(ch){ if (ch !== 'whatsapp') return o.apply(this, arguments);
  const w = S.sw, body = ($('#sw_body')?.value || '').trim(); if (!body) return toast('Write a message first');
  if (!callingAllowed()) return toast('Outside calling hours, so messages wait too. Copy it and send later.');
  openUrl(waLink(w.phone, body));
  api2('log_send', { channel: 'whatsapp', kind: 'info', body, person_name: w.name, phone: w.phone, email: w.email, lead_id: w.lead_id, property_id: w.property_id }).catch(() => {});
  closeOv(); toast('Opened WhatsApp. It’s noted on their record.'); }; })(window.swSend);
})();
