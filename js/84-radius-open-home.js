// Radius lists are open homes (11 Dec, Hayden: "the radius lists and the buyers lists are both for open homes").
// The server now turns each radius list into an open home list of the neighbours ("Neighbours, <address>"), linked to the
// Dignam listing there and its open time, so it is called with the open home dial. Here: those lists sit under Radius
// lists (not Buyers), and their invite text is written for a neighbour rather than someone who enquired.
(function(){
  const NB = /^Neighbours, /;
  const isNb = x => x && NB.test(x.title || '');
  const L = () => (S.el || []).find(x => x.id === S.elid) || {};
  window.ohText = (function(o){ return function(c){ const l = L(); if (!isNb(l)) return o(c);
    const a = shortAddr ? shortAddr(l.address || l.title.replace(NB, '')) : (l.address || l.title.replace(NB, ''));
    return `Hi ${firstName(c.name)}, it's Marlowe from Dignam. We're opening ${a} near you${l.open_at ? ` ${ohWhen(l.open_at)}` : ''}, and neighbours are welcome to come through. Reply STOP to opt out.`; }; })(window.ohText);
  // a new radius list opens as its open home list straight away
  const keep = r => { if (r && r.list_id) S.area84 = r; return r; };
  window.api = (function(o){ return async function(action, ...a){ const r = await o.call(this, action, ...a); if (action === 'area_list') keep(r); return r; }; })(window.api);
  if (window.int76) window.int76 = (function(o){ return async function(action, ...a){ const r = await o.call(this, action, ...a); if (action === 'area_zoned') keep(r); return r; }; })(window.int76);
  window.areaMake3 = (function(o){ return async function(...a){ S.area84 = null; const r = await o.apply(this, a); const x = S.area84;
    if (x && x.list_id){ try { const j = await api('elists'); S.el = j.rows || S.el; } catch {} S.ohSel = +x.list_id; try { openEList(+x.list_id); } catch {} }
    return r; }; })(window.areaMake3);
})();
