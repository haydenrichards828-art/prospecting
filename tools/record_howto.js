// Records the How to videos in demo mode (made up people only), one per guide in HOW43 (js/51-support.js).
// Usage: node tools/with_server.js node tools/record_howto.js [guide ...]
// Writes media/howto/<guide>.mp4 (1280 by 800, H.264). Needs ffmpeg and Playwright.
// Each flow runs to its result (the popup, what to press, and what happens after), with a caption for each step
// that matches the written steps. Map pictures come from the screenshot cache (see tools/news_shots/shoot.py);
// a map with nothing cached is left blank.
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'/opt/npm-tools/node_modules']}));
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFileSync}=require('child_process');
const ROOT=path.join(__dirname,'..'),OUT='/tmp/howto-raw',CACHE=process.env.NEWS_CACHE||'/tmp/news_cache',LIB='/tmp/libs/node_modules/';
const W=1280,H=800;
const LIBMAP={'leaflet@1.9.4/dist/':'leaflet/dist/','leaflet.heat@0.2.0/dist/':'leaflet.heat/dist/','maplibre-gl@4.7.1/dist/':'maplibre-gl/dist/','qrcode-generator@1.4.4/':'qrcode-generator/'};
// pointer, click ring and caption, drawn into the page so they show in the recording
const INIT=`(()=>{const add=()=>{if(document.getElementById('fc'))return;
const st=document.createElement('style');st.textContent='#demobar{display:none!important}'+
'#fc{position:fixed;z-index:2147483647;left:-40px;top:-40px;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:rgba(255,255,255,.9);border:2px solid #2563eb;box-shadow:0 2px 8px rgba(0,0,0,.5);pointer-events:none;transition:transform .12s}'+
'.fr{position:fixed;z-index:2147483646;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid #60a5fa;pointer-events:none;animation:fr .6s ease-out forwards}@keyframes fr{from{transform:scale(.3);opacity:1}to{transform:scale(1.4);opacity:0}}'+
'#cap{position:fixed;z-index:2147483645;left:50%;bottom:22px;transform:translateX(-50%) translateY(12px);opacity:0;max-width:760px;display:flex;align-items:center;gap:12px;padding:12px 20px 12px 12px;border-radius:14px;background:rgba(12,15,20,.94);border:1px solid #3a4250;box-shadow:0 12px 40px rgba(0,0,0,.6);color:#f2f4f7;font:600 17px/1.35 Inter,system-ui,sans-serif;transition:opacity .25s,transform .25s;pointer-events:none}'+
'#cap.on{opacity:1;transform:translateX(-50%)}#cap.top{bottom:auto;top:14px}#cap b{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#2563eb;font-size:15px}';
document.head.appendChild(st);const c=document.createElement('div');c.id='fc';document.body.appendChild(c);
const k=document.createElement('div');k.id='cap';document.body.appendChild(k);
addEventListener('mousemove',e=>{c.style.left=e.clientX+'px';c.style.top=e.clientY+'px'},true);
addEventListener('mousedown',e=>{c.style.transform='scale(.7)';const r=document.createElement('div');r.className='fr';r.style.left=e.clientX+'px';r.style.top=e.clientY+'px';document.body.appendChild(r);setTimeout(()=>r.remove(),700)},true);
addEventListener('mouseup',()=>{c.style.transform=''},true)};
if(document.body)add();else addEventListener('DOMContentLoaded',add)})()`;
async function route(r){ const u=r.request().url();
  if(u.startsWith('http://localhost:8765')) return r.continue();
  if(u.includes('unpkg.com/')){ const p=u.split('unpkg.com/')[1].split('?')[0];
    for(const [k,v] of Object.entries(LIBMAP)) if(p.startsWith(k)){ const f=LIB+v+p.slice(k.length);
      if(fs.existsSync(f)) return r.fulfill({status:200,body:fs.readFileSync(f),contentType:f.endsWith('.css')?'text/css':'application/javascript'}); } }
  const f=path.join(CACHE,crypto.createHash('sha1').update(u).digest('hex'));
  if(fs.existsSync(f)) return r.fulfill({status:200,body:fs.readFileSync(f),headers:{'content-type':fs.existsSync(f+'.type')?fs.readFileSync(f+'.type','utf8'):'application/octet-stream','access-control-allow-origin':'*'}});
  return r.abort(); }

async function guide(b,name,fn){
  fs.rmSync(OUT+'/'+name,{recursive:true,force:true});
  const ctx=await b.newContext({viewport:{width:W,height:H},colorScheme:'dark',recordVideo:{dir:OUT+'/'+name,size:{width:W,height:H}}});
  await ctx.route('**/*',route); await ctx.addInitScript(INIT);
  const t0=Date.now(); const p=await ctx.newPage(); p.on('pageerror',e=>console.log('  err',name,e.message.slice(0,90)));
  p.on('dialog',d=>d.dismiss().catch(()=>{}));
  await p.goto('http://localhost:8765/index.html#demo'); await p.waitForTimeout(6500);   // the demo settles, and reloads once
  await p.mouse.move(W/2,H/2); await p.waitForTimeout(300);
  const start=(Date.now()-t0)/1000;
  const vis=l=>l.filter({visible:true}).first();
  const h={p,
    wait:ms=>p.waitForTimeout(ms),
    // a visible button, link or row whose text contains t (sel narrows it)
    btn:(t,sel='button,a,[role=button],[role=tab],[onclick],label')=>vis(p.locator(sel,{hasText:t})),
    css:s=>vis(p.locator(s)),
    async say(n,text,where){ await p.evaluate(([n,t,w])=>{const k=document.getElementById('cap');k.classList.remove('on');
      setTimeout(()=>{k.innerHTML=(n?'<b>'+n+'</b>':'')+'<span>'+t+'</span>';k.classList.toggle('top',w!=='bottom');k.classList.add('on')},180)},[n,text,where||'']); await p.waitForTimeout(950); },
    async hide(){ await p.evaluate(()=>document.getElementById('cap').classList.remove('on')); },
    async to(loc){ const l=typeof loc==='string'?h.css(loc):loc; await l.scrollIntoViewIfNeeded({timeout:4000}).catch(()=>{});
      const bx=await l.boundingBox({timeout:4000}); if(!bx) throw new Error('not found: '+loc);
      await p.mouse.move(bx.x+bx.width/2,bx.y+bx.height/2,{steps:16}); await p.waitForTimeout(320); return bx; },
    async click(loc,after=1000){ await h.to(loc); await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); await p.waitForTimeout(after); },
    async type(s){ for(const ch of s){ await p.keyboard.type(ch); await p.waitForTimeout(45); } await p.waitForTimeout(400); },
    js:(f,a)=>p.evaluate(f,a),
    nav:async t=>h.click(h.btn(t,'nav button,nav a,.si2,aside button'),1300)};
  let ok=true; try{ await fn(h); await p.waitForTimeout(1800); }catch(e){ ok=false; console.log('  step failed',name,e.message.slice(0,160)); await p.screenshot({path:OUT+'/'+name+'-fail.png'}).catch(()=>{}); }
  const vid=p.video(); await ctx.close(); const raw=await vid.path();
  if(!ok) return console.log('skipped',name);
  const out=path.join(ROOT,'media/howto',name+'.mp4');
  execFileSync('ffmpeg',['-v','error','-y','-ss',String(start),'-i',raw,'-c:v','libx264','-preset','slow','-crf','27','-pix_fmt','yuv420p','-movflags','+faststart','-an',out]);
  console.log('done',name,(fs.statSync(out).size/1024|0)+' KB');
}
const esc=h=>h.p.keyboard.press('Escape');
const calls=async h=>{ await h.nav('Calls'); if(!(await h.p.locator('a.num2').count())){ await h.click(h.btn('Start calling'),1300); } };
const G={
 'make-calls':async h=>{
   await h.say(1,'Open Calls. The first person on today\'s list is ready'); await calls(h);
   await h.say(2,'Tap the number to ring them'); await h.to('a.num2'); await h.wait(900);
   await h.say(3,'Type notes while you talk'); await h.click('textarea.note2',400); await h.type('Thinking of selling in spring');
   await h.say(4,'Tap what happened. No answer saves it and brings up the next person'); await h.click(h.btn('No answer','.bar2x button'),1800);
   await h.say(5,'Not selling works the same way'); await h.click(h.btn('Not selling','.bar2x button'),1800);
   await h.say(6,'Skip moves on without saving anything'); await h.click(h.btn('Skip','.ends2 button'),1500); },
 'call-back':async h=>{ await calls(h);
   await h.say(1,'On the call screen, tap Call back'); await h.click(h.btn('Call back','.bar2x button'),1200);
   await h.say(2,'Pick when to ring them'); for(const t of ['Tomorrow 5pm','Next week']) await h.to(h.btn(t));
   await h.click(h.btn('Tomorrow 10am'),1500);
   await h.say(3,'It\'s saved and the next person comes up. They come back on your list at that time'); await h.wait(1400);
   await h.say(4,'For any other time, tap Call back, then Pick a day and time'); await h.click(h.btn('Call back','.bar2x button'),900); await h.click(h.btn('Pick a day and time'),1200);
   await h.click(h.btn('Save call back'),1500);
   await h.say(5,'See every call back under Settings, Booked call backs'); await h.nav('Settings'); await h.click(h.btn('Booked call backs'),1800); },
 'log-a-lead':async h=>{ await calls(h);
   await h.say(1,'When they might sell, tap Lead'); await h.click(h.btn('Lead','.bar2x button'),1500);
   await h.say(2,'They\'re added to Leads with a follow up in a week'); await h.wait(800);
   await h.say(3,'Tap When to move and pick one'); await h.click(h.btn('When to move'),800); await h.click(h.btn('1 to 3 months'),1000);
   await h.say(4,'Tap Why sell, type the reason and tap Save'); await h.click(h.btn('Why sell'),800); await h.type('Downsizing'); await h.click(h.btn('Save'),1000);
   await h.say(5,'Add a note about the call'); await h.click(h.css('input[placeholder="What did they say?"],textarea[placeholder="What did they say?"]'),400); await h.type('Wants an appraisal after Christmas'); await h.p.keyboard.press('Enter'); await h.wait(700);
   await h.say(6,'Change the follow up if you need to, then close it and keep calling'); await h.click(h.btn('1 month'),1000); await h.click(h.css('[aria-label="Close"]'),1300); },
 'book-appraisal':async h=>{ await calls(h);
   await h.say(1,'When they want a price, tap Appraisal'); await h.click(h.btn('Appraisal','.bar2x button'),1200);
   await h.say(2,'Pick a time. Pick a day and time has the rest'); await h.to(h.btn('Pick a day and time')); await h.click(h.btn('Saturday 10am'),1600);
   await h.say(3,'A confirmation text is ready. Check it and pick when to send it'); await h.to(h.css('textarea')); await h.to(h.btn('Tomorrow','button')); await h.to(h.btn('Now','button'));
   await h.say(4,'Tap Open in Messages to send it'); await h.click(h.btn('Open in Messages','button'),1800);
   await h.say(5,'It\'s booked. Find it under Pipeline, Appraisals'); await h.nav('Pipeline'); await h.click(h.btn('Appraisals','aside button,aside a,nav button,nav a'),1600); },
 'appraisal-result':async h=>{
   await h.say(1,'Open Pipeline, then Appraisals'); await h.nav('Pipeline'); await h.click(h.btn('Appraisals','aside button,aside a,nav button,nav a'),1500);
   await h.say(2,'After the appraisal, tap how it went: Listed with us, Another agency or Lost'); await h.to(h.btn('Another agency')); await h.to(h.btn('Lost','button')); await h.click(h.btn('Listed with us','button'),1100);
   await h.say(3,'Check it and tap Yes, listed'); await h.click(h.btn('Yes, listed','button'),1500);
   await h.say(4,'It moves to Listings'); await h.click(h.btn('Listings','aside button,aside a,nav button,nav a'),1600); },
 'text-them':async h=>{ await calls(h);
   await h.say(1,'On the call screen, tap More, then Text them'); await h.click(h.btn('More','.ends2 button'),900); await h.click(h.btn('Text them'),1100);
   await h.say(2,'Pick a message, or write your own'); await h.to(h.btn('Just checking in')); await h.click(h.btn('Recent sales on their street'),1200);
   await h.say(3,'Send it with WhatsApp, or Copy it into your texts'); await h.to(h.btn('WhatsApp')); await h.click(h.btn('Copy'),1300);
   await h.say(4,'Send a template later picks a time for it. Refer them sends them to someone you work with'); await h.to(h.btn('Send a template later')); await h.to(h.btn('Refer them')); await h.wait(600); },
 'wrong-number':async h=>{ await calls(h);
   await h.say(1,'Wrong person, or they\'ve moved? Tap More, then Something is wrong'); await h.click(h.btn('More','.ends2 button'),900); await h.click(h.btn('Something is wrong'),1100);
   await h.say(2,'Pick what is wrong: sold, rented, listed, or names wrong'); for(const t of ['Sold recently','Rented, other agency']) await h.to(h.btn(t));
   await h.click(h.btn('Names wrong'),1500);
   await h.say(3,'They come off the list until it\'s fixed, and the next person comes up'); await h.wait(1200);
   await h.say(4,'No number, or a dead one? Tap iD4me to copy the address and look them up'); await h.to(h.btn('iD4me')); await h.wait(1400); },
 'do-not-call':async h=>{ await calls(h);
   await h.say(1,'Only when they ask. Tap More, then Do not call'); await h.click(h.btn('More','.ends2 button'),900); await h.click(h.btn('Do not call'),1100);
   await h.say(2,'Tap Do not call again to confirm. The number never comes back'); await h.click(h.css('[role=dialog] button.danger, .sheet2 button.danger, button:text-is("Do not call")'),1600);
   await h.say(3,'Took someone off by mistake? Settings, Taken off the list, Bring back'); await h.nav('Settings'); await h.click(h.btn('Taken off the list'),1300); await h.click(h.btn('Bring back','button'),1600); },
 'call-lists':async h=>{ await h.nav('Calls');
   await h.say(1,'Tap List to see every call sheet'); await h.click(h.btn('List','header button,.top2 button,button'),1400);
   await h.say(2,'Pick a sheet, like Landlords. Each person shows their last result'); await h.click(h.btn('Landlords'),1700);
   await h.say(3,'Tap Start calling to work through it'); await h.click(h.btn('Start calling'),1700);
   await h.say(4,'New call sheet makes one around an address or from open home enquiries'); await h.click(h.btn('List','header button,.top2 button,button'),1200); await h.click(h.btn('New call sheet'),1300); await h.to(h.btn('Around an address')); await h.wait(800); },
 'pipeline':async h=>{
   await h.say(1,'Open Pipeline, then Leads. Overdue follow ups are at the top'); await h.nav('Pipeline'); await h.click(h.btn('Leads','aside button,aside a,nav button,nav a'),1500);
   await h.say(2,'Tap a lead to open it. The green button rings them'); await h.to(h.css('.lt3:not(.h) a.call, .lt3:not(.h) button.cl, a[href^="tel:"]')).catch(()=>{}); await h.click(h.btn('Sam Carter'),1500);
   await h.say(3,'Add a note after you talk'); await h.click(h.css('input[placeholder="Add a note"],textarea[placeholder="Add a note"]'),400); await h.type('Called, still looking in Balgownie'); await h.p.keyboard.press('Enter'); await h.wait(700);
   await h.say(4,'Pick the next follow up. It moves down the list'); await h.click(h.btn('1 week'),1300);
   await h.say(5,'The ⋯ menu has the rest: status, edit, refer, hand over'); await h.click(h.css('button.ldots2, [aria-label="More options"]'),1500); },
 'hand-over':async h=>{
   await h.say(1,'Open the lead, tap ⋯, then Hand over to another team'); await h.nav('Pipeline'); await h.click(h.btn('Leads','aside button,aside a,nav button,nav a'),1200); await h.click(h.btn('Sam Carter'),1200);
   await h.click(h.css('button.ldots2, [aria-label="More options"]'),900); await h.click(h.btn('Hand over to another team'),1300);
   await h.say(2,'Pick why. The right team and who is next up are chosen for you'); await h.click(h.btn('Needs to buy first'),1300);
   await h.say(3,'The brief is filled in from the lead. Check it and add a note'); await h.click(h.css('textarea'),400); await h.type('Ready to look this weekend');
   await h.say(4,'Tap Hand to buyer team'); await h.click(h.btn('Hand to'),1800);
   await h.say(5,'It shows in their queue under Messages, Handovers'); await h.nav('Messages'); await h.click(h.btn('Handovers','button'),1600);
   await h.say(6,'Handed out shows the ones you passed on, and when each is taken'); await h.click(h.btn('Handed out','button'),1800); },
 'buyers':async h=>{
   await h.say(1,'Open Pipeline, Leads, then Properties'); await h.nav('Pipeline'); await h.click(h.btn('Leads','aside button,aside a,nav button,nav a'),1200); await h.click(h.btn('Properties'),1400);
   await h.say(2,'Green means a buyer lead matches that home. Ring them about it'); await h.to(h.btn('1 buyer to call')); await h.wait(900);
   await h.say(3,'Tap Filters to match a buyer\'s brief'); await h.click(h.btn('Filters'),1100);
   await h.say(4,'Pick price, beds, features or any words, then show the homes'); await h.click(h.css('[role=dialog] button:text-is("3+"), .sheet2 button:text-is("3+")'),700); await h.click(h.btn('Garage'),700); await h.click(h.p.locator('button',{hasText:/^Show \d+ homes?/}).filter({visible:true}).first(),1600); },
 'plan-walk':async h=>{
   await h.say(1,'Open Card drops and tap Plan a walk'); await h.nav('Card drops'); await h.wait(800); await h.click(h.btn('Plan a walk'),1300);
   await h.say(2,'Around a home uses a recent sale, an open home or any address'); await h.to(h.btn('A suburb')); await h.click(h.btn('12 Ocean Street'),1800);
   await h.say(3,'Slide to choose how far to go. The letterbox count updates'); const s=h.css('input[type=range]'); const bx=await h.to(s); await h.p.mouse.down(); await h.p.mouse.move(bx.x+bx.width*.62,bx.y+bx.height/2,{steps:25}); await h.p.mouse.up(); await h.wait(900);
   await h.say(4,'Tap Plan the walk'); await h.click(h.btn('Plan the walk'),2600);
   await h.say(5,'Start at the green pin. Tap Dropped on each street as you finish it'); await h.click(h.btn('Dropped'),1300); await h.click(h.btn('Dropped'),1500); },
 'messages':async h=>{
   await h.say(1,'Open Messages. Needs you has what needs a reply'); await h.nav('Messages');
   await h.say(2,'Tap a chat to open it'); await h.click(h.btn('Tom Reid'),1300);
   await h.say(3,'Type your reply and send it. Replying clears it from Needs you'); await h.click(h.css('[placeholder="Type a message"]'),400); await h.type('No problem, how about Friday at 10?'); await h.p.keyboard.press('Enter'); await h.wait(1500);
   await h.say(4,'Nothing to say back? Open it and tap the tick to mark it done'); await h.click(h.btn('Josh'),1200); await h.click(h.css('button[title="Mark done"]'),1500); },
 'find-anyone':async h=>{
   await h.say(1,'Type a name, number or address in Search everything'); await h.click(h.css('.tsearch input, input.tsearch'),400); await h.type('Sarah Mitchell'); await h.wait(900);
   await h.say(2,'Results come as you type. Tap one to open it'); await h.click(h.p.locator('.srow',{hasText:'Austinmer'}).first(),1600);
   await h.say(3,'Ring the number, text them, or make them a lead'); await h.to(h.css('[role=dialog] a[href^="tel:"], .sheet2 a[href^="tel:"]')).catch(()=>{}); const ml=h.css('button[onclick^="searchMakeLead"]'); await h.to(ml.locator('xpath=..').locator('button').first()); await h.to(ml);
   await h.say(4,'Call sheet around here lists everyone with a number nearby'); await h.to(ml.locator('xpath=../..').locator('button',{hasText:'Call sheet around here'})); await h.wait(900); },
 'undo':async h=>{ await calls(h);
   await h.say(1,'Tapped the wrong result? Look for Undo at the bottom'); await h.click(h.btn('No answer','.bar2x button'),900);
   await h.say(2,'Tap Undo within a few seconds to put it back'); await h.click(h.btn('Undo'),1600);
   await h.say(3,'You\'re back on the same person'); await h.wait(900); },
 'report':async h=>{
   await h.say(1,'Open Support, then Report a problem'); await h.nav('Support'); await h.click(h.btn('Report a problem'),1200);
   await h.say(2,'Say what went wrong, and add detail if it helps'); await h.click('#tt43',300); await h.type('Map is slow to load'); await h.click('#wh43',300); await h.type('On Card drops, about 10 seconds on my phone');
   await h.say(3,'Drop in a screenshot, and set where it happened'); await h.to('.dr43, .at43'); await h.click(h.p.locator('.chs43 button').nth(1),800); await h.click(h.p.locator('#mn43 button',{hasText:'Card drops'}).first(),900);
   await h.say(4,'Send it. Replies show beside your report'); await h.click('#sd43',1800); }};
const ORDER=Object.keys(G);
(async()=>{ const b=await chromium.launch({executablePath:fs.existsSync('/usr/bin/google-chrome')?'/usr/bin/google-chrome':undefined,args:['--no-sandbox']});
  const only=process.argv.slice(2); for(const n of ORDER) if(!only.length||only.includes(n)) await guide(b,n,G[n]);
  await b.close(); })();
module.exports={ORDER};
