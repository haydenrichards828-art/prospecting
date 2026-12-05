// Listings tab (1 Dec). Dignam homes for sale, each with how many leads it suits.
// The price reads plainly ("$650k to $700k", "Off market") instead of the raw website text or "$ — no price", which
// also tidies the text message a home is pitched with. The match count moves to its own column on the right, so a
// wide screen is not one long empty row and the homes with the most interested leads stand out at a glance.
// HAY-29 (5 Dec): the matches are one small green tag, "2 to call". Buyers in other areas only show (grey, "3 nearby")
// when nobody in the home's own area matches. Tapping the home still opens the full buyer list.
(function(){
  window.priceShown = function(t){
    const lo = t.price_min, hi = t.price_max;
    if (lo != null || hi != null) return lo != null && hi != null && hi > lo ? `${money(lo)} to ${money(hi)}` : money(lo != null ? lo : hi);
    const x = String(t.price_text || '').trim();
    if (/off\s*market/i.test(x)) return 'Off market';
    if (/auction/i.test(x)) return 'Auction';
    if (/expression|eoi/i.test(x)) return 'Expressions of interest';
    if (/contact|enquir|request|call/i.test(x)) return 'Price on request';
    return x ? x.charAt(0).toUpperCase() + x.slice(1).toLowerCase() : 'No price yet';
  };
  window.listingsHTML = function(){
    const ts = S.listings || [];
    if (!ts.length) return `<div class="empty"><i class="ti ti-home-check"></i>No properties yet.<br><span class="muted">Tap + to add a Dignam home for sale. They load by themselves once the Dignam website is connected.</span></div>`;
    return `<div class="ls31">` + ts.map(t => { const by = buyersFor(t), top = by.filter(x => x.m.tier === 1).length;
      return `<button class="lr31" onclick="openListingMatches(${t.id})">${thumb(t, 64)}
        <span class="tx"><b>${esc(t.address)}${t.suburb ? `, ${esc(t.suburb)}` : ''}</b><em>${esc(listingLine(t))}</em></span>
        <span class="mt${top ? '' : ' no'}">${top ? `${top} to call` : by.length ? `${by.length} nearby` : 'None yet'}</span>${ic2('chev', 16)}</button>`; }).join('') + '</div>';
  };
})();
