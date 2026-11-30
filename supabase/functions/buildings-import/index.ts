// House shapes for the card drop map (30 Nov). Reads Overture Maps building outlines for the patch from Overture's public
// PMTiles file, a few map tiles per call, and stores them in the buildings table. Run by the database (pg_net), never by the app.
// Body: { plan: true } lists the tiles to fetch; { tiles: [[x, y], ...], release? } stores those tiles. Needs x-cron-key.
// Overture buildings are ODbL (OpenStreetMap, Microsoft, Esri sources): the map credits them.
import { createClient } from "npm:@supabase/supabase-js@2";
import { PMTiles } from "npm:pmtiles@3.2.1";
import { VectorTile } from "npm:@mapbox/vector-tile@1.3.1";
import Protobuf from "npm:pbf@3.2.1";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const BBOX = { w: 150.70, s: -34.62, e: 150.98, n: -34.23 };
const lon2x = (lon: number, z: number) => Math.floor((lon + 180) / 360 * 2 ** z);
const lat2y = (lat: number, z: number) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };

async function latest(): Promise<string> {
  const r = await fetch("https://stac.overturemaps.org/catalog.json"); const j = await r.json(); return String(j.latest);
}

Deno.serve(async (req) => {
  try {
    const { data: k } = await db.from("app_secrets").select("value").eq("name", "cron_key").maybeSingle();
    if (!k?.value || req.headers.get("x-cron-key") !== k.value) return json({ error: "Forbidden" }, 403);
    const b = await req.json().catch(() => ({}));
    const rel = String(b.release || await latest());
    const pm = new PMTiles(`https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/${rel}/buildings.pmtiles`);
    const h = await pm.getHeader();
    const z = Math.min(h.maxZoom, 14);
    if (b.plan) {
      const tiles: number[][] = [];
      for (let x = lon2x(BBOX.w, z); x <= lon2x(BBOX.e, z); x++) for (let y = lat2y(BBOX.n, z); y <= lat2y(BBOX.s, z); y++) tiles.push([x, y]);
      return json({ release: rel, z, minZoom: h.minZoom, maxZoom: h.maxZoom, tiles });
    }
    let n = 0; const layers = new Set<string>(); const errs: string[] = [];
    for (const [x, y] of (b.tiles ?? []) as number[][]) {
      try {
        const t = await pm.getZxy(z, x, y); if (!t || !t.data) continue;
        const vt = new VectorTile(new Protobuf(new Uint8Array(t.data)));
        const rows: Record<string, unknown>[] = [];
        for (const name of Object.keys(vt.layers)) {
          layers.add(name); if (!/^buildings?$/.test(name)) continue;
          const L = vt.layers[name];
          for (let i = 0; i < L.length; i++) {
            const f = L.feature(i); if (f.type !== 3) continue;
            // deno-lint-ignore no-explicit-any
            const g = f.toGeoJSON(x, y, z) as any;
            const polys = g.geometry.type === "Polygon" ? [g.geometry.coordinates] : g.geometry.type === "MultiPolygon" ? g.geometry.coordinates : [];
            polys.forEach((poly: number[][][], p: number) => {
              const ring = poly[0].map(([a, c]) => [+a.toFixed(6), +c.toFixed(6)]); if (ring.length < 4) return;
              const lng = ring.reduce((s, q) => s + q[0], 0) / ring.length, lat = ring.reduce((s, q) => s + q[1], 0) / ring.length;
              if (lng < BBOX.w || lng > BBOX.e || lat < BBOX.s || lat > BBOX.n) return;
              const id = String(f.properties.id ?? f.id ?? `${x}_${y}_${i}`) + (p ? "#" + p : "");
              rows.push({ gid: id, tile: `${z}/${x}/${y}`, cell: `${Math.floor(lat * 100)}_${Math.floor(lng * 100)}`, lat, lng, ring });
            });
          }
        }
        for (let i = 0; i < rows.length; i += 500) {
          const { error } = await db.from("buildings").upsert(rows.slice(i, i + 500), { onConflict: "gid,tile" });
          if (error) throw new Error(error.message);
        }
        n += rows.length;
      } catch (e) { errs.push(`${x}/${y}: ${(e as Error).message}`); }
    }
    return json({ ok: true, release: rel, z, n, layers: [...layers], errs });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
