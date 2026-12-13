// Motion score (HAY-62): scores the app's micro animations out of 100, 10 rules worth 10 points each.
//   node tools/with_server.js node tools/motion_check.js        score plus what lost points
//   node tools/with_server.js node tools/motion_check.js -v     also list every animation found
// Rules come from the usual motion guides (Material, Apple HIG, Laws of UX, Emil Kowalski's notes):
//  1 Speed        taps and panels take 80 to 300ms; nothing that is not a loop or a timer takes longer
//  2 Easing       things coming in slow down (ease out), things leaving speed up (ease in), nothing moves at a flat speed
//  3 Cheap        only transform, opacity, filter and colours animate, never width, height, left, top or margin (those stutter on phones)
//  4 Calm mode    with the phone's reduce motion setting, every movement stops and only fades stay
//  5 One system   a small set of shared speeds and curves, never "transition: all"
//  6 Press        every button and row reacts the moment a finger goes down
//  7 Hover        on a computer every button and row reacts under the mouse
//  8 In and out   pop ups, the bottom sheet, the Saved message and new pages animate in, and pop ups animate out
//  9 Smooth       opening a pop up, changing page and logging a call keep 60 frames a second on a slowed down phone
// 10 Never stuck  every animation ends, so nothing is left half faded or half moved
const {chromium}=require(process.env.PW||'playwright');const V=process.argv.includes('-v');
const URL='http://localhost:8765/index.html?old=1#demo';
const W='const w=ms=>new Promise(r=>setTimeout(r,ms)); const id=(S.rows&&S.rows[0]||{}).property_id; const lid=(S.leads&&S.leads[0]||{}).id;';
// Loops (spinners, loading shimmer) and timers (the Undo bar) are allowed to be long or linear
const LOOP=/^(sp8|pb8|sk6|sh54|bar8)$/;
const ms=s=>s.split(',').map(x=>x.trim().endsWith('ms')?parseFloat(x):parseFloat(x)*1000);
async function open(b,vp,opt={}){const p=await b.newPage({viewport:vp,reducedMotion:opt.reduce?'reduce':'no-preference',hasTouch:!!opt.touch});
 await p.route(/unpkg|jsdelivr|tile|arcgis|nsw|google|openstreetmap|routing/,r=>/unpkg\.com\/leaflet/.test(r.request().url())?r.continue().catch(()=>{}):r.fulfill({status:200,body:''}));
 await p.addInitScript(()=>{Date.now=(()=>()=>Date.parse('2026-11-21T10:00:00+11:00'))();});
 await p.goto(URL);await p.waitForTimeout(1300);return p;}
const run=(p,f)=>p.evaluate(`(async()=>{${W}${f}})()`).catch(()=>{});

(async()=>{const b=await chromium.launch();const lost={};const lose=(k,pts,why)=>{(lost[k]=lost[k]||[]).push([pts,why])};
// ---------- Rules 1 to 5: read every style rule the app loads ----------
const p0=await open(b,{width:1280,height:860});
const css=await p0.evaluate(()=>{const out={tr:[],an:[],kf:{},reduce:[],nopref:[]};
 const walk=(rules,media)=>{for(const r of rules){
  if(r.type===4){walk(r.cssRules,media+' '+r.conditionText);continue}
  if(r.type===7){out.kf[r.name]=r.cssText;continue}
  if(r.type!==1)continue;const s=r.style,sel=r.selectorText;
  if(/prefers-reduced-motion:\s*reduce/.test(media)){out.reduce.push(sel+'{'+s.cssText+'}');continue}
  const np=/no-preference/.test(media);
  if(s.transitionProperty||s.transitionDuration){out.tr.push({sel,prop:s.transitionProperty||'all',dur:s.transitionDuration||'0s',ease:s.transitionTimingFunction||'ease',media,np})}
  if(s.animationName&&s.animationName!=='none'){out.an.push({sel,name:s.animationName,dur:s.animationDuration,ease:s.animationTimingFunction||'ease',iter:s.animationIterationCount||'1',media,np})}}};
 for(const sh of document.styleSheets){try{walk(sh.cssRules,'')}catch(e){}}return out});
await p0.close();
// a rule that only renames an animation, or resets it with all:unset, takes its speed and curve from another rule
const tr=css.tr.filter(t=>t.dur&&!/unset|initial/.test(t.dur)&&!/^0s(, ?0s)*$/.test(t.dur)), an=css.an.filter(a=>a.dur&&!/unset|initial|auto/.test(a.dur)&&a.name.split(',').some(n=>n.trim()!=='none'));
if(V){console.log('Transitions');tr.forEach(t=>console.log('  ',t.dur,t.ease,t.prop,'|',t.sel.slice(0,80)));console.log('Animations');an.forEach(a=>console.log('  ',a.name,a.dur,a.ease,a.iter,'|',a.sel.slice(0,80)))}
// 1 Speed
for(const t of tr) ms(t.dur).forEach(d=>{if(d>300) lose(1,1,`transition ${d}ms on ${t.sel.slice(0,60)}`); else if(d>0&&d<60) lose(1,1,`transition ${d}ms is too quick to see on ${t.sel.slice(0,60)}`)});
for(const a of an){const n=a.name.split(',')[0].trim(); if(LOOP.test(n)||a.iter==='infinite') continue; const d=ms(a.dur)[0]; if(d>300) lose(1,1,`animation ${n} ${d}ms on ${a.sel.slice(0,60)}`)}
// 2 Easing
const kfMoves=n=>/transform|translate|scale/.test(css.kf[n]||''), kfExit=n=>/(to|100%)\s*\{[^}]*opacity:\s*0[;\s]/.test(css.kf[n]||'');
const isIn=e=>/ease-out|cubic-bezier\(0?\.[0-3][0-9]*, ?0?\.[6-9]|cubic-bezier\(0?\.2, ?0?\.8|cubic-bezier\(0?\.16, ?1/.test(e), isOut=e=>/ease-in(?!-out)|cubic-bezier\(0?\.[4-9][0-9]*, ?0?(\.0|\.1|0|,)/.test(e);
for(const a of an){const n=a.name.split(',')[0].trim(); if(LOOP.test(n)||a.iter==='infinite') continue;
 if(kfExit(n)&&!isOut(a.ease)) lose(2,1,`${n} leaves the screen but does not speed up (${a.ease})`);
 else if(!kfExit(n)&&!isIn(a.ease)) lose(2,1,`${n} comes in but does not slow down (${a.ease})`)}
for(const t of tr){ if(/(^|,\s*)linear/.test(t.ease)) lose(2,1,`flat speed (linear) on ${t.sel.slice(0,60)}`);
 else if(/transform|left|top|width/.test(t.prop)&&!/ease-out|cubic-bezier/.test(t.ease)) lose(2,.5,`movement without a slow down (${t.ease}) on ${t.sel.slice(0,60)}`)}
// 3 Cheap properties
const LAYOUT=/(^|,\s*)(width|height|left|right|top|bottom|margin[a-z-]*|padding[a-z-]*|max-width|max-height|flex[a-z-]*|grid[a-z-]*|font-size)(?=,|$)/;
for(const t of tr) if(LAYOUT.test(t.prop)) lose(3,1.5,`animates layout (${t.prop}) on ${t.sel.slice(0,60)}`);
for(const [n,k] of Object.entries(css.kf)) if(/[{;]\s*(width|height|left|top|margin[a-z-]*|padding[a-z-]*)\s*:/.test(k)&&an.some(a=>a.name.includes(n))) lose(3,1.5,`keyframes ${n} animate layout`);
// 4 Calm mode: checked live below (every running animation that moves must stop)
// 5 One system
const durs=new Set(),eases=new Set();
for(const t of tr){ms(t.dur).forEach(d=>durs.add(d));t.ease.split(/,(?![^(]*\))/).forEach(e=>eases.add(e.trim().replace(/\s/g,'')))}
for(const a of an){const n=a.name.split(',')[0].trim(); if(LOOP.test(n)||a.iter==='infinite') continue; durs.add(ms(a.dur)[0]); eases.add(a.ease.trim().replace(/\s/g,''))}
if(durs.size>6) lose(5,Math.min(5,(durs.size-6)*.5),`${durs.size} different speeds (${[...durs].sort((x,y)=>x-y).join(', ')} ms); 6 or fewer reads as one system`);
if(eases.size>4) lose(5,Math.min(4,(eases.size-4)),`${eases.size} different curves (${[...eases].join(' ')}); 4 or fewer reads as one system`);
for(const t of tr) if(/(^|,\s*)all(,|$)/.test(t.prop)) lose(5,1,`transition: all on ${t.sel.slice(0,60)}`);

// ---------- Rules 6 and 7: press and hover on every button and row of the main screens ----------
const SCREENS=[['calling',`go('calls');setView('call')`],['list',`go('calls');S.view='list';render()`],['leads',`sideGo('leads')`],['board',`sideGo('board')`],
 ['messages',`go('messages')`],['stats',`go('insights')`],['settings',`go('settings')`],['popup','moreSheet2(id)'],['leadsheet','leadMenu6(lid)']];
const TAP='button:not(:disabled),a[href],[onclick],[role=button]';
let pressN=0,pressOk=0,hovN=0,hovOk=0;const pressMiss=new Map(),hovMiss=new Map();
for(const [vp,dev] of [[{width:1280,height:860},'desktop'],[{width:390,height:844},'phone']]) for(const [n,f] of SCREENS){
 const p=await open(b,vp);await run(p,f);await p.waitForTimeout(700);
 const cdp=await p.context().newCDPSession(p);await cdp.send('DOM.enable');await cdp.send('CSS.enable');
 const {root}=await cdp.send('DOM.getDocument',{depth:-1});
 const pop=n==='popup'||n==='leadsheet';
 const {nodeIds}=await cdp.send('DOM.querySelectorAll',{nodeId:root.nodeId,selector:(pop?'#sheet ':'#app ')+':is('+TAP+')'});
 await p.evaluate(()=>{window.__m=[...document.querySelectorAll('*')]});
 for(const nid of nodeIds.slice(0,120)){
  const {object}=await cdp.send('DOM.resolveNode',{nodeId:nid});
  const info=await cdp.send('Runtime.callFunctionOn',{objectId:object.objectId,returnByValue:true,functionDeclaration:`function(){const r=this.getBoundingClientRect();if(!r.width||!r.height||r.bottom<0||r.top>innerHeight||getComputedStyle(this).visibility==='hidden'||this.closest('.leaflet-container,.maplibregl-map,.ghost8'))return null;
   if(this.disabled||this.getAttribute('aria-disabled')==='true'||(this.parentElement&&this.parentElement.closest('${TAP}')))return null;
   const k=e=>{const c=getComputedStyle(e);return [c.transform,c.filter,c.backgroundColor,c.color,c.boxShadow,c.borderColor,c.opacity,c.textDecorationLine].join('|')};
   const kids=e=>[e,...e.querySelectorAll('*')].slice(0,12).map(k).join('#');
   const nm=(this.tagName.toLowerCase()+(typeof this.className==='string'&&this.className?'.'+this.className.trim().split(/\\s+/)[0]:'')+' '+((this.getAttribute('aria-label')||this.textContent||'').trim().slice(0,18)));
   return {s:kids(this),nm}}`});
  const v=info.result.value;if(!v)continue;
  const test=async(st)=>{await cdp.send('CSS.forcePseudoState',{nodeId:nid,forcedPseudoClasses:st});
   const r=await cdp.send('Runtime.callFunctionOn',{objectId:object.objectId,returnByValue:true,functionDeclaration:`function(){for(const a of this.getAnimations({subtree:true}))try{a.finish()}catch(e){}
    const k=e=>{const c=getComputedStyle(e);return [c.transform,c.filter,c.backgroundColor,c.color,c.boxShadow,c.borderColor,c.opacity,c.textDecorationLine].join('|')};return [this,...this.querySelectorAll('*')].slice(0,12).map(k).join('#')}`});
   await cdp.send('CSS.forcePseudoState',{nodeId:nid,forcedPseudoClasses:[]});return r.result.value!==v.s};
  pressN++; if(await test(['active'])) pressOk++; else pressMiss.set(v.nm,(pressMiss.get(v.nm)||0)+1);
  if(dev==='desktop'){hovN++; if(await test(['hover'])) hovOk++; else hovMiss.set(v.nm,(hovMiss.get(v.nm)||0)+1)}}
 await p.close()}
const top=m=>[...m.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,c])=>`${k} (${c})`).join(', ');
if(pressOk<pressN) lose(6,Math.round((1-pressOk/pressN)*100)/10,`${pressN-pressOk} of ${pressN} things you can tap do not react to a press: ${top(pressMiss)}`);
if(hovOk<hovN) lose(7,Math.round((1-hovOk/hovN)*100)/10,`${hovN-hovOk} of ${hovN} things you can click do not react to the mouse: ${top(hovMiss)}`);

// ---------- Rule 8: things animate in and out; Rule 4: calm mode; Rule 9: frames; Rule 10: nothing stuck ----------
const EV=[['pop up opens','moreSheet2(id)','#sheet',1],['pop up closes','moreSheet2(id);await w(500);closeOv()','.ghost8',1],['Saved message',`toast2('Saved','Undo',()=>{})`,'#toast',1],
 ['page change',`go('settings')`,'#main',1],['next person after a call',`go('calls');setView('call');await w(400);act2(id,'no_answer')`,'#main',1],['lead opens',`sideGo('leads');await w(500);document.querySelector('.lt3:not(.h), .lead2, #main .r2.lr42')?.click()`,'#sheet',1]];
for(const [vp,dev] of [[{width:1280,height:860},'desktop'],[{width:390,height:844},'phone']]) for(const [n,f,sel] of EV){
 for(const reduce of [false,true]){
  const p=await open(b,vp,{reduce});if(n==='next person after a call') await run(p,`go('calls');setView('call')`);
  const cdp=await p.context().newCDPSession(p);if(!reduce&&dev==='phone') await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await p.evaluate(()=>{window.__f=[];let l=performance.now();const t=n=>{window.__f.push(n-l);l=n;if(window.__f.length<200)requestAnimationFrame(t)};requestAnimationFrame(t)});
  await p.evaluate(()=>{window.__seen=[];const o=new MutationObserver(()=>{});window.__poll=setInterval(()=>{for(const a of document.getAnimations()){const t=a.effect&&a.effect.target;if(!t)continue;
   const kf=a.effect.getKeyframes?a.effect.getKeyframes():[];window.__seen.push({el:(t.id?'#'+t.id:'')+(typeof t.className==='string'?'.'+t.className.split(' ').join('.'):''),
    sel:[t.id?'#'+t.id:'',t.closest('#sheet')?'#sheet':'',t.closest('#main')?'#main':'',t.closest('#toast')?'#toast':'',t.closest('.ghost8')?'.ghost8':''].join(' '),
    name:a.animationName||a.transitionProperty||'',moves:kf.some(k=>k.transform&&k.transform!=='none'&&!/^matrix\(1, 0, 0, 1, 0, 0\)$/.test(k.transform))})}},16)});
  const t0=Date.now();await run(p,f);await p.waitForTimeout(600);
  const r=await p.evaluate(()=>{clearInterval(window.__poll);const f=window.__f.slice(2);const stuck=document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&(a.effect.getComputedTiming().iterations!==Infinity)&&a.effect.getComputedTiming().endTime>20000).length;
   return {seen:window.__seen,f,stuck,half:[...document.querySelectorAll('#app *,#sheet,#sheet *,#toast')].filter(e=>{const c=getComputedStyle(e);return c.display!=='none'&&+c.opacity>0.02&&+c.opacity<.98&&e.getAnimations().length&&e.getBoundingClientRect().width>0}).length}});
  const hit=r.seen.filter(s=>s.sel.includes(sel));
  if(!reduce){ if(!hit.length) lose(8,10/12,`${n} on ${dev} has no animation`);
   const slow=r.f.filter(x=>x>34).length; if(dev==='phone'&&slow>2) lose(9,10/6,`${n} on a slowed phone drops ${slow} frames (${Math.round(Math.max(...r.f))}ms worst)`);
   if(r.stuck) lose(10,2,`${n} on ${dev} leaves ${r.stuck} animation running`);}
  else { const mv=r.seen.filter(s=>s.moves&&!LOOP.test(s.name)); /* a timer bar shrinking (Undo) is information, not movement */ if(mv.length) lose(4,10/12,`${n} on ${dev} still moves with reduce motion on: ${[...new Set(mv.map(s=>s.name+' '+s.el.slice(0,30)))].slice(0,3).join(', ')}`);}
  await p.close()}}
await b.close();
let total=0;const NAMES=['','Speed','Easing','Cheap','Calm mode','One system','Press','Hover','In and out','Smooth','Never stuck'];
for(let i=1;i<=10;i++){const l=Math.min(10,(lost[i]||[]).reduce((s,x)=>s+x[0],0));const sc=Math.round((10-l)*10)/10;total+=sc;
 console.log(`${String(sc).padStart(4)} /10  ${NAMES[i]}`);for(const [pt,w] of (lost[i]||[]).slice(0,V?99:6)) console.log(`         -${Math.round(pt*10)/10} ${w}`);if((lost[i]||[]).length>(V?99:6)) console.log(`         ... ${(lost[i].length-6)} more (-v lists them)`)}
console.log(`Motion score: ${Math.round(total)}/100`);
})();
