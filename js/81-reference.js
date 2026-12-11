// Reference, a tab in Support (11 Dec, Hayden: "put the reference in the support tab and expand it a bit more to be
// more helpful, don't have a bunch of text").
// HAY-95 (11 Dec, Hayden: "make this look cleaner and easier for people to learn"). Built the way big apps do their
// reference pages: one topic at a time picked from a list (Linear docs), each term shown as it looks in the app with a
// few words beside it (GitHub shortcut tables, Atlassian status labels), the pipeline numbered in order (Stripe
// lifecycle), and one search over every word. Rows look like Settings: flat, 1px lines, coloured left edge.
(function(){
  const TABS43 = window.TABS43; if (!TABS43) return;
  TABS43.splice(TABS43.findIndex(t => t[0] === 'news'), 0, ['ref', 'tag', 'Reference', 'Ref']);
  const OUTD = { no_answer: 'Next person comes up', not_interested: 'Not selling right now', call_back: 'Pick a time, it comes back then', lead: 'Becomes a lead to follow up', appraisal: 'Books it, adds to Pipeline' };
  const NEXT = { Overdue: 'Past the date, call first', Today: 'Due today', 'This week': 'Due in the next 7 days', Later: 'Not due yet', 'No date': 'Needs a date' };
  const kb = (...k) => `<span class="kb95">${k.map(x => `<kbd>${x}</kbd>`).join('')}</span>`;
  // [key, title, phone title, icon, colour, groups[[heading, rows[[colour, term, words, marker]]]], desktop only]
  function topics(){
    const sd = window.SD42 || [], f = n => (sd.find(x => x[0] === n) || [, , []])[2];
    return [
      ['calls', 'Call results', 'Calls', 'phone', '#3b82f6', [['', OUT2.map(o => [o.bg, o.lab, OUTD[o.o] || '', `<span class="mk95 full" style="--c:${o.bg}">${ic2(o.icon, 16)}</span>`])]]],
      ['pipe', 'Pipeline', 'Pipeline', 'house', '#0d9488', [
        ['In order', [['var(--ld)', 'Lead', 'Wants to sell, follow up'], ['var(--ap)', 'Appraisal booked', 'Visit booked, follow up that day'], ['#64748b', 'Appraised', 'Been, waiting on them'], ['var(--lst)', 'Listed', 'For sale with us'], ['var(--sld)', 'Sold', 'Done']].map((x, i) => x.concat(`<span class="mk95 nb95" style="--c:${x[0]}">${i + 1}</span>`))],
        ['Off the path', [['#4b5565', 'Not now', 'Not selling yet, comes back later'], ['#4b5565', 'Another agency', 'Went with someone else'], ['#4b5565', 'Withdrawn', 'Taken off the market'], ['var(--ns)', 'Do not call', 'Never called again']]]]],
      ['person', 'Person details', 'Person', 'user', '#6366f1', [
        ['Next contact', f('Next contact').map(([l, c]) => [c || '#4b5565', l, NEXT[l] || ''])],
        ['Timeframe', [['#4b5565', '', '', chips(f('Timeframe'))]]],
        ['Role', [['#4b5565', 'Seller', 'Why, price hoped'], ['#4b5565', 'Buyer', 'Budget, beds, suburbs'], ['#4b5565', 'Both', 'Selling and buying']]],
        ['Source', [['#4b5565', '', '', chips(f('Source'))]]],
        ['Tags', [['#4b5565', 'Your own words', 'Anything else']]]]],
      ['open', 'Open home calls', 'Buyers', 'cal', '#d97706', [['', [['var(--ap)', 'Coming', 'Booked to come'], ['var(--cb)', 'Maybe', 'Call again closer'], ['#7C3AED', 'No answer', 'Try again'], ['#4b5565', "Can't make it", 'Ask about the next one'], ['#4b5565', 'Not looking', 'Off this list'], ['#4b5565', 'Bought', 'Found a home']]]]],
      ['keys', 'Keyboard', 'Keys', 'key', '#64748b', [['', [['#4b5565', 'Call results', '', kb('1', '2', '3', '4', '5')], ['#4b5565', 'Call', '', kb('C')], ['#4b5565', 'Text', '', kb('T')], ['#4b5565', 'Note', '', kb('N')], ['#4b5565', 'Skip', '', kb('S')], ['#4b5565', 'Copy address', '', kb('A')], ['#4b5565', 'More', '', kb('M')], ['#4b5565', 'Start calling', '', kb('Enter')], ['#4b5565', 'Close', '', kb('Esc')]]]], 'desk']]; }
  function chips(xs){ return `<span class="cp95">${(xs || []).map(([l]) => `<i>${esc(l)}</i>`).join('')}</span>`; }
  const st = () => (S.sup43 = S.sup43 || {});
  const row = ([c, t, d, mk]) => `<div class="rw95" style="--c:${c}">${mk && !/cp95/.test(mk) ? mk : ''}${t ? `<b>${esc(t)}</b>` : ''}${d ? `<span>${esc(d)}</span>` : ''}${mk && /cp95/.test(mk) ? mk : ''}</div>`;
  // one tile column per topic, so every name and every meaning lines up (none, a colour tile, or keys)
  const mw = rs => rs.some(x => /kb95/.test(x[3] || '')) ? '150px' : rs.some(x => /mk95/.test(x[3] || '')) ? '28px' : '0px';
  const groups = gs => { const w = mw(gs.flatMap(g => g[1])); return `<div class="ls95" style="--mw:${w}">${gs.map(([h, rs]) => (h ? `<div class="gh95">${h}</div>` : '') + rs.map(row).join('')).join('')}</div>`; };
  const head = t => `<div class="hd95"><span class="ti95" style="--c:${t[4]}">${ic2(t[3], 18)}</span><h2>${t[1]}</h2></div>`;
  function detail(s, all){ const q = (s.rq || '').toLowerCase().trim();
    if (q){ const out = all.map(t => { const rs = []; t[5].forEach(([h, r]) => r.forEach(x => { if ((h + ' ' + x[1] + ' ' + x[2] + ' ' + (x[3] || '').replace(/<[^>]+>/g, ' ')).toLowerCase().includes(q)) rs.push(x); }));
        return rs.length ? groups([[t[1], rs]]) : ''; }).join('');
      return out || `<div class="no95">Nothing called that</div>`; }
    const t = all.find(x => x[0] === s.rt) || all[0];
    return head(t) + groups(t[5]); }
  function refHTML(){ const s = st(), ph = !desk2(), all = topics().filter(t => !(ph && t[6] === 'desk'));
    if (!all.some(t => t[0] === s.rt)) s.rt = all[0][0]; const q = (s.rq || '').trim();
    const nav = all.map(t => `<button class="${!q && s.rt === t[0] ? 'on' : ''}" aria-pressed="${!q && s.rt === t[0]}" onclick="rf95('${t[0]}')"><span class="ti95" style="--c:${t[4]}">${ic2(t[3], ph ? 18 : 16)}</span><span>${ph ? t[2] : t[1]}</span></button>`).join('');
    return `<div class="rf95"><div class="nv95"><label class="sr43 sr95">${ic2('search', 16)}<span class="vh43">Search the reference</span><input id="q95" type="search" placeholder="Search words" value="${esc(s.rq || '')}" oninput="rf95q(this.value)" autocomplete="off"></label>
      <div class="tp95" role="group" aria-label="Topics">${nav}</div></div><div class="dt95" id="dt95">${detail(s, all)}</div></div>`; }
  window.rf95 = k => { const s = st(); s.rt = k; s.rq = ''; su43draw(); };
  window.rf95q = v => { const s = st(); s.rq = v; const all = topics().filter(t => !(!desk2() && t[6] === 'desk')), d = $('#dt95'); if (d) d.innerHTML = detail(s, all);
    document.querySelectorAll('.tp95 button').forEach(b => { const on = !v.trim() && b.getAttribute('onclick').includes(`'${s.rt}'`); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
  const vs = window.viewSupport;
  window.viewSupport = async function(...a){ const s = st(); const want = s.tab === 'ref';
    if (want) s.tab = 'news'; const r = await vs.apply(this, a); if (!want) return r;
    s.tab = 'ref'; const m = $('#main');
    m.querySelectorAll('.tb43 [role=tab]').forEach(b => { const on = /'ref'/.test(b.getAttribute('onclick') || ''); b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    const tabs = m.querySelector('.tb43'); let n = tabs && tabs.nextElementSibling; while (n){ const x = n.nextElementSibling; n.remove(); n = x; }
    tabs.insertAdjacentHTML('afterend', refHTML()); return r; };
})();
