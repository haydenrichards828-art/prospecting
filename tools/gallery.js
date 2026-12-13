// Gallery: photographs every screen and pop up the design check knows about (plus newer screens) on a computer and a phone,
// and scores each one against Hayden's taste (.github/lanes/taste.md). Before and after pictures for every design change.
//   node tools/with_server.js node tools/gallery.js <out folder>            all screens
//   ONLY=support,messages node tools/with_server.js node tools/gallery.js <out>   just some (NOPOP=1 skips the pop ups)
// Writes <out>/<desktop|phone>-<name>.png, <out>/taste.json and <out>/index.html (a contact sheet to open in a browser).
// Taste measures per screen (lower is better unless noted):
//   colour   share of the screen covered by saturated full colour fills (7 Dec: colour is for main actions only)
//   words    sentences on screen: text blocks of 9 words or more that are not data (the minimal text law)
//   outline  boxes drawn with a border all round and no fill (taste: solid filled blocks, not outlines)
//   round    corners over 4px on things that are not dots, pills or sheets (taste: square edges)
//   empty    share of the main area with nothing in it (taste: maximum use of space)
//   sizes    distinct text sizes on screen
//   scroll   pixels the screen or any panel scrolls by (must be 0 unless the list is meant to scroll)
//   ai       things that make a screen look generated: gradients, soft shadows under things that are not pop ups, ALL CAPS labels, arrows on links (kit.html, Never)
//   loose    text that lines up with nothing else on the screen (a left edge used once): lower is tidier
//   offgrid  paddings, margins and gaps outside the spacing set 0 2 4 6 8 10 12 14 16 18 20 24 32 40
//   order    rows of choices with a negative one (Lost, Cancel, Delete...) right of a positive one: a hard rule, must be 0
//   icons    different icon sizes on the screen
const {chromium}=require(process.env.PW||'playwright');const fs=require('fs'),path=require('path');
const out=process.argv[2]||'/tmp/gallery';fs.mkdirSync(out,{recursive:true});
// reuse the design check's list of screens and pop ups so both tools always cover the same ground
const src=fs.readFileSync(path.join(__dirname,'design_check.js'),'utf8');
const {W,pipe,screens:base}=new Function(src.slice(src.indexOf("const W="),src.indexOf("const only="))+';return {W,pipe,screens}')();
let screens=base;
// newer screens the design check does not open yet
screens=screens.concat([
 ['stock',`sideGo('props')`],['person',`sideGo('leads');await w(500);document.querySelector('.lt3:not(.h), .lead2')?.click()`],
 ['support',`sideGo('support')`],['supportreport',`sideGo('support');await w(300);su43set('tab','report')`],
 ['supportfix',`sideGo('support');await w(300);su43set('tab','fix')`],['supportnew',`sideGo('support');await w(300);su43set('tab','news')`],
 ['integrations',`go('settings');await w(300);set76('integrations')`]]);
const only=(process.env.ONLY||'').split(',').filter(Boolean);
if(process.env.NOPOP)screens=screens.filter(([n])=>!n.startsWith('pop:'));
(async()=>{const b=await chromium.launch();const res=[];const errs=[];
const jobs=[];for(const [w,h,dev] of [[1440,900,'desktop'],[390,844,'phone']]) for(const [n,f] of screens) if(!only.length||only.some(o=>n.includes(o))) jobs.push([w,h,dev,n,f]);
async function one([w,h,dev,n,f]){const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>errs.push(dev+' '+n+': '+e.message.slice(0,100)));
 await p.route(/unpkg|jsdelivr|tile|arcgis|nsw|google|openstreetmap|routing/,r=>/unpkg\.com\/leaflet/.test(r.request().url())?r.continue().catch(()=>{}):r.fulfill({status:200,body:''}));
 await p.addInitScript(()=>{Date.now=(()=>()=>Date.parse('2026-11-21T10:00:00+11:00'))();});
 await p.goto('http://localhost:8765/index.html?old=1#demo');await p.waitForTimeout(1200);
 try{await p.evaluate(`(async()=>{${W}${f}})()`);}catch(e){errs.push(dev+' '+n+': '+e.message.slice(0,100))}
 await p.waitForTimeout(1000);await p.addStyleTag({content:'*{animation:none!important;transition:none!important;caret-color:transparent!important}'});await p.waitForTimeout(150);
 const pop=n.startsWith('pop:');
 const m=await p.evaluate(pop=>{const area=innerWidth*innerHeight;const root=pop?document.querySelector('#sheet'):document.querySelector('#main')||document.body;
  if(pop&&!document.querySelector('#ov.show'))return null;
  const rgb=c=>{const x=(c||'').match(/[\d.]+/g);return x&&(x.length<4||+x[3]>.6)?x.slice(0,3).map(Number):null};
  const sat=([r,g,b])=>{const mx=Math.max(r,g,b)/255,mn=Math.min(r,g,b)/255,l=(mx+mn)/2,d=mx-mn;return [l===0||l===1?0:d/(1-Math.abs(2*l-1)),l]};
  let colour=0,words=0,outline=0,round=0,ai=0,offgrid=0;const aiw=[];const sizes=new Set(),isz=new Set(),lefts=new Map();const seen=[];const GRID=new Set([0,2,4,6,8,10,12,14,16,18,20,24,32,40]);
  const flt=e=>e.closest('#sheet,.sheet,.k-menu,.k-toast,.k-selbar,[role=dialog],#toast,.menu,.lsheet')||['fixed','absolute','sticky'].includes(getComputedStyle(e).position);
  for(const e of root.querySelectorAll('*')){const cs=getComputedStyle(e),r=e.getBoundingClientRect();
   if(!r.width||!r.height||cs.visibility==='hidden'||r.bottom<0||r.top>innerHeight||e.closest('.leaflet-container,.maplibregl-map,svg'))continue;
   if(/gradient/.test(cs.backgroundImage)&&!e.matches('.k-wait,.skel,[class*=skel]')&&r.width>16&&r.height>16){ai++;aiw.push('gradient')}
   if(cs.boxShadow!=='none'&&!flt(e)){const sh=cs.boxShadow.split(/,(?![^(]*\))/).filter(x=>!/inset/.test(x)).map(x=>(x.match(/(-?[\d.]+)px/g)||[]).map(parseFloat)).filter(v=>v.length>=3&&v[2]>=6);if(sh.length){ai++;aiw.push('shadow')}}
   if(!e.matches('svg *'))for(const v of [cs.paddingTop,cs.paddingLeft,cs.marginTop,cs.rowGap,cs.columnGap]){const n=parseFloat(v);if(v&&v!=='normal'&&n>0&&n<=48&&!GRID.has(Math.round(n))){offgrid++;break}}
   const c=rgb(cs.backgroundColor);if(c){const [s,l]=sat(c);if(s>.45&&l>.25&&l<.75&&!seen.some(x=>x.contains(e))){seen.push(e);colour+=Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0))*Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0));}}
   const own=[...e.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent).join(' ').trim();
   if(own&&cs.textTransform==='uppercase'&&/[a-z]{3}/i.test(own)){ai++;aiw.push('caps')}
   if(own&&/→|->|⟶/.test(own)&&e.closest('a,button')){ai++;aiw.push('arrow')}
   if(own&&r.width>8&&!e.closest('svg,textarea,input')){const k=Math.round(r.left/2)*2;lefts.set(k,(lefts.get(k)||0)+1)}
   if(own){sizes.add(cs.fontSize);if(own.split(/\s+/).length>=9&&!e.closest('textarea,input,.tx15,.bb15,.ni43,.sp43s,.nt,.note2,[data-user-text]'))words++;}
   const bw=['Top','Right','Bottom','Left'].every(s=>parseFloat(cs['border'+s+'Width'])>0&&cs['border'+s+'Style']!=='none'&&!/, 0\)$/.test(cs['border'+s+'Color']));
   if(bw&&!c&&r.width>40&&r.height>24&&!e.matches('input,select,textarea'))outline++;
   const rad=parseFloat(cs.borderTopLeftRadius);if(rad>4&&rad<Math.min(r.height,r.width)/2-1&&(c||parseFloat(cs.borderTopWidth)>0)&&!e.matches('#sheet,.sheet,.lsheet'))round++;}
  // empty space: sample a grid over the main area; a point is empty when nothing with text, a control or a picture is near it
  const R=root.getBoundingClientRect();let pts=0,empty=0;const isFull=el=>el&&(el.closest('button,a,input,select,textarea,img,canvas,svg,video,.leaflet-container,.maplibregl-map')||[...el.childNodes].some(x=>x.nodeType===3&&x.textContent.trim()));
  for(let y=Math.max(R.top,0)+8;y<Math.min(R.bottom,innerHeight);y+=24)for(let x=Math.max(R.left,0)+8;x<Math.min(R.right,innerWidth);x+=24){pts++;
   const hit=[[0,0],[-10,0],[10,0],[0,-8],[0,8]].some(([dx,dy])=>isFull(document.elementFromPoint(x+dx,y+dy)));if(!hit)empty++;}
  let scroll=Math.max(0,document.documentElement.scrollHeight-innerHeight);for(const e of document.querySelectorAll('#app *')){const cs=getComputedStyle(e);if(/(auto|scroll)/.test(cs.overflowY)&&e.clientHeight>0){scroll=Math.max(scroll,e.scrollHeight-e.clientHeight)}}
  for(const g of root.querySelectorAll('svg')){const q=g.getBoundingClientRect();if(q.width&&q.width<=64&&q.bottom>0&&q.top<innerHeight&&!g.closest('.leaflet-container,.maplibregl-map'))isz.add(Math.round(q.width))}
  const loose=[...lefts.values()].filter(v=>v===1).length;
  // hard rule (Hayden, 11 Dec): in a row of choices the negative ones sit left of the positive ones
  const NEG=/^(lost|cancel|delete|remove|withdrawn|another agency|no answer|not selling|can't make it|decline|discard|not now|no)$/i,POS=/^(save|listed with us|sold|book|book it|confirm|done|yes|send|appraisal|relisted|reopen|call back|lead|coming|accept|create|apply|list it|ok)$/i;
  const order=[];for(const par of new Set([...document.querySelectorAll('button')].map(b=>b.parentElement))){if(!par)continue;
   const bs=[...par.children].filter(b=>b.tagName==='BUTTON'&&b.offsetParent).map(b=>({t:(b.innerText||b.getAttribute('aria-label')||'').split('\n').map(x=>x.trim()).filter(Boolean).pop()||'',r:b.getBoundingClientRect()})).filter(b=>b.r.width);
   for(const n of bs)for(const q of bs)if(NEG.test(n.t)&&POS.test(q.t)&&Math.abs(n.r.top-q.r.top)<6&&n.r.left>q.r.left)order.push(q.t+' before '+n.t);}
  return {colour:Math.round(100*colour/area),words,outline,round,empty:pts?Math.round(100*empty/pts):0,sizes:sizes.size,scroll,ai,aiw:[...new Set(aiw)].join(' '),loose,offgrid,icons:isz.size,order:order.length,orderw:[...new Set(order)].join(', ')}},pop);
 const file=`${dev}-${n.replace(':','-')}.png`;await p.screenshot({path:path.join(out,file)});await p.close();
 if(m)res.push({dev,n,file,...m});else errs.push(dev+' '+n+': pop up did not open');}
const q=[...jobs];await Promise.all(Array.from({length:5},async()=>{while(q.length)await one(q.shift())}));await b.close();
res.sort((a,b)=>a.dev.localeCompare(b.dev)||a.n.localeCompare(b.n));fs.writeFileSync(path.join(out,'taste.json'),JSON.stringify(res,null,1));
const cell=r=>`<figure><img src="${r.file}" loading="lazy"><figcaption><b>${r.n}</b> colour ${r.colour}% · sentences ${r.words} · outlines ${r.outline} · round ${r.round} · empty ${r.empty}% · sizes ${r.sizes}${r.ai?` · <em>AI look ${r.ai} (${r.aiw})</em>`:''} · loose edges ${r.loose} · off grid ${r.offgrid} · icon sizes ${r.icons}${r.scroll?` · <em>scroll ${r.scroll}</em>`:''}</figcaption></figure>`;
fs.writeFileSync(path.join(out,'index.html'),`<!doctype html><meta charset=utf-8><title>Prospect gallery</title><style>body{background:#0a0c0f;color:#a3acb9;font:13px Inter,system-ui;margin:16px}h2{color:#f2f4f7}div{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:12px}div.p{grid-template-columns:repeat(auto-fill,minmax(200px,1fr))}figure{margin:0}img{width:100%;display:block;border:1px solid #232831}b{color:#f2f4f7}em{color:#ff9aa6}</style><h2>Computer</h2><div>${res.filter(r=>r.dev==='desktop').map(cell).join('')}</div><h2>Phone</h2><div class=p>${res.filter(r=>r.dev==='phone').map(cell).join('')}</div>`);
const avg=k=>(res.reduce((a,r)=>a+r[k],0)/Math.max(1,res.length)).toFixed(1);
console.log(`${res.length} pictures in ${out}. Averages: colour ${avg('colour')}%, sentences ${avg('words')}, outlines ${avg('outline')}, round corners ${avg('round')}, empty ${avg('empty')}%, text sizes ${avg('sizes')}, AI look ${avg('ai')}, loose edges ${avg('loose')}, off grid ${avg('offgrid')}, icon sizes ${avg('icons')}`);
for(const k of ['colour','words','outline','round','empty','ai','loose','offgrid','icons']){const t=[...res].sort((a,b)=>b[k]-a[k]).slice(0,6);console.log(`worst ${k}: `+t.map(r=>`${r.dev[0]} ${r.n} ${r[k]}`).join(', '))}
const sc=res.filter(r=>r.scroll>0);if(sc.length)console.log('scrolls: '+sc.map(r=>`${r.dev[0]} ${r.n} ${r.scroll}`).join(', '));
if(errs.length)console.log('could not open: '+[...new Set(errs)].join(' | '));})();
