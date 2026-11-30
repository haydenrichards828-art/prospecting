// House shape map tiles (30 Nov). Builds each zoom 14 and 15 map tile of the patch in the database (bld_tile) and stores it as a
// public file in the maptiles bucket, so the card drop map loads house shapes and numbers straight from the file servers.
// Run by the database (pg_net), never by the app. Body: { plan: true } lists the tiles; { tiles: [[z, x, y], ...], ver } builds them.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const BBOX = { w: 150.70, s: -34.62, e: 150.98, n: -34.23 };
const lon2x = (lon: number, z: number) => Math.floor((lon + 180) / 360 * 2 ** z);
const lat2y = (lat: number, z: number) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };
const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

Deno.serve(async (req) => {
  try {
    const { data: k } = await db.from("app_secrets").select("value").eq("name", "cron_key").maybeSingle();
    if (!k?.value || req.headers.get("x-cron-key") !== k.value) return json({ error: "Forbidden" }, 403);
    const b = await req.json().catch(() => ({}));
    if (b.plan) {
      const tiles: number[][] = [];
      for (const z of [14, 15]) for (let x = lon2x(BBOX.w, z); x <= lon2x(BBOX.e, z); x++) for (let y = lat2y(BBOX.n, z); y <= lat2y(BBOX.s, z); y++) tiles.push([z, x, y]);
      return json({ tiles });
    }
    const ver = String(b.ver || "b1").replace(/[^a-z0-9]/gi, "");
    let n = 0, bytes = 0; const errs: string[] = [];
    const list = (b.tiles ?? []) as number[][];
    for (let i = 0; i < list.length; i += 8) {
      await Promise.all(list.slice(i, i + 8).map(async ([z, x, y]) => {
        try {
          const { data, error } = await db.rpc("bld_tile", { z, x, y });
          if (error) throw new Error(error.message);
          const body = b64(String(data ?? ""));
          const up = await db.storage.from("maptiles").upload(`${ver}/${z}/${x}/${y}.pbf`, body, { contentType: "application/x-protobuf", cacheControl: "31536000", upsert: true });
          if (up.error) throw new Error(up.error.message);
          n++; bytes += body.length;
        } catch (e) { errs.push(`${z}/${x}/${y}: ${(e as Error).message}`); }
      }));
    }
    return json({ ok: true, n, bytes, errs: errs.slice(0, 5), nerr: errs.length });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
