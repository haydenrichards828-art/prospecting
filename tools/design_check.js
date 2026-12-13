// Design check: opens every screen and every pop up in demo mode on desktop and phone (whole page, below the fold too) and counts how many
// different text sizes, colours, weights, corners, control heights, backgrounds, border colours, spacing steps, icon sizes, fonts and shadows they use.
// Also lists contrast fails, tap targets under 24 pixels and cut off text, then gives a consistency score out of 10.
//   node tools/with_server.js node tools/design_check.js            full run (about 100 screens and pop ups, 2 widths)
//   node tools/with_server.js node tools/design_check.js -v         also show where each rare value is used (to find what to fix)
//   ONLY=leads,settings node tools/with_server.js node tools/design_check.js   just some screens
const {chromium}=require(process.env.PW||'playwright');const VERBOSE=process.argv.includes('-v');
// [name, what to do after the demo loads]. Pop ups start with "pop:". Each runs in a fresh page.
const W='const w=ms=>new Promise(r=>setTimeout(r,ms)); const id=(S.rows&&S.rows[0]||{}).property_id; const lid=(S.leads&&S.leads[0]||{}).id;';
const pipe=k=>`sideGo('${k}'); await w(700); const x=(S.pipe||[]).find(p=>p.stage===('${k}'==='listed'?'listed':'${k}'==='sold'?'sold':'appraisal'))||(S.pipe||[])[0]; const pid=x&&x.property_id;`;
const screens=[
 ['list',`go('calls');S.view='list';S.lsub='Thirroul';render()`],['calling',`go('calls');setView('call')`],['callsheet',`go('enquiry')`],
 ['leads',`sideGo('leads')`],['leadopen',`sideGo('leads');await w(400);document.querySelector('.lt3:not(.h), .lead2')?.click()`],
 ['leadmenu',`sideGo('leads');await w(400);document.querySelector('.lt3:not(.h), .lead2')?.click();await w(400);document.querySelector('.ldots2')?.click()`],
 ['search',`sideGo('leads');hSearch('Sam')`],['board',`sideGo('board')`],['appraisal',`sideGo('appraisal')`],['listed',`sideGo('listed')`],['sold',`sideGo('sold')`],
 ['drops',`go('drops')`],['stats',`go('insights')`],['settings',`go('settings')`],
 ['messages',`go('messages')`],['chat',`go('messages');await w(600);const t=document.querySelector('.ib15 .il .wr15');t&&t.click()`],
 ['handovers',`go('messages');await w(500);S.ib&&(S.ib.view='tq');render()`],['handedout',`go('messages');await w(500);S.ib&&(S.ib.view='tout');render()`],
 ['dropslist',`go('drops');await w(600);[...document.querySelectorAll('#app button')].find(b=>b.textContent.trim()==='List')?.click()`],
 ['dropfilters',`go('drops');await w(900);dfPanel5()`],['dropwalk',`go('drops');await w(900);walkPick5()`],
 ['statsweek',`go('insights');await w(500);st9Per('week')`],['statsyear',`go('insights');await w(500);st9Per('year')`],
 ['folded',`go('calls');setView('call');await w(300);sideFold()`],['findbox',`go('calls');setView('call');await w(300);togglePS()`],
 ['callnoans',`go('calls');setView('call');await w(400);act2(id,'no_answer')`],['callnotsell',`go('calls');setView('call');await w(400);act2(id,'not_interested')`],
 ['toast',`go('calls');setView('call');await w(300);toast2('Saved','Undo',()=>{})`],
 ['teams',`go('messages');await w(500);S.ib&&(S.ib.view='teams');render()`],['handover',`go('messages');await w(500);S.ib.view='tq';render();await w(300);document.querySelector('.ib15 .ic [onclick*="ho"]')?.click()`],
 // pop ups
 ...[['more','moreSheet2(id)'],['wrong','wrongSheet2(id)'],['dnc','dncSheet2(id)'],['pickday','pickSheet2(id)'],['later','laterSheet2(id)'],['names','editContact2(id)'],
  ['photo','bigPhoto(id)'],['listcall','sheet21(id)'],['around','areaSheet(id)'],['callbacks','upcomingCB()'],['removed','removedSheet()'],['targets','setTargets()'],
  ['comeback','setReturn()'],['health','setHealth()'],['import','setImport()'],['gsheets','setSheets()'],['password','setPw()'],['templates','setTemplates()'],
  ['newtemplate','tplEdit32()'],['sorted','setStandard41()'],['mac','set15Mac()'],['focus','set15Focus()'],['focuspick','focusPick15()'],['groups','set15Groups()'],
  ['iphone',`phoneSetup('iphone')`],['android',`phoneSetup('android')`],['picklist','r22pick()'],['newsheet','newSheet5()'],['aroundaddr','areaPick5()'],['tabmore','tbMore2()'],
  ['newlead','quickAdd2()'],['addperson','addPerson2()'],['addbuyer',`addPerson2();await w(300);document.querySelector('#sheet [onclick*="buyer"]')?.click()`],
  ['leadsheet','leadMenu6(lid)'],['apptpick','apptPick2(lid)'],['text',`sendInfo(S.leads[0])`],['refer',`referSheet(S.leads[0])`],['partner','partnerSheet()'],
  ['openhome',`go('enquiry');await w(500);elSettings((S.el[0]||{}).id)`],['importenq','importSheet()'],['listing','openListing(0)'],['editlisting',`openListing((S.listings[0]||{}).id)`],
  ['addpipe','openAddPipe()'],['ask',`uiAsk('Delete this template?',{ok:'Delete'})`],['handto','hand41(lid)'],
  ['afterlead',`go('calls');setView('call');await w(400);act2(id,'lead')`],['apptwhen','apptSheet2(id)'],['cbwhen','callbackSheet2(id)'],
  ['history','details2(id,"calls")'],['sales','details2(id,"history")'],['movecb',`upcomingCB();await w(300);moveCB(0)`],['msgwhen','set15When()'],
  ['quicknotes','phrEdit8()'],['marklisted','markLeadListed(lid)'],['dellead','delLead23(lid)'],
  ['pipesheet',`${pipe('appraisal')}pipeSheet(pid)`],['worth',`${pipe('appraisal')}valueSet23(pid)`],['appttime',`${pipe('appraisal')}apptEdit2(pid)`],
  ['howdidit',`${pipe('appraisal')}apprEdit39(pid)`],['listedsheet',`${pipe('listed')}pipeSheet(pid)`],['solicitor',`${pipe('sold')}addSolicitor(pid)`],
 ].map(([n,f])=>['pop:'+n,f])];
const only=(process.env.ONLY||'').split(',').filter(Boolean);
(async()=>{const b=await chromium.launch();const K=['font','color','weight','radius','ctlH','bg','border','space','icon','family','shadow'];const agg={},where={};K.forEach(k=>{agg[k]=new Map();where[k]=new Map()});
let contrast=[],small=[],cut=[],errs=[],ran=0;
const jobs=[];for(const [w,h,dev] of [[1500,900,'desktop'],[390,844,'phone']]) for(const [n,f] of screens) if(!only.length||only.some(o=>n.includes(o))) jobs.push([w,h,dev,n,f]);
async function one([w,h,dev,n,f]){const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>errs.push(dev+' '+n+': '+e.message.slice(0,100)));
 await p.route(/unpkg|jsdelivr|tile|arcgis|nsw|google|openstreetmap|routing/,r=>/unpkg\.com\/leaflet/.test(r.request().url())?r.continue().catch(()=>{}):r.fulfill({status:200,body:''}));
 await p.addInitScript(()=>{Date.now=(()=>()=>Date.parse('2026-11-21T10:00:00+11:00'))();});
 await p.goto('http://localhost:8765/index.html?old=1#demo');await p.waitForTimeout(1200);
 try{await p.evaluate(`(async()=>{${W}${f}})()`);}catch(e){errs.push(dev+' '+n+': '+e.message.slice(0,100))}
 await p.waitForTimeout(1000);
 const pop=n.startsWith('pop:');
 const r=await p.evaluate(pop=>{const lum=c=>{const m=c.match(/[\d.]+/g);if(!m)return null;const [R,G,B]=m.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*R+.7152*G+.0722*B};
  const bg=e=>{while(e){const c=getComputedStyle(e).backgroundColor;const m=c.match(/[\d.]+/g);if(m&&(m.length<4||+m[3]>.9))return c;e=e.parentElement}return 'rgb(17,20,25)'};
  const tag=e=>e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,2).join('.'):'')+(e.id?'#'+e.id:'');
  const out={contrast:[],small:[],cut:[]};const add=(k,v,e)=>{(out[k]=out[k]||[]).push([v,tag(e)])};
  const root=pop?document.querySelectorAll('#sheet *'):document.querySelectorAll('#app *, #toast, #toast *');
  if(pop&&!document.querySelector('#ov.show'))return {missing:1};
  for(const e of root){const cs=getComputedStyle(e);const rc=e.getBoundingClientRect();if(!rc.width||!rc.height||cs.visibility==='hidden'||cs.display==='none'||(e.closest('.leaflet-container,.maplibregl-map,.lb41')&&!e.closest('.dfp5,.wkp5,.mctl5')))continue;
   const txt=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
   if(txt&&parseFloat(cs.fontSize)>0){add('font',cs.fontSize,e);add('color',cs.color,e);add('weight',cs.fontWeight,e);add('family',cs.fontFamily.split(',')[0].replace(/"/g,''),e);
     const a=lum(cs.color),c=lum(bg(e));if(a!=null&&c!=null){const ratio=(Math.max(a,c)+.05)/(Math.min(a,c)+.05);const big=parseFloat(cs.fontSize)>=24||(parseFloat(cs.fontSize)>=18.5&&+cs.fontWeight>=700);if(ratio<(big?3:4.5)&&!e.closest('[disabled],.done'))out.contrast.push(e.textContent.trim().slice(0,30)+' '+ratio.toFixed(1)+' <'+tag(e)+'> '+cs.color+' on '+bg(e))}
     if(rc.width>2&&cs.clip==='auto'&&e.scrollWidth>e.clientWidth+2&&cs.overflow!=='visible'&&cs.textOverflow!=='ellipsis')out.cut.push(e.textContent.trim().slice(0,30))}
   if(parseFloat(cs.borderRadius)>0&&(parseFloat(cs.borderTopWidth)>0||cs.backgroundColor!=='rgba(0, 0, 0, 0)'))add('radius',/%|999/.test(cs.borderRadius)||parseFloat(cs.borderRadius)>=rc.height/2-1?'round':cs.borderRadius,e);
   if(cs.backgroundColor!=='rgba(0, 0, 0, 0)'&&(rc.width>12||rc.height>12)&&!e.matches('svg,svg *,img,canvas,input[type=range],i,u'))add('bg',cs.backgroundColor,e);
   for(const s of ['Top','Left'])if(parseFloat(cs['border'+s+'Width'])>0&&cs['border'+s+'Style']!=='none'){const c=cs['border'+s+'Color'];if(!/, 0\)$/.test(c))add('border',c,e);}
   if(cs.boxShadow!=='none')add('shadow',cs.boxShadow.replace(/rgba?\([^)]*\)/g,'c'),e);
   if(e.tagName==='svg'&&rc.width<=64)add('icon',Math.round(rc.width)+'',e);// bigger svgs are drawings (map outlines), not iconselse if(e.matches('i.ti'))add('icon',Math.round(parseFloat(cs.fontSize))+'',e);
   if(!e.matches('svg *,input[type=checkbox],input[type=radio]'))for(const v of [cs.paddingTop,cs.paddingLeft,cs.rowGap,cs.columnGap,cs.marginTop])if(v&&v!=='normal'&&parseFloat(v)>0&&parseFloat(v)<=40)add('space',Math.round(parseFloat(v))+'',e);
   if(e.matches('button,a[href],[onclick],input,select')){if(e.matches('button:not(.r2),input:not([type=checkbox]):not([type=radio]):not([type=range]),select')&&rc.height>=20&&rc.height<=64&&!e.innerText.trim().includes('\n'))add('ctlH',Math.round(rc.height)+'',e);
     if((rc.width<24||rc.height<24)&&!e.matches('input[type=checkbox],input[type=radio]'))out.small.push((e.getAttribute('aria-label')||e.textContent.trim()||e.className).slice(0,25)+' '+Math.round(rc.width)+'x'+Math.round(rc.height))}}
  return out},pop);
 ran++;if(r.missing){errs.push(dev+' '+n+': pop up did not open');await p.close();return}
 for(const k of K)(r[k]||[]).forEach(([v,t])=>{agg[k].set(v,(agg[k].get(v)||0)+1);const m=where[k];if(!m.has(v))m.set(v,new Set());m.get(v).add(n+' '+t)});
 contrast.push(...r.contrast.map(x=>dev+' '+n+': '+x));small.push(...r.small.map(x=>dev+' '+n+': '+x));cut.push(...r.cut.map(x=>dev+' '+n+': '+x));await p.close();}
const q=[...jobs];await Promise.all(Array.from({length:6},async()=>{while(q.length)await one(q.shift())}));
const top=m=>[...m.entries()].sort((a,b)=>b[1]-a[1]);const u=a=>[...new Set(a)];
// Standard set for each measure (see DESIGN.md, Standard set). Backgrounds: 9 neutral greys, accent, 2 accent tints, scrim, white key chip, 5 result tints = 16 core. Score per measure = 10 x standard count / distinct count found, capped at 10.
const STD={font:['text sizes',7],color:['text colours',10],weight:['weights',3],radius:['corners',3],ctlH:['control heights',5],bg:['backgrounds',16],border:['border colours',8],
 space:['spacing steps',13],icon:['icon sizes',5],family:['fonts',2],shadow:['shadows',4]};
console.log(`screens and pop ups checked: ${ran} (${jobs.length/2|0} at desktop and phone width)`);
for(const k of K){const t=top(agg[k]);console.log(`distinct ${STD[k][0]}: ${t.length}  `+t.slice(0,16).map(x=>x[0]+'×'+x[1]).join(' '));
 if(VERBOSE)for(const [v,c] of t.slice(process.argv.includes('-a')?0:STD[k][1]))console.log(`    ${v}×${c}: `+[...where[k].get(v)].slice(0,6).join(' | '));}
console.log('contrast fails:',u(contrast).length);console.log(u(contrast).slice(0,20).join('\n'));
console.log('targets under 24px:',u(small).length);console.log(u(small).slice(0,20).join('\n'));
console.log('text cut off (no ellipsis):',u(cut).length,u(cut).slice(0,8).join(' | '));
if(errs.length)console.log('could not open:',errs.length,'\n  '+u(errs).slice(0,20).join('\n  '));
const sc=K.map(k=>[STD[k][0],Math.min(10,10*STD[k][1]/Math.max(1,agg[k].size))]);
const probs=u(contrast).length+u(small).length+u(cut).length;sc.push(['problems',Math.max(0,10-probs)]);
console.log('consistency score: '+(sc.reduce((a,x)=>a+x[1],0)/sc.length).toFixed(1)+'/10  ('+sc.map(x=>x[0]+' '+x[1].toFixed(1)).join(', ')+')');
await b.close();})();
