import { createClient } from "npm:@supabase/supabase-js@2";
import { TZ, quietAdjust, sendTime, nswHolidays, sydParts, fromSydney } from "./time.ts";
import { readLeadSheet } from "./sheets.ts";

// The API role is capped at 8 seconds per query. Rebuilding the list takes longer, so it runs on a direct connection with a 2 minute limit.
async function longRpc(fn: string): Promise<number> {
  // loaded only here (rebuilding the list), so the library does not slow every cold start
  const { default: postgres } = await import("npm:postgres@3.4.5");
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false, idle_timeout: 5 });
  try {
    return await sql.begin(async (tx) => {
      await tx`set local statement_timeout = '120s'`;
      const r = await tx.unsafe(`select public.${fn}() as n`);
      return Number(r[0].n);
    });
  } finally { await sql.end({ timeout: 5 }); }
}

// HAY-10: every home once, so the phone can keep a copy and search as you type with no trip to the server.
// Streets and suburbs are sent once each and rows point at them by position (about a third of the size).
// Names and numbers are only included when the phone asks with contacts: true.
// The version is a fingerprint of the rows themselves, so it changes after imports and after names or numbers are edited.
const addrCache = new Map<string, { version: string; gz: Uint8Array; raw: string }>();
async function addresses(req: Request, have: unknown, contacts: boolean) {
  const { default: postgres } = await import("npm:postgres@3.4.5");
  const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { max: 1, prepare: false, idle_timeout: 5 });
  try {
    const mode = contacts ? "c" : "a";
    const fpCols = contacts ? "id,unit,house_number,street,suburb,owner_name,phone,owner2_name,phone2" : "id,unit,house_number,street,suburb";
    const [f] = await sql.unsafe(`select count(*)::int n, coalesce(sum(hashtext(concat_ws('|',${fpCols}))::bigint),0)::text h from public.properties`);
    const version = `${mode}${f.n}.${f.h}`;
    if (typeof have === "string" && have === version) return json({ same: true, version });
    let c = addrCache.get(mode);
    if (!c || c.version !== version) {
      const rows = await sql.unsafe(`select id, nullif(unit,'') unit, house_number, street, suburb${contacts ? ", owner_name, phone, owner2_name, phone2" : ""} from public.properties order by suburb, street, id`).values();
      const suburbs: string[] = [], streets: string[] = [], si = new Map<string, number>(), ti = new Map<string, number>();
      const idx = (v: unknown, list: string[], map: Map<string, number>) => {
        const s = String(v ?? ""); let i = map.get(s);
        if (i === undefined) { i = list.length; list.push(s); map.set(s, i); }
        return i;
      };
      const out = rows.map((r: unknown[]) => {
        const a: (string | number)[] = [Number(r[0]), String(r[1] ?? ""), String(r[2] ?? ""), idx(r[3], streets, ti), idx(r[4], suburbs, si)];
        if (contacts) { for (let k = 5; k < 9; k++) a.push(String(r[k] ?? "")); while (a.length > 5 && a[a.length - 1] === "") a.pop(); }
        return a;
      });
      const cols = ["id", "unit", "house_number", "street", "suburb", ...(contacts ? ["owner_name", "phone", "owner2_name", "phone2"] : [])];
      const raw = JSON.stringify({ version, count: out.length, cols, streets, suburbs, rows: out });
      const gzBytes = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
      c = { version, gz: gzBytes, raw };
      addrCache.set(mode, c);
    }
    if (!(req.headers.get("accept-encoding") ?? "").includes("gzip")) return new Response(c.raw, { headers: { ...cors, "Content-Type": "application/json" } });
    return new Response(c.gz, { headers: { ...cors, "Content-Type": "application/json", "Content-Encoding": "gzip", Vary: "Accept-Encoding" } });
  } finally { await sql.end({ timeout: 5 }); }
}

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

// HAY-32: secrets are compared in constant time, so response timing gives nothing away
function same(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}
// HAY-32: only accept SMS replies Twilio really sent (X-Twilio-Signature, HMAC-SHA1 of the public URL plus the sorted form fields)
async function twilioOk(req: Request, raw: string, token: string) {
  const sig = req.headers.get("x-twilio-signature") ?? "";
  if (!sig) return false;
  const q = new URL(req.url).search;
  const f = new URLSearchParams(raw);
  const keys = [...new Set([...f.keys()])].sort();
  const tail = keys.map((k) => k + f.getAll(k).join("")).join("");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(token), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  for (const base of ["https://hywtghpfhhvbygunokca.supabase.co/functions/v1/api", "https://hywtghpfhhvbygunokca.functions.supabase.co/api"]) {
    const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(base + q + tail)));
    if (same(btoa(String.fromCharCode(...mac)), sig)) return true;
  }
  return false;
}
// The cron key is remembered, but read again when it doesn't match: it changes every quarter (rotate_cron_key),
// and a remembered old key refused the 5 minute message run until this copy of the function restarted (HAY-40)
let cronKey: string | null = null;
async function cronOk(req: Request) {
  const got = req.headers.get("x-cron-key") ?? "";
  if (!got) return false;
  if (cronKey && same(got, cronKey)) return true;
  const { data } = await db.from("app_secrets").select("value").eq("name", "cron_key").maybeSingle(); cronKey = data?.value ?? null;
  return !!cronKey && same(got, cronKey);
}
// a write that failed is reported as failed, never as saved (HAY-40)
async function must(q: PromiseLike<{ error: { message: string } | null }>) { const { error } = await q; if (error) throw new Error(error.message); }
// Max-Age lets the browser skip the permission check before each request for 2 hours (it doubled the round trips)
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-session", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "7200" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const OUTCOMES = ["no_answer", "not_interested", "call_back", "appraisal", "listed", "do_not_call", "lead"];
const LEAD_FIELDS = ["name", "phone", "address", "suburb", "lead_type", "source", "temperature", "timeframe", "next_action", "status", "follow_up", "motivation", "rp_link", "buy", "expect_price"];
const LISTING_FIELDS = ["address", "suburb", "price_text", "price_min", "price_max", "beds", "baths", "cars", "ptype", "land", "description", "url", "photo"];
// Same rule as the database: a phone box holds a number, never a name
function phoneProblem(p: unknown): string | null {
  const v = typeof p === "string" ? p.trim() : "";
  if (!v) return null;
  if (!/\d/.test(v)) return `The phone box has no number in it. If "${v.slice(0, 40)}" is part of their name, put it in the name box.`;
  if (/[A-Za-z]{2}/.test(v)) return "The phone box has words in it. Names go in the name box.";
  const d = v.replace(/\D/g, "").length;
  if (d < 8) return "That phone number is too short. It needs at least 8 digits.";
  if (d > 24) return "That phone number is too long.";
  return null;
}
const sydToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const pickFields = (b: Record<string, unknown>, keys: string[]) => Object.fromEntries(keys.filter((k) => k in b).map((k) => [k, b[k] === "" ? null : b[k]]));
const firstName = (n?: string | null) => {
  if (!n) return "there";
  const w = n.replace(/^(mr|mrs|ms|miss|dr)\.?\s+/i, "").split(/[\s,&]+/)[0];
  return w.length > 1 ? w[0].toUpperCase() + w.slice(1).toLowerCase() : "there";
};
function merge(body: string, f: Record<string, string>) { return body.replace(/\{(\w+)\}/g, (m, k) => f[k] ?? m); }

// Big answers (the card drop map) are gzipped: about a fifth of the size over mobile data
async function gz(req: Request, body: unknown) {
  const raw = JSON.stringify(body);
  if (raw.length < 50_000 || !(req.headers.get("accept-encoding") ?? "").includes("gzip")) return json(body);
  const stream = new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Response(stream, { headers: { ...cors, "Content-Type": "application/json", "Content-Encoding": "gzip", Vary: "Accept-Encoding" } });
}

const authSeen = new Map<string, number>();
let liveTopic: string | null = null;

async function rpc(fn: string, args: Record<string, unknown> = {}) {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data;
}

// Today's pauses of 2 to 10 minutes between logged calls (Sydney time), longest first, top 10 (HAY-9)
async function todayPauses() {
  const p = sydParts(new Date());
  const start = fromSydney(p.y, p.m, p.d, 0, 0).toISOString();
  const { data, error } = await db.from("calls").select("created_at").gte("created_at", start).order("created_at").limit(3000);
  if (error) throw new Error(error.message);
  const fmt = (t: number) => new Date(t).toLocaleTimeString("en-AU", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
  const out: { from_at: string; to_at: string; secs: number; mins: number }[] = [];
  const rows = data ?? [];
  for (let i = 1; i < rows.length; i++) {
    const a = Date.parse(rows[i - 1].created_at), z = Date.parse(rows[i].created_at);
    const secs = Math.round((z - a) / 1000);
    if (secs >= 120 && secs <= 600) out.push({ from_at: fmt(a), to_at: fmt(z), secs, mins: Math.round(secs / 6) / 10 });
  }
  return out.sort((x, y) => y.secs - x.secs).slice(0, 10);
}

async function dispatch() {
  const sid = Deno.env.get("TWILIO_SID"), tok = Deno.env.get("TWILIO_TOKEN"), from = Deno.env.get("TWILIO_FROM");
  const { data: due } = await db.from("messages").select("id, body, property_id, properties(phone)").eq("status", "scheduled").lte("send_at", new Date().toISOString()).limit(50);
  let sent = 0;
  for (const m of due ?? []) {
    // deno-lint-ignore no-explicit-any
    const phone = (m as any).properties?.phone as string | undefined;
    if (!sid || !tok || !from) { await db.from("messages").update({ status: "ready" }).eq("id", m.id); continue; }
    if (!phone) { await db.from("messages").update({ status: "failed_no_phone" }).eq("id", m.id); continue; }
    const { data: dnc } = await db.from("do_not_call").select("phone").eq("phone", phone).maybeSingle();
    if (dnc) { await db.from("messages").update({ status: "cancelled_opted_out" }).eq("id", m.id); continue; }
    const to = phone.startsWith("0") ? "+61" + phone.slice(1) : phone;
    const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST", headers: { Authorization: "Basic " + btoa(`${sid}:${tok}`), "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ To: to, From: from, Body: m.body }),
    });
    await db.from("messages").update({ status: r.ok ? "sent" : "failed" }).eq("id", m.id);
    if (r.ok) sent++;
  }
  if ((due ?? []).length) await db.from("run_log").insert({ job: "messages", ok: true, detail: `${sent} sent of ${(due ?? []).length} due` });
  return sent;
}

// An appointment time: any real time from a day ago to a year ahead
function apptStamp(v: unknown): string | null {
  if (typeof v !== "string" || !v) return null;
  const t = Date.parse(v); const now = Date.now();
  return Number.isFinite(t) && t >= now - 86400e3 && t <= now + 366 * 86400e3 ? new Date(t).toISOString() : null;
}
// Timing stamps from the phone: only trust ones from the last few hours, never in the future
function stamp(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = Date.parse(v); const now = Date.now();
  return Number.isFinite(t) && t <= now + 60_000 && t >= now - 3 * 3600_000 ? new Date(t).toISOString() : null;
}
// A price from the app: a whole number of dollars, or nothing
const price = (v: unknown) => { if (v === null || v === "" || v === undefined) return ""; const n = Math.round(Number(v)); return Number.isFinite(n) && n > 0 && n < 1e9 ? n : ""; };
const dateKey = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "";

// Runs a keyed change once (see op in Deno.serve). A repeat waits for the first copy to finish and returns its answer.
// Without the api_ops table it simply runs, as before.
async function once(op: string, run: () => Promise<Response>): Promise<Response> {
  for (let i = 0; i < 12; i++) {
    const { error } = await db.from("api_ops").insert({ op });
    if (!error) {
      let res: Response;
      try { res = await run(); } catch (e) { await db.from("api_ops").delete().eq("op", op); throw e; }
      if (!res.ok) { await db.from("api_ops").delete().eq("op", op); return res; }
      const out = await res.clone().json().catch(() => ({ ok: true }));
      await db.from("api_ops").update({ result: out }).eq("op", op);
      if (Math.random() < 0.01) await db.from("api_ops").delete().lt("at", new Date(Date.now() - 30 * 864e5).toISOString());
      return json({ ...out, op_ok: true });
    }
    if (error.code !== "23505") return run();
    const { data } = await db.from("api_ops").select("result").eq("op", op).maybeSingle();
    if (data?.result) return json({ ...data.result, op_ok: true });
    await new Promise((r) => setTimeout(r, 250));
  }
  return json({ error: "Still saving" }, 503);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    // Twilio inbound SMS webhook: STOP handling
    if ((req.headers.get("content-type") ?? "").includes("application/x-www-form-urlencoded")) {
      const twTok = Deno.env.get("TWILIO_TOKEN");
      if (!twTok) return new Response("Not found", { status: 404 }); // only live once an SMS service is connected
      const raw = await req.text();
      if (!(await twilioOk(req, raw, twTok))) return new Response("Forbidden", { status: 403 });
      const f = new URLSearchParams(raw);
      const body = (f.get("Body") ?? "").trim().toUpperCase();
      let from = f.get("From") ?? "";
      if (from.startsWith("+61")) from = "0" + from.slice(3);
      if (["STOP", "UNSUBSCRIBE", "STOPALL", "CANCEL", "END", "QUIT"].includes(body)) {
        await db.from("do_not_call").upsert({ phone: from, reason: "SMS STOP reply" });
        const { data: props } = await db.from("properties").select("id").eq("phone", from);
        for (const p of props ?? []) await db.from("calls").insert({ property_id: p.id, outcome: "do_not_call", notes: "Replied STOP" });
        await db.from("messages").update({ status: "cancelled_opted_out" }).in("property_id", (props ?? []).map((p) => p.id)).in("status", ["scheduled", "ready"]);
      }
      return new Response("<Response></Response>", { headers: { "Content-Type": "text/xml" } });
    }

    const b = await req.json().catch(() => null);
    if (!b || typeof b !== "object") return json({ error: "Bad request" }, 400);
    const a = b.action as string;
    // a one minute ping during working hours keeps this function warm; opening the app cold cost about 2 seconds
    if (a === "ping") return json({ ok: true });

    if (a === "dispatch_messages") {
      if (!(await cronOk(req))) return json({ error: "Forbidden" }, 403);
      return json({ sent: await dispatch() });
    }
    if (a === "has_password") return json({ has: await rpc("auth_has_password") });
    if (a === "login") {
      const r = await rpc("auth_login", { p_password: String(b.password ?? "") });
      if (r === "bad") return json({ error: "Wrong password" }, 401);
      if (r === "locked") return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
      if (r === "too_short") return json({ error: "Use at least 10 characters" }, 400);
      return json({ token: r });
    }

    const token = req.headers.get("x-session") ?? "";
    // A session checked in the last minute is trusted without asking the database again (saves a round trip per tap)
    const hit = authSeen.get(token);
    if (!token || !(hit && hit > Date.now())) {
      if (!token || !(await rpc("auth_check", { p_token: token }))) { authSeen.delete(token); return json({ error: "Not signed in" }, 401); }
      authSeen.set(token, Date.now() + 60_000); if (authSeen.size > 50) authSeen.clear();
    }
    if (a === "logout" || a === "change_password") authSeen.delete(token);

    // 12 Dec (local first): a change sent from the phone's queue carries a key (op). The first copy runs; a resend, after
    // the phone lost signal before the answer came back, gets the first answer instead of saving the change twice.
    const op = typeof b.op === "string" && /^[A-Za-z0-9_-]{8,64}$/.test(b.op) ? b.op : "";
    const route = async (): Promise<Response> => {
    switch (a) {
      case "list": return gz(req, { rows: await rpc("get_list", { p_type: b.type === "landlord" ? "landlord" : "seller" }) });
      case "callbacks": return json({ rows: await rpc("get_callbacks") });
      case "overview": return json(await rpc("get_overview"));
      case "today": { const [t, h] = await Promise.all([rpc("get_today"), nswHolidays()]); return json({ ...(t as Record<string, unknown>), holidays: [...h] }); }
      case "outcome": {
        if (!OUTCOMES.includes(b.outcome)) return json({ error: "Unknown outcome" }, 400);
        const today = sydToday();
        const [{ data: dl }, { data: prev }] = await Promise.all([
          db.from("daily_list").select("version, is_control, list_type").eq("property_id", b.property_id).eq("list_date", today).limit(1).maybeSingle(),
          db.from("calls").select("version, is_control, list_type").eq("property_id", b.property_id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
        ]);
        const src = dl ?? prev;
        if (b.outcome === "call_back" && !b.callback_at) return json({ error: "Pick a call back date" }, 400);
        const { data, error } = await db.from("calls").insert({
          property_id: b.property_id, outcome: b.outcome, callback_at: b.callback_at || null, notes: b.notes || null,
          version: src?.version ?? null, is_control: src?.is_control ?? null, list_type: src?.list_type ?? b.list_type ?? "seller",
          t_shown: stamp(b.t_shown), t_dial: stamp(b.t_dial), t_back: stamp(b.t_back), mode: b.mode === "list" ? "list" : b.mode === "dialer" ? "dialer" : null,
        }).select("id").single();
        if (error) throw new Error(error.message);
        if (b.outcome === "do_not_call") {
          // a household asking not to be called covers both owners' numbers
          const { data: p } = await db.from("properties").select("phone, phone2").eq("id", b.property_id).single();
          if (p?.phone) await db.from("do_not_call").upsert({ phone: p.phone, reason: "Marked in call list" });
          if (p?.phone2) await db.from("do_not_call").upsert({ phone: p.phone2, reason: "Marked in call list" });
          await db.from("messages").update({ status: "cancelled_opted_out" }).eq("property_id", b.property_id).in("status", ["scheduled", "ready"]);
        }
        // An appraisal booked on a call stays in Leads as "Appraisal Booked" until the status is changed to Appraisal (23 Nov)
        let lead_id: number | null = null;
        if (b.outcome === "lead" || b.outcome === "appraisal") lead_id = await rpc("lead_from_property", { p_id: b.property_id, p_status: b.outcome === "appraisal" ? "Appraisal Booked" : "Lead" });
        if (lead_id && b.outcome === "appraisal" && apptStamp(b.appt_at)) {
          const at = new Date(apptStamp(b.appt_at) as string);
          const day = at.toLocaleDateString("en-CA", { timeZone: "Australia/Sydney" });
          const label = at.toLocaleString("en-AU", { timeZone: "Australia/Sydney", weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
          await db.from("leads").update({ follow_up: day, updated_at: new Date().toISOString() }).eq("id", lead_id);
          await db.from("lead_notes").insert({ lead_id, body: "Appraisal booked for " + label });
        }
        // the note typed during the call becomes the lead's first note, so nothing is typed twice
        if (lead_id && typeof b.notes === "string" && b.notes.trim()) await db.from("lead_notes").insert({ lead_id, body: b.notes.trim().slice(0, 4000) });
        if (b.outcome === "listed") await db.from("pipeline").upsert({ property_id: b.property_id, stage: "listed", listed_at: new Date().toISOString(), updated_at: new Date().toISOString() });
        return json({ id: data.id, lead_id });
      }
      case "work_event": {
        if (!["skip"].includes(b.kind)) return json({ error: "Unknown event" }, 400);
        const ms = Math.max(0, Math.min(3_600_000, Math.round(Number(b.ms) || 0)));
        await db.from("work_events").insert({ kind: b.kind, property_id: Number(b.property_id) || null, ms });
        return json({ ok: true });
      }
      case "work_stats": {
        const [s, pauses] = await Promise.all([rpc("work_stats", { p_days: Math.max(1, Math.min(90, Number(b.days) || 7)) }), todayPauses()]);
        return json({ ...(s as Record<string, unknown>), pauses_today: pauses });
      }
      case "leads": return gz(req, await rpc("get_leads"));
      // 12 Dec (live updates): the channel name and the public key the app needs to hear that something changed.
      // The signals carry no data (js/95-live.js); the channel name is only given to a signed in app.
      case "live": {
        if (!liveTopic) { const { data } = await db.from("app_secrets").select("value").eq("name", "live_topic").maybeSingle(); liveTopic = data?.value ?? null; }
        if (!liveTopic) return json({ error: "Live updates are off" }, 404);
        return json({ topic: liveTopic, key: Deno.env.get("SUPABASE_ANON_KEY") });
      }
      case "search": return json(await rpc("search_all", { q: String(b.q ?? "").slice(0, 100) }));
      case "addresses": return await addresses(req, b.have, b.contacts === true);
      case "seen_matches": {
        const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter((n: number) => Number.isFinite(n)).slice(0, 500);
        if (!b.id || !ids.length) return json({ ok: true });
        await rpc("mark_matches_seen", { p_lead: Number(b.id), p_ids: ids });
        return json({ ok: true });
      }
      case "report_issue": {
        const r = await rpc("report_issue", { p_id: Number(b.property_id), p_kind: String(b.kind ?? ""), p_note: typeof b.note === "string" ? b.note.slice(0, 500) : null });
        if (r !== "ok") return json({ error: r }, 400);
        return json({ ok: true });
      }
      case "list_health": return json({ rows: await rpc("list_health") });
      case "upcoming_callbacks": return json({ rows: await rpc("upcoming_callbacks") });
      case "removed_list": return json({ rows: await rpc("removed_list") });
      case "restore_removed": {
        const r = await rpc("restore_removed", { p_ref: String(b.ref ?? "") });
        if (r !== "ok") return json({ error: "Couldn't find that one" }, 400);
        return json({ ok: true });
      }
      case "set_solicitor": {
        const r = await rpc("set_probate_solicitor", { p_id: Number(b.property_id), p_firm: String(b.firm ?? "").slice(0, 120), p_phone: String(b.phone ?? "") });
        if (r !== "ok") return json({ error: r }, 400);
        return json({ ok: true });
      }
      case "save_contact": {
        const two = "owner2_name" in b || "phone2" in b;
        const r = await rpc("set_contact", { p_id: Number(b.property_id), p_name: String(b.owner_name ?? "").slice(0, 120), p_phone: String(b.phone ?? "").slice(0, 40),
          p_name2: String(b.owner2_name ?? "").slice(0, 120), p_phone2: String(b.phone2 ?? "").slice(0, 40), p_two: two });
        if (r !== "ok") return json({ error: r }, 400);
        return json({ ok: true });
      }
      case "add_person": {
        const e = phoneProblem(b.phone ?? null); if (e) return json({ error: e, field: "phone" }, 400);
        const r = await rpc("add_person", { p: { name: String(b.name ?? "").slice(0, 120), phone: String(b.phone ?? "").slice(0, 40), address: String(b.address ?? "").slice(0, 160),
          suburb: String(b.suburb ?? "").slice(0, 60), callback_at: String(b.callback_at ?? ""), notes: String(b.notes ?? "").slice(0, 1000) } }) as Record<string, unknown>;
        if (r?.error) return json({ error: r.error }, 400);
        return json(r);
      }
      case "reminder": {
        if (b.cancel) await must(db.from("reminders").update({ cancelled_at: new Date().toISOString() }).eq("id", b.id));
        else if (b.callback_at) { const { error } = await db.from("reminders").update({ callback_at: b.callback_at }).eq("id", b.id); if (error) throw new Error(error.message); }
        return json({ ok: true });
      }
      // ---------- open home call lists (buyer enquiries imported from the CRM) ----------
      case "elists": return json({ rows: await rpc("enquiry_overview") });
      case "elist": return json({ rows: await rpc("enquiry_rows", { p_list: Number(b.id) }) });
      case "elist_import": {
        const rows = (Array.isArray(b.rows) ? b.rows : []).slice(0, 3000).map((r: Record<string, unknown>) => ({
          name: String(r.name ?? "").slice(0, 120), phone: String(r.phone ?? "").slice(0, 40), email: String(r.email ?? "").slice(0, 160),
          enquired_on: /^\d{4}-\d{2}-\d{2}$/.test(String(r.enquired_on ?? "")) ? r.enquired_on : "", note: String(r.note ?? "").slice(0, 1000) }));
        if (!rows.length) return json({ error: "No people found in that file" }, 400);
        if (!b.list_id && !b.listing_id && !String(b.title ?? "").trim()) return json({ error: "Pick the property" }, 400);
        return json(await rpc("enquiry_import", { p_listing: b.listing_id ? Number(b.listing_id) : null, p_title: String(b.title ?? "").slice(0, 120),
          p_open: b.open_at || null, p_rows: rows, p_list: b.list_id ? Number(b.list_id) : null }));
      }
      case "elist_set": {
        const upd: Record<string, unknown> = {};
        if ("open_at" in b) upd.open_at = b.open_at || null;
        if ("archived" in b) upd.archived = !!b.archived;
        if (typeof b.title === "string" && b.title.trim()) upd.title = b.title.trim().slice(0, 120);
        const { error } = await db.from("enquiry_lists").update(upd).eq("id", b.id); if (error) throw new Error(error.message);
        return json({ ok: true });
      }
      case "econtact": {
        const ok = ["coming", "maybe", "not_coming", "no_answer", "not_looking", "bought", "wrong_number", "do_not_call", null];
        if (!ok.includes(b.outcome ?? null)) return json({ error: "Unknown outcome" }, 400);
        const { data: c } = await db.from("enquiry_contacts").select("phone, attempts").eq("id", b.id).single();
        if (!c) return json({ error: "Not found" }, 404);
        const upd: Record<string, unknown> = { outcome: b.outcome ?? null, outcome_at: b.outcome ? new Date().toISOString() : null };
        if (b.outcome) upd.attempts = (c.attempts ?? 0) + 1;
        if (typeof b.note === "string") upd.note = b.note.trim().slice(0, 1000) || null;
        const { error } = await db.from("enquiry_contacts").update(upd).eq("id", b.id); if (error) throw new Error(error.message);
        if (b.outcome === "do_not_call" && c.phone) await db.from("do_not_call").upsert({ phone: c.phone, reason: "Asked not to be called (open home list)" });
        return json({ ok: true });
      }
      case "econtact_lead": {
        const { data: c } = await db.from("enquiry_contacts").select("id, name, phone, note, lead_id, enquiry_lists(title, listings(address, suburb))").eq("id", b.id).single();
        if (!c) return json({ error: "Not found" }, 404);
        if (c.lead_id) return json({ lead_id: c.lead_id });
        // deno-lint-ignore no-explicit-any
        const t = (c as any).enquiry_lists?.listings, title = (c as any).enquiry_lists?.title;
        const { data: l, error } = await db.from("leads").insert({ name: c.name, phone: c.phone, lead_type: "Buyer", source: "Open Home", status: "Lead", temperature: "Warm",
          last_contact: sydToday(), follow_up: sydToday(), motivation: `Enquired on ${t ? `${t.address}, ${t.suburb}` : title}` }).select("id").single();
        if (error) throw new Error(error.message);
        if (c.note) await db.from("lead_notes").insert({ lead_id: l.id, body: c.note });
        await db.from("enquiry_contacts").update({ lead_id: l.id }).eq("id", c.id);
        return json({ lead_id: l.id });
      }
      case "make_lead": return json({ lead_id: await rpc("lead_from_property", { p_id: b.property_id, p_status: "Lead" }) });
      case "save_lead": {
        const f = pickFields(b.lead ?? {}, LEAD_FIELDS);
        if (f.buy && typeof f.buy !== "object") return json({ error: "Bad criteria" }, 400);
        if ("phone" in f) { const e = phoneProblem(f.phone as string | null); if (e) return json({ error: e, field: "phone" }, 400); }
        if ("expect_price" in f) f.expect_price = price(f.expect_price) || null;
        f.updated_at = new Date().toISOString();
        if (b.id) { const { error } = await db.from("leads").update(f).eq("id", b.id); if (error) throw new Error(error.message); return json({ ok: true, id: b.id }); }
        if (!f.name && !f.phone && !f.address) return json({ error: "Add a name, phone or address" }, 400);
        if (Number.isFinite(Number(b.property_id)) && Number(b.property_id) > 0) {
          const { data: ex } = await db.from("leads").select("id").eq("property_id", Number(b.property_id)).maybeSingle();
          if (ex) { const { error } = await db.from("leads").update(f).eq("id", ex.id); if (error) throw new Error(error.message); return json({ ok: true, id: ex.id, existing: true }); }
          f.property_id = Number(b.property_id);
        }
        const { data, error } = await db.from("leads").insert({ status: "Lead", last_contact: sydToday(), ...f }).select("id").single();
        if (error) throw new Error(error.message);
        return json({ ok: true, id: data.id });
      }
      case "lead_note": {
        if (!b.id) return json({ error: "No lead" }, 400);
        if (typeof b.body === "string" && b.body.trim()) await db.from("lead_notes").insert({ lead_id: b.id, body: b.body.trim().slice(0, 4000) });
        const upd: Record<string, unknown> = { last_contact: sydToday(), updated_at: new Date().toISOString(), ...pickFields(b, ["follow_up", "temperature", "status", "next_action", "timeframe"]) };
        const { error } = await db.from("leads").update(upd).eq("id", b.id); if (error) throw new Error(error.message);
        return json({ ok: true });
      }
      case "delete_lead_note": {
        // HAY-30: removes one note (for duplicates); the lead must match so a stray id cannot touch another lead's notes
        const nid = Number(b.id), lid = Number(b.lead_id);
        if (b.id == null || b.lead_id == null || !Number.isInteger(nid) || !Number.isInteger(lid) || nid <= 0 || lid <= 0) return json({ error: "Missing note" }, 400);
        const { data, error } = await db.from("lead_notes").delete().eq("id", nid).eq("lead_id", lid).select("id");
        if (error) throw new Error(error.message);
        return json({ ok: true, deleted: data?.length ?? 0 });
      }
      case "import_leads_sheet": return json(await rpc("import_leads", { p: await readLeadSheet(String(b.url ?? "")) }));
      case "save_listing": {
        const f = pickFields(b.listing ?? {}, LISTING_FIELDS);
        if (!f.address) return json({ error: "Add the address" }, 400);
        f.last_seen = new Date().toISOString();
        const q = b.id ? db.from("listings").update(f).eq("id", b.id) : db.from("listings").insert({ ...f, manual: true });
        const { error } = await q; if (error) throw new Error(error.message);
        return json({ ok: true });
      }
      case "remove_listing": { await must(db.from("listings").update({ status: "removed" }).eq("id", b.id)); return json({ ok: true }); }
      case "pipeline": return json({ rows: await rpc("get_pipeline") });
      case "recent_sales": return json({ rows: await rpc("recent_sales_map", { p_days: 90 }) });
      // Call sheet around one home: the map preview (every callable home within 1 km) and the list itself
      case "area_preview": return json(await rpc("area_preview", { p_property_id: Number(b.id) }));
      case "area_list": {
        const r = await rpc("make_area_campaign", { p_property_id: Number(b.id), p_radius: Math.max(50, Math.min(1000, Math.round(Number(b.radius) || 800))) }) as Record<string, unknown>;
        if (r?.error) return json({ error: r.error }, 400);
        return json(r);
      }
      case "set_appt": {
        const at = apptStamp(b.appt_at);
        const { error } = await db.from("pipeline").update({ appt_at: at, updated_at: new Date().toISOString() }).eq("property_id", Number(b.property_id));
        if (error) throw new Error(error.message);
        return json({ ok: true });
      }
      // How an appraisal went: Dignam's price, the owner's hope, other agents, when they'll decide. The first save books the follow ups.
      case "set_appraisal": {
        const p: Record<string, unknown> = { property_id: Number(b.property_id) };
        for (const k of ["appr_low", "appr_high", "expect_price"]) if (k in b) p[k] = price(b[k]);
        for (const k of ["decide_by", "appraised_on"]) if (k in b) p[k] = dateKey(b[k]);
        if ("rivals" in b) p.rivals = String(b.rivals ?? "").slice(0, 200);
        const r = await rpc("set_appraisal", { p });
        if (r !== "ok") return json({ error: r }, 400);
        return json({ ok: true });
      }
      case "set_stage": {
        if (!["appraisal", "listed", "sold", "withdrawn", "listed_other", "lost"].includes(b.stage)) return json({ error: "Unknown stage" }, 400);
        const now = new Date().toISOString();
        const upd: Record<string, unknown> = { property_id: b.property_id, stage: b.stage, updated_at: now, [`${b.stage}_at`]: now };
        if (b.stage === "listed_other") upd.listed_at = null;   // another agency's listing is never counted as ours
        if (typeof b.notes === "string") upd.notes = b.notes.slice(0, 1000);
        const { error } = await db.from("pipeline").upsert(upd);
        if (error) throw new Error(error.message);
        return json({ ok: true });
      }
      case "add_pipeline": {
        const src = ["calls", "card_drop", "crm", "referral", "open_home", "door_knock", "just_listed", "just_sold", "social", "website", "other"];
        const r = { unit: b.unit ?? "", house_number: String(b.house_number ?? "").trim(), street: String(b.street ?? "").trim(), suburb: String(b.suburb ?? "").trim(),
          owner_name: String(b.owner_name ?? "").slice(0, 120), phone: String(b.phone ?? ""), stage: b.stage === "listed" ? "listed" : "appraisal",
          source: src.includes(b.source) ? b.source : "other", notes: typeof b.notes === "string" ? b.notes.slice(0, 1000) : "" };
        if (!r.street || !r.suburb) return json({ error: "Enter the street and suburb" }, 400);
        const pid = await rpc("add_pipeline", { p: r });
        // moving a lead that had no house linked: link it to the house just added, so the board shows one person, not two
        const lid = Number(b.lead_id);
        if (Number.isFinite(lid) && lid > 0 && pid) {
          const { error } = await db.from("leads").update({ property_id: pid, ...(r.stage === "appraisal" ? { status: "Appraisal" } : {}), updated_at: new Date().toISOString() }).eq("id", lid).is("property_id", null);
          if (error) throw new Error(error.message);
        }
        return json({ ok: true, property_id: pid });
      }
      case "set_source": {
        if (!["calls", "card_drop", "crm", "referral", "open_home", "door_knock", "just_listed", "just_sold", "social", "website", "other"].includes(b.source)) return json({ error: "Unknown source" }, 400);
        const { error } = await db.from("pipeline").update({ source: b.source, updated_at: new Date().toISOString() }).eq("property_id", b.property_id);
        if (error) throw new Error(error.message);
        return json({ ok: true });
      }
      case "drops": {
        // Card drop scores are worked out ahead of time (nightly and after imports), so this is a quick read.
        // The phone keeps a copy; if it already has this version only the dropped marks are sent.
        const [{ data: meta }, marks] = await Promise.all([
          db.from("app_cache").select("name, at").in("name", ["drops", "streets"]),
          rpc("drop_marks"),
        ]);
        const version = (meta ?? []).map((m) => m.at).sort().join("|");
        if (version && b.have === version) return json({ same: true, version, dropped: marks });
        let rows: unknown, streets: unknown;
        if ((meta ?? []).length === 2) {
          const { data: c } = await db.from("app_cache").select("name, data").in("name", ["drops", "streets"]);
          rows = c?.find((x) => x.name === "drops")?.data; streets = c?.find((x) => x.name === "streets")?.data;
        } else [rows, streets] = await Promise.all([rpc("drops_list", { p_limit: 60000 }), rpc("street_values")]);
        return gz(req, { rows, streets, version, dropped: marks });
      }
      case "mark_dropped": {
        const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter((n: number) => Number.isFinite(n)).slice(0, 2000);
        if (!ids.length) return json({ error: "No houses given" }, 400);
        return json({ ok: true, n: await rpc("mark_dropped", { p_ids: ids, p_undo: !!b.undo }) });
      }
      case "undo_outcome": {
        const { data: c } = await db.from("calls").select("outcome, property_id").eq("id", b.call_id).maybeSingle();
        if (c?.outcome === "do_not_call") {
          const { data: p } = await db.from("properties").select("phone, phone2").eq("id", c.property_id).single();
          for (const ph of [p?.phone, p?.phone2]) if (ph) await db.from("do_not_call").delete().eq("phone", ph).eq("reason", "Marked in call list");
        }
        if (c?.outcome === "appraisal" || c?.outcome === "listed") {
          const { data: pl } = await db.from("pipeline").select("stage, updated_at").eq("property_id", c.property_id).maybeSingle();
          if (pl && pl.stage === c.outcome && Date.now() - new Date(pl.updated_at).getTime() < 3600e3) await db.from("pipeline").delete().eq("property_id", c.property_id);
        }
        await must(db.from("calls").delete().eq("id", b.call_id));
        return json({ ok: true });
      }
      case "templates": {
        const { data, error } = await db.from("templates").select("*").eq("active", true).order("id");
        if (error) throw new Error(error.message);
        return json({ rows: data });
      }
      case "save_template": {
        const t = { name: String(b.name ?? "").slice(0, 80), body: String(b.body ?? "").slice(0, 600), default_delay: b.default_delay ?? "now" };
        if (!t.name || !t.body) return json({ error: "Name and message are required" }, 400);
        const q = b.id ? db.from("templates").update(t).eq("id", b.id) : db.from("templates").insert(t);
        const { error } = await q; if (error) throw new Error(error.message);
        return json({ ok: true });
      }
      case "delete_template": { await must(db.from("templates").update({ active: false }).eq("id", b.id)); return json({ ok: true }); }
      case "preview_message":
      case "schedule_message": {
        const { data: t } = await db.from("templates").select("*").eq("id", b.template_id).single();
        const { data: p } = await db.from("properties").select("*").eq("id", b.property_id).single();
        if (!t || !p) return json({ error: "Template or property not found" }, 404);
        const fields = { first_name: firstName(p.owner_name), street: p.street ?? "", suburb: p.suburb ?? "", address: [p.house_number, p.street].filter(Boolean).join(" "), appt_date: b.appt_date ?? "", callback_date: b.callback_date ?? "" };
        let body = merge(t.body, fields);
        // A message edited for this one person is sent exactly as written (the template itself never changes)
        if (a !== "preview_message" && typeof b.body === "string" && b.body.trim()) { body = b.body.trim().slice(0, 600); }
        if (a === "preview_message") return json({ body, phone: p.phone });
        if (b.sent_now) {   // sent from the phone's own Messages app just now: record it so it isn't queued again
          const { error } = await db.from("messages").insert({ property_id: p.id, template_id: t.id, body, send_at: new Date().toISOString(), status: "sent", consent_noted: !!b.consent });
          if (error) throw new Error(error.message);
          return json({ send_at: new Date().toISOString(), body, sent: true });
        }
        const { data: s } = await db.from("settings").select("quiet_start, quiet_end").eq("id", 1).single();
        const when = quietAdjust(sendTime(b.when ?? t.default_delay, b.custom_at), s?.quiet_start?.slice(0, 5) ?? "08:00", s?.quiet_end?.slice(0, 5) ?? "20:00", await nswHolidays());
        const { error } = await db.from("messages").insert({ property_id: p.id, template_id: t.id, body, send_at: when.toISOString(), consent_noted: !!b.consent });
        if (error) throw new Error(error.message);
        return json({ send_at: when.toISOString(), body });
      }
      case "messages": {
        const { data, error } = await db.from("messages").select("id, body, send_at, status, properties(owner_name, phone, house_number, street, suburb)").order("send_at", { ascending: false }).limit(100);
        if (error) throw new Error(error.message);
        return json({ rows: data });
      }
      case "mark_sent": { await must(db.from("messages").update({ status: "sent" }).eq("id", b.id).in("status", ["ready", "scheduled"])); return json({ ok: true }); }
      case "cancel_message": { await must(db.from("messages").update({ status: "cancelled" }).eq("id", b.id).in("status", ["scheduled", "ready"])); return json({ ok: true }); }
      case "approve_version": {
        await must(db.from("algo_versions").update({ approved: true }).eq("version", b.version));
        await db.from("run_log").insert({ job: "approve", ok: true, detail: `Version ${b.version} approved` });
        await rpc("mark_drops_dirty"); // card drop scores rebuild in the background within 5 minutes
        return json({ ok: true });
      }
      case "reject_version": { await must(db.from("algo_versions").delete().eq("version", b.version).eq("approved", false)); return json({ ok: true }); }
      case "settings": {
        const allowed = ["seller_list_size", "landlord_list_size", "control_pct", "require_dncr_wash", "quiet_start", "quiet_end", "daily_target", "target_rate",
          "recent_call_days", "noanswer_gap_days", "noanswer_rest_days", "not_interested_days", "lead_closed_days", "appraisal_days", "sold_days"];
        const upd = Object.fromEntries(Object.entries(b.values ?? {}).filter(([k]) => allowed.includes(k)));
        await must(db.from("settings").update(upd).eq("id", 1));
        return json({ ok: true });
      }
      case "regenerate": { const rows = await longRpc("generate_daily_list"); await rpc("mark_drops_dirty"); return json({ rows }); }
      case "import": {
        if (b.kind === "crm_notes" && Array.isArray(b.rows)) {   // office notes from AgentBox contact reports, matched to houses by address
          let n = 0;
          for (let i = 0; i < b.rows.length; i += 500) n += await rpc("import_crm_notes", { rows: b.rows.slice(i, i + 500) });
          return json({ imported: n });
        }
        const kinds = ["properties", "probate", "withdrawn", "dncr", "on_market"];
        if (!kinds.includes(b.kind) || !Array.isArray(b.rows)) return json({ error: "Bad import" }, 400);
        // A "currently for sale" file only marks addresses as off limits; it never changes names or numbers
        // deno-lint-ignore no-explicit-any
        const rows = b.kind === "on_market" ? b.rows.map((r: any) => ({ unit: r.unit, house_number: r.house_number, street: r.street, suburb: r.suburb, postcode: r.postcode })) : b.rows;
        let n = 0;
        for (let i = 0; i < rows.length; i += 500) n += await rpc("import_rows", { kind: b.kind, rows: rows.slice(i, i + 500) });
        if (b.kind === "properties") await rpc("mark_drops_dirty"); // rebuilt in the background so big imports never time out
        return json({ imported: n });
      }
      case "change_password": {
        const r = await rpc("auth_change", { p_old: String(b.old ?? ""), p_new: String(b.new ?? "") });
        if (r !== "ok") return json({ error: r === "bad" ? "Current password is wrong" : "Use at least 10 characters" }, 400);
        return json({ ok: true });
      }
      case "logout": { await rpc("auth_logout", { p_token: token }); return json({ ok: true }); }
      default: return json({ error: "Unknown action" }, 400);
    }
    };
    return op ? await once(op, route) : await route();
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
