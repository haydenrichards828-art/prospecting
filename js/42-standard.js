// ---------- How people are sorted: the agreed standard (HAY-20, 5 Dec) ----------
// Six questions, one field each. Read only, in Settings. Add a person now asks these itself.
(function(){
const SD = [
  ['Stage', 'where they are', [['Lead','var(--ld)'],['Appraisal','var(--ap)'],['Listed','var(--lst)'],['Sold','var(--sld)'],['Not now'],['Another agency'],['Withdrawn'],['Do not call','var(--ns)']]],
  ['Next contact', 'when to act', [['Overdue','var(--ns)'],['Today','var(--cb)'],['This week'],['Later'],['No date']]],
  ['Timeframe', 'how ready', [['Now'],['Under 3 months'],['3 to 12 months'],['Over a year'],['Not sure']]],
  ['Role', 'what they want', [['Seller'],['Buyer'],['Both']], 'Seller: why, price hoped. Buyer: budget, beds, suburbs'],
  ['Source', 'where from', [['Cold call'],['Open home'],['Card drop'],['Door knock'],['Referral'],['Database'],['Other']]],
  ['Tags', 'anything else', [['Your own words']]]];

const body = () => SD.map(([t, q, chips, note]) => `<div class="fl2 gf42"><span>${t}<em class="op16">${q}</em></span>
  <div class="gc42">${chips.map(([l, c]) => `<i${c ? ` style="--c:${c}"` : ''}>${l}</i>`).join('')}</div>${note ? `<p>${note}</p>` : ''}</div>`).join('');

window.setStandard41 = function(){ openSheet2('How people are sorted', `<div class="gd42 st42">${body()}</div>`); };

// (5 Dec) The guide is no longer drawn inside Add a person: its fields are now part of the form itself (js/18-add-person.js).
window.viewSettings = (function(orig){ return async function(...a){ const r = await orig.apply(this, a);
  const m = $('#main'); if (!m || S.tab !== 'settings') return r;
  const html = `<div class="set2"><div class="sth2">Reference</div><div class="g2">${row2('#4b5565', 'tag', 'How people are sorted', '', `<span class="sv2">6 fields${chev2()}</span>`, 'setStandard41()')}</div></div>`;
  const acc = [...m.querySelectorAll('.sth2')].find(x => x.textContent === 'Account');
  if (acc) acc.parentElement.insertAdjacentHTML('beforebegin', html); else m.querySelector('.setw2')?.insertAdjacentHTML('beforeend', html);
  return r; }; })(window.viewSettings);
})();
