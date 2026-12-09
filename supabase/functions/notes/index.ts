// Edit a note on a lead (9 Dec, Hayden: "we need the ability to edit notes"). Kept apart from the main api so that
// big file does not have to be redeployed for one small action. Signed in the same way as the api (x-session).
// The lead must match, so a stray id cannot touch another lead's notes. The note keeps its date.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-session", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const seen = new Map<string, number>();

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const token = req.headers.get("x-session") ?? "";
    if (!token) return json({ error: "Not signed in" }, 401);
    if (!((seen.get(token) ?? 0) > Date.now())) {
      const { data } = await db.rpc("auth_check", { p_token: token });
      if (!data) return json({ error: "Not signed in" }, 401);
      seen.set(token, Date.now() + 60_000); if (seen.size > 50) seen.clear();
    }
    const b = await req.json().catch(() => null);
    if (!b || typeof b !== "object") return json({ error: "Bad request" }, 400);
    if (b.action !== "edit_lead_note") return json({ error: "Unknown action" }, 400);
    const nid = Number(b.id), lid = Number(b.lead_id), body = typeof b.body === "string" ? b.body.trim().slice(0, 4000) : "";
    if (!Number.isInteger(nid) || !Number.isInteger(lid) || nid <= 0 || lid <= 0) return json({ error: "Missing note" }, 400);
    if (!body) return json({ error: "A note can't be empty. Delete it instead" }, 400);
    const { data, error } = await db.from("lead_notes").update({ body }).eq("id", nid).eq("lead_id", lid).select("id");
    if (error) throw error;
    if (!data?.length) return json({ error: "That note is gone" }, 404);
    return json({ ok: true });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
