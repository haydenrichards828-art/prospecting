// Records the How to videos in demo mode (made up people only). Run via tools/with_server.js.
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd()]}));
// Usage: node tools/with_server.js node tools/record_howto.js [guide]. Then convert each webm to media/howto/<guide>.mp4 with ffmpeg (-ss 1.9, libx264 -crf 28, yuv420p, faststart).
const OUT='/tmp/howto-raw';
const CURSOR=`(()=>{const add=()=>{if(document.getElementById('fc'))return;const c=document.createElement('div');c.id='fc';
c.style.cssText='position:fixed;z-index:2147483647;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(255,255,255,.85);border:2px solid #2563eb;pointer-events:none;transition:transform .12s';
document.body.appendChild(c);addEventListener('mousemove',e=>{c.style.left=e.clientX+'px';c.style.top=e.clientY+'px'},true);
addEventListener('mousedown',()=>{c.style.transform='scale(.7)'},true);addEventListener('mouseup',()=>{c.style.transform=''},true)};
if(document.body)add();else addEventListener('DOMContentLoaded',add)})()`;
const W=1024,H=640;
async function guide(b,name,fn){
  const ctx=await b.newContext({viewport:{width:W,height:H},recordVideo:{dir:OUT+'/'+name,size:{width:W,height:H}}});
  await ctx.route(/tile\.|arcgis|openstreetmap|openfreemap|unpkg|jsdelivr|nsw\.gov|google/,r=>r.abort());
  await ctx.addInitScript(CURSOR);
  const p=await ctx.newPage(); p.on('pageerror',e=>console.log('  err',name,e.message.slice(0,80)));
  p.on('dialog',d=>d.dismiss());
  await p.goto('http://localhost:8765/index.html#demo'); await p.waitForTimeout(1800);
  await p.evaluate(()=>{const t=document.querySelector('.demo-bar,#demobar');});
  await p.mouse.move(512,320);
  const h={p,
    wait:ms=>p.waitForTimeout(ms),
    async to(loc){ const l=typeof loc==='string'?p.locator(loc).first():loc.first(); await l.scrollIntoViewIfNeeded({timeout:3000}).catch(()=>{}); const bx=await l.boundingBox({timeout:3000}); if(!bx) throw new Error('no box '+loc); await p.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2,{steps:22}); await p.waitForTimeout(350); return bx; },
    async click(loc){ await h.to(loc); await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); await p.waitForTimeout(900); },
    text:(t,sel='button,a,[role=button]')=>p.locator(sel,{hasText:t}),
    async type(s){ for(const ch of s){ await p.keyboard.type(ch); await p.waitForTimeout(55);} await p.waitForTimeout(500); },
    js:(f,a)=>p.evaluate(f,a)};
  try{ await fn(h); }catch(e){ console.log('  step failed',name,e.message.slice(0,120)); }
  await p.waitForTimeout(1200); await ctx.close(); console.log('done',name);
}
const callOpen=async h=>{ await h.js(()=>go('calls')); await h.wait(900); if(!(await h.p.locator('a.num2').count())){ if(await h.p.locator('.lg3').count()) await h.click('.lg3'); else await h.p.keyboard.press('Enter'); } await h.wait(700); };
(async()=>{const b=await chromium.launch();
const only=process.argv[2];
const G={
 'make-calls':async h=>{ await callOpen(h);
   await h.to('a.num2'); await h.wait(700); await h.click('textarea.note2'); await h.type('Thinking of selling in spring');
   await h.click(h.text('No answer','.bar2x button')); await h.wait(800); await h.to(h.text('Skip','.ends2 button')); await h.to(h.text('More','.ends2 button')); },
 'call-back':async h=>{ await callOpen(h); await h.click(h.text('Call back','.bar2x button')); await h.wait(1500); const o=h.p.locator('.pop2 button, .sheet2 button, [role=dialog] button'); if(await o.count()) await h.to(o.nth(1)); await h.wait(1200); },
 'wrong-number':async h=>{ await callOpen(h); await h.to('a.num2'); await h.wait(500); const id=h.text('iD4me'); if(await id.count()) await h.to(id); await h.click(h.text('More','.ends2 button')); await h.wait(600); const w=h.text('Wrong number'); if(await w.count()) await h.to(w); await h.wait(1200); await h.p.keyboard.press('Escape'); },
 'pipeline':async h=>{ await h.click(h.text('Pipeline','.si2,nav button,nav a')); await h.wait(700); await h.click(h.text('Leads','.si2,nav button,nav a')); await h.wait(900); await h.to('.lt3:not(.h) a.call, .lt3:not(.h) button.cl').catch(()=>{}); await h.click('.lt3:not(.h) .n3'); await h.wait(1200); const m=h.p.locator('button.ldots2'); if(await m.count()) await h.click(m.last()); await h.wait(1300); },
 'hand-over':async h=>{ await h.js(()=>sideGo('leads')); await h.wait(900); await h.click('.lt3:not(.h) .n3'); await h.wait(1100); const m=h.p.locator('button.ldots2'); if(await m.count()) await h.click(m.last()); await h.wait(700); const o=h.text('Hand over'); if(await o.count()) await h.click(o); await h.wait(1500); const r=h.p.locator('[role=dialog] button, .sheet2 button'); if(await r.count()>2) await h.click(r.nth(1)); await h.wait(1500); },
 'messages':async h=>{ await h.click(h.text('Messages','.si2,nav button,nav a')); await h.wait(1000); await h.click('.wr15'); await h.wait(1200); const r=h.p.locator('.wr15'); if(await r.count()>3) await h.click(r.nth(3)); await h.wait(1200); },
 'card-drops':async h=>{ await h.js(()=>{try{localStorage.setItem('dvw5','list')}catch(e){}}); await h.click(h.text('Card drops','.si2,nav button,nav a')); await h.wait(900); const li=h.text('List','.seg button,.seg2 button'); if(await li.count()) await h.click(li); await h.wait(700); await h.to('.dr16'); await h.click('.dr16 .dc16'); await h.click('.sfi16 input, input.sfi16, .sfi16'); await h.type('Thir'); await h.wait(600); const s=h.p.locator('.sfc16'); if(await s.count()) await h.click(s.first()); await h.wait(1200); },
 'find-anyone':async h=>{ await h.click('.tsearch input, input.tsearch, .tsearch'); await h.type('Sarah'); await h.wait(1500); },
 'undo':async h=>{ await callOpen(h); await h.click(h.text('No answer','.bar2x button')); await h.wait(500); const u=h.text('Undo'); if(await u.count()) await h.click(u.first()); await h.wait(1500); },
 'do-not-call':async h=>{ await callOpen(h); await h.click(h.text('More','.ends2 button')); await h.wait(700); const d=h.text('Do not call'); if(await d.count()) await h.to(d.first()); await h.wait(1500); await h.p.keyboard.press('Escape'); }};
for(const [n,f] of Object.entries(G)) if(!only||only===n) await guide(b,n,f);
await b.close();})();
