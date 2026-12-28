// Serves the app on localhost:8765 only while one command runs, then stops it. No server is left running.
//   node tools/with_server.js node tools/screens.js /tmp/shots
const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const root=path.join(__dirname,'..'), types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webp':'image/webp','.mp4':'video/mp4','.json':'application/json','.webmanifest':'application/json'};
// the older checks were written for the old screens, so they open those unless LOOK=new; next_ checks choose for themselves
const app=path.join(root,'v2/index.html'), look=process.env.LOOK||(process.argv.join(' ').includes('tools/next_')?'':'old');
const srv=http.createServer((q,r)=>{ const u=decodeURIComponent(q.url.split('?')[0]), f=path.join(root,u==='/'?'index.html':u);
  if(!f.startsWith(root)){ r.statusCode=403; return r.end(); }
  fs.readFile(f,(e,d)=>{ if(e){ r.statusCode=404; return r.end(); } if(f===app&&look==='old') d=String(d).replace('<head>',"<head><script>if(!localStorage.dp_look2)localStorage.dp_look2='old'</script>"); r.setHeader('Content-Type',types[path.extname(f)]||'application/octet-stream'); r.end(d); }); });
srv.listen(8765,()=>{ const [cmd,...args]=process.argv.slice(2); const c=spawn(cmd,args,{stdio:'inherit',cwd:root}); c.on('exit',code=>{ srv.close(); process.exit(code??1); }); });
