// Buyer enquiry lists from a Dignam "Detailed Contact Report" PDF (11 Dec, Marlowe's emails of 10 Dec).
// The report is a table whose cells wrap over many lines, so it is read by column position, one record per "Status:".
// Each buyer keeps their full name, every number, what they want and the CRM notes; buyers with no number are left out.
const FURN78=/^(Print this Page|Contact report is|ready for printing|Printed by:|Print Date:|Detailed Contact Report)$/;
function buyerReport78(pages){
  const COLS=['name','details','contact','rc','rp','req','notes','rec'];
  const ws=s=>String(s||'').replace(/\s+/g,' ').trim(), recs=[]; let cur=null;
  for(const its of pages){
    const head=its.find(i=>i.s==='Name'&&its.some(j=>j.s==='Details'&&Math.abs(j.y-i.y)<2)); if(!head){ if(cur) its.filter(i=>!FURN78.test(i.s)).forEach(i=>cur[col(i.x,cur.xs)].push(i.s)); continue; }
    const xs=COLS.map((c,k)=>{ const lab=['Name','Details','Contact','Related Contacts','Related Properties','Requirements','Notes','Record'][k]; const h=its.find(i=>i.s===lab&&Math.abs(i.y-head.y)<2); return h?h.x:null; });
    const body=its.filter(i=>i.y<head.y-12&&!FURN78.test(i.s)).sort((a,b)=>b.y-a.y||a.x-b.x);
    const st=body.filter(i=>col(i.x,xs)==='details'&&i.s==='Status:').map(i=>i.y), mine=st.map(()=>({xs,name:[],details:[],contact:[],rc:[],rp:[],req:[],notes:[],rec:[]}));
    // a line belongs to the record whose Status: is level with it or the nearest above it; lines above the first one carry on the record from the last page
    for(const i of body){ let k=-1; st.forEach((y,j)=>{ if(y>=i.y-2) k=j; }); const r=k>=0?mine[k]:cur; if(r) r[col(i.x,xs)].push(i.s); }
    recs.push(...mine); if(mine.length) cur=mine[mine.length-1];
  }
  function col(x,xs){ let k=0; xs.forEach((h,j)=>{ if(h!=null&&x>=h-6) k=j; }); return COLS[k]; }
  const out=[], skipped=[];
  for(const r of recs){
    const name=ws(r.name.join(' ')).replace(/\s*\([^)]*\)\s*$/,'').replace(/\s*\(.*$/,'').trim();
    const c=r.contact.join(' '), ph=[]; for(const m of c.matchAll(/\[([MHW])\]:\s*((?:\+?61|0)[\d ]{7,13}\d)/g)){ const d=m[2].replace(/\D/g,'').replace(/^61/,'0'); if(d.length>=8&&!ph.includes(d)) ph.push(d); }
    const em=(c.match(/\[E\]:\s*([^\s\[]+@[^\s\[]+)/)||[])[1]||'';
    const dnc=/Do Not Call/i.test(r.details.join(' ')+' '+r.name.join(' '));
    const note=notes78(r.notes.join(' '), r.req.join(' '), r.rp.join(' '));
    const row={name:name||'Name unknown',phone:ph.join(' / '),email:em,enquired_on:'',note,dnc};
    (ph.length&&!dnc?out:skipped).push(row); }
  return {rows:out,skipped};
}
function notes78(n,req,rp){ const ws=s=>String(s||'').replace(/\s+/g,' ').trim(), parts=[];
  const bought=[...ws(rp).matchAll(/Purchased:\s*#?\S*\s*-?\s*([^()]+?)\s*\(/g)].map(m=>m[1].trim());
  if(bought.length) parts.push('Bought '+bought.join(', '));
  const wants=ws(req).split(/(?=For Sale:|For Lease:)/).map(x=>x.trim()).filter(Boolean).map(x=>{
    const t=(x.match(/\(([^)]+)\)/)||[])[1]||'', sub=(x.match(/Suburbs:\s*(.+?)(?=Price:|Bed|Bath|Car|$)/)||[])[1]||'', pr=(x.match(/Price:\s*(.+)$/)||[])[1]||'';
    const lease=/For Lease/.test(x); return ws([lease?'Rent':'Buy',t,sub&&'in '+sub.trim(),pr&&pr.replace(/\s*-\s*/,' to ')].filter(Boolean).join(' ')); });
  n=ws(n); const com=(n.match(/Comments:\s*(.*?)(?=Last 3 notes:|$)/)||[])[1]; if(com&&ws(com)) parts.push('Comment: '+ws(com));
  const last=(n.match(/Last 3 notes:\s*(.*)$/)||[])[1]||'';
  for(const m of last.split(/(?=\b\d{1,2} [A-Z][a-z]{2} \d{4}:)/)){ const t=ws(m); if(!t||/system generated|Conflicting contact details/i.test(t)) continue;
    parts.push(t.replace(/\s*\(Added by:\s*([^)]+)\)/,' ($1)').replace(/\s+-\s*\(/,' (').replace(/:\s*/,': ')); }
  const w=[...new Set(wants)]; if(w.length) parts.push('Wants: '+w.join('; '));
  return parts.join('\n').slice(0,990); }
// pdf.js pages as {s,x,y}
async function buyerPdf78(f){ const p=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.min.mjs'); p.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs';
  const doc=await p.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise, pages=[];
  for(let n=1;n<=doc.numPages;n++){ const tc=await (await doc.getPage(n)).getTextContent(); pages.push(tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({s:i.str.trim(),x:i.transform[4],y:i.transform[5]}))); }
  return pages; }
if(typeof window!=='undefined'&&typeof window.impFile==='function'){
  window.impFile=(function(orig){ return async function(f){ if(!f) return; if(!(/\.pdf$/i.test(f.name)||f.type==='application/pdf')) return orig(f);
    $('#im_res').textContent='Reading…';
    try{ const pages=await buyerPdf78(f); const flat=pages.flat().map(i=>i.s).join(' ');
      if(!/Detailed Contact Report|Related Properties/.test(flat)) return orig(f);
      const r=buyerReport78(pages); S.imp=r.rows;
      $('#im_res').innerHTML=r.rows.length?`<b>${r.rows.length} buyers with a number</b>, notes included.${r.skipped.length?` ${r.skipped.length} with no number or marked Do Not Call left out.`:''} First one reads as ${esc(r.rows[0].name)}, ${esc(r.rows[0].phone)}.`:'No buyers with a phone number in that report.';
      $('#im_go').disabled=!r.rows.length; }catch(e){ $('#im_res').textContent="Couldn't read that file. "+e.message; } }; })(window.impFile);
}
if(typeof module!=='undefined') module.exports={buyerReport78};
