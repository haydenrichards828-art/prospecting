// Taste gate: no screen may get worse than the saved baseline (docs/design/taste-baseline.json).
// Compares a fresh tools/gallery.js run with the baseline and fails on any screen that gained sentences, outline boxes or rounded corners,
// got more than 10 points emptier or more than 3 points more colourful, or got more AI look (gradients, soft shadows, ALL CAPS, arrows),
// more loose edges (over 2), more off grid spacing (over 3) or more icon sizes. New screens are listed, not failed.
//   node tools/taste_gate.js <gallery folder>             check
//   node tools/taste_gate.js <gallery folder> --save      make this run the new baseline (only after Hayden has seen the change)
const fs=require('fs'),path=require('path');const dir=process.argv[2]||'/tmp/gallery';const BASE=path.join(__dirname,'..','docs','design','taste-baseline.json');
const now=JSON.parse(fs.readFileSync(path.join(dir,'taste.json'),'utf8'));
if(process.argv.includes('--save')){const keep=now.map(({dev,n,colour,words,outline,round,empty,ai,loose,offgrid,icons})=>({dev,n,colour,words,outline,round,empty,ai,loose,offgrid,icons}));fs.writeFileSync(BASE,JSON.stringify(keep,null,1));console.log('baseline saved: '+keep.length+' screens');process.exit(0);}
const base=JSON.parse(fs.readFileSync(BASE,'utf8'));const key=r=>r.dev+' '+r.n;const B=new Map(base.map(r=>[key(r),r]));
const worse=[],fresh=[],better=[];
for(const r of now){const b=B.get(key(r));if(!b){fresh.push(key(r));if(r.order)worse.push(key(r)+': negative right of positive (hard rule): '+r.orderw);continue;}
 const w=[];if(r.words>b.words)w.push(`sentences ${b.words} to ${r.words}`);if(r.outline>b.outline)w.push(`outlines ${b.outline} to ${r.outline}`);if(r.round>b.round)w.push(`round corners ${b.round} to ${r.round}`);
 if(r.empty>b.empty+10)w.push(`empty ${b.empty}% to ${r.empty}%`);
 if(b.ai!=null&&r.ai>b.ai)w.push(`AI look ${b.ai} to ${r.ai} (${r.aiw})`);if(b.loose!=null&&r.loose>b.loose+2)w.push(`loose edges ${b.loose} to ${r.loose}`);
 if(b.offgrid!=null&&r.offgrid>b.offgrid+3)w.push(`off grid spacing ${b.offgrid} to ${r.offgrid}`);if(b.icons!=null&&r.icons>Math.max(b.icons,2))w.push(`icon sizes ${b.icons} to ${r.icons}`);if(r.colour>b.colour+3)w.push(`colour ${b.colour}% to ${r.colour}%`);
 if(r.order)w.push(`negative right of positive (hard rule: negatives left, positives right): ${r.orderw}`);
 if(w.length)worse.push(key(r)+': '+w.join(', '));else if(r.words<b.words||r.outline<b.outline||r.round<b.round||r.empty<b.empty-10)better.push(key(r));}
if(better.length)console.log('   better than the baseline: '+better.join(', ')+' (save a new baseline once Hayden has seen it)');
if(fresh.length)console.log('   new screens, not in the baseline yet: '+fresh.join(', '));
if(worse.length){console.log('   X worse than the baseline (see .github/lanes/taste.md and kit.html):\n     '+worse.join('\n     '));process.exit(1);}
console.log('   no screen got worse');
