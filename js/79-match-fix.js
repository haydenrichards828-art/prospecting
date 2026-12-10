// Matching buyers to Dignam homes (11 Dec, Marlowe: Fiona O'Neill should have matched 8/99 Pioneer Rd, East Corrimal).
// 1. The feed calls many villas and townhouses "Unit"; the description says what it really is, so that wins.
// 2. "Bathroom downstairs" is met by a single level home or one that says the bathroom or toilet is downstairs.
// 3. One bathroom short of what they asked for still shows, marked as a near miss, rather than vanishing.
(function(){
  if(typeof matchLead!=='function') return;
  MUST_RX['bathroom downstairs']=MUST_RX['Bathroom downstairs']=/single[- ]level|single[- ]storey|one level|no (internal )?stairs|(bath|toilet|wc|powder)[^.]{0,40}(downstairs|ground floor|lower level)|(downstairs|ground floor|lower level)[^.]{0,40}(bath|toilet|wc|powder)/i;
  const orig=matchLead;
  const realType=t=>{ const d=String(t.description||'').slice(0,400).toLowerCase(); if(/\bvilla\b/.test(d)) return 'Villa'; if(/\btown ?house\b/.test(d)) return 'Townhouse'; return null; };
  window.matchLead=function(l,t){
    const rt=/unit|apartment/i.test(String(t.ptype||''))?realType(t):null; if(rt) t={...t,ptype:rt};
    let m=orig(l,t); if(m) return m;
    const b=l.buy||{}; if(b.baths&&t.baths!=null&&+t.baths===+b.baths-1){ m=orig({...l,buy:{...b,baths:+t.baths}},t); if(m) return {...m,unknown:[...m.unknown,`${t.baths} bathroom`]}; }
    return null; };
})();
