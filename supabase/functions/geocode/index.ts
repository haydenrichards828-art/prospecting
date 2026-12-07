// Puts houses on the map. Pulls every address point for each suburb we hold from the NSW Spatial Services
// Geocoded Addressing Theme (open data, CC BY), stores them, then matches them to properties by address.
// 1 Dec: a suburb that came back with no addresses is tried again after a day. 44 suburbs (Dapto, Horsley,
// Cordeaux Heights...) had been marked done with 0 addresses and never retried, so ~60k homes had no map position.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ROADS = "https://portal.spatial.nsw.gov.au/server/rest/services/NSW_Transport_Theme/FeatureServer/5/query";
const SRC = "https://portal.spatial.nsw.gov.au/server/rest/services/NSW_Geocoded_Addressing_Theme/FeatureServer/1/query";
const BUDGET_MS = 90_000;
const PAGE = 1000; // the NSW address server times out on bigger pages

// The cron key is remembered, but read again when it doesn't match (it changes every quarter) (HAY-40)
let cronKey: string | null = null;
async function cronOk(req: Request) {
  const got = req.headers.get("x-cron-key") ?? "";
  if (!got) return false;
  if (cronKey && got === cronKey) return true;
  const { data } = await db.from("app_secrets").select("value").eq("name", "cron_key").maybeSingle(); cronKey = data?.value ?? null;
  return !!cronKey && got === cronKey;
}
const log = (ok: boolean, detail: string) => db.from("run_log").insert({ job: "geocode", ok, detail });

async function page(sub: string, offset: number) {
  const u = new URL(SRC);
  u.search = new URLSearchParams({
    where: `address like '% ${sub.replace(/'/g, "''")}'`, outFields: "address,housenumber", outSR: "4326", returnGeometry: "true",
    orderByFields: "rid", resultOffset: String(offset), resultRecordCount: String(PAGE), f: "json",
  }).toString();
  for (let t = 0; t < 3; t++) {
    const r = await fetch(u, { headers: { "User-Agent": "Prospect call list (Dignam)" }, signal: AbortSignal.timeout(45_000) }).catch(() => null);
    if (!r) { await new Promise((s) => setTimeout(s, 1500 * (t + 1))); continue; }
    if (r.ok) {
      const j = await r.json();
      if (j.error) throw new Error(`NSW address service: ${j.error.message}`);
      const rows = (j.features ?? []).filter((f: any) => f.geometry && f.attributes?.address)
        .map((f: any) => ({ a: String(f.attributes.address), h: f.attributes.housenumber ?? "", x: f.geometry.x, y: f.geometry.y }));
      return { rows, more: !!j.exceededTransferLimit || (j.features ?? []).length === PAGE };
    }
    await new Promise((s) => setTimeout(s, 1500 * (t + 1)));
  }
  throw new Error(`NSW address service did not respond for ${sub}`);
}

// Road centrelines for a suburb's area, so streets can be coloured by value on the map
async function roads(sub: string) {
  const { data: bb } = await db.rpc("suburb_bbox", { sub });
  if (!bb || !bb.n) return 0;
  const { error: ce } = await db.rpc("clear_roads", { sub }); if (ce) throw new Error(ce.message);
  let off = 0, kept = 0, fetched = 0;
  while (true) {
    const u = new URL(ROADS);
    u.search = new URLSearchParams({
      where: "roadnamebase is not null", geometry: `${bb.xmin},${bb.ymin},${bb.xmax},${bb.ymax}`, geometryType: "esriGeometryEnvelope", inSR: "4326",
      spatialRel: "esriSpatialRelIntersects", outFields: "roadnamebase,roadnametype,roadnamesuffix", outSR: "4326", geometryPrecision: "5",
      returnGeometry: "true", orderByFields: "objectid", resultOffset: String(off), resultRecordCount: "2000", f: "json",
    }).toString();
    let j: any = null;
    for (let t = 0; t < 3 && !j; t++) { const r = await fetch(u, { signal: AbortSignal.timeout(25_000) }).catch(() => null); if (r?.ok) j = await r.json().catch(() => null); if (!j) await new Promise((s) => setTimeout(s, 1500 * (t + 1))); }
    if (!j) throw new Error(`NSW road service did not respond for ${sub}`);
    if (j.error) throw new Error(`NSW road service: ${j.error.message}`);
    fetched += (j.features ?? []).length;
    const feats = (j.features ?? []).filter((f: any) => f.geometry?.paths?.length)
      .map((f: any) => ({ n: [f.attributes.roadnamebase, f.attributes.roadnametype, f.attributes.roadnamesuffix].filter(Boolean).join(" "), p: f.geometry.paths }));
    for (let i = 0; i < feats.length; i += 400) {
      const { data, error } = await db.rpc("ingest_roads", { sub, r: feats.slice(i, i + 400) }); if (error) throw new Error(error.message); kept += Number(data) || 0;
    }
    if (!j.exceededTransferLimit && (j.features ?? []).length < 2000) break;
    off += 2000;
  }
  // HAY-40: a suburb with homes that kept no road lines is not marked done (so it is tried again), and the counts are logged
  if (kept > 0 || fetched === 0) await db.from("geo_suburbs").update({ roads_done_at: new Date().toISOString() }).eq("suburb", sub);
  await log(kept > 0, `roads for ${sub}: ${fetched} road pieces read, ${kept} kept`);
  return kept;
}

Deno.serve(async (req) => {
  if (!(await cronOk(req))) return new Response("Forbidden", { status: 403 });
  const t0 = Date.now();
  try {
    // every home still off the map, read in pages (the database hands back at most 1000 rows at a time, which is why
    // suburbs past the first 1000 such homes were never seen)
    const subsRaw: { suburb: string }[] = [];
    for (let from = 0; from < 200_000; from += 1000) {
      const { data, error } = await db.from("properties").select("suburb").is("lat", null).not("suburb", "is", null).order("id").range(from, from + 999);
      if (error) throw new Error(error.message);
      subsRaw.push(...(data ?? [])); if (!data || data.length < 1000) break;
    }
    const { data: done } = await db.from("geo_suburbs").select("suburb, points, done_at");
    // done means it gave us addresses, or it was tried in the last day and had none
    const doneSet = new Set((done ?? []).filter((d) => Number(d.points) > 0 || (d.done_at && Date.now() - Date.parse(d.done_at) < 864e5)).map((d) => d.suburb));
    const counts = new Map<string, number>();
    for (const r of subsRaw ?? []) { const s = String(r.suburb).trim().toUpperCase(); if (s) counts.set(s, (counts.get(s) ?? 0) + 1); }
    // biggest gaps first, and one-off typo suburbs (fewer than 5 homes) are left alone
    const todo = [...counts.entries()].filter(([s, n]) => n >= 5 && !doneSet.has(s)).sort((a, b) => b[1] - a[1]).map(([s]) => s);
    let points = 0; const finished: string[] = [];
    for (const sub of todo) {
      if (Date.now() - t0 > BUDGET_MS) break;
      let off = 0, n = 0, seen = 0;
      while (Date.now() - t0 < BUDGET_MS + 30_000) {
        const { rows, more } = await page(sub, off);
        seen += rows.length;
        if (rows.length) { const { data, error } = await db.rpc("ingest_points", { p: rows }); if (error) throw new Error(error.message); n += Number(data) || 0; }
        if (!more || !rows.length) break;
        off += PAGE;
      }
      await db.from("geo_suburbs").upsert({ suburb: sub, points: n, done_at: new Date().toISOString() });
      if (!seen) await log(false, `no addresses came back for ${sub}, trying again tomorrow`);
      points += n; finished.push(sub);
    }
    let segs = 0; const roadSubs: string[] = [];
    // HAY-40: only suburbs that have address points (a suburb with none has no area to fetch roads for), biggest first.
    // About 100 far away suburbs with no points came first every hour, each took 2.5 s, and the 16 real ones
    // (Shell Cove, Shellharbour, Lake Illawarra, Windang...) were never reached.
    const { data: needRoads } = await db.from("geo_suburbs").select("suburb").is("roads_done_at", null).gt("points", 0).order("points", { ascending: false });
    for (const r of needRoads ?? []) {
      if (Date.now() - t0 > BUDGET_MS) break;
      segs += await roads(r.suburb); roadSubs.push(r.suburb);
    }
    // Every address, units included, becomes a house. Suburbs are claimed so two runs never do the same one.
    let units = 0; const unitSubs: string[] = [];
    while (Date.now() - t0 < BUDGET_MS) {
      const { data: next } = await db.rpc("claim_unit_suburb");
      if (!next) break;
      // pick up where the last run stopped, so big suburbs finish across several runs
      const { data: gs } = await db.from("geo_suburbs").select("units_offset").eq("suburb", next).single();
      let off = Number(gs?.units_offset) || 0, finishedSub = false;
      while (Date.now() - t0 < BUDGET_MS) {
        const { rows, more } = await page(next, off);
        if (rows.length) {
          const [{ error: e1 }, { data: n, error: e2 }] = await Promise.all([db.rpc("ingest_points", { p: rows }), db.rpc("ingest_units", { sub: next, p: rows })]);
          if (e1 || e2) throw new Error((e1 ?? e2)!.message);
          units += Number(n) || 0;
        }
        off += PAGE;
        if (!more || !rows.length) { finishedSub = true; break; }
        await db.from("geo_suburbs").update({ units_offset: off, units_claimed_at: new Date().toISOString() }).eq("suburb", next);
      }
      if (!finishedSub) { await log(true, `addresses for ${next} paused at ${off}, continuing next run`); break; }
      await db.from("geo_suburbs").update({ units_done_at: new Date().toISOString(), units_offset: off }).eq("suburb", next);
      unitSubs.push(next);
      await log(true, `addresses done for ${next} (${units} so far this run)`);
    }
    const { data: matched } = await db.rpc("apply_geocodes");
    const left = todo.length - finished.length;
    const detail = `${finished.length} suburbs, ${points} address points, ${unitSubs.length} suburbs of addresses (${units} added or updated), ${matched} houses placed on the map, roads for ${roadSubs.length} suburbs (${segs} segments)${left ? `, ${left} suburbs still to do` : ""}`;
    if (finished.length || matched || roadSubs.length || unitSubs.length) await log(true, detail);
    return new Response(JSON.stringify({ ok: true, detail, left }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    await log(false, (e as Error).message);
    return new Response(JSON.stringify({ ok: false, error: (e as Error).message }), { status: 500 });
  }
});
