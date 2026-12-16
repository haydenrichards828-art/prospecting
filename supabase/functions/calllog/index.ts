// Call history from the Mac (16 Dec 2026). Two callers:
//   the helper on Marlowe's Mac (header x-device-key): { calls: [{ a, d, s, o, n }] } as read from the Mac's call log
//     (a number, d seconds since 2001, s length in seconds, o 1 when she dialled, n 1 when answered); saved once each
//   the app (header x-session, a normal sign in): { action: 'key' } makes a new Mac key (shown once, only its hash is kept);
//     { action: 'recent', days } the last few days of calls with who each one was; { action: 'status' } when the Mac last sent
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-session, x-device-key", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "7200" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const sha = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, "0")).join("");
const norm = (p: unknown) => { const d = String(p ?? "").replace(/\D/g, ""); if (d.length < 8) return null; if (/^61\d{9}$/.test(d)) return "0" + d.slice(2); if (/^[2-478]\d{8}$/.test(d)) return "0" + d; return d.slice(0, 15); };
const APPLE = Date.UTC(2001, 0, 1);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const b = await req.json().catch(() => null) as Record<string, unknown> | null;
    if (!b || typeof b !== "object") return json({ error: "Bad request" }, 400);
    const key = req.headers.get("x-device-key") ?? "";
    if (key) {   // the Mac
      const h = await sha(key), { data: k } = await db.from("phone_log_keys").select("hash").eq("hash", h).maybeSingle();
      if (!k) return json({ error: "That key isn't connected. Make a new one in Prospect, Settings, Call history." }, 401);
      const now = Date.now(), rows = (Array.isArray(b.calls) ? b.calls : []).slice(0, 1000).map((c: Record<string, unknown>) => {
        const at = APPLE + Number(c.d) * 1000, phone = norm(c.a);
        if (!phone || !Number.isFinite(at) || at > now + 3600e3 || at < now - 400 * 864e5) return null;
        return { at: new Date(at).toISOString(), phone, direction: Number(c.o) === 1 ? "out" : "in", seconds: Math.max(0, Math.min(86400, Math.round(Number(c.s) || 0))), answered: c.n == null ? null : Number(c.n) === 1 };
      }).filter(Boolean);
      if (rows.length) { const { error } = await db.from("phone_log").upsert(rows, { onConflict: "phone,at", ignoreDuplicates: true }); if (error) throw new Error(error.message); }
      await db.from("phone_log_keys").update({ last_seen: new Date().toISOString() }).eq("hash", h);
      return json({ ok: true, n: rows.length });
    }
    const token = req.headers.get("x-session") ?? "";   // the app
    if (!token) return json({ error: "Not signed in" }, 401);
    const { data: ok } = await db.rpc("auth_check", { p_token: token }); if (!ok) return json({ error: "Not signed in" }, 401);
    if (b.action === "key") {
      const raw = [...crypto.getRandomValues(new Uint8Array(24))].map(x => x.toString(16).padStart(2, "0")).join("");
      await db.from("phone_log_keys").delete().neq("hash", "");   // one Mac at a time: a new key replaces the old
      const { error } = await db.from("phone_log_keys").insert({ hash: await sha(raw), label: "Mac" }); if (error) throw new Error(error.message);
      return json({ key: raw });
    }
    if (b.action === "status") { const { data } = await db.from("phone_log_keys").select("created_at, last_seen").order("created_at", { ascending: false }).limit(1).maybeSingle();
      return json({ connected: !!data, last_seen: data?.last_seen ?? null }); }
    if (b.action === "recent") { const { data, error } = await db.rpc("phone_log_recent", { p_days: Number(b.days) || 7 }); if (error) throw new Error(error.message); return json({ calls: data || [] }); }
    return json({ error: "Unknown action" }, 400);
  } catch (e) { return json({ error: (e as Error).message }, 500); }
});
