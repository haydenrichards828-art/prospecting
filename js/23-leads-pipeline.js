// ---------- Leads and pipeline (30 Nov) ----------
// 1. Open always finds the lead, even one that has moved into the pipeline or been closed.
// 2. Delete a lead, an appraisal or anyone in the pipeline. It goes to a bin first, so Undo brings it straight back.
// 3. Tags on leads, so one lead is easy to find among hundreds.
// 4. A value for any home, set from the call screen or the pipeline.
(function(){

// ---- the newer write actions go to their own small server function ----
const EDITS = API.replace(/\/api$/, '/edits'), EDIT_ACTIONS = new Set(['set_value', 'set_tags', 'delete_lead', 'delete_pipeline', 'restore_trash', 'houses', 'house', 'blds']);
window.api = (function(o){ return async function(action, body = {}, ...a){ if (DEMO || !EDIT_ACTIONS.has(action)) return o(action, body, ...a);
  let r; try { r = await fetch(EDITS, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': S.token || '' }, body: JSON.stringify({ action, ...body }) }); }
  catch { throw new Error("Can't reach the server. Check your signal."); }
  const j = await r.json().catch(() => ({ error: 'Server error' })); if (!r.ok) throw new Error(j.error || 'Something went wrong'); return j; }; })(window.api);

// ---- every lead comes back from the server; the ones not in the Leads list are kept aside ----
window.api = (function(o){ return async function(action, body, ...a){ const r = await o(action, body, ...a);
  if (action === 'leads' && r) S.leadsMore = r.more || []; return r; }; })(window.api);
const inList = id => (S.leads || []).some(x => x.id === id);
const STAGE = { appraisal: 'Appraisals', listed: 'Listings', sold: 'Sold', withdrawn: 'Withdrawn', listed_other: 'Lost', lost: 'Lost', no_decision: 'No decision' };
window.openLead = (function(o){ return function(id, opts){
  if (id && !inList(id)){
    const m = (S.leadsMore || []).find(x => x.id === id);
    if (m){ S.leads = [...(S.leads || []), { ...m, _more: true }]; }
    else if (!(opts && opts._again)){ loadLeads().then(() => openLead(id, { ...(opts || {}), _again: true })).catch(e => toast(e.message)); return; }
  }
  const r = o.call(this, id, opts);
  try { decorate(id); } catch (e) { console.error(e); }
  return r; }; })(window.openLead);
// a lead brought in only to be opened leaves the list again when the sheet closes, and never shows in the Leads table
window.closeOv = (function(o){ return function(...a){ const r = o.apply(this, a); if ((S.leads || []).some(l => l._more)) S.leads = S.leads.filter(l => !l._more); return r; }; })(window.closeOv);
window.drawLeads = (function(o){ return function(...a){ const all = S.leads || [];
  const vis = all.filter(l => !l._more && (!S.tag23 || (l.tags || []).includes(S.tag23)));
  S.leads = vis; let r; try { r = o.apply(this, a); } finally { S.leads = all; }
  try { tagBar(all); } catch (e) { console.error(e); } return r; }; })(window.drawLeads);

// ---- in the lead sheet: a note when it sits in the pipeline, tags, and Delete ----
function decorate(id){
  const l = (S.leads || []).find(x => x.id === id); const sh = document.getElementById('sheet'); if (!l || !sh) return;
  const head = sh.querySelector('.lhead'); if (!head) return;
  if (l._more && !sh.querySelector('.pm23')){
    const where = l.pipe_stage ? `This lead is in ${STAGE[l.pipe_stage] || 'the pipeline'}` : `This lead is marked ${l.status || 'closed'}`;
    head.insertAdjacentHTML('afterend', `<p class="pm23">${esc(where)}, so it isn't in the Leads list.</p>`); }
  const after = sh.querySelector('.laddr') || sh.querySelector('.pm23') || head;
  if (!sh.querySelector('.tg23')) after.insertAdjacentHTML('afterend', `<div class="tg23" aria-label="Tags">${tagChips(l)}</div>`);
  const menu = sh.querySelector('#lmenu2');
  if (menu && !menu.querySelector('.lm23d')) menu.insertAdjacentHTML('beforeend', `<hr><button class="lm23d" onclick="document.getElementById('lmenu2').hidden=true;delLead23(${id})">${ic2('x', 16)}<span>Delete lead</span></button>`);
  const more = menu ? null : sh.querySelector('details.lmore');
  if (more && !more.querySelector('.dl23')) more.insertAdjacentHTML('beforeend', `<button class="dl23" onclick="delLead23(${id})">${ic2('x', 16)}Delete this lead</button>`);
}
function allTags(){ const n = new Map(); for (const l of [...(S.leads || []), ...(S.leadsMore || [])]) for (const t of l.tags || []) n.set(t, (n.get(t) || 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); }
function tagChips(l){ const ts = l.tags || [];
  return ts.map(t => `<button class="tc23" onclick="tagDel23(${l.id},this.dataset.t)" data-t="${esc(t)}" aria-label="Remove tag ${esc(t)}">${esc(t)}${ic2('x', 14)}</button>`).join('') +
    `<button class="ta23" onclick="tagAdd23(${l.id})" aria-label="Add a tag" title="Tag">${ic2('plus', 14)}${ts.length ? 'Tag' : 'Add a tag'}</button>`; }
window.tagAdd23 = function(id){ const box = document.querySelector('#sheet .tg23'); if (!box) return;
  const have = new Set(((S.leads || []).find(x => x.id === id) || {}).tags || []);
  box.querySelector('.ta23')?.remove();
  box.insertAdjacentHTML('beforeend', `<input class="ti23" list="tl23" maxlength="30" placeholder="Type a tag, press Enter" aria-label="New tag"><datalist id="tl23">${allTags().filter(([t]) => !have.has(t)).map(([t]) => `<option value="${esc(t)}">`).join('')}</datalist>`);
  const i = box.querySelector('.ti23'); i.focus();
  let done = false; const go = () => { if (done) return; done = true; const v = i.value.trim().replace(/\s+/g, ' '); if (v) tagSave(id, [...have, v]); else box.innerHTML = tagChips((S.leads || []).find(x => x.id === id) || { id }); };
  i.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); go(); } if (e.key === 'Escape'){ e.preventDefault(); i.value = ''; go(); } });
  i.addEventListener('blur', () => setTimeout(go, 120)); };
window.tagDel23 = async function(id, t){ const l = (S.leads || []).find(x => x.id === id); if (!l) return; const before = [...(l.tags || [])];
  await tagSave(id, before.filter(x => x !== t));
  // 11 Dec (Hayden deleted one by accident): removing a tag can be undone
  toast2(`Removed ${t}`, 'Undo', () => tagSave(id, before)); };
window.tagSave23 = (...a) => tagSave(...a); window.allTags23 = () => allTags();
async function tagSave(id, tags){ const l = (S.leads || []).find(x => x.id === id); if (!l) return;
  const seen = new Set(), clean = tags.map(t => String(t).trim().slice(0, 30)).filter(t => t && !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase())).slice(0, 12);
  const prev = l.tags || []; l.tags = clean;
  const box = document.querySelector('#sheet .tg23'); if (box) box.innerHTML = tagChips(l);
  try { await api('set_tags', { id, tags: clean }); [S.leadsMore || []].forEach(a => { const m = a.find(x => x.id === id); if (m) m.tags = clean; }); if (S.tab === 'leads') drawLeads(); }
  catch (e){ l.tags = prev; if (box) box.innerHTML = tagChips(l); toast("Couldn't save the tag. " + e.message); } }

// ---- Leads page: tags on each row and a row of tags to filter by ----
function tagBar(all){ if (S.lview === 'listings' || S.tab !== 'leads') return;
  const tags = allTags(); if (S.tag23 && !tags.some(([t]) => t === S.tag23)) S.tag23 = null;
  const list = document.querySelector('#main .ltab3, #main .ltab2, #main .g2'); if (!list) return;
  document.querySelector('#main .tb23')?.remove();
  if (tags.length) list.insertAdjacentHTML('beforebegin', `<div class="tb23" role="group" aria-label="Show leads with a tag"><button class="${S.tag23 ? '' : 'on'}" aria-pressed="${!S.tag23}" onclick="S.tag23=null;drawLeads()">All</button>${tags.map(([t, n]) => `<button class="${S.tag23 === t ? 'on' : ''}" aria-pressed="${S.tag23 === t}" data-t="${esc(t)}" onclick="S.tag23=S.tag23===this.dataset.t?null:this.dataset.t;drawLeads()">${esc(t)}<span>${n}</span></button>`).join('')}</div>`);
  const by = new Map(all.map(l => [l.id, l]));
  document.querySelectorAll('#main .lt3[data-id]').forEach(row => { const l = by.get(+row.dataset.id); if (!l || !(l.tags || []).length) return;
    const at = row.querySelector('.nn14') || row.querySelector('.n3'); if (at && !row.querySelector('.rt23')) at.insertAdjacentHTML('afterend', `<span class="rt23">${l.tags.map(t => `<i>${esc(t)}</i>`).join('')}</span>`);
    row.dataset.lq = (row.dataset.lq || '') + ' ' + l.tags.join(' ').toLowerCase(); });
  document.querySelectorAll('#main .g2 > .r2[onclick^="openLead("]').forEach(row => { const id = +((row.getAttribute('onclick') || '').match(/\d+/) || [])[0], l = by.get(id); if (!l || !(l.tags || []).length) return;
    const at = row.querySelector('.rt2'); if (at && !row.querySelector('.rt23')) at.insertAdjacentHTML('beforeend', `<span class="rt23">${l.tags.map(t => `<i>${esc(t)}</i>`).join('')}</span>`); });
}

// ---- deleting, with Undo ----
async function bin(action, body, label, after){
  let r; try { r = await api(action, body); if (r && r.error) throw new Error(r.error); } catch (e){ toast("Couldn't delete. " + e.message); return false; }
  after(); toast(`${label} deleted`, async () => { try { const x = await api('restore_trash', { id: r.trash_id }); if (x && x.error) throw new Error(x.error); toast('Brought back'); await reloadAll(); } catch (e){ toast("Couldn't bring it back. " + e.message); } });
  return true; }
async function reloadAll(){ try { await loadLeads(); } catch {} try { S.pipe = (await api('pipeline')).rows || []; } catch {}
  if (S.tab === 'leads') drawLeads(); else if (S.tab === 'pipeline') viewPipeline(true); }
window.delLead23 = async function(id){ const l = (S.leads || []).find(x => x.id === id) || (S.leadsMore || []).find(x => x.id === id); if (!l) return;
  const nm = leadTitle(l);
  if (!(await uiAsk(`Delete ${nm}? Their notes go too. You can undo it straight after.`, { ok: 'Delete' }))) return openLead(id);
  await bin('delete_lead', { id }, nm, () => { S.leads = (S.leads || []).filter(x => x.id !== id); S.leadsMore = (S.leadsMore || []).filter(x => x.id !== id);
    if (S.pipe) S.pipe.forEach(p => { if (p.lead_id === id){ p.lead_id = null; p.lead_name = null; p.lead_phone = null; } });
    if (S.tab === 'leads') drawLeads(); else if (S.tab === 'pipeline') viewPipeline(true); }); };
window.delPipe23 = async function(pid){ const x = (S.pipe || []).find(r => r.property_id === pid); if (!x) return;
  const nm = pName(x) || x.street_address || 'This one', where = STAGE[x.stage] || 'the pipeline';
  const lead = x.lead_id ? ` Their lead and notes go too.` : '';
  if (!(await uiAsk(`Delete ${nm} from ${where}?${lead} You can undo it straight after.`, { ok: 'Delete' }))) return pipeSheet(pid);
  await bin('delete_pipeline', { property_id: pid, with_lead: true }, nm, () => { S.pipe = (S.pipe || []).filter(r => r.property_id !== pid);
    if (x.lead_id){ S.leads = (S.leads || []).filter(l => l.id !== x.lead_id); S.leadsMore = (S.leadsMore || []).filter(l => l.id !== x.lead_id); }
    if (S.tab === 'pipeline') viewPipeline(true); }); };

// ---- a home's value ----
const fmtV = v => price2(+v);
const setOn = iso => iso ? new Date(iso).toLocaleDateString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short' }) : '';
function parseV(s){ s = String(s || '').toLowerCase().replace(/[$,\s]/g, ''); if (!s) return 0;
  const m = s.match(/^(\d+(?:\.\d+)?)(m|mil|million|k|thousand)?$/); if (!m) return NaN; let n = +m[1];
  if (/^m/.test(m[2] || '')) n *= 1e6; else if (/^(k|t)/.test(m[2] || '')) n *= 1e3; else if (n < 100) n *= 1e6; else if (n < 10000) n *= 1e3;
  return Math.round(n); }
function rowsFor(pid){ return [...(S.rows || []), ...(S.rows22s || []), ...(S.rows22l || []), ...(S.pipe || []), ...(S.callbacks || [])].filter(r => r.property_id === pid); }
window.valueSet23 = function(pid, back){ const r = rowsFor(pid)[0] || {};
  openSheet2('What is it worth?', `<p class="v23h">${esc([r.street_address, r.suburb].filter(Boolean).join(', '))}</p>
    <input id="v23i" inputmode="decimal" autocomplete="off" placeholder="Like 1.25m or 950k" value="${r.value_est ? fmtV(r.value_est) : ''}" aria-label="Value" style="height:56px;font-size:20px">
    <p class="v23p" id="v23p" aria-live="polite"></p>
    <button class="b2 pri" id="v23go" onclick="valueSave23(${pid},${back ? `'${back}'` : 'null'})">Save value</button>
    ${r.value_est ? `<button class="b2" onclick="$('#v23i').value='';valueSave23(${pid},${back ? `'${back}'` : 'null'})">Clear the value</button>` : ''}`, back === 'pipe' ? `pipeSheet(${pid})` : null);
  const i = $('#v23i'), p = $('#v23p'); const show = () => { const v = parseV(i.value); p.textContent = !i.value.trim() ? '' : isNaN(v) ? 'Type a number, like 1.25m or 950000' : `Saves as ${fmtV(v)}`; };
  i.addEventListener('input', show); i.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); $('#v23go')?.click(); } }); show(); setTimeout(() => i.focus(), 60); };
window.valueSave23 = async function(pid, back){ const raw = $('#v23i')?.value || '', v = parseV(raw);
  if (isNaN(v)) return toast('Type a number, like 1.25m or 950000');
  if (v && (v < 50000 || v > 1e8)) return toast('That value looks wrong. Type it like 1.25m');
  let x; try { x = await api('set_value', { property_id: pid, value: v || null }); if (x && x.error) throw new Error(x.error); } catch (e){ return toast("Couldn't save the value. " + e.message); }
  const at = (x && x.set_at) || new Date().toISOString();
  rowsFor(pid).forEach(r => { r.value_est = v || null; r.value_at = v ? at : null; });
  closeOv(); toast(v ? `Value saved: ${fmtV(v)}` : 'Value cleared');
  if (back === 'pipe') return pipeSheet(pid);
  if (S.tab === 'pipeline') viewPipeline(true); else if (S.tab === 'calls') drawList(); };

// call screen: the value sits with the home's facts (computer) or as a row under Bought (phone)
window.drawCall2 = (function(o){ return function(...a){ const r = o.apply(this, a); try {
  const c = typeof curCall === 'function' ? curCall() : null; if (!c) return r; const pid = c.property_id;
  const lab = c.value_est ? fmtV(c.value_est) : 'Add an estimate', sub = c.value_est ? `Set ${setOn(c.value_at)}` : 'Your guess at its price today';
  const tile = `<button class="xr2 v23t" onclick="valueSet23(${pid})"><span>Value</span><b class="${c.value_est ? '' : 'q23'}">${esc(lab)}</b><em>${esc(sub)}</em></button>`;
  const col = document.querySelector('#main .cr2 .pcol2'), grid = col && col.querySelector('.xg2');
  if (grid && !grid.querySelector('.v23t')) grid.insertAdjacentHTML('afterbegin', tile);
  else if (col && !grid) col.insertAdjacentHTML('beforeend', `<div class="xg2 v23g">${tile}</div>`);
  const pg = document.querySelector('#main .pgl2');
  if (pg && !pg.querySelector('.v23r')) pg.insertAdjacentHTML('beforeend', row2('#4b5565', 'trend', c.value_est ? `Worth ${esc(lab)}` : 'Add an estimate', c.value_est ? esc(sub) : '', chev2(), `valueSet23(${pid})`).replace('class="r2', 'class="r2 v23r'));
} catch (e){ console.error(e); } return r; }; })(window.drawCall2);

// pipeline sheet: call the lead, the value, and Delete
window.pipeSheet = (function(o){ return function(id){ const r = o.apply(this, arguments); try {
  const x = (S.pipe || []).find(p => p.property_id === id); const gs = document.querySelectorAll('#sheet .sb2 .g2'); if (!x || !gs.length) return r;
  const g0 = gs[0];
  if (x.lead_phone && ![x.phone, x.phone2].some(p => p && String(p).replace(/\D/g, '') === String(x.lead_phone).replace(/\D/g, '')))
    g0.insertAdjacentHTML('beforeend', row2('var(--ap)', 'phone', `Call ${firstName(x.lead_name || '')!=='them' ? esc(firstName(x.lead_name)) + ' ' : ''}${esc(fmtPh2(x.lead_phone))}`, 'Their lead number', chev2(), `if(hoursOk())openUrl('tel:${esc(String(x.lead_phone).replace(/[^0-9+]/g, ''))}')`));
  g0.insertAdjacentHTML('beforeend', row2('#4b5565', 'trend', x.value_est ? `Worth ${esc(fmtV(x.value_est))}` : 'Add an estimate', x.value_est ? `Set ${esc(setOn(x.value_at))}` : '', chev2(), `valueSet23(${id},'pipe')`));
  const names = [...document.querySelectorAll('#sheet .sb2 .r2 b')].find(b => b.textContent === 'Names and phones');
  if (names && x.lead_name && x.owner_name && x.lead_name.trim().toLowerCase() !== x.owner_name.trim().toLowerCase()) names.textContent = 'Owners on the title';
  const last = gs[gs.length - 1];
  last.insertAdjacentHTML('afterend', `<button class="b2 dl23p" onclick="closeOv();delPipe23(${id})">${ic2('x', 16)}Delete from ${esc(STAGE[x.stage] || 'the pipeline')}</button>`);
} catch (e){ console.error(e); } return r; }; })(window.pipeSheet);

// ---- demo mode ----
window.demoApi = (function(o){ return function(action, body){ let D = window.__demo;
  if (action === 'leads'){ const r = o(action, body); D = window.__demo; demoLeads(D); const ids = new Set((r.leads || []).map(l => l.id)); r.more = D.leads.filter(l => !ids.has(l.id)); return r; }
  if (action === 'set_value'){ const v = body.value || null; [...(D.rows || []), ...(D.pipe || [])].forEach(x => { if (x.property_id === body.property_id){ x.value_est = v; x.value_at = new Date().toISOString(); } }); return { ok: true, value: v, set_at: new Date().toISOString() }; }
  if (action === 'delete_lead'){ demoLeads(D); const l = D.leads.find(x => x.id === body.id); D.bin = D.bin || []; D.bin.push({ kind: 'lead', l }); D.leads = D.leads.filter(x => x.id !== body.id); return { ok: true, trash_id: D.bin.length }; }
  if (action === 'delete_pipeline'){ demoLeads(D); const p = D.pipe.find(x => x.property_id === body.property_id), ls = D.leads.filter(l => l.property_id === body.property_id); D.bin = D.bin || []; D.bin.push({ kind: 'pipe', p, ls });
    D.pipe = D.pipe.filter(x => x !== p); D.leads = D.leads.filter(l => !ls.includes(l)); return { ok: true, trash_id: D.bin.length }; }
  if (action === 'restore_trash'){ const t = (D.bin || [])[body.id - 1]; if (!t) return { error: 'Nothing to bring back' }; if (t.kind === 'lead') D.leads.unshift(t.l); else { D.pipe.unshift(t.p); D.leads.unshift(...t.ls); } D.bin[body.id - 1] = null; return { ok: true }; }
  if (action === 'set_tags'){ demoLeads(D); const l = D.leads.find(x => x.id === body.id); if (l) l.tags = body.tags; return { ok: true, tags: body.tags }; }
  return o(action, body); }; })(window.demoApi);
})();
