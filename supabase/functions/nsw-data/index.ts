// Free NSW government data, all Creative Commons:
//   land  : land values (5 years), zoning and land area per property, NSW Spatial Services valuation map service.
//           Walks the area in small tiles, about 60 seconds per run, picks up where it left off, redoes it monthly.
//   planning : minimum lot size and heritage areas from the NSW planning maps (Wollongong), monthly.
//   bonds : median rents by postcode, bedrooms and dwelling type from NSW Fair Trading bond data, monthly.
//   cdc   : complying development certificates from the NSW Planning Portal, daily. {"from","to"} to backfill.
// Body: {"mode":"land"|"planning"|"cdc", ...}
import { createClient } from "npm:@supabase/supabase-js@2";
import * as XLSX from "npm:xlsx@0.18.5";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// The cron key is remembered, but read again when it doesn't match (it changes every quarter) (HAY-40)
let cronKey: string | null = null;
async function cronOk(req: Request) {
  const got = req.headers.get("x-cron-key") ?? "";
  if (!got) return false;
  if (cronKey && got === cronKey) return true;
  const { data } = await db.from("app_secrets").select("value").eq("name", "cron_key").maybeSingle(); cronKey = data?.value ?? null;
  return !!cronKey && got === cronKey;
}
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const log = (job: string, ok: boolean, detail: string) => db.from("run_log").insert({ job, ok, detail: detail.slice(0, 500) });
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const longDate = (s: string) => { const m = /^(\d{1,2}) (\w+) (\d{4})$/.exec((s ?? "").trim()); if (!m) return null; const i = MONTHS.indexOf(m[2]); return i < 0 ? null : `${m[3]}-${String(i + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`; };
const money = (s: string) => { const n = Number(String(s ?? "").replace(/[^0-9.]/g, "")); return n > 0 ? n : null; };
const area = (s: string) => { const m = /([\d.,]+)\s*(square metres|hectares)/i.exec(s ?? ""); if (!m) return null; const v = Number(m[1].replace(/,/g, "")); return /hect/i.test(m[2]) ? v * 10000 : v; };

// ---------- land values ----------
const VAL = "https://maps.six.nsw.gov.au/arcgis/rest/services/public/Valuation/MapServer";
const BOX = { x0: 150.70, y0: -34.61, x1: 150.97, y1: -34.24, step: 0.01 };
const NX = Math.round((BOX.x1 - BOX.x0) / BOX.step), NY = Math.round((BOX.y1 - BOX.y0) / BOX.step), TILES = NX * NY;
// deno-lint-ignore no-explicit-any
async function valQuery(layer: number, b: number[], depth: number, out: any[]) {
  const q = new URLSearchParams({ where: "1=1", geometry: b.map((v) => v.toFixed(5)).join(","), geometryType: "esriGeometryEnvelope", inSR: "4326",
    spatialRel: "esriSpatialRelIntersects", outFields: "propid,zone_desc,address,prop_area,val1_bd,val1_lv,val2_bd,val2_lv,val3_bd,val3_lv,val4_bd,val4_lv,val5_bd,val5_lv,Validity_d",
    returnGeometry: "false", f: "json" });
  const r = await fetch(`${VAL}/${layer}/query?${q}`);
  if (!r.ok) throw new Error(`Valuation map ${r.status}`);
  const j = await r.json();
  if (j.error) throw new Error(`Valuation map: ${j.error.message || j.error.code}`);
  if (j.exceededTransferLimit && depth < 5) {
    const [x0, y0, x1, y1] = b, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    for (const s of [[x0, y0, mx, my], [mx, y0, x1, my], [x0, my, mx, y1], [mx, my, x1, y1]]) await valQuery(layer, s, depth + 1, out);
    return;
  }
  for (const f of j.features ?? []) {
    const a = f.attributes ?? {};
    const addr = String(a.address ?? "").trim(), m = /^(.*?),\s*(.*?)\s+NSW\s+\d{4}$/.exec(addr);
    if (!a.propid || !m) continue;
    const left = m[1].trim(), sp = left.indexOf(" ");
    const lv = [1, 2, 3, 4, 5].map((i) => ({ d: longDate(a[`val${i}_bd`]), v: money(a[`val${i}_lv`]) })).filter((x) => x.d && x.v);
    out.push({ propid: a.propid, address: addr, house_number: sp > 0 ? left.slice(0, sp) : "", street: sp > 0 ? left.slice(sp + 1) : left,
      suburb: m[2].trim(), zone: a.zone_desc ?? "", area_m2: area(a.prop_area), lv, validity: longDate(a.Validity_d) });
  }
}
async function runLand(started: number) {
  const { data: st } = await db.from("job_state").select("value").eq("name", "nsw_land").maybeSingle();
  let s = st?.value ?? { next: 0, done_at: null, rows: 0 };
  if (s.done_at) {
    if (Date.now() - Date.parse(s.done_at) < 30 * 864e5) return { skipped: "up to date" };
    s = { next: 0, done_at: null, rows: 0 };
  }
  let n = 0;
  while (s.next < TILES && Date.now() - started < 60e3) {
    const ix = s.next % NX, iy = Math.floor(s.next / NX);
    const b = [BOX.x0 + ix * BOX.step, BOX.y0 + iy * BOX.step, BOX.x0 + (ix + 1) * BOX.step, BOX.y0 + (iy + 1) * BOX.step];
    // deno-lint-ignore no-explicit-any
    const rows: any[] = [];
    for (const layer of [5, 6]) await valQuery(layer, b, 0, rows);
    const uniq = [...new Map(rows.map((r) => [r.propid, r])).values()];
    for (let i = 0; i < uniq.length; i += 400) {
      const { error } = await db.rpc("nsw_land_upsert", { rows: uniq.slice(i, i + 400) });
      if (error) throw new Error(error.message);
    }
    n += uniq.length; s.rows += uniq.length; s.next++;
    await db.from("job_state").upsert({ name: "nsw_land", value: s, updated_at: new Date().toISOString() }); // save after every tile
  }
  if (s.next >= TILES) {
    s.done_at = new Date().toISOString();
    const { count } = await db.from("nsw_land").select("propid", { count: "exact", head: true }).not("property_id", "is", null);
    await log("land_values", true, `Land values refreshed: ${s.rows} lots read, ${count ?? 0} linked to homes in the app`);
  }
  await db.from("job_state").upsert({ name: "nsw_land", value: s, updated_at: new Date().toISOString() });
  return { tiles_done: s.next, of: TILES, rows_this_run: n };
}

// ---------- planning maps ----------
const EPI = "https://mapprod3.environment.nsw.gov.au/arcgis/rest/services/Planning/EPI_Primary_Planning_Layers/MapServer";
async function epiLayer(id: number, fields: string) {
  // deno-lint-ignore no-explicit-any
  const feats: any[] = [];
  for (let offset = 0; offset < 50000; offset += 2000) {
    const q = new URLSearchParams({ where: "LGA_NAME='WOLLONGONG'", outFields: fields, returnGeometry: "true", outSR: "4326",
      resultOffset: String(offset), resultRecordCount: "2000", f: "geojson" });
    const r = await fetch(`${EPI}/${id}/query?${q}`);
    if (!r.ok) throw new Error(`Planning map ${r.status}`);
    const j = await r.json();
    if (j.error) throw new Error(`Planning map: ${j.error.message || j.error.code}`);
    feats.push(...(j.features ?? []));
    if (!(j.exceededTransferLimit || j.properties?.exceededTransferLimit) || !(j.features ?? []).length) break;
  }
  return feats;
}
async function runPlanning() {
  const lots = await epiLayer(4, "SYM_CODE,LAY_CLASS,LOT_SIZE,UNITS");
  const her = await epiLayer(0, "H_ID,H_NAME,SIG,LAY_CLASS");
  // deno-lint-ignore no-explicit-any
  const lotRows = lots.map((f: any) => ({ code: f.properties?.SYM_CODE, label: f.properties?.LAY_CLASS,
    lot_size: f.properties?.UNITS === "ha" ? Number(f.properties?.LOT_SIZE) * 10000 : f.properties?.LOT_SIZE, geom: f.geometry ? JSON.stringify(f.geometry) : null }));
  // deno-lint-ignore no-explicit-any
  const herRows = her.map((f: any) => ({ code: f.properties?.H_ID, label: f.properties?.H_NAME || f.properties?.LAY_CLASS, lot_size: null, geom: f.geometry ? JSON.stringify(f.geometry) : null }));
  if (!lotRows.length) throw new Error("Planning map returned no lot size areas");
  for (const [layer, rows] of [["lot_size", lotRows], ["heritage", herRows]] as const) {
    for (let i = 0; i < rows.length; i += 100) {
      const { error } = await db.rpc("planning_load", { p_layer: layer, rows: rows.slice(i, i + 100), p_replace: i === 0 });
      if (error) throw new Error(error.message);
    }
  }
  const { data: n, error } = await db.rpc("planning_refresh");
  if (error) throw new Error(error.message);
  await log("planning_maps", true, `${lotRows.length} lot size areas and ${herRows.length} heritage items loaded, ${n} homes checked`);
  return { lot_areas: lotRows.length, heritage: herRows.length, homes: n };
}

// ---------- complying development certificates ----------
const CDC = "https://api.apps1.nsw.gov.au/eplanning/data/v0/OnlineCDC";
const ymd = (d: Date) => d.toISOString().slice(0, 10);
// deno-lint-ignore no-explicit-any
async function runCdc(b: any, started: number) {
  const to = b.to ?? ymd(new Date()), from = b.from ?? ymd(new Date(Date.now() - (Number(b.days) || 3) * 864e5));
  let page = 1, pages = 1, n = 0;
  while (page <= pages && Date.now() - started < 120e3) {
    const r = await fetch(CDC, { headers: { PageSize: "500", PageNumber: String(page),
      filters: JSON.stringify({ filters: { CouncilName: ["Wollongong City Council"], ApplicationLastUpdatedFrom: from, ApplicationLastUpdatedTo: to } }) } });
    if (!r.ok) throw new Error(`CDC feed returned ${r.status}`);
    const j = await r.json();
    pages = j.TotalPages ?? 1;
    // deno-lint-ignore no-explicit-any
    const rows = (j.Application ?? []).flatMap((a: any) => {
      const l = (a.Location ?? [])[0]; if (!l?.StreetName) return [];
      return [{ pan: a.PlanningPortalApplicationNumber, address: l.FullAddress, house_number: String(l.StreetNumber1 ?? "").trim(),
        street: [l.StreetName, l.StreetType].filter(Boolean).join(" "), suburb: String(l.Suburb ?? "").trim(),
        lodgement_date: a.LodgementDate ?? "", determination_date: a.DeterminationDate ?? "", status: a.ApplicationStatus ?? "",
        // deno-lint-ignore no-explicit-any
        dev_types: (a.DevelopmentType ?? []).map((t: any) => t.DevelopmentType).join("; "), new_dwellings: a.NumberOfNewDwellings ?? "", cost: a.CostOfDevelopment ?? "" }];
    });
    if (rows.length) { const { data, error } = await db.rpc("import_cdcs", { rows }); if (error) throw new Error(error.message); n += data as number; }
    page++;
  }
  await log("cdc_import", true, `${from} to ${to}: ${n} certificates${page <= pages ? ` (stopped at page ${page - 1} of ${pages}, rest next run)` : ""}`);
  return { from, to, n };
}


// ---------- rental bonds (rent by postcode, bedrooms and dwelling type) ----------
const BOND_PAGE = "https://www.nsw.gov.au/housing-and-construction/rental-forms-surveys-and-data/rental-bond-data";
async function runBonds(count: number) {
  const html = await (await fetch(BOND_PAGE)).text();
  const links = [...html.matchAll(/href="([^"]*rentalbond_lodgements_([a-z]+)_(\d{4})\.xlsx)"/gi)];
  if (!links.length) throw new Error("No rental bond files found on the Fair Trading page");
  const done: string[] = [];
  for (const [, path, mon, yr] of links.slice(0, count)) {
    const month = `${yr}-${String(MONTHS.findIndex((m) => m.toLowerCase() === mon.toLowerCase()) + 1).padStart(2, "0")}-01`;
    const { data: have } = await db.from("rent_stats").select("month").eq("month", month).limit(1);
    if (have?.length) continue;
    const buf = new Uint8Array(await (await fetch(new URL(path, BOND_PAGE).toString())).arrayBuffer());
    const wb = XLSX.read(buf, { type: "array" });
    // deno-lint-ignore no-explicit-any
    const rows: any[][] = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true });
    const hi = rows.findIndex((r) => r.some((c) => /postcode/i.test(String(c))));
    if (hi < 0) throw new Error(`Rental bond file ${month} has no Postcode column`);
    const h = rows[hi].map((c) => String(c ?? "").toLowerCase());
    const col = (re: RegExp) => h.findIndex((c) => re.test(c));
    const cP = col(/postcode/), cT = col(/dwelling/), cB = col(/bedroom/), cR = col(/rent/);
    const groups = new Map<string, number[]>();
    for (const r of rows.slice(hi + 1)) {
      const pc = String(r[cP] ?? "").trim(); if (!/^25[0-3]\d$/.test(pc)) continue; // Illawarra postcodes
      const rent = Number(r[cR]); if (!(rent > 50 && rent < 5000)) continue;
      const k = `${pc}|${String(r[cT] ?? "").trim()}|${String(r[cB] ?? "").trim()}`;
      (groups.get(k) ?? groups.set(k, []).get(k)!).push(rent);
    }
    const out = [...groups.entries()].map(([k, v]) => { const [postcode, dwelling, bedrooms] = k.split("|"); v.sort((a, b) => a - b);
      return { month, postcode, dwelling, bedrooms, n: v.length, median_rent: v[Math.floor(v.length / 2)] }; });
    if (out.length) { const { error } = await db.from("rent_stats").upsert(out, { onConflict: "month,postcode,dwelling,bedrooms" }); if (error) throw new Error(error.message); }
    done.push(`${month.slice(0, 7)} (${out.reduce((a, x) => a + x.n, 0)} bonds)`);
    break; // one spreadsheet per run keeps it inside the CPU limit; {"count":n} looks back n months for one missing
  }
  if (done.length) await log("rent_bonds", true, `Rents loaded: ${done.join(", ")}`);
  return { loaded: done };
}

Deno.serve(async (req) => {
  if (!(await cronOk(req))) return new Response("Forbidden", { status: 403 });
  const b = await req.json().catch(() => ({}));
  const started = Date.now(), mode = b.mode ?? "land";
  const job = mode === "land" ? "land_values" : mode === "planning" ? "planning_maps" : mode === "bonds" ? "rent_bonds" : "cdc_import";
  try {
    if (mode === "land") return json(await runLand(started));
    if (mode === "planning") return json(await runPlanning());
    if (mode === "cdc") return json(await runCdc(b, started));
    if (mode === "bonds") return json(await runBonds(Number(b.count) || 1));
    return json({ error: "unknown mode" }, 400);
  } catch (e) {
    await log(job, false, (e as Error).message);
    return json({ ok: false, error: (e as Error).message }, 500);
  }
});
