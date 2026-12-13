// Pictures for Support, Reference (HAY-95): one real screen per topic, demo mode (made up people only).
// Usage: node tools/with_server.js node tools/ref_shots.js
// Writes media/ref/<topic>.webp (2x) and prints where each numbered box goes, as percent of the picture
// ([left, top, width, height]). Paste those into PICS in js/81-reference.js if a screen moved.
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'/usr/local/lib/node_modules','/opt/npm-tools/node_modules']}));
const fs=require('fs'),path=require('path');
const OUT=path.join(__dirname,'..','media','ref');fs.mkdirSync(OUT,{recursive:true});
// [topic, width, height, setup js, clip selector or [selector, most height], targets (selector, or ['text', exact text])]
const SHOTS=[
 ['calls',390,844,"go('calls');setView('call')",'.pcall2',['.pnum2','.pnote2','.pf2 .bar2x','.pf2 .ends2>button:nth-child(1)','.pf2 .ends2>button:nth-child(2)']],
 ['open',390,844,"go('calls');setView('list');setTimeout(async()=>{const id=(S.el||[])[0]?.id;S.ohSel=id;await openEList(id);setTimeout(()=>ohDial65(),600)},1000)",'.oh65',['.oh65 a.num2','.oh65 .note2','.oh65 .bar2x','.tx65b',['start','Open ']]],
 ['person',390,880,"sideGo('leads');setTimeout(()=>[...document.querySelectorAll('#main button')].find(b=>/Grace Holloway/.test(b.innerText))?.click(),1200)",'.sheet.lsheet',['.st70','.lcta','.fg40','textarea.lin','.fu4']],
 ['pipe',960,700,"sideGo('board')",['#main',290],[['col','Leads'],['col','Appraisals'],['col','Listings'],['text','Overdue'],['plus','Leads']]]];
const FIND=`([how,t])=>{const vis=[...document.querySelectorAll('#main *')].filter(e=>e.offsetParent&&e.getBoundingClientRect().width);
 if(how==='text') return vis.find(e=>e.children.length===0&&e.innerText.trim()===t);
 if(how==='start') return vis.find(e=>e.children.length===0&&e.innerText.trim().startsWith(t));
 const h=vis.filter(e=>e.innerText.trim()===t).pop(); if(!h) return null;
 let c=h; while(c.parentElement&&c.parentElement.getBoundingClientRect().height<300) c=c.parentElement;
 if(how==='plus') return [...c.querySelectorAll('button')].pop();
 return c; }`;
(async()=>{const b=await chromium.launch();const res={};
for(const [k,w,h,js,clip,targets] of SHOTS){
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});p.on('pageerror',e=>console.log('ERROR',k,e.message));
  await p.route(/tile|arcgis|openstreetmap|unpkg|jsdelivr|routing|nsw\.gov|google/,r=>r.abort());
  await p.addInitScript(()=>{Date.now=(()=>()=>Date.parse('2026-12-11T10:00:00+11:00'))();});
  await p.goto('http://localhost:8765/index.html?old=1#demo');await p.waitForTimeout(1500);await p.evaluate(js);await p.waitForTimeout(3000);
  await p.addStyleTag({content:'#demobar,.demobar{display:none!important}*{animation:none!important;transition:none!important;caret-color:transparent!important}'});
  const c=await p.evaluate(([s,mh])=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,Math.min(r.height,innerHeight-r.y,mh||1e4)]},typeof clip==='string'?[clip]:clip);
  const boxes=[];for(const t of targets){ const r=await p.evaluate(`(()=>{const e=typeof ${JSON.stringify(t)}==='string'?document.querySelector(${JSON.stringify(t)}):(${FIND})(${JSON.stringify(t)});if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()`);
    if(!r){console.log('MISSING',k,JSON.stringify(t));boxes.push(null);continue;}
    boxes.push([(r[0]-c[0])/c[2],(r[1]-c[1])/c[3],r[2]/c[2],r[3]/c[3]].map(v=>+(v*100).toFixed(1))); }
  const png=await p.screenshot({clip:{x:c[0],y:c[1],width:c[2],height:c[3]}});
  const webp=await p.evaluate(async b64=>{const i=new Image();i.src='data:image/png;base64,'+b64;await i.decode();const cv=document.createElement('canvas');cv.width=i.width;cv.height=i.height;cv.getContext('2d').drawImage(i,0,0);return cv.toDataURL('image/webp',0.82).split(',')[1];},png.toString('base64'));
  fs.writeFileSync(path.join(OUT,k+'.webp'),Buffer.from(webp,'base64'));res[k]={ratio:+(c[2]/c[3]).toFixed(3),boxes};await p.close();}
await b.close();console.log(JSON.stringify(res));})();
