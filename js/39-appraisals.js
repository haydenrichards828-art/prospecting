// Appraisal results and follow ups (2 Dec, Hayden: "appraisals turning into listings").
// An appraisal is where a listing is won or lost, so once it has happened Marlowe records how it went:
//   Dignam's price, what the owner hopes for, which other agents they are talking to, and when they will decide.
// The card then shows the gap between Dignam's price and the owner's hope (the usual reason an appraisal doesn't list),
// and the first save books three follow up calls into Call backs: 2 days, 1 week and 1 month after the appraisal.
// Any call to them counts as that follow up and books the next one (no answer tries again in 2 days); listing,
// losing or another agency stops them. The database does the booking, so it works from any screen or phone.
(function(){
  const AGENTS = ['Ray White', 'McGrath', 'LJ Hooker', 'Harcourts', 'Raine & Horne', 'PRD'];
  const syd = d => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
  const range = x => x.appr_low && x.appr_high && +x.appr_low !== +x.appr_high ? `${money(+x.appr_low)} to ${money(+x.appr_high)}` : (x.appr_high || x.appr_low) ? money(+(x.appr_high || x.appr_low)) : '';
  const top = x => +(x.appr_high || x.appr_low) || 0;
  // how far the owner's hope sits above Dignam's top price
  function gap(x){ const t = top(x), h = +x.expect_price || 0; if (!t || !h) return null;
    const d = h - t, pc = Math.round(d / t * 100);
    if (d <= 0) return { t: 'Their hope is within our price', s: 'Hope within our price', c: 'ok39' };
    return { t: `They hope for ${money(d)} more than our top price (${pc}%)`, s: `Hopes ${money(d)} over`, c: pc > 10 ? 'bad39' : 'wn39' }; }
  const appraised = x => !!x.appraised_on;
  // the next thing to do about an appraisal, for cards and lists: [label, class]
  function next(x){ const today = todayKey();
    if (x.decide_by && x.decide_by < today) return [`Decision was due ${dayK3(x.decide_by).replace(/^\w+ /, '')}`, 'od'];
    if (x.fu_at){ const n = dueIn(syd(x.fu_at)); return [n < 0 ? `Follow up ${-n} day${n === -1 ? '' : 's'} late` : n === 0 ? 'Follow up today' : n === 1 ? 'Follow up tomorrow' : 'Follow up ' + dayK3(syd(x.fu_at)).split(' ')[0], n < 0 ? 'od' : n === 0 ? 'td' : '']; }
    if (+x.fu_step >= 4) return ['List, lose or set a date', 'td'];
    if (x.decide_by) return ['Deciding by ' + dayK3(x.decide_by).replace(/^\w+ /, ''), ''];
    return null; }
  // used by the board and the Appraisals table (js/07): null until the appraisal has a result
  window.apprCard39 = function(x){ if (x.stage !== 'appraisal' || !appraised(x)) return null; const k = next(x) || ['Appraised ' + dayK3(x.appraised_on).replace(/^\w+ /, ''), ''];
    const g = gap(x); return { key: k[0], cls: k[1], sub: g ? g.s : x.rivals ? 'Also ' + x.rivals.split(',')[0] : range(x) }; };
  // an appraisal whose time has passed with no result yet
  window.apprNoResult39 = x => x.stage === 'appraisal' && !appraised(x) && (x.appt_at ? Date.parse(x.appt_at) < Date.now() : Date.now() - Date.parse(x.appraisal_at || x.updated_at || 0) > 2 * 864e5);

  // ---- the result card at the top of an appraisal's sheet ----
  function card(x){ const id = x.property_id;
    if (!appraised(x)) return `<button class="ar39 add39" onclick="apprEdit39(${id})"><b>How did the appraisal go?</b><span>Our price, their hope and who else they're talking to. Saving books 3 follow up calls.</span>${chev2()}</button>`;
    const g = gap(x), k = next(x), fu = x.fu_at ? `${esc((x.fu_note || '').split(':')[0])}: ${esc(dayK3(syd(x.fu_at)))}` : +x.fu_step >= 4 ? 'All 3 follow ups done. List it, lose it, or set a date to talk again' : '';
    return `<button class="ar39" onclick="apprEdit39(${id})">
      <span class="pr39"><span><i>Our price</i><b>${esc(range(x) || 'Not set')}</b></span><span><i>They hope for</i><b>${x.expect_price ? esc(money(+x.expect_price)) : 'Not set'}</b></span></span>
      ${g ? `<span class="gp39 ${g.c}">${esc(g.t)}</span>` : ''}
      <span class="mt39">${[x.rivals ? 'Also talking to ' + esc(x.rivals) : 'No other agents', x.decide_by ? `Deciding by ${esc(dayK3(x.decide_by))}` : ''].filter(Boolean).join('<br>')}</span>
      ${fu ? `<span class="fu39${k && k[1] ? ' ' + k[1] : ''}">${fu}</span>` : ''}<span class="ed39">Edit</span></button>`; }
  window.pipeSheet = (function(o){ return function(id){ const r = o.apply(this, arguments); try {
    const x = (S.pipe || []).find(p => p.property_id === id), g = document.querySelector('#sheet .sb2 .g2');
    if (x && x.stage === 'appraisal' && g) g.insertAdjacentHTML('beforebegin', card(x)); } catch (e){ console.error(e); } return r; }; })(window.pipeSheet);

  // ---- the form ----
  const kv = v => v ? showMoney35(+v) : '';
  window.apprEdit39 = function(id){ const x = (S.pipe || []).find(p => p.property_id === id); if (!x) return;
    const on = x.appraised_on || (x.appt_at && Date.parse(x.appt_at) < Date.now() ? syd(x.appt_at) : todayKey());
    const rv = (x.rivals || '').split(',').map(s => s.trim()).filter(Boolean), other = rv.filter(r => !AGENTS.includes(r)).join(', ');
    const dd = [['1 week', 7], ['2 weeks', 14], ['1 month', 30]];
    openSheet2(`How did it go?<small class="shs14">${esc([pName(x), x.street_address].filter(Boolean).join(', '))}</small>`, `<div class="ad16 ls35 af39">
      <div class="gr16 g3"><label class="fl2">Our price from<input id="ap_low" inputmode="decimal" autocomplete="off" placeholder="$1.2m" value="${kv(x.appr_low)}"></label><label class="fl2">Our price to<input id="ap_high" inputmode="decimal" autocomplete="off" placeholder="$1.3m" value="${kv(x.appr_high)}"></label><label class="fl2">They hope for<input id="ap_hope" inputmode="decimal" autocomplete="off" placeholder="$1.4m" value="${kv(x.expect_price)}"></label></div>
      <div class="fl2"><span>Other agents they're talking to</span><div class="ch16 wrap" id="ap_ag">${AGENTS.map(a => `<button class="${rv.includes(a) ? 'on' : ''}" aria-pressed="${rv.includes(a)}" onclick="this.classList.toggle('on');this.setAttribute('aria-pressed',this.classList.contains('on'))">${esc(a)}</button>`).join('')}</div>
        <input id="ap_other" autocomplete="off" placeholder="Anyone else" value="${esc(other)}"></div>
      <div class="fl2"><span>Deciding by</span><div class="ch16 g4" id="ap_dd">${dd.map(([t, n]) => `<button onclick="apDd39(this,'${addDaysKey(n)}')">${t}</button>`).join('')}<input type="date" id="ap_dec" aria-label="Deciding by" value="${x.decide_by || ''}" onchange="document.querySelectorAll('#ap_dd button').forEach(b=>b.classList.remove('on'))"></div></div>
      <label class="fl2">Appraised on<input type="date" id="ap_on" max="${todayKey()}" value="${on}"></label>
      ${+x.fu_step === 0 ? `<p class="kh39">Saving books 3 follow up calls into Call backs: 2 days, 1 week and 1 month after the appraisal.</p>` : ''}
      <div class="bt35"><button class="ghost" onclick="pipeSheet(${id})">Cancel</button><button class="primary" id="ap_save" onclick="apprSave39(${id})">Save</button></div></div>`);
    const lo = $('#ap_low'); if (lo && !x.appr_low && matchMedia('(pointer:fine)').matches) lo.focus(); };
  window.apDd39 = (b, k) => { document.querySelectorAll('#ap_dd button').forEach(x => x.classList.toggle('on', x === b)); $('#ap_dec').value = k; };
  window.apprSave39 = async function(id){ const x = (S.pipe || []).find(p => p.property_id === id); if (!x) return;
    const v = {}; for (const [s, k] of [['#ap_low', 'appr_low'], ['#ap_high', 'appr_high'], ['#ap_hope', 'expect_price']]){ const i = $(s), raw = i.value.trim(), n = raw ? money35(raw) : null;
      if (raw && (n == null || isNaN(n))){ i.classList.add('bad2'); i.focus(); return toast('Type the price like 1.2m or 950k'); } v[k] = n || null; }
    if (v.appr_low && v.appr_high && v.appr_low > v.appr_high) [v.appr_low, v.appr_high] = [v.appr_high, v.appr_low];
    if (!v.appr_high && v.appr_low) v.appr_high = v.appr_low;
    const ag = [...document.querySelectorAll('#ap_ag button.on')].map(b => b.textContent), ot = $('#ap_other').value.split(',').map(s => s.trim()).filter(Boolean);
    v.rivals = [...ag, ...ot].join(', '); v.decide_by = $('#ap_dec').value || null; v.appraised_on = $('#ap_on').value || todayKey();
    const btn = $('#ap_save'); btn.disabled = true; btn.textContent = 'Saving…';
    try { await api('set_appraisal', { property_id: id, ...v });
      const first = +x.fu_step === 0;
      // the server booked the follow ups: read them back so the card shows the right date
      const r = await api('pipeline'); S.pipe = r.rows || S.pipe;
      const l = (S.leads || []).find(l => l.property_id === id); if (l) l.expect_price = v.expect_price;
      pipeSheet(id); if (S.tab === 'pipeline') paintPipe();
      toast(first ? 'Saved. Follow up 1 is booked in Call backs' : 'Saved'); }
    catch (e){ btn.disabled = false; btn.textContent = 'Save'; toast("Couldn't save that. " + e.message); } };

  // ---- demo mode: the same follow up booking, kept in memory ----
  window.demoApi = (function(o){ return function(action, body){
    if (action !== 'set_appraisal') return o(action, body);
    const D = window.__demo || {}, x = (D.pipe || []).find(p => p.property_id === body.property_id); if (!x) return { error: 'Not in the pipeline' };
    ['appr_low', 'appr_high', 'rivals', 'decide_by', 'appraised_on', 'expect_price'].forEach(k => { if (k in body) x[k] = body[k] === '' ? null : body[k]; });
    if (!+x.fu_step){ x.fu_step = 1; const d = new Date(x.appraised_on + 'T10:00:00+11:00'); d.setDate(d.getDate() + 2); if (d < Date.now()) d.setTime(Date.now() + 864e5); x.fu_at = d.toISOString(); x.fu_note = 'Appraisal follow up 1 of 3: check they got the appraisal and answer questions'; }
    return { ok: true }; }; })(window.demoApi);
})();
