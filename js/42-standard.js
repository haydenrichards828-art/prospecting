// ---------- How people are sorted: the agreed standard (HAY-20, 5 Dec) ----------
// Six questions, one field each. Read only, in Settings. Add a person now asks these itself.
(function(){
const SD = [
  ['Stage', 'where they are', [['Lead','var(--ld)'],['Appraisal','var(--ap)'],['Listed','var(--lst)'],['Sold','var(--sld)'],['Not now'],['Another agency'],['Withdrawn'],['Do not call','var(--ns)']]],
  ['Next contact', 'when to act', [['Overdue','var(--ns)'],['Today','var(--cb)'],['This week'],['Later'],['No date']]],
  ['Timeframe', 'how ready', [['Now'],['0 to 1 month'],['1 to 3 months'],['3 to 6 months'],['6 to 12 months'],['12+ months'],['Unknown']]],
  ['Role', 'what they want', [['Seller'],['Buyer'],['Both']], 'Seller: why, price hoped. Buyer: budget, beds, suburbs'],
  ['Source', 'where from', [['Cold call'],['Open home'],['Card drop'],['Door knock'],['Referral'],['Database'],['Other']]],
  ['Tags', 'anything else', [['Your own words']]]];

const body = () => SD.map(([t, q, chips, note]) => `<div class="fl2 gf42"><span>${t}<em class="op16">${q}</em></span>
  <div class="gc42">${chips.map(([l, c]) => `<i${c ? ` style="--c:${c}"` : ''}>${l}</i>`).join('')}</div>${note ? `<p>${note}</p>` : ''}</div>`).join('');

window.setStandard41 = function(){ openSheet2('How people are sorted', `<div class="gd42 st42">${body()}</div>`); };

// 11 Dec (Hayden): the reference lives in Support now, not Settings (js/81-reference.js)
window.std42 = body; window.SD42 = SD;
})();
