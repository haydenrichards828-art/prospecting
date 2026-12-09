// ---------- Under offer (9 Dec, HAY-70, Hayden: "Properties need to say when they are under offer, similar to when they
// say they have an open home") ----------
// The hourly Dignam import keeps homes the site shows as Under Offer or Under Contract and marks them src.under_offer
// (HAY-71). Those homes get an amber Under offer tag next to the address in Properties, and an amber Under offer strip on
// the property page, the same shape as the green Open home strip. Dignam swaps the price for "Under Offer", so the price
// reads "Price hidden" instead of saying Under offer twice.
(function(){
  const UO = /under\s*(offer|contract)/i;
  window.underOffer = t => !!t && (((t.src || {}).under_offer === true) || UO.test(String(t.price_text || '')));
  const lid = el => +(((el && el.getAttribute('onclick')) || '').match(/openListingMatches\((\d+)\)/) || [])[1];
  const home = id => (S.listings || []).find(x => x.id === id);

  window.priceShown = (function(o){ return function(t){ const r = o.apply(this, arguments);
    return t && t.price_min == null && t.price_max == null && UO.test(String(t.price_text || '')) ? 'Price hidden' : r; }; })(window.priceShown);

  // Properties: tag beside the address
  window.drawLeads = (function(o){ return function(...a){ const r = o.apply(this, a); try {
    if (S.lview === 'listings') document.querySelectorAll('#main .lr31').forEach(row => {
      const t = home(lid(row)), b = row.querySelector('.tx > b'); if (!underOffer(t) || !b || b.querySelector('.uo70')) return;
      b.classList.add('u70'); b.innerHTML = `<span>${b.innerHTML}</span><i class="uo70">Under offer</i>`; });
  } catch (e){ console.error(e); } return r; }; })(window.drawLeads);

  // Property page: strip above the open home times
  window.openListingMatches = (function(o){ return function(id){ const r = o.apply(this, arguments); try {
    const t = home(id), pr = document.querySelector('.lp58 .pr58'); if (!underOffer(t) || !pr || pr.querySelector('.uo58')) return r;
    const s = `<div class="oh58 uo58">${ic2('tag', 16)}<b>Under offer</b></div>`, oh = pr.querySelector('.oh58');
    oh ? oh.insertAdjacentHTML('beforebegin', s) : pr.insertAdjacentHTML('beforeend', s);
  } catch (e){ console.error(e); } return r; }; })(window.openListingMatches);
})();
