// @ts-nocheck
// The readers behind Import a file, copied from the current app so both read files the same way: CSV column names to
// fields (index.html ALIAS, mapRows, splitAddress, toISO), and the Dignam CRM contact report, as a PDF or as text saved
// from Reapit (js/09 crmPdfRecords, crmExtra, pdfText). Kept as the current app wrote them; only the "what is it" pick is
// passed in (IMP.kind) instead of read from the page.
export const IMP = { kind: 'properties' };
function crmPdfRecords(txt){
  const HEADER=/Name\s+Details\s+Contact\s+Related\s+Contacts\s+Related\s+Properties\s+Requirements\s+Notes\s+Record\s+Details/i;
  const TAIL=/Last\s+Modified:\s*\d{1,2}\s+\w{3,9}\s+\d{4}/ig, PRINT=/Print this Page/ig;
  const FURN=/Printed by:|Print Date:|Detailed Contact Report|Marlowe Richards|\d{1,2}-\w{3}-\d{4}|Contact report is ready.*|Last\s+Contacted:\s*\S+(?:\s*\([^)]*\))?/ig;
  const ADDR=/\[Address\]:\s*([\s\S]+?)(?:\[Postal\]|\[E\]|\[M\]|\[H\]|\[W\]|Spouse:|\?:|Buyer:|For Sale:|For Lease:|Owner Occupier|Owner:|Tenant:|Last 3 notes|Comments:|Primary\s+Owner|First\s+Created|Full\s+Access|$)/i;
  const PHONE=/\[([MHW])\]:\s*(0\d[\d \-]{6,})/g, ws=s=>String(s||'').replace(/\s+/g,' ').trim();
  const addr=a=>{ a=ws(a); const parts=a.split(',').map(p=>p.trim()).filter(Boolean); if(parts.length<2) return null;
    const pc=(a.match(/\b(2\d{3})\b/)||[])[1]||''; const drop=new Set(['australia','nsw','act','qld','vic','wa','sa','tas','nt']);
    const core=parts.filter(p=>!drop.has(p.toLowerCase())&&!/^2\d{3}$/.test(p)); if(core.length<2) return null;
    let unit='',house='',street=core[0]; const suburb=core[1];
    const hm=core[0].match(/^\s*([0-9]+[A-Za-z]?(?:\/[0-9]+[A-Za-z]?)?|[0-9]+-[0-9]+)\s+(.+)/); if(hm){ house=hm[1]; street=hm[2].trim(); }
    if(house.includes('/')) [unit,house]=house.split('/');
    if(street.length<2||suburb.length<2||suburb.length>30||/\d/.test(suburb)) return null;
    return {unit,house_number:house,street,suburb,postcode:pc}; };
  const name=src=>{ let cut=0; for(const re of [TAIL,PRINT]){ re.lastIndex=0; let m; while((m=re.exec(src))) cut=Math.max(cut,m.index+m[0].length); }
    const h=[...src.matchAll(new RegExp(HEADER.source,'ig'))].pop(); if(h) cut=Math.max(cut,h.index+h[0].length);
    let s=ws(src.slice(cut).replace(FURN,' ')).split('(')[0].replace(/^[ ,\-]+|[ ,\-]+$/g,'');
    return s.length<2||s.length>55||!/[A-Za-z]/.test(s)?'':s; };
  const pieces=txt.split('Status:'), out=[], dnc=[];
  for(let k=0;k<pieces.length-1;k++){ let body=pieces[k+1]; const hb=body.search(HEADER); if(hb>=0) body=body.slice(0,hb);
    const ma=body.match(ADDR); if(!ma) continue; const ad=addr(ma[1]); if(!ad) continue;
    // every number with its kind (mobile first), and the rest of the report that used to be dropped (2 Dec)
    const ph=[]; for(const m of body.matchAll(PHONE)){ const d=m[2].replace(/\D/g,''); if(d.length>=8&&d.length<=10&&!ph.some(x=>x.d===d)) ph.push({d,k:{M:'mobile',H:'home',W:'work'}[m[1]]}); }
    ph.sort((a,b)=>(a.k!=='mobile')-(b.k!=='mobile'));
    // a contact marked Do Not Call in the CRM is never called: their numbers are kept off and added to the blocked numbers (2 Dec)
    if(/Do Not Call/i.test(body.split(/Contact\s+Classes:/i)[0])){ ph.forEach(p=>dnc.push(p.d)); ph.length=0; }
    const x=crmExtra(body), own=name(pieces[k]);
    const row={...ad,owner_name:own,phone:ph[0]?.d||'',phone2:ph[1]?.d||'',phone3:ph[2]?.d||'',phone_kind:ph[0]?.k||'',phone2_kind:ph[1]?.k||'',crm_flag:true,...x.fields};
    if(x.modified) row.contact_as_of=x.modified;
    const post=x.postal&&addr(x.postal), same=post&&post.house_number===ad.house_number&&post.street.toLowerCase()===ad.street.toLowerCase()&&post.suburb.toLowerCase()===ad.suburb.toLowerCase();
    if(post&&!same){ row.owner_address=ws(x.postal);
      // an owner who doesn't live here and lives locally: where they live is a home to prospect too
      if(/Owner Absentee/i.test(x.fields.crm_classes||'')&&/^25\d\d$/.test(post.postcode||'')) out.push({...post,owner_name:own,phone:row.phone,phone2:row.phone2,phone_kind:row.phone_kind,phone2_kind:row.phone2_kind,crm_flag:true,contact_as_of:row.contact_as_of,crm_modified:x.fields.crm_modified,crm_created:x.fields.crm_created,owner_email:x.fields.owner_email,crm_classes:'Lives here (owns '+[ad.unit&&ad.unit+'/',ad.house_number,' ',ad.street,', ',ad.suburb].join('').trim()+')'}); }
    out.push(row); }
  return {rows:out,records:pieces.length-1,dnc}; }
// the rest of a CRM report record: dates, classes, past appraisal prices, email, postal address, agent (2 Dec)
function crmExtra(body){ const ws=s=>String(s||'').replace(/\s+/g,' ').trim(), MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
  const day=s=>{ const m=String(s||'').match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})/); if(!m||!MON[m[2].toLowerCase()]) return ''; return `${m[3]}-${String(MON[m[2].toLowerCase()]).padStart(2,'0')}-${m[1].padStart(2,'0')}`; };
  const last=(re)=>{ let v=null; for(const m of body.matchAll(re)) v=m; return v; };
  const mod=last(/Last\s+Modified:\s*(\d{1,2}\s+\w{3,9}\s+\d{4})/g), cre=last(/First\s+Created:\s*(\d{1,2}\s+\w{3,9}\s+\d{4})/g);
  const cls=(body.match(/Contact\s+Classes:\s*([\s\S]+?)(?=\[|Related|Owner:|Prospective Vendor:|Comments:|Last 3 notes|Primary\s+Owner|$)/i)||[])[1];
  const apps=[...body.matchAll(/\(\s*Prospect\s*\|\s*(\d{4}-\d{2}-\d{2})\s*\|\s*\$\s*([\d,]+)\s*\)/g)].map(m=>({d:m[1],p:+m[2].replace(/,/g,'')})).filter(a=>a.p>0).sort((a,b)=>a.d<b.d?1:-1);
  const em=(body.match(/\[E\]:\s*([^\s\[]+@[^\s\[]+)/)||[])[1];
  const post=(body.match(/\[Postal\]:\s*([\s\S]+?)(?=\[|Spouse:|Owner|Prospective|Tenant:|Buyer:|Comments:|Last 3 notes|Primary\s+Owner|First\s+Created|Full\s+Access|$)/i)||[])[1];
  const ag=(body.match(/Primary\s+Owner:\s*([\s\S]+?)(?=\s*(?:Full\s+Access|First\s+Created|Last\s+Modified|$))/)||[])[1];
  const classes=cls?ws(cls).replace(/[;,]\s*$/,''):'';
  return { modified:day(mod&&mod[1]), postal:post?ws(post):'',
    fields:{ crm_modified:day(mod&&mod[1]), crm_created:day(cre&&cre[1]), crm_classes:classes, crm_vendor:/Prospective Vendor/i.test(classes)||apps.length>0,
      crm_appraisal_price:apps[0]?apps[0].p:'', crm_appraisal_date:apps[0]?apps[0].d:'', owner_email:em?em.replace(/[;,.]+$/,''):'', crm_agent:ag?ws(ag):'' } }; }
async function pdfText(pdfjs,data,onPage){ const doc=await pdfjs.getDocument({data}).promise; let t='';
  for(let p=1;p<=doc.numPages;p++){ const tc=await (await doc.getPage(p)).getTextContent();
    for(const it of tc.items){ t+=it.str+(it.hasEOL?'\n':''); } t+='\n'; onPage&&onPage(p,doc.numPages); } try{ await doc.destroy(); }catch(e){} return t; }
const ALIAS={
 unit:["unit","unit_number","unit_no","flat"],
 house_number:["house_number","street_number","street_no","number","house_no","st_no"],
 street:["street","street_name","road"],
 suburb:["suburb","locality","town","property_suburb"],
 postcode:["postcode","post_code","pcode","zip"],
 address:["address","street_address","property_address","full_address","site_address"],
 owner_name:["owner_name","owner","owners","owner_1","owner_1_name","owner1","owner_names","vendor","vendor_name","contact_name","name","full_name"],
 first_name:["first_name","firstname","given_name"],
 last_name:["last_name","surname","lastname","family_name"],
 phone:["phone","mobile","mobile_phone","owner_phone","phone_number","contact_number","mobile_number","home_phone","ph","contact_phone"],
 owner2_name:["owner_2","owner_2_name","owner2","owner2_name","owner_2_full_name","second_owner","co_owner","partner","partner_name","spouse","spouse_name","contact_2_name"],
 phone2:["phone_2","phone2","mobile_2","mobile2","owner_2_phone","owner_2_mobile","owner2_phone","second_phone","alt_phone","other_phone","partner_phone","partner_mobile","spouse_phone","contact_2_phone","work_phone","business_phone"],
 owner_address:["owner_address","mailing_address","postal_address","owner_postal_address"],
 bedrooms:["bedrooms","beds","bed","no_of_bedrooms","bedroom"],baths:["bathrooms","baths","bath","no_of_bathrooms","bathroom"],cars:["car_spaces","car_spaces_total","cars","car","carspaces","parking","garages","garage","lock_up_garages","car_parks"],
 land_area:["land_area","land_size","land_size_m2","area","land","lot_size"],
 last_sale_date:["last_sale_date","sale_date","last_sold_date","sold_date","contract_date","date_sold","last_sold"],
 last_sale_price:["last_sale_price","sale_price","last_sold_price","sold_price","price"],
 previous_sale_date:["previous_sale_date","prior_sale_date","second_last_sale_date"],
 is_landlord:["is_landlord","landlord","investor","owner_type","occupancy","owner_occupied"],
 crm_flag:["crm_flag","in_crm"],
 agency:["agency","selling_agency","sold_by_agency","last_agency"],agent:["agent","selling_agent","sold_by_agent","last_agent"],
 notice_date:["notice_date","date_of_notice","published","published_date"],
 solicitor:["solicitor","law_firm","applicant_solicitor"],
 event_date:["event_date","withdrawn_date","expired_date","date_withdrawn","off_market_date","listing_end_date"],
 registered:["registered","on_register","dncr","dncr_registered","status"]};
const keyOf=h=>h.trim().toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"");
function toISO(v){ v=(v||"").trim(); if(!v) return ""; let m;
  if((m=v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return `${m[1]}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}`;
  if((m=v.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/))){ let y=+m[3]; if(y<100) y+= y>40?1900:2000; return `${y}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`; }
  const M={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
  if((m=v.match(/^(\d{1,2})[\s\-]([A-Za-z]{3})[A-Za-z]*[\s\-](\d{2,4})$/))&&M[m[2].toLowerCase()]){ let y=+m[3]; if(y<100) y+= y>40?1900:2000; return `${y}-${String(M[m[2].toLowerCase()]).padStart(2,"0")}-${m[1].padStart(2,"0")}`; }
  return ""; }
const num=v=>{ const n=String(v||"").replace(/[^0-9.]/g,""); return n?n:""; };
function splitAddress(a){ a=a.replace(/\s+/g," ").trim(); const o={}; let m;
  if((m=a.match(/\b(\d{4})\s*$/))){ o.postcode=m[1]; a=a.slice(0,m.index).trim(); }
  a=a.replace(/[, ]+(NSW|N\.S\.W\.?)$/i,"").trim();
  let parts=a.split(",").map(x=>x.trim()).filter(Boolean);
  if(parts.length>1){ o.suburb=parts.pop(); a=parts.join(" "); }
  if((m=a.match(/^(?:(?:unit|u|apt|lot)\s*)?([0-9A-Za-z]+)\s*\/\s*([0-9]+[A-Za-z]?(?:-[0-9]+)?)\s+(.*)$/i))){ o.unit=m[1]; o.house_number=m[2]; o.street=m[3]; }
  else if((m=a.match(/^([0-9]+[A-Za-z]?(?:-[0-9]+[A-Za-z]?)?)\s+(.*)$/))){ o.house_number=m[1]; o.street=m[2]; }
  else o.street=a;
  if(!o.suburb && o.street){ const w=o.street.match(/^(.*\b(?:st|street|rd|road|ave|avenue|dr|drive|pde|parade|cres|crescent|pl|place|cl|close|ct|court|ln|lane|way|tce|terrace|hwy|highway|cct|circuit|gr|grove|blvd|boulevard))\s+(.+)$/i); if(w){ o.street=w[1]; o.suburb=w[2]; } }
  return o; }
function mapRows(rows){
  const heads=rows[0].map(keyOf), col={}, used=new Set();
  for(const [k,al] of Object.entries(ALIAS)){ const i=heads.findIndex((h,ix)=>!used.has(ix)&&al.includes(h)); if(i>=0){ col[k]=i; used.add(i);} }
  const out=[]; for(const r of rows.slice(1)){
    const g=k=>col[k]!==undefined?(r[col[k]]??"").trim():"";
    const o={unit:g("unit"),house_number:g("house_number"),street:g("street"),suburb:g("suburb"),postcode:g("postcode")};
    if(!o.street && g("address")) Object.assign(o, Object.fromEntries(Object.entries(splitAddress(g("address"))).filter(([k,v])=>v && !o[k])));
    o.owner_name=g("owner_name")||[g("first_name"),g("last_name")].filter(Boolean).join(" ");
    o.phone=g("phone"); o.owner_address=g("owner_address"); o.owner2_name=g("owner2_name");
    // a second owner's number: its own column, or any other phone column in the file
    o.phone2=g("phone2")||(()=>{ const ix=heads.findIndex((h,i)=>!used.has(i)&&ALIAS.phone.includes(h)); return ix>=0?(r[ix]??"").trim():""; })();
    if(o.phone2&&o.phone2.replace(/\D/g,"")===o.phone.replace(/\D/g,"")) o.phone2="";
    o.bedrooms=num(g("bedrooms")).split(".")[0]; o.baths=num(g("baths")).split(".")[0]; o.cars=num(g("cars")).split(".")[0]; o.land_area=num(g("land_area"));
    o.last_sale_date=toISO(g("last_sale_date")); o.last_sale_price=num(g("last_sale_price")); o.previous_sale_date=toISO(g("previous_sale_date"));
    const ll=g("is_landlord").toLowerCase(), llh=col.is_landlord!==undefined?heads[col.is_landlord]:"";
    o.is_landlord = llh==="owner_occupied" ? /^(n|no|false|0)$/.test(ll) : (/^(y|yes|true|1)$/.test(ll) || /invest|rent|tenant|non.?owner/.test(ll));
    if(!o.is_landlord && o.owner_address && o.street && !/^(po box|p\.o\.|locked bag|gpo)/i.test(o.owner_address.trim())){ const oa=o.owner_address.toLowerCase(), st=o.street.toLowerCase().split(" ")[0]; if(!(oa.includes(st) && (!o.house_number || oa.includes(o.house_number.toLowerCase())))) o.is_landlord=true; }
    o.crm_flag=/^(y|yes|true|1)$/i.test(g("crm_flag")) || IMP.kind==="crm";
    o.agency=g("agency")==="-"?"":g("agency"); o.agent=g("agent")==="-"?"":g("agent");
    o.notice_date=toISO(g("notice_date")); o.solicitor=g("solicitor"); o.event_date=toISO(g("event_date"));
    const rg=g("registered").toLowerCase(); o.registered=/^(y|yes|true|1|registered|on register|do not call)$/.test(rg);
    out.push(o); }
  return {out, col, heads};
}
export { crmPdfRecords, pdfText, mapRows };
