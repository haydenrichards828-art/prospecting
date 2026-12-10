// Reference, a tab in Support (11 Dec, Hayden: "put the reference in the support tab and expand it a bit more to be
// more helpful, don't have a bunch of text"). Cards of chips and keys, one short line at most each.
(function(){
  const TABS43 = window.TABS43; if (!TABS43) return;
  TABS43.splice(TABS43.findIndex(t => t[0] === 'news'), 0, ['ref', 'tag', 'Reference', 'Ref']);
  const dot = c => c ? ` style="--c:${c}"` : '';
  const chips = xs => `<div class="gc42">${xs.map(([l, c]) => `<i${dot(c)}>${esc(l)}</i>`).join('')}</div>`;
  const card = (t, inner) => `<section class="rf81"><h3>${t}</h3>${inner}</section>`;
  const rows = xs => `<dl class="rl81">${xs.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  const key = k => `<kbd>${k}</kbd>`;
  function refHTML(){
    return `<div class="rg81">
      ${card('How people are sorted', `<div class="gd42 st42">${window.std42 ? window.std42() : ''}</div>`)}
      ${card('Call outcomes', rows(OUT2.map(o => [`<span class="ch81"${dot(o.bg)}><i></i>${esc(o.lab)}</span>`,
        ({ no_answer: 'Saved, the next person comes up', not_interested: 'Saved as not selling right now', call_back: 'Pick a time, it comes back then', lead: 'Becomes a lead to follow up', appraisal: 'Books it and adds to Pipeline' })[o.o] || ''])))}
      ${card('Pipeline', chips([['Lead', 'var(--ld)'], ['Appraisal booked', 'var(--ap)'], ['Appraised'], ['Listed', 'var(--lst)'], ['Sold', 'var(--sld)']]) + `<p class="nt81">Booking an appraisal moves them on and sets the follow up for that day.</p>`)}
      ${card('Open home calls', chips([['Coming', 'var(--ap)'], ['Maybe', 'var(--cb)'], ['No answer', '#7C3AED'], ["Can't make it"], ['Not looking'], ['Bought']]) + `<p class="nt81">Notes from the Dignam report show under each buyer.</p>`)}
      ${card('Colours', rows([['<span class="ch81" style="--c:var(--ns)"><i></i>Red</span>', 'Overdue or do not call'], ['<span class="ch81" style="--c:var(--cb)"><i></i>Amber</span>', 'Due today'], ['<span class="ch81" style="--c:var(--ap)"><i></i>Green</span>', 'Appraisal or coming'], ['<span class="ch81" style="--c:var(--ld)"><i></i>Blue</span>', 'Lead']]))}
      ${card('Keyboard on a computer', rows([[key('1') + key('2') + key('3') + key('4') + key('5'), 'Call outcomes, in order'], [key('C'), 'Call'], [key('T'), 'Text'], [key('N'), 'Write a note'], [key('S'), 'Skip'], [key('A'), 'Copy the address'], [key('M'), 'More'], [key('Enter'), 'Start calling'], [key('Esc'), 'Close']]))}
    </div>`; }
  const vs = window.viewSupport;
  window.viewSupport = async function(...a){ const s = (S.sup43 = S.sup43 || {}); const want = s.tab === 'ref';
    if (want) s.tab = 'news'; const r = await vs.apply(this, a); if (!want) return r;
    s.tab = 'ref'; const m = $('#main');
    m.querySelectorAll('.tb43 [role=tab]').forEach(b => { const on = /'ref'/.test(b.getAttribute('onclick') || ''); b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    const tabs = m.querySelector('.tb43'); let n = tabs && tabs.nextElementSibling; while (n){ const x = n.nextElementSibling; n.remove(); n = x; }
    tabs.insertAdjacentHTML('afterend', refHTML()); return r; };
})();
