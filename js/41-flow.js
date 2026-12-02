// The flow, back with real numbers (2 Dec, Hayden: "add the flow chart back, a better position, very useful, no fluff").
// The board's four columns already are the flow: Leads, Appraisals, Listings, Sold. So the flow lives in their headings
// instead of a second page: each heading says how many people made it there from the step before, and under it sit the
// places people are slipping out (overdue follow ups, appraisals with no result, decisions past due, lost to another
// agency). Every number opens the people behind it, so it's something to do, not a chart to look at.
// Small numbers are shown as "6 of 107" rather than a percentage, which would look more certain than it is.
(function(){
  const syd = d => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
  function data(){ const pipe = S.pipe || [], open = S.leads || [], more = S.leadsMore || [], today = todayKey();
    // everyone who has been a lead or come straight into the pipeline, counted once per house (or per lead with no house)
    const seen = new Set(); let all = 0;
    for (const l of [...open, ...more]){ const k = l.property_id ? 'p' + l.property_id : 'l' + l.id; if (!seen.has(k)){ seen.add(k); all++; } }
    for (const x of pipe) if (!seen.has('p' + x.property_id)){ seen.add('p' + x.property_id); all++; }
    const ours = x => !['listed_other', 'lost'].includes(x.stage);
    const appr = pipe.filter(x => x.appraisal_at || x.appraised_on || ['listed', 'sold', 'withdrawn'].includes(x.stage));
    const listed = pipe.filter(x => ours(x) && (x.listed_at || ['listed', 'sold', 'withdrawn'].includes(x.stage)));
    const sold = pipe.filter(x => x.stage === 'sold');
    const ap = pipe.filter(x => x.stage === 'appraisal');
    return { all, appr, listed, sold,
      leak: {
        ld: [['Follow up overdue', open.filter(l => l.follow_up && l.follow_up < today).map(L)], ['No follow up date', open.filter(l => !l.follow_up).map(L)]],
        ap: [['Follow up due', ap.filter(x => x.fu_at && syd(x.fu_at) <= today).map(P)], ['No result yet', ap.filter(x => window.apprNoResult39 && apprNoResult39(x)).map(P)],
             ['Decision overdue', ap.filter(x => x.decide_by && x.decide_by < today).map(P)], ['Listed with another agency', pipe.filter(x => x.stage === 'listed_other').map(P)]],
        ls: [['Withdrawn', pipe.filter(x => x.stage === 'withdrawn').map(P)]] } }; }
  const L = l => ({ n: leadTitle(l), a: [l.address, l.suburb].filter(Boolean).join(', '), go: `openLead(${l.id})` });
  const P = x => ({ n: pName(x) || 'Owner unknown', a: [x.street_address, x.suburb].filter(Boolean).join(', '), go: `pipeSheet(${x.property_id})` });
  // "6 of 107" until there are 20 behind it, then a percentage
  const rate = (n, of) => !of ? '' : of < 20 ? `${n} of ${of}` : Math.round(n / of * 100) + '%';

  function paint(){ const bd = document.querySelector('#main .bd3'); if (!bd || S.pst !== 'board') return;
    const D = data(); S.fl41 = D;
    const cv = { ap: [D.appr.length, D.all, 'leads', 'got an appraisal'], ls: [D.listed.length, D.appr.length, 'appraisals', 'listed with us'], sd: [D.sold.length, D.listed.length, 'listings', 'sold'] };
    const fx = [];
    bd.querySelectorAll('.bc3').forEach(c => { const k = ['ld', 'ap', 'ls', 'sd'].find(x => c.classList.contains(x)), h = c.querySelector('.bh3'); if (!k || !h) return;
      c.querySelectorAll('.fx41').forEach(e => e.remove());
      const cvh = cv[k] && cv[k][1] ? `<div class="cv41">${ic2('chev', 12)}<span><b>${esc(rate(cv[k][0], cv[k][1]))}</b>${cv[k][1] < 20 ? '' : ' of'} ${cv[k][2]} ${cv[k][3]}</span></div>` : '';
      const lk = (D.leak[k] || []).map(([t, xs], i) => xs.length ? `<button onclick="flow41('${k}',${i})">${esc(t)} <b>${xs.length}</b></button>` : '').join('');
      if (!cvh && !lk) return;
      (c.querySelector('.bq5') || h).insertAdjacentHTML('afterend', `<div class="fx41">${cvh}${lk ? `<div class="lk41">${lk}</div>` : ''}</div>`); fx.push(c.querySelector('.fx41')); });
    // the same height in every column on a computer, so the cards line up across the board
    if (innerWidth >= 900 && fx.length){ fx.forEach(e => e.style.minHeight = ''); const m = Math.max(...fx.map(e => e.offsetHeight)); fx.forEach(e => e.style.minHeight = m + 'px');
      bd.querySelectorAll('.bc3').forEach(c => { if (!c.querySelector('.fx41')) (c.querySelector('.bq5') || c.querySelector('.bh3')).insertAdjacentHTML('afterend', `<div class="fx41" style="min-height:${m}px"></div>`); }); } }
  window.flow41 = function(k, i){ const D = S.fl41 || data(), [t, xs] = D.leak[k][i];
    openSheet2(`${esc(t)} <span class="shn41">${xs.length}</span>`, `<div class="g2">${xs.map(x => row2('#4b5565', 'house', esc(x.n), esc(x.a), chev2(), `closeOv();${x.go}`)).join('')}</div>`); };
  // drawn with the column headings (js/08), before the board measures how many cards fit the screen
  window.bqHeads5 = (function(o){ return function(...a){ const r = o.apply(this, a); try { paint(); } catch (e){ console.error(e); } return r; }; })(window.bqHeads5);
})();
