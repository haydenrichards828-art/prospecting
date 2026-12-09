// ================= Alive (HAY-62, 9 Dec): small moments that show the app heard you =================
// Same rules as 10-feel.js: 300ms or less, only movement and fading, nothing waits on an animation, all off with reduce motion.
// 1 result buttons push in, 2 numbers count up (Stats) and bump (calls today), 3 Stats blocks fill in, 4 swipe a phone pop up down to close,
// 5 copy address turns into a green tick, 6 a list rises in row by row when you open it. The next person sliding in and rows folding away are in 10-feel.js.
(function(){
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease=t=>1-Math.pow(1-t,3);
const replay=(e,c)=>{ e.classList.remove(c); void e.offsetWidth; e.classList.add(c); e.addEventListener('animationend',()=>e.classList.remove(c),{once:true}); };

// ---- 1. Result buttons: push in under the finger, then a quick spring back with the icon ----
document.addEventListener('pointerup',e=>{ const b=e.target.closest&&e.target.closest('.bar2x button'); if(b&&!RM()) replay(b,'push64'); },true);

// ---- 2. Numbers: count up on Stats, bump on the calls today count ----
const num=t=>+String(t).replace(/[^\d.-]/g,'')||0;
function roll(el,from,to){ if(RM()||from===to||!el.firstChild||el.firstChild.nodeType!==3) return; const tn=el.firstChild, t0=performance.now(), d=Math.abs(to-from)>3?300:200;
  const f=now=>{ if(!tn.isConnected) return; const p=Math.min(1,(now-t0)/d); tn.nodeValue=Math.round(from+(to-from)*ease(p)).toLocaleString('en-AU'); if(p<1) requestAnimationFrame(f); };
  tn.nodeValue=from.toLocaleString('en-AU'); requestAnimationFrame(f); }
let st={};   // last Stats numbers shown, by label, so switching Week to Month rolls from the old number
if(typeof st9Paint==='function') window.st9Paint=st9Paint=(function(o){ return function(d,...a){ const r=o.call(this,d,...a); try{
  const m=document.querySelector('#main .s9'); if(!m) return r; const next={};
  m.querySelectorAll('.rs9>div').forEach(c=>{ const k=(c.querySelector('span')||{}).textContent, b=c.querySelector('b'); if(!k||!b) return; const v=num(b.firstChild&&b.firstChild.nodeValue); next[k]=v; roll(b,st[k]??0,v); });
  st=next; fillDots(d); }catch(e){} return r; }; })(st9Paint);
// ---- 3. Stats: the call blocks fill in, in order, over 300ms ----
function fillDots(d){ if(RM()||typeof st9Dots!=='function'||!d) return; const N=d.calls||0, n=Math.max(d.goal||0,N,1); if(!N||n>3000) return;
  const K=(typeof ST9_K!=='undefined'?ST9_K:[]).map(x=>x[0]), mix=d.mix||{}, t0=performance.now(), c=document.getElementById('dots9');
  const f=now=>{ if(!c||!c.isConnected) return; const p=Math.min(1,(now-t0)/300); let left=Math.round(N*ease(p)); const m={};
    for(const k of K){ const v=Math.min(mix[k]||0,left); m[k]=v; left-=v; } st9Dots({...d,mix:m}); if(p<1) requestAnimationFrame(f); };
  requestAnimationFrame(f); }
if(typeof window.drawProg==='function') window.drawProg=(function(o){ return function(...a){
  const S2=['#tstats','#pstats'], old=S2.map(s=>[...document.querySelectorAll(s+' b')].map(b=>b.textContent)); const r=o.apply(this,a);
  try{ if(!RM()) S2.forEach((s,j)=>{ const bs=[...document.querySelectorAll(s+' b')];
    if(bs.length===old[j].length) bs.forEach((b,i)=>{ const was=old[j][i]; if(was==null||!/^\d/.test(b.textContent)) return; const a1=num(was), b1=num(b.textContent); if(b1>a1){ replay(b,'bump64'); if(b1-a1>1) roll(b,a1,b1); } }); }); }catch(e){}
  return r; }; })(window.drawProg);

// ---- 4. Phone pop ups: drag down to close; the pop up follows the finger and springs back if you let go early ----
let drag=null;
document.addEventListener('touchstart',e=>{ const sh=document.getElementById('sheet'), ov=document.getElementById('ov');
  if(innerWidth>=900||!sh||!ov||!ov.classList.contains('show')||!sh.contains(e.target)||e.touches.length>1) return;
  const r=sh.getBoundingClientRect(); if(r.bottom<innerHeight-2) return;   // only the sheet docked to the bottom
  const y=e.touches[0].clientY, top=y-r.top<64;   // the handle and the title bar always drag; the rest only when scrolled to the top
  const sc=e.target.closest('.sb2,textarea,[contenteditable],input,.hm9')||sh;
  if(!top&&(sh.scrollTop>0||(sc!==sh&&sc.scrollTop>0)||/TEXTAREA|INPUT|SELECT/.test(e.target.tagName))) return;
  drag={sh,y0:y,x0:e.touches[0].clientX,dy:0,t:performance.now(),v:0,on:false,top}; },{passive:true,capture:true});
document.addEventListener('touchmove',e=>{ if(!drag) return; const t=e.touches[0], dy=t.clientY-drag.y0, dx=t.clientX-drag.x0;
  if(!drag.on){ if(Math.abs(dx)>Math.abs(dy)||dy<6){ if(dy<-4||Math.abs(dx)>8) drag=null; return; } drag.on=true; drag.sh.classList.add('drag64'); }
  if(e.cancelable) e.preventDefault(); const now=performance.now(), d=Math.max(0,dy); drag.v=(d-drag.dy)/Math.max(1,now-drag.t); drag.t=now; drag.dy=d;
  drag.sh.style.transform=`translateY(${d}px)`; },{passive:false,capture:true});
const end=()=>{ if(!drag) return; const g=drag; drag=null; if(!g.on) return; const sh=g.sh, h=sh.offsetHeight;
  if(g.dy>Math.min(120,h*.3)||g.v>.6){ try{ (window.requestClose8&&document.querySelector('#sheet .sh2 button[onclick^="requestClose8"]')?requestClose8:closeOv)(); }catch(e){ closeOv(); }
    requestAnimationFrame(()=>{ sh.classList.remove('drag64'); sh.style.transform=''; }); return; }
  sh.classList.remove('drag64'); sh.classList.add('back64'); void sh.offsetWidth; sh.style.transform='';
  setTimeout(()=>sh.classList.remove('back64'),220); };
document.addEventListener('touchend',end,true); document.addEventListener('touchcancel',end,true);

// ---- 5. Copy address: the copy icon turns into a green tick for a moment ----
if(typeof copyAddr==='function') window.copyAddr=copyAddr=(function(o){ return async function(id,...a){ const r=await o.call(this,id,...a);
  try{ document.querySelectorAll(`[onclick="copyAddr(${id})"] .cpl`).forEach(c=>{ if(c.dataset.ic64) return; c.dataset.ic64=c.innerHTML; c.innerHTML=ic2('check',c.querySelector('svg')?.getAttribute('width')||16); c.classList.add('done64');
    setTimeout(()=>{ if(c.isConnected){ c.innerHTML=c.dataset.ic64; c.classList.remove('done64'); } delete c.dataset.ic64; },1200); }); }catch(e){}
  return r; }; })(copyAddr);

// ---- 6. Opening a list: the first rows rise in one after another (under 300ms in all) ----
const ROWS='.lg3,.lt3:not(.h),.pt3:not(.h),.lead2,.card.lead,.cd3,.r2[onclick],.cv15,.ch15';
const here=()=>S.tab+'|'+(S.pst||'')+'|'+(S.view||'');
let last=null;
if(typeof window.render==='function') window.render=(function(o){ return function(...a){ const r=o.apply(this,a); try{ const w=here();
  if(w!==last){ last=w; if(!RM()&&!(S.tab==='calls'&&S.view!=='list')) requestAnimationFrame(()=>{ if(here()!==w) return;
    const rows=[...document.querySelectorAll('#main '+ROWS.split(',').join(',#main '))].filter(e=>e.offsetParent&&e.getBoundingClientRect().top<innerHeight).slice(0,8);
    rows.forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:180,delay:i*15,easing:'cubic-bezier(.2,.8,.2,1)',fill:'backwards'})); }); } }catch(e){} return r; }; })(window.render);
})();
