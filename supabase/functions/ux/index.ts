// Silent workflow tracking: batches of clicks, hovers, pauses and screen changes from the call list app.
// Only labels and timings are stored, never anything typed.
// 22 Nov: task (a job done in a sheet, with taps and whether it was saved), slow (a tap that took 200ms or more to show), resp (typical tap response).
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-session", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "7200" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const KINDS = new Set(["click", "dead", "hover", "view", "sheet", "type", "key", "scroll", "idle", "hide", "show", "rage", "api", "offline", "online", "undo", "abandon", "reopen", "search", "nooutcome", "task", "slow", "resp"]);
const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n) : null);
const int = (v: unknown, max: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : null; };
const seen = new Map<string, number>();
const frac = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : null; };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const token = req.headers.get("x-session") ?? "";
    if (!token) return json({ error: "Not signed in" }, 401);
    // HAY-40: a session checked in the last minute is trusted without asking the database again (it was asked on every batch)
    if (!((seen.get(token) ?? 0) > Date.now())) {
      const { data: ok } = await db.rpc("auth_check", { p_token: token });
      if (!ok) return json({ error: "Not signed in" }, 401);
      seen.set(token, Date.now() + 60_000); if (seen.size > 50) seen.clear();
    }
    const b = await req.json().catch(() => null);
    if (!b || typeof b !== "object") return json({ error: "Bad request" }, 400);
    const sid = str(b.sid, 40); const ev = Array.isArray(b.ev) ? b.ev.slice(0, 400) : [];
    if (!sid || !ev.length) return json({ ok: true, n: 0 });
    const now = Date.now();
    const rows = ev.filter((e: Record<string, unknown>) => KINDS.has(String(e.k)) && Number(e.t) > now - 7 * 864e5 && Number(e.t) < now + 60_000).map((e: Record<string, unknown>) => ({
      sid, at: new Date(Number(e.t)).toISOString(), kind: String(e.k), screen: str(e.s, 80), target: str(e.g, 80),
      pid: Number.isFinite(Number(e.p)) && e.p ? Number(e.p) : null, dt_ms: int(e.dt, 86_400_000), travel_px: int(e.tr, 1_000_000),
      x: frac(e.x), y: frac(e.y), device: str(e.d, 10), meta: e.m && typeof e.m === "object" ? e.m : null,
    }));
    if (rows.length) { const { error } = await db.from("ux_events").insert(rows); if (error) throw new Error(error.message); }
    return json({ ok: true, n: rows.length });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
