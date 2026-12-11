// ---------- How people are sorted: the agreed standard (HAY-20, 5 Dec) ----------
// Six questions, one field each. Read only, in Settings. Add a person now asks these itself.
(function(){
const SD = [
  ['Stage', 'where they are', [['Lead','#60a5fa'],['Appraisal booked','#f59e0b'],['Appraisal done','#a78bfa'],['Listed','#22c55e'],['Sold','#14b8a6'],['Not ready','#64748b'],['Listed elsewhere','#94a3b8'],['Purchased','#38bdf8'],['Do not contact','#ef4444']]],
  ['Next contact', 'when to act', [['Overdue','var(--ns)'],['Today','var(--cb)'],['Next 7 days'],['Later'],['No date']]],
  ['Timeframe', 'how ready', [['Now'],['0 to 1 month'],['1 to 3 months'],['3 to 6 months'],['6 to 12 months'],['12+ months'],['Unknown']]],
  ['Role', 'what they want', [['Seller'],['Buyer'],['Buying and selling'],['Investor'],['Past client'],['Other']]],
  ['Source', 'where from', [['Cold call'],['Open home'],['Card drop'],['Door knock'],['Referral'],['Database'],['Other']]],
  ['Tags', 'anything else', [['Your own words']]]];

const body = () => SD.map(([t, q, chips, note]) => `<div class="fl2 gf42"><span>${t}<em class="op16">${q}</em></span>
  <div class="gc42">${chips.map(([l, c]) => `<i${c ? ` style="--c:${c}"` : ''}>${l}</i>`).join('')}</div>${note ? `<p>${note}</p>` : ''}</div>`).join('');

window.setStandard41 = function(){ openSheet2('How people are sorted', `<div class="gd42 st42">${body()}</div>`); };

// 11 Dec (Hayden): the reference lives in Support now, not Settings (js/81-reference.js)
window.std42 = body; window.SD42 = SD;
})();
