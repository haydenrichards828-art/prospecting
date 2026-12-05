// ---------- How people are sorted: the agreed standard as a reference in Settings (HAY-20, 5 Dec) ----------
// Six questions, one field each. Read only: a reference to check before adding a person.
(function(){
const SD = [
  ['Where are they', 'Stage', [['Lead','var(--ld)'],['Appraisal','var(--ap)'],['Listed','var(--lst)'],['Sold','var(--sld)'],['Not now'],['Another agency'],['Withdrawn'],['Do not call','var(--ns)']], 'One stage per person'],
  ['When do I act', 'Next contact', [['Overdue','var(--ns)'],['Today','var(--cb)'],['This week'],['Later'],['No date']], 'Same words on every screen'],
  ['How ready', 'Timeframe', [['Now'],['Under 3 months'],['3 to 12 months'],['Over a year'],['Not sure']], ''],
  ['What they want', 'Role', [['Seller'],['Buyer'],['Both']], 'Seller: why, price hoped. Buyer: budget, beds, suburbs'],
  ['Where from', 'Source', [['Cold call'],['Open home'],['Card drop'],['Door knock'],['Referral'],['Database'],['Other']], ''],
  ['Anything else', 'Tags', [['Your own words']], '']];

window.setStandard41 = function(){
  openSheet2('How people are sorted', `<div class="sd41">${SD.map(([q, t, chips, note], i) => `<section>
    <b>${i + 1} ${t}<small>${q}</small></b>
    <div>${chips.map(([l, c]) => `<span${c ? ` style="--c:${c}" class="c"` : ''}>${l}</span>`).join('')}</div>
    ${note ? `<p>${note}</p>` : ''}</section>`).join('')}</div>`);
  $('#sheet').classList.add('wide2'); };

window.viewSettings = (function(orig){ return async function(...a){ const r = await orig.apply(this, a);
  const m = $('#main'); if (!m || S.tab !== 'settings') return r;
  const html = `<div class="set2"><div class="sth2">Reference</div><div class="g2">${row2('#4b5565', 'tag', 'How people are sorted', '', `<span class="sv2">6 fields${chev2()}</span>`, 'setStandard41()')}</div></div>`;
  const acc = [...m.querySelectorAll('.sth2')].find(x => x.textContent === 'Account');
  if (acc) acc.parentElement.insertAdjacentHTML('beforebegin', html); else m.querySelector('.setw2')?.insertAdjacentHTML('beforeend', html);
  return r; }; })(window.viewSettings);
})();
