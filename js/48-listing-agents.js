// ---------- Properties: listing agent and associate (5 Dec, HAY-26) ----------
// The Dignam website sync (HAY-25) keeps each home's listing agent and associate in listings.src (agent, associate)
// and the day Prospect first saw it in first_seen. Each home shows who lists it and how long it has been on the market.
// By agent (the default) groups the homes by listing agent, then associate, newest on the market first inside a group.
// Newest is one list, newest first, with the names on each row.
(function(){
  const who = t => { const s = t.src || {}; return { a: String(s.agent || '').trim(), s: String(s.associate || '').trim() }; };
  const days = t => t.first_seen ? Math.max(0, Math.floor((Date.now() - new Date(t.first_seen)) / 864e5)) : null;
  // homes already for sale when the sync began all share its first day, so they show "22+ days" (at least that long)
  let first = '';
  const dom = t => { const d = days(t); if (d == null) return ''; if (d === 0) return 'Listed today';
    const plus = first && String(t.first_seen).slice(0, 10) === first ? '+' : '';
    return `${d}${plus} day${d === 1 && !plus ? '' : 's'} on market`; };
  const newest = (x, y) => String(y.first_seen || '').localeCompare(String(x.first_seen || '')) || (+y.id || 0) - (+x.id || 0);
  S.lgrp = S.lgrp || localStorage.getItem('lgrp48') || 'agent';
  window.lgrp48 = k => { S.lgrp = k; try { localStorage.setItem('lgrp48', k); } catch {} drawLeads(); };

  const row = (t, grouped) => { const by = buyersFor(t), top = by.filter(x => x.m.tier === 1).length, w = who(t);
    const meta = (grouped ? [dom(t)] : [w.a, w.s, dom(t)]).filter(Boolean).join(' · ');
    return `<button class="lr31" onclick="openListingMatches(${t.id})">${thumb(t, 64)}
      <span class="tx"><b>${esc(t.address)}${t.suburb ? `, ${esc(t.suburb)}` : ''}</b><em>${esc(listingLine(t))}</em>${meta ? `<i class="ag48">${esc(meta)}</i>` : ''}</span>
      <span class="mt${top ? '' : ' no'}">${top ? `${top} to call` : by.length ? `${by.length} nearby` : 'None yet'}</span>${ic2('chev', 16)}</button>`; };

  window.listingsHTML = (function(orig){ return function(){
    const ts = S.listings || []; if (!ts.length) return orig();
    const g = S.lgrp === 'agent';
    first = ts.map(t => String(t.first_seen || '').slice(0, 10)).filter(Boolean).sort()[0] || '';
    const bar = `<div class="lb48"><div class="seg2 mini">${[['agent', 'By agent'], ['new', 'Newest']].map(([k, l]) => `<button class="${S.lgrp === k ? 'on' : ''}" onclick="lgrp48('${k}')">${l}</button>`).join('')}</div></div>`;
    if (!g) return bar + `<div class="ls31">${[...ts].sort(newest).map(t => row(t, false)).join('')}</div>`;
    const m = new Map();
    for (const t of ts){ const w = who(t), k = w.a + '\u0001' + w.s; if (!m.has(k)) m.set(k, { ...w, ts: [] }); m.get(k).ts.push(t); }
    // agent A to Z, then associate A to Z (no associate after), homes with no agent last
    const gs = [...m.values()].sort((x, y) => (!x.a - !y.a) || x.a.localeCompare(y.a) || (!x.s - !y.s) || x.s.localeCompare(y.s));
    return bar + `<div class="ls31">` + gs.map(x => `<div class="gh48"><b>${esc(x.a || 'No agent yet')}</b>${x.s ? `<span>${esc(x.s)}</span>` : x.a ? '<span class="no">No associate</span>' : ''}<em>${x.ts.length}</em></div>` +
      x.ts.sort(newest).map(t => row(t, true)).join('')).join('') + '</div>';
  }; })(window.listingsHTML);
})();
