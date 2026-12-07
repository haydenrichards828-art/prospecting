// Loads every address in our suburbs (units included) from the NSW Spatial Services address points,
// and the residential zones (R1 to R5, RU5) from the NSW land zoning map. Matching to properties runs in the
// database (nsw_addr_match, pg_cron). Resumable: each run works ~90s and saves its place. Refreshes monthly.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ADDR = "https://portal.spatial.nsw.gov.au/server/rest/services/NSW_Geocoded_Addressing_Theme/FeatureServer/1/query";
const ZONE = "https://mapprod3.environment.nsw.gov.au/arcgis/rest/services/Planning/EPI_Primary_Planning_Layers/MapServer/2/query";
const BOX = "150.80,-34.47,150.99,-34.22"; // Wollongong CBD north to Coledale, with margin
const RES = ["R1", "R2", "R3", "R4", "R5", "RU5"];
const BUDGET = 90_000, PAGE = 1000;

// The cron key is remembered, but read again when it doesn't match (it changes every quarter) (HAY-40)
let cronKey: string | null = null;
async function cronOk(req: Request) {
  const got = req.headers.get("x-cron-key") ?? "";
  if (!got) return false;
  if (cronKey && got === cronKey) return true;
  const { data } = await db.from("app_secrets").select("value").eq("name", "cron_key").maybeSingle(); cronKey = data?.value ?? null;
  return !!cronKey && got === cronKey;
}
const log = (ok: boolean, detail: string) => db.from("run_log").insert({ job: "address_load", ok, detail: detail.slice(0, 500) });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
// deno-lint-ignore no-explicit-any
async function getJson(u: URL, timeout = 45_000): Promise<any> {
  for (let t = 0; t < 3; t++) {
    const r = await fetch(u, { headers: { "User-Agent": "Prospect (Dignam)" }, signal: AbortSignal.timeout(timeout) }).catch(() => null);
    if (r?.ok) { const j = await r.json().catch(() => null); if (j && !j.error) return j; if (j?.error) throw new Error(j.error.message || String(j.error.code)); }
    await sleep(1500 * (t + 1));
  }
  throw new Error(`no response from ${u.host}`);
}

async function loadZoning() {
  // deno-lint-ignore no-explicit-any
  const rows: any[] = [];
  for (let off = 0; off < 40000; off += 1000) {
    const u = new URL(ZONE);
    u.search = new URLSearchParams({ where: `SYM_CODE IN (${RES.map((c) => `'${c}'`).join(",")})`, geometry: BOX, geometryType: "esriGeometryEnvelope",
      inSR: "4326", spatialRel: "esriSpatialRelIntersects", outFields: "SYM_CODE,LAY_CLASS", outSR: "4326", returnGeometry: "true",
      orderByFields: "OBJECTID", resultOffset: String(off), resultRecordCount: "1000", f: "geojson" }).toString();
    const j = await getJson(u, 60_000);
    const f = j.features ?? [];
    // deno-lint-ignore no-explicit-any
    rows.push(...f.filter((x: any) => x.geometry).map((x: any) => ({ code: x.properties?.SYM_CODE, label: x.properties?.LAY_CLASS, lot_size: null, geom: JSON.stringify(x.geometry) })));
    if (f.length < 1000 && !(j.exceededTransferLimit || j.properties?.exceededTransferLimit)) break;
  }
  if (!rows.length) throw new Error("zoning map returned no residential zones");
  for (let i = 0; i < rows.length; i += 100) {
    const { error } = await db.rpc("planning_load", { p_layer: "zoning", rows: rows.slice(i, i + 100), p_replace: i === 0 });
    if (error) throw new Error(error.message);
  }
  return rows.length;
}

async function page(sub: string, off: number) {
  const u = new URL(ADDR);
  u.search = new URLSearchParams({ where: `address like '% ${sub.replace(/'/g, "''")}'`, outFields: "gurasid,address,housenumber",
    outSR: "4326", returnGeometry: "true", orderByFields: "rid", resultOffset: String(off), resultRecordCount: String(PAGE), f: "json" }).toString();
  const j = await getJson(u);
  // deno-lint-ignore no-explicit-any
  const rows = (j.features ?? []).filter((f: any) => f.geometry && f.attributes?.address)
    // deno-lint-ignore no-explicit-any
    .map((f: any) => ({ g: f.attributes.gurasid, a: String(f.attributes.address), h: f.attributes.housenumber ?? "", x: f.geometry.x, y: f.geometry.y }));
  return { rows, more: !!j.exceededTransferLimit || (j.features ?? []).length === PAGE };
}

Deno.serve(async (req) => {
  if (!(await cronOk(req))) return new Response("Forbidden", { status: 403 });
  const t0 = Date.now(), b = await req.json().catch(() => ({}));
  try {
    const { data: st } = await db.from("job_state").select("value").eq("name", "address_load").maybeSingle();
    const s = st?.value ?? { zoning_at: null, cycle_at: null };
    const save = () => db.from("job_state").upsert({ name: "address_load", value: s, updated_at: new Date().toISOString() });
    // new monthly cycle: reload zoning, re-read every suburb
    if (b.restart || !s.cycle_at || Date.now() - Date.parse(s.cycle_at) > 30 * 864e5) {
      const n = await loadZoning();
      await db.from("territory_suburbs").update({ offset_n: 0, done_at: null, claimed_at: null }).neq("suburb", "");
      s.zoning_at = s.cycle_at = new Date().toISOString(); s.zone_polys = n; s.finished = false; await save();
      await log(true, `zoning loaded: ${n} residential zone areas; reading addresses`);
    }
    let pts = 0; const done: string[] = [];
    while (Date.now() - t0 < BUDGET) {
      const { data: next } = await db.from("territory_suburbs").select("suburb,offset_n,points").is("done_at", null).order("suburb").limit(1).maybeSingle();
      if (!next) break;
      let off = next.offset_n, n = next.points, fin = false;
      while (Date.now() - t0 < BUDGET) {
        const { rows, more } = await page(next.suburb, off);
        if (rows.length) { const { data, error } = await db.rpc("nsw_addr_ingest", { sub: next.suburb, p: rows }); if (error) throw new Error(error.message); n += Number(data) || 0; pts += rows.length; }
        off += PAGE;
        if (!more || !rows.length) { fin = true; break; }
        await db.from("territory_suburbs").update({ offset_n: off, points: n, claimed_at: new Date().toISOString() }).eq("suburb", next.suburb);
      }
      await db.from("territory_suburbs").update({ offset_n: off, points: n, done_at: fin ? new Date().toISOString() : null }).eq("suburb", next.suburb);
      if (fin) done.push(`${next.suburb} ${n}`); else break;
    }
    const { count: left } = await db.from("territory_suburbs").select("suburb", { count: "exact", head: true }).is("done_at", null);
    if (pts || done.length) await log(true, `${pts} address points read${done.length ? `; finished ${done.join(", ")}` : ""}; ${left} suburbs to go`);
    if (!left && !s.finished) { s.finished = true; await save(); await log(true, "all suburbs read; zoning and matching run in the database"); }
    return new Response(JSON.stringify({ ok: true, pts, done, left }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    await log(false, (e as Error).message);
    return new Response(JSON.stringify({ ok: false, error: (e as Error).message }), { status: 500 });
  }
});
