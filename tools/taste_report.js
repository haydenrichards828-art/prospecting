// Nightly design report (.github/workflows/taste.yml): if the taste gate failed, open one Linear issue in team HAY listing the screens
// that got worse and the commits from the last day, so a regression never slips by unseen. No Area label, so no agent starts on it
// (Hayden, 11 Dec: "wait for me"). If a report is already open, it adds a comment instead of opening another.
//   node tools/taste_report.js <gate output file> <gallery folder>      DRY=1 prints the issue instead of sending it
const fs=require('fs'),cp=require('child_process');const [gateFile,dir]=process.argv.slice(2);
const gate=fs.readFileSync(gateFile,'utf8');const worse=gate.split('\n').filter(l=>/^\s{5}\S/.test(l)&&/ to /.test(l)).map(l=>l.trim());
if(!worse.length){console.log('no screen got worse, nothing to report');process.exit(0);}
const res=JSON.parse(fs.readFileSync(dir+'/taste.json','utf8'));const avg=k=>(res.reduce((a,r)=>a+(r[k]||0),0)/res.length).toFixed(1);
let log='';try{log=cp.execSync('git log --since="26 hours ago" --pretty="- %h %s"').toString().split('\n').map(l=>l.slice(0,140)).join('\n').trim();}catch(e){}
const run=process.env.RUN_URL||'';
const title=`Design check: ${worse.length} screen${worse.length===1?'':'s'} got worse`;
const body=`The nightly design check found screens that got worse than the saved baseline (docs/design/taste-baseline.json).

${worse.map(w=>'- '+w).join('\n')}

Averages tonight: sentences ${avg('words')}, outlines ${avg('outline')}, round corners ${avg('round')}, empty ${avg('empty')}%, AI look ${avg('ai')}, loose edges ${avg('loose')}.
${run?`Screenshots of every screen: ${run} (download "gallery", open index.html).\n`:''}
+++ Agent notes

Fix by moving the screen onto the kit (kit.html, kit.css, kit.js) and the rules in .github/lanes/taste.md, then rerun:
\`NOPOP=1 node tools/with_server.js node tools/gallery.js /tmp/g && node tools/taste_gate.js /tmp/g\`

Commits in the last day:
${log||'- none found'}

+++`;
if(process.env.DRY||!process.env.LINEAR_API_KEY){console.log((process.env.DRY?'':'No LINEAR_API_KEY, printing instead.\n\n')+title+'\n\n'+body);process.exit(0);}
const gql=async(query,variables)=>{const r=await fetch('https://api.linear.app/graphql',{method:'POST',headers:{'Content-Type':'application/json',Authorization:process.env.LINEAR_API_KEY},body:JSON.stringify({query,variables})});const j=await r.json();if(j.errors)throw new Error(JSON.stringify(j.errors));return j.data;};
(async()=>{const t=await gql('query{teams(filter:{key:{eq:"HAY"}}){nodes{id}}}');const teamId=t.teams.nodes[0].id;
 const open=await gql('query($id:ID){issues(filter:{team:{id:{eq:$id}},title:{startsWith:"Design check:"},state:{type:{nin:["completed","canceled"]}}},first:1){nodes{id identifier}}}',{id:teamId});
 const ex=open.issues.nodes[0];
 if(ex){await gql('mutation($id:String!,$b:String!){commentCreate(input:{issueId:$id,body:$b}){success}}',{id:ex.id,b:'**'+title+'**\n\n'+body});console.log('commented on '+ex.identifier);}
 else{const c=await gql('mutation($t:String!,$b:String!,$team:String!){issueCreate(input:{teamId:$team,title:$t,description:$b}){issue{identifier}}}',{t:title,b:body,team:teamId});console.log('opened '+c.issueCreate.issue.identifier);}
})().catch(e=>{console.error(e.message);process.exit(1)});
