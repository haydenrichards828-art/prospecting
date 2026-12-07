// What is wrong? (HAY-55): one line per answer with a coloured icon tile and a short tag saying how long they are off the list.
// The colour is the length: red never, orange 2 years, yellow 3 months, teal moves to the landlord list, blue back tomorrow.
// No sentence on top. The full rule still shows in the toast after a tap.
// HAY-54: no tags on the right, and More / What is wrong sit as one block with no gaps between groups or under the last row.
(function(){
  const RED='#ef4444', ORG='#f59e0b', YEL='#eab308', TEAL='#14b8a6', BLUE='#60a5fa';
  const W58={
    sold:['tag','Sold recently','2 years',ORG],
    on_market:['flag','For sale, other agent','Sale + 2 years',ORG],
    dignam_listed:['star','Listed with Dignam','Never',RED],
    rented:['house','Rented, other agency','Landlord list',TEAL],
    rented_dignam:['house','Rented, Dignam manages','Never',RED],
    recent_buyer:['user','Only just bought','2 years',ORG],
    wrong_names:['users','Names wrong or not a couple','3 months',YEL],
    wrong_reason:['warn','Reason is wrong','Tomorrow',BLUE],
    other:['msg','Something else','Tomorrow',BLUE]};
  window.wrongSheet2=function(id){
    const rows=WRONG.map(([k,l])=>{ const [i,t,g,c]=W58[k]||['warn',l,'Tomorrow',BLUE];
      return row2(c,i,esc(t),'','',`wrong2(${id},'${k}')`); }).join('');
    openSheet2('What is wrong?',`<div class="g2 wr58">${rows}</div>`,`moreSheet2(${id})`); $('#sheet').classList.add('fl58');
  };
  window.openSheet2=(function(orig){ return function(){ $('#sheet').classList.remove('fl58'); return orig.apply(this,arguments); }; })(window.openSheet2);
  window.closeOv=(function(orig){ return function(){ $('#sheet').classList.remove('fl58'); return orig.apply(this,arguments); }; })(window.closeOv);
  window.moreSheet2=(function(orig){ return function(id){ orig(id); $('#sheet').classList.add('fl58'); }; })(window.moreSheet2);
})();
