// List health (1 Dec). Answers one question first: is today's list safe to call? Then only what needs you, each in
// plain words with what to do and the homes behind it, then the weekly error rate in one strip, and every check
// that passed folded into a single row. It used to be every safeguard and check as equal rows of numbers.
(function(){
  const fix = { "Numbers on today's list not checked against the Do Not Call Register in the last 30 days": ['Not checked against the Do Not Call Register', 'Add the register login in Supabase. It then checks every morning.'],
    'Lead linked to a different home than its address': ['Leads linked to the wrong home', 'Open each lead and fix the address.'] };
  const short = a => String(a || '').replace(/\s+/g, ' ').replace(/(\d)\/ /, '$1/').replace(/ Street\b/, ' St').replace(/ Road\b/, ' Rd').replace(/ Drive\b/, ' Dr').replace(/ Avenue\b/, ' Ave');
  const item = (lvl, t, sub, n, list) => `<details class="hi33 ${lvl}"${list && list.length ? '' : ' data-empty'}><summary><span class="tile" style="--c:${lvl === 'stop' ? '#dc2626' : '#d97706'}">${ic2('warn', 16, '#fff')}</span><span class="rt2"><b>${esc(t)}</b><em>${esc(sub)}</em></span>${n != null ? `<span class="sv2">${Number(n).toLocaleString()}</span>` : ''}${list && list.length ? ic2('chev', 14) : ''}</summary>${list && list.length ? `<ul>${list.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</details>`;

  window.loadHealth = async function(){ const el = $('#health'); if (!el) return;
    try {
      const h = (await api('list_health')).rows || {}, c = (h.checks || [])[0];
      const dc = (h.data_checks || []), needs = [];
      dc.filter(x => x.n > 0 && x.level !== 'info').forEach(x => { const [t, sub] = fix[x.name] || [x.name, x.what || '']; needs.push({ lvl: x.level, h: item(x.level, t, sub, x.n, (x.sample || []).map(s => typeof s === 'string' ? short(s) : null).filter(Boolean)) }); });
      (h.safeguards || []).filter(g => !g.ok && !/Do Not Call Register/i.test(g.name)).forEach(g => needs.push({ lvl: 'fix', h: item('fix', g.name, g.what || '', g.n) }));
      const br = h.breakers || [];
      if (br.length) needs.push({ lvl: 'fix', h: item('fix', br.every(b => b.detail === 'open lead') ? 'Became leads after the list was made' : 'Should not be on today\'s list', 'Skip them if they come up today.', br.length, br.map(b => short(b.address) + (b.detail && b.detail !== 'open lead' ? `, ${b.detail}` : ''))) });
      const rep = (h.reports || []).filter(r => r.reviewed === false);
      if (rep.length) needs.push({ lvl: 'fix', h: item('fix', `${rep.length} problem${rep.length > 1 ? 's' : ''} you reported, not fixed yet`, '', null, rep.map(r => `${short(r.address)}: ${r.note || (WRONG.find(w => w[0] === r.kind) || [, r.kind])[1]}`)) });
      needs.sort((a, b) => (a.lvl === 'stop' ? 0 : 1) - (b.lvl === 'stop' ? 0 : 1));
      const stop = needs.some(x => x.lvl === 'stop');
      const passed = [...(h.safeguards || []).filter(g => g.ok).map(g => g.name), ...dc.filter(x => !x.n && x.level !== 'info').map(x => x.name)];
      const head = stop ? 'Not safe to call yet' : needs.length ? `${needs.length} thing${needs.length > 1 ? 's' : ''} to look at` : "Today's list is safe to call";
      const sub = [h.list_size != null ? `${Number(h.list_size).toLocaleString()} people on the list` : '', c && c.removed ? `${c.removed} taken off this morning` : '', h.data_checked_on ? `checked ${dayMon(h.data_checked_on)}` : ''].filter(Boolean).join(', ');
      const wk = (h.accuracy || []).filter(w => w.called > 0).slice(0, 6).reverse(), lab = d => { const t = new Date(d + 'T00:00:00'); return t.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][t.getMonth()]; };
      el.innerHTML = `<div class="hs33 ${stop ? 'stop' : needs.length ? 'fix' : 'ok'}">${ic2(needs.length ? 'warn' : 'check', 22)}<div><b>${head}</b><span>${esc(sub)}</span></div></div>
        ${needs.length ? `<div class="sth2">Needs you</div><div class="g2">${needs.map(x => x.h).join('')}</div>` : ''}
        ${wk.some(w => w.called) ? `<div class="sth2">Wrong details, by week</div><div class="wk33" style="grid-template-columns:repeat(${wk.length},1fr)">${wk.map(w => `<div class="${w.rate == null ? 'na' : w.rate <= 5 ? 'ok' : w.rate <= 15 ? 'fix' : 'stop'}"><b>${w.rate == null ? '' : Math.round(w.rate) + '%'}</b><span>${lab(w.week)}</span><em>${w.called ? w.called + ' called' : 'no calls'}</em></div>`).join('')}</div>` : ''}
        <details class="ok33"><summary><span class="tile" style="--c:#16a34a">${ic2('check', 16, '#fff')}</span><span class="rt2"><b>${passed.length} checks passed</b></span>${ic2('chev', 14)}</summary><ul>${passed.map(p => `<li>${esc(p)}</li>`).join('')}</ul></details>`;
    } catch (e) { el.innerHTML = `<p class="hint2">${esc(e.message)}</p>`; } };
})();
