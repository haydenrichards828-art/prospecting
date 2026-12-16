// Edits (30 Nov): the newer write actions, kept out of the big api function so they can change on their own.
// set_value: what a home is worth now. set_tags: tags on a lead. delete_lead / delete_pipeline: into the bin first.
// restore_trash: brings a deleted lead or pipeline entry back. houses: every home on the card drop map (sent only when it changed).
// house: one home's address for the map popup. home: one home in full for the person page. blds: house shapes and street numbers for a few map squares. Every action needs a signed in session (x-session).
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-session", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "7200" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const seen = new Map<string, number>();
// big answers are gzipped: the houses pack is about a third of the size that way
async function gz(req: Request, body: unknown) {
  const raw = JSON.stringify(body);
  if (raw.length < 50_000 || !(req.headers.get("accept-encoding") ?? "").includes("gzip")) return json(body);
  const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Response(stream, { headers: { ...cors, "Content-Type": "application/json", "Content-Encoding": "gzip", Vary: "Accept-Encoding" } });
}

async function rpc(fn: string, args: Record<string, unknown>) {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(/does not exist/.test(error.message) ? "This needs the last database update. Ask Hayden to apply it." : error.message);
  return data as Record<string, unknown>;
}
const out = (r: Record<string, unknown>) => (r && r.error ? json({ error: r.error }, 400) : json(r));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const token = req.headers.get("x-session") ?? "";
    const hit = seen.get(token);
    if (!token || !(hit && hit > Date.now())) {
      const { data: ok } = await db.rpc("auth_check", { p_token: token });
      if (!token || !ok) { seen.delete(token); return json({ error: "Not signed in" }, 401); }
      seen.set(token, Date.now() + 60_000); if (seen.size > 50) seen.clear();
    }
    const b = await req.json();
    const id = Number(b.id), pid = Number(b.property_id);
    switch (b.action) {
      case "set_value": {
        if (!Number.isFinite(pid) || pid <= 0) return json({ error: "No home given" }, 400);
        const v = b.value == null || b.value === "" ? null : Number(b.value);
        if (v != null && !Number.isFinite(v)) return json({ error: "That value isn't a number" }, 400);
        return out(await rpc("set_value", { p_property_id: pid, p_value: v }));
      }
      case "set_tags": {
        if (!Number.isFinite(id) || id <= 0) return json({ error: "No lead given" }, 400);
        const seenT = new Set<string>();
        const tags = (Array.isArray(b.tags) ? b.tags : []).map((t: unknown) => String(t ?? "").trim().replace(/\s+/g, " ").slice(0, 30))
          .filter((t: string) => t && !seenT.has(t.toLowerCase()) && seenT.add(t.toLowerCase())).slice(0, 12);
        const { error } = await db.from("leads").update({ tags, updated_at: new Date().toISOString() }).eq("id", id);
        if (error) throw new Error(error.message);
        return json({ ok: true, tags });
      }
      case "delete_lead": {
        if (!Number.isFinite(id) || id <= 0) return json({ error: "No lead given" }, 400);
        return out(await rpc("delete_lead", { p_id: id }));
      }
      case "delete_pipeline": {
        if (!Number.isFinite(pid) || pid <= 0) return json({ error: "No home given" }, 400);
        return out(await rpc("delete_pipeline", { p_property_id: pid, p_with_lead: b.with_lead !== false }));
      }
      case "restore_trash": {
        if (!Number.isFinite(id) || id <= 0) return json({ error: "Nothing to bring back" }, 400);
        return out(await rpc("restore_trash", { p_id: id }));
      }
      case "houses": {
        const { data: meta } = await db.from("app_cache").select("at").eq("name", "houses").maybeSingle();
        if (!meta) return json({ version: null, data: null });
        if (b.have && b.have === meta.at) return json({ same: true, version: meta.at });
        const { data } = await db.from("app_cache").select("data, at").eq("name", "houses").single();
        return gz(req, { version: data.at, data: data.data });
      }
      case "house": {
        if (!Number.isFinite(id) || id <= 0) return json({ error: "No home given" }, 400);
        const { data, error } = await db.rpc("house_info", { p_id: id });
        if (error) throw new Error(error.message);
        return json(data ?? { error: "Not found" });
      }
      case "home": {   // 17 Dec: one home for the person page (photo, rooms, sales, calls, office notes), the same shape as a call list row
        if (!Number.isFinite(id) || id <= 0) return json({ error: "No home given" }, 400);
        const { data, error } = await db.rpc("home_row", { p_id: id });
        if (error) throw new Error(error.message);
        return json({ row: data ?? null });
      }
      case "blds": {
        const cells = (Array.isArray(b.cells) ? b.cells : []).map(String).filter((c: string) => /^-?\d+_-?\d+$/.test(c)).slice(0, 12);
        if (!cells.length) return json({});
        const { data, error } = await db.rpc("buildings_cells", { p_cells: cells });
        if (error) throw new Error(error.message);
        if (b.fmt !== 2) return gz(req, data ?? {});
        // smaller: each outline as whole numbers (millionths of a degree), every point but the first as the change from the one before
        const out: Record<string, unknown> = {};
        for (const [c, d] of Object.entries((data ?? {}) as Record<string, { b: [number[][], string | null, number[] | null][]; h: unknown[] }>)) {
          out[c] = { h: d.h, b: d.b.map(([ring, n, p]) => { const f: number[] = []; let px = 0, py = 0;
            for (const [x, y] of ring) { const X = Math.round(x * 1e6), Y = Math.round(y * 1e6); f.push(X - px, Y - py); px = X; py = Y; }
            return [f, n, p]; }) };
        }
        return gz(req, { v: 2, c: out });
      }
      default: return json({ error: "Unknown action" }, 400);
    }
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
