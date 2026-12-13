// Phone vs computer usability scorecard (HAY-14). Same screens, same rules, two devices:
//   1. Tap targets big enough for the pointer: a mouse needs 24px (WCAG 2.2 target size), a thumb needs 44px (Apple guidelines).
//      A control counts as big enough when its own box, or the row or card it sits in that does the same job, meets the bar.
//   2. Room between targets: a small target whose centre is closer than the bar to another target's centre (WCAG 2.5.8 spacing test).
//   3. Readable text: text under 12px.
//   4. Nothing cut off: words spilling out of a button, or a control past the screen edge.
//   5. No sideways page scroll.
// Score per device = the share of controls and text that pass, averaged over the five parts, out of 100.
// Usage: PW=/path/to/playwright node tools/with_server.js node tools/phone_audit.js [--list]
const {chromium}=require(process.env.PW||'playwright');
const STATES=[
 ['calls',"go('calls');setView('call')"],
 ['call list',"go('calls');S.view='list';S.lsub='Thirroul';render()"],
 ['call back sheet',"go('calls');setView('call');setTimeout(()=>document.querySelector('.bar2x button:nth-child(3)')?.click(),300)"],
 ['more sheet',"go('calls');setView('call');setTimeout(()=>[...document.querySelectorAll('.ends2 button,.pends2 button')].find(b=>/More/.test(b.getAttribute('aria-label')||b.textContent))?.click(),300)"],
 ['leads',"sideGo('leads')"],
 ['lead open',"sideGo('leads');setTimeout(()=>document.querySelector('.lt3:not(.h), .lead2, .g2 .r2')?.click(),400)"],
 ['add lead',"sideGo('leads');setTimeout(()=>document.querySelector('.hadd5, button[aria-label=Add]')?.click(),400)"],
 ['pipeline',"sideGo('board')"],
 ['appraisals',"sideGo('appraisal')"],
 ['listings',"sideGo('listed')"],
 ['card drops',"go('drops')"],
 ['messages',"go('messages')"],
 ['stats',"go('insights')"],
 ['settings',"go('settings')"],
 ['more menu',"go('calls');setTimeout(()=>[...document.querySelectorAll('.bnav button,.mnav button,nav button')].find(b=>/^\\s*More\\s*$/.test(b.textContent))?.click(),300)"],
];
function scan([bar,LIST]){
  const vw=innerWidth, vh=innerHeight, ov=document.getElementById('ov'), ovOn=!!(ov&&ov.classList.contains('show'));
  const ovR=ovOn?ov.getBoundingClientRect():null, docked=ovOn&&ovR.width<vw-4;
  const desc=a=>a.tagName.toLowerCase()+(a.id?'#'+a.id:'')+[...a.classList].slice(0,2).map(c=>'.'+c).join('');
  const label=e=>((e.getAttribute('aria-label')||e.textContent||e.placeholder||e.value||'').trim().replace(/\s+/g,' ').slice(0,24))||desc(e);
  const SEL='button,a[href],a[onclick],input:not([type=hidden]),select,textarea,[onclick],[role=button],summary,label[for]';
  const vis=e=>{ const r=e.getBoundingClientRect(); if(r.width<2||r.height<2) return null; const cs=getComputedStyle(e); if(cs.visibility==='hidden'||+cs.opacity===0||cs.pointerEvents==='none') return null;
    if(e.closest('[hidden],[aria-hidden="true"],.leaflet-container,#demobar')) return null; if(ovOn&&!docked&&!ov.contains(e)) return null;
    if(r.bottom<0||r.top>vh||r.right<0||r.left>vw) return null;
    // hidden inside a scroller that is scrolled away
    for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){ const s=getComputedStyle(a); if(s.overflowX==='visible'&&s.overflowY==='visible') continue; const ar=a.getBoundingClientRect(); if(r.bottom<=ar.top||r.top>=ar.bottom||r.right<=ar.left||r.left>=ar.right) return null; }
    const cx=Math.min(Math.max(r.left+r.width/2,0),vw-1), cy=Math.min(Math.max(r.top+r.height/2,0),vh-1), t=document.elementFromPoint(cx,cy);
    if(t&&t!==e&&!e.contains(t)&&!t.contains(e)&&!(t.closest&&t.closest('label')===e)) return null;   // under something else
    return r; };
  const all=[...document.querySelectorAll(SEL)].map(e=>({e,r:vis(e)})).filter(x=>x.r);
  // a control inside a bigger control (a chevron inside a row button) is reached through the bigger one
  const tg=all.filter(x=>!all.some(y=>y!==x&&y.e.contains(x.e)&&y.e.tagName!=='LABEL'&&Math.min(y.r.width,y.r.height)>=bar));
  const small=[], crowd=[];
  for(const x of tg){ const m=Math.min(x.r.width,x.r.height); if(m<bar-.5) small.push(label(x.e)+(LIST?' '+desc(x.e)+'<'+desc(x.e.parentElement):'')+' '+Math.round(x.r.width)+'x'+Math.round(x.r.height)); }
  for(const x of tg){ const m=Math.min(x.r.width,x.r.height); if(m>=bar-.5) continue; const cx=x.r.left+x.r.width/2, cy=x.r.top+x.r.height/2;
    const near=tg.find(y=>{ if(y===x||y.e.contains(x.e)||x.e.contains(y.e)) return false; const dx=Math.max(y.r.left-cx,0,cx-y.r.right), dy=Math.max(y.r.top-cy,0,cy-y.r.bottom); return Math.hypot(dx,dy)<bar/2; });
    if(near) crowd.push(label(x.e)+' next to '+label(near.e)); }
  // text
  let txt=0; const tiny=[]; const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let t;
  while((t=w.nextNode())){ if(!t.textContent.trim()) continue; const pe=t.parentElement; if(!pe||pe.closest('#demobar,script,style,.leaflet-container,[aria-hidden="true"]')) continue; if(!vis(pe)&&!all.length) continue;
    const r=pe.getBoundingClientRect(); if(r.width<1||r.bottom<0||r.top>vh) continue; const cs=getComputedStyle(pe); if(cs.visibility==='hidden'||cs.display==='none') continue; if(ovOn&&!docked&&!ov.contains(pe)) continue;
    txt++; const fs=parseFloat(cs.fontSize); if(fs<11.5) tiny.push(t.textContent.trim().slice(0,20)+' '+fs+'px'); }
  // cut off
  const cut=[];
  for(const x of tg){ const e=x.e, r=x.r; if(r.right>vw+1||r.left<-1){ cut.push(label(e)+' past the screen edge'); continue; }
    if(/INPUT|TEXTAREA|SELECT/.test(e.tagName)) continue; const tw=document.createTreeWalker(e,NodeFilter.SHOW_TEXT); let n;
    while((n=tw.nextNode())){ if(!n.textContent.trim()) continue; const pe=n.parentElement, ps=getComputedStyle(pe); if(ps.textOverflow==='ellipsis'||ps.display==='none'||ps.visibility==='hidden') continue;
      const rg=document.createRange(); rg.selectNodeContents(n); const tr=rg.getBoundingClientRect(); if(tr.width<1) continue;
      if(tr.left<r.left-1||tr.right>r.right+1){ cut.push(label(e)+' words spill out'); break; } } }
  const side=document.scrollingElement.scrollWidth>vw+1;
  return {targets:tg.length, small, crowd, txt, tiny:[...new Set(tiny)], cut:[...new Set(cut)], side}; }
(async()=>{ const b=await chromium.launch(); const list=process.argv.includes('--list'); const tot={};
  for(const [w,h,dev,bar] of [[1280,800,'computer',24],[390,844,'phone',44]]){ const T=tot[dev]={targets:0,small:0,crowd:0,txt:0,tiny:0,cut:0,side:0,screens:0};
    console.log(`\n${dev} ${w}x${h}, targets must be ${bar}px`); console.log('screen'.padEnd(18)+'targets  small  crowded  text<12  cut off  sideways');
    for(const [name,js] of STATES){ const ctx=await b.newContext({viewport:{width:w,height:h},isMobile:dev==='phone',hasTouch:dev==='phone'}); const p=await ctx.newPage();
      await p.route(/tile|arcgis|openstreetmap|unpkg|jsdelivr|routing|nsw\.gov|google/,r=>r.abort());
      await p.addInitScript(()=>{ const T=Date.parse('2026-11-23T10:30:00+11:00'),R=Date.now(),O=Date; Date.now=()=>T+(O.prototype.getTime.call(new O())-R); try{ localStorage.setItem('dp_hint6','1'); }catch{} });
      await p.goto('http://localhost:8765/index.html?old=1#demo'); await p.waitForTimeout(1300); await p.evaluate(js).catch(()=>{}); await p.waitForTimeout(1300);
      await p.addStyleTag({content:'*{animation:none!important;transition:none!important}#toast{display:none!important}'}); await p.waitForTimeout(150);
      const r=await p.evaluate(scan,[bar,list]); T.screens++; T.targets+=r.targets; T.small+=r.small.length; T.crowd+=r.crowd.length; T.txt+=r.txt; T.tiny+=r.tiny.length; T.cut+=r.cut.length; T.side+=r.side?1:0;
      console.log(name.padEnd(18)+String(r.targets).padStart(7)+String(r.small.length).padStart(7)+String(r.crowd.length).padStart(9)+String(r.tiny.length).padStart(9)+String(r.cut.length).padStart(9)+(r.side?'      yes':'       no'));
      if(list){ for(const k of ['small','crowd','tiny','cut']) if(r[k].length) console.log('   '+k+': '+r[k].join(' | ')); }
      await ctx.close(); }
    const pct=(bad,all)=>all?100*(1-bad/all):100;
    T.score=Math.round((pct(T.small,T.targets)+pct(T.crowd,T.targets)+pct(T.tiny,T.txt)+pct(T.cut,T.targets)+pct(T.side,T.screens))/5);
    console.log(`${dev}: ${T.small} of ${T.targets} targets too small, ${T.crowd} crowded, ${T.tiny} of ${T.txt} texts under 12px, ${T.cut} cut off, ${T.side} screens scroll sideways. Score ${T.score} / 100`); }
  await b.close(); })();
