// ---------- How people are sorted: the agreed standard (HAY-20, 5 Dec) ----------
// Six questions, one field each. Read only. It sits inside the Add a person pop-up (a column beside the form on a
// computer, a row under the Add button on a phone) and in Settings, drawn like the form: same labels, same chips.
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
window.gd42 = function(btn){ const g = btn.closest('.gw42'), on = !g.classList.contains('on'); g.classList.toggle('on', on); btn.setAttribute('aria-expanded', on);
  if (on) setTimeout(() => g.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30); };

// Inside Add a person: every Add button goes through openSheet2 with this title
window.openSheet2 = (function(orig){ return function(title, ...a){ $('#sheet')?.classList.remove('ad42s'); const r = orig.call(this, title, ...a);
  if (title === 'Add a person'){ const sb = $('#sheet .sb2'); if (sb && sb.querySelector('.ad16')){
    sb.classList.add('ad42'); $('#sheet').classList.add('ad42s');
    sb.insertAdjacentHTML('beforeend', `<div class="gw42"><button type="button" class="gt42" aria-expanded="false" onclick="gd42(this)"><span>How people are sorted</span>${chev2()}</button><div class="gd42">${body()}</div></div>`); } }
  return r; }; })(window.openSheet2);
window.closeOv = (function(orig){ return function(...a){ $('#sheet')?.classList.remove('ad42s'); return orig.apply(this, a); }; })(window.closeOv);

window.viewSettings = (function(orig){ return async function(...a){ const r = await orig.apply(this, a);
  const m = $('#main'); if (!m || S.tab !== 'settings') return r;
  const html = `<div class="set2"><div class="sth2">Reference</div><div class="g2">${row2('#4b5565', 'tag', 'How people are sorted', '', `<span class="sv2">6 fields${chev2()}</span>`, 'setStandard41()')}</div></div>`;
  const acc = [...m.querySelectorAll('.sth2')].find(x => x.textContent === 'Account');
  if (acc) acc.parentElement.insertAdjacentHTML('beforebegin', html); else m.querySelector('.setw2')?.insertAdjacentHTML('beforeend', html);
  return r; }; })(window.viewSettings);
})();
