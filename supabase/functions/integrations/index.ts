// Integrations (Hayden, 9 Dec: "an integrations tab in the settings for everything useful, front end and back end, all
// working from the get go"). Only things that work with nothing new to sign up for. Kept per agency in agency_integrations.
//
// Signed in (x-session header), POST {action}:
//   list            everything in one go: the calendar link, the website enquiry address, the work mailbox, whether
//                   Linear and the Do Not Call Register have their keys, and when each automatic data feed last ran
//   on / off / reset {kind: calendar | leadform}   turn a private link on, off, or swap it for a new one
//   save            {kind, settings}  calendar.what, leadform.source, workmail {addr, kind}
//
// No sign in, the private token is the key (like Google Calendar's secret address):
//   GET  ?cal=<token>   a calendar feed (iCalendar) of appraisals, booked call backs and lead follow ups, for Apple
//                       Calendar, Google Calendar or Outlook to subscribe to
//   POST ?lead=<token>  a website or form enquiry becomes a lead (or a note on the lead with the same phone number).
//                       Takes JSON or a plain HTML form. {"test":true} checks it without saving anything.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const BASE = `${Deno.env.get("SUPABASE_URL")}/functions/v1/integrations`;
const AGENCY = "00000000-0000-4000-8000-000000000001";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-session", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const seen = new Map<string, number>();
const token = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const sydDay = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(d);

// what the automatic feeds are called in the app, and how long before a feed counts as late
const FEEDS: [string, string, number][] = [
  ["dignam_listings", "Dignam's homes for sale", 3], ["agency_sync", "Other agencies' listings", 26], ["vg_import", "NSW sales (Valuer General)", 72],
  ["da_import", "Development applications", 50], ["cdc_import", "Complying development", 50], ["probate_sync", "Probate notices", 50],
  ["daily_list", "Today's call list", 26], ["dncr_wash", "Do Not Call Register check", 26], ["backup", "Nightly backup", 26], ["backup_offsite", "Offsite backup", 26]];

async function row(kind: string) {
  const { data } = await db.from("agency_integrations").select("*").eq("agency_id", AGENCY).eq("kind", kind).maybeSingle();
  return data as null | { status: string; settings: Record<string, unknown>; connected_at: string | null; last_sync_at: string | null; last_error: string | null };
}
async function put(kind: string, patch: Record<string, unknown>) {
  const cur = await row(kind);
  const settings = { ...(cur?.settings ?? {}), ...((patch.settings as Record<string, unknown>) ?? {}) };
  const { error } = await db.from("agency_integrations").upsert({ agency_id: AGENCY, kind, status: cur?.status ?? "not_connected", ...patch, settings });
  if (error) throw error;
}
async function byToken(kind: string, t: string) {
  if (!t || t.length < 20) return null;
  const { data } = await db.from("agency_integrations").select("agency_id, settings").eq("kind", kind).eq("status", "connected").eq("settings->>token", t).maybeSingle();
  return data as null | { agency_id: string; settings: Record<string, unknown> };
}

// ---------- calendar feed ----------
const icsEsc = (s: string) => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
function fold(line: string) { // lines over 75 bytes continue on the next line after a space
  const out: string[] = []; let cur = "", n = 0;
  for (const ch of line) { const b = new TextEncoder().encode(ch).length; if (n + b > 74) { out.push(cur); cur = " "; n = 1; } cur += ch; n += b; }
  out.push(cur); return out.join("\r\n");
}
const addrOf = (p: Record<string, unknown> | null) => p ? [[p.unit ? p.unit + "/" : "", p.house_number ?? "", " ", p.street ?? ""].join("").trim(), p.suburb].filter(Boolean).join(", ") : "";
async function calendar(t: string) {
  const it = await byToken("calendar", t);
  if (!it) return new Response("This calendar link has been turned off or reset in Prospect. Settings, Integrations, Calendar has the new one.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const what = Array.isArray(it.settings.what) ? it.settings.what as string[] : ["appraisals", "callbacks", "followups"];
  const now = Date.now(), ev: string[] = [], made = stamp(new Date());
  const add = (uid: string, lines: string[]) => ev.push(["BEGIN:VEVENT", `UID:${uid}@prospect`, `DTSTAMP:${made}`, ...lines, "END:VEVENT"].map(fold).join("\r\n"));
  const props = new Map<number, Record<string, unknown>>(), leadBy = new Map<number, Record<string, unknown>>();
  const need = async (ids: number[]) => { const ask = [...new Set(ids)].filter((i) => i && !props.has(i)); if (!ask.length) return;
    const { data } = await db.from("properties").select("id, unit, house_number, street, suburb, owner_name, phone").in("id", ask); (data ?? []).forEach((p) => props.set(p.id, p));
    const { data: ls } = await db.from("leads").select("id, name, phone, property_id").in("property_id", ask); (ls ?? []).forEach((l) => leadBy.set(l.property_id, l)); };
  if (what.includes("appraisals")) {
    const { data } = await db.from("pipeline").select("property_id, stage, appt_at").eq("agency_id", it.agency_id).not("appt_at", "is", null)
      .gte("appt_at", new Date(now - 60 * 864e5).toISOString()).lte("appt_at", new Date(now + 365 * 864e5).toISOString());
    await need((data ?? []).map((r) => r.property_id));
    for (const r of data ?? []) { const p = props.get(r.property_id) ?? null, l = leadBy.get(r.property_id), a = addrOf(p), s = new Date(r.appt_at);
      const who = (l?.name || p?.owner_name || "") as string, ph = (l?.phone || p?.phone || "") as string;
      add(`appr-${r.property_id}-${stamp(s)}`, [`DTSTART:${stamp(s)}`, `DTEND:${stamp(new Date(+s + 3600e3))}`, `SUMMARY:${icsEsc("Appraisal: " + (a || who || "home"))}`,
        `LOCATION:${icsEsc(a)}`, `DESCRIPTION:${icsEsc([who, ph].filter(Boolean).join(", "))}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Appraisal", "TRIGGER:-PT1H", "END:VALARM"]); }
  }
  if (what.includes("callbacks")) {
    const { data } = await db.from("reminders").select("id, property_id, callback_at, notes").eq("agency_id", it.agency_id).is("cancelled_at", null)
      .gte("callback_at", new Date(now - 14 * 864e5).toISOString()).lte("callback_at", new Date(now + 180 * 864e5).toISOString());
    await need((data ?? []).map((r) => r.property_id));
    for (const r of data ?? []) { const p = props.get(r.property_id) ?? null, l = leadBy.get(r.property_id), s = new Date(r.callback_at);
      const who = (l?.name || p?.owner_name || addrOf(p) || "someone") as string, ph = (l?.phone || p?.phone || "") as string;
      add(`cb-${r.id}`, [`DTSTART:${stamp(s)}`, `DTEND:${stamp(new Date(+s + 900e3))}`, `SUMMARY:${icsEsc("Call back: " + who)}`, `LOCATION:${icsEsc(addrOf(p))}`,
        `DESCRIPTION:${icsEsc([ph, r.notes].filter(Boolean).join("\n"))}`, "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Call back", "TRIGGER:-PT10M", "END:VALARM"]); }
  }
  if (what.includes("followups")) {
    const from = sydDay(new Date(now - 7 * 864e5)), to = sydDay(new Date(now + 90 * 864e5));
    const { data } = await db.from("leads").select("id, name, phone, address, suburb, follow_up, follow_up_time, next_action, status").eq("agency_id", it.agency_id)
      .gte("follow_up", from).lte("follow_up", to).not("status", "in", "(Sold,Purchased,\"Listed Elsewhere\",\"Do Not Contact\")");
    for (const l of data ?? []) { const d = String(l.follow_up).replace(/-/g, ""), nx = new Date(Date.parse(l.follow_up + "T00:00:00Z") + 864e5).toISOString().slice(0, 10).replace(/-/g, "");
      const tm = l.follow_up_time ? String(l.follow_up_time).slice(0, 5).replace(":", "") : "", te = tm ? String(+tm.slice(0, 2) * 60 + +tm.slice(2) + 15) : "";
      const when = tm ? [`DTSTART;TZID=Australia/Sydney:${d}T${tm}00`, `DTEND;TZID=Australia/Sydney:${d}T${String(Math.min(23, Math.floor(+te / 60))).padStart(2, "0")}${String(+te % 60).padStart(2, "0")}00`] : [`DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${nx}`];
      add(`fu-${l.id}-${d}`, [...when, `SUMMARY:${icsEsc((l.next_action || "Follow up") + ": " + (l.name || l.address || "lead"))}`,
        `LOCATION:${icsEsc([l.address, l.suburb].filter(Boolean).join(", "))}`, `DESCRIPTION:${icsEsc([l.phone, l.status].filter(Boolean).join(", "))}`, "TRANSP:TRANSPARENT"]); }
  }
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Prospect//Calendar//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Prospect",
    "X-WR-TIMEZONE:Australia/Sydney", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H", ...ev, "END:VCALENDAR"].join("\r\n") + "\r\n";
  await db.from("agency_integrations").update({ last_sync_at: new Date().toISOString() }).eq("agency_id", it.agency_id).eq("kind", "calendar");
  return new Response(body, { headers: { ...cors, "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": "inline; filename=prospect.ics", "Cache-Control": "no-store" } });
}

// ---------- website enquiries ----------
const hits = new Map<string, number[]>();
const pick = (f: Record<string, string>, ...names: string[]) => { for (const n of names) { const k = Object.keys(f).find((x) => x.toLowerCase().replace(/[\s_-]/g, "") === n); if (k && String(f[k]).trim()) return String(f[k]).trim(); } return ""; };
function phoneOf(raw: string) { let d = raw.replace(/\D/g, ""); if (d.startsWith("61") && d.length === 11) d = "0" + d.slice(2); if (d.length === 9 && /^[2-478]/.test(d)) d = "0" + d; return d; }
async function enquiry(req: Request, t: string) {
  const it = await byToken("leadform", t);
  if (!it) return json({ error: "This enquiry address is turned off. Prospect, Settings, Integrations, Website enquiries has the current one." }, 404);
  const ct = req.headers.get("content-type") ?? ""; let f: Record<string, string> = {};
  try {
    if (ct.includes("application/json")) f = Object.fromEntries(Object.entries(await req.json()).map(([k, v]) => [k, typeof v === "string" ? v : typeof v === "boolean" || typeof v === "number" ? String(v) : JSON.stringify(v)]));
    else { const fd = await req.formData(); fd.forEach((v, k) => { if (typeof v === "string") f[k] = v; }); }
  } catch { return json({ error: "Send JSON or a normal form" }, 400); }
  const next = pick(f, "next", "redirect"), html = !ct.includes("application/json") && (req.headers.get("accept") ?? "").includes("text/html");
  const done = (b: Record<string, unknown>, s = 200) => next && /^https:\/\//.test(next) && s < 300 ? Response.redirect(next, 303)
    : html ? new Response(`<!doctype html><meta name=viewport content="width=device-width"><body style="font:16px system-ui;padding:40px;text-align:center">${s < 300 ? "Thanks, we'll be in touch soon." : "Sorry, that didn't go through. Please call us instead."}</body>`, { status: s, headers: { ...cors, "Content-Type": "text/html; charset=utf-8" } })
    : json(b, s);
  if (pick(f, "gotcha", "website", "url", "honeypot")) return done({ ok: true });   // a bot filled the hidden field
  const name = pick(f, "name", "fullname", "yourname") || [pick(f, "firstname", "first"), pick(f, "lastname", "last", "surname")].filter(Boolean).join(" ");
  const phone = phoneOf(pick(f, "phone", "mobile", "phonenumber", "mobilenumber", "tel", "contactnumber")), email = pick(f, "email", "emailaddress");
  const address = pick(f, "address", "propertyaddress", "street", "streetaddress"), suburb = pick(f, "suburb", "city", "town");
  const message = pick(f, "message", "comments", "comment", "enquiry", "inquiry", "notes", "details"), source = (pick(f, "source", "leadsource") || String(it.settings.source || "Website")).slice(0, 40);
  if (phone.length < 8 && !/@/.test(email)) return done({ error: "Needs a phone number or an email address" }, 400);
  const test = /^(1|true|yes)$/i.test(pick(f, "test"));
  const nowMs = Date.now(), h = (hits.get(t) ?? []).filter((x) => nowMs - x < 3600e3);
  if (!test && h.length >= 60) return done({ error: "Too many enquiries this hour" }, 429);
  let match: { id: number; name: string | null } | null = null;
  if (phone.length >= 8) { const { data } = await db.from("leads").select("id, name, phone").eq("agency_id", it.agency_id).not("phone", "is", null).ilike("phone", `%${phone.slice(-3)}%`).limit(200);
    match = (data ?? []).find((l) => String(l.phone).replace(/\D/g, "").slice(-9) === phone.slice(-9)) ?? null; }
  const note = [`${source} enquiry`, message, email ? `Email: ${email}` : "", !match ? "" : [name && `Name given: ${name}`, address && `Address given: ${[address, suburb].filter(Boolean).join(", ")}`].filter(Boolean).join(". ")]
    .filter(Boolean).join("\n").slice(0, 4000);
  if (test) return done({ ok: true, test: true, would: match ? `add a note to lead ${match.id}${match.name ? " (" + match.name + ")" : ""}` : "make a new lead", name: name || null, phone: phone || null, email: email || null, address: [address, suburb].filter(Boolean).join(", ") || null, source, note });
  hits.set(t, [...h, nowMs]);
  const today = sydDay(); let id: number;
  if (match) { id = match.id; const { error } = await db.from("leads").update({ follow_up: today, next_action: "Call", updated_at: new Date().toISOString() }).eq("id", id); if (error) throw error; }
  else { const { data, error } = await db.from("leads").insert({ agency_id: it.agency_id, name: name || (email ? email.split("@")[0] : "Website enquiry"), phone: phone || null, address: address || null,
      suburb: suburb || null, source, status: "Lead", next_action: "Call", follow_up: today, timeframe: "Unknown" }).select("id").single();
    if (error) throw error; id = data.id; }
  const { error: ne } = await db.from("lead_notes").insert({ lead_id: id, body: note, agency_id: it.agency_id }); if (ne) throw ne;
  await db.from("agency_integrations").update({ last_sync_at: new Date().toISOString(), last_error: null }).eq("agency_id", it.agency_id).eq("kind", "leadform");
  return done({ ok: true, id, matched: !!match });
}

// ---------- the settings page ----------
async function list() {
  const [cal, lf, wm] = await Promise.all([row("calendar"), row("leadform"), row("workmail")]);
  const on = (r: typeof cal) => r?.status === "connected" && typeof r.settings?.token === "string";
  const [zp, sl, nt] = await Promise.all(["zapier", "slack", "notion"].map(row));
  const on2 = (r: any) => r?.status === "connected";
  const hookOut = (r: any) => ({ on: on2(r), events: r?.settings?.events ?? EVENTS, url: on2(r) ? String(r.settings.url).replace(/\/[^/]{6,}$/, "/…") : null, last: r?.last_sync_at ?? null, error: r?.last_error ?? null });
  const feeds = await Promise.all(FEEDS.map(async ([job, label, hrs]) => {
    const { data } = await db.from("run_log").select("ok, detail, created_at").eq("job", job).order("created_at", { ascending: false }).limit(1).maybeSingle();
    const late = !data || Date.now() - Date.parse(data.created_at) > hrs * 3600e3;
    return { job, label, last: data?.created_at ?? null, ok: !!data && data.ok !== false && !late, late, detail: data && data.ok === false ? String(data.detail ?? "").slice(0, 200) : null };
  }));
  const { data: lin } = await db.from("run_log").select("ok, created_at").eq("job", "support_linear").order("created_at", { ascending: false }).limit(1).maybeSingle();
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const { count: enq } = await db.from("lead_notes").select("id", { count: "exact", head: true }).gte("created_at", since).ilike("body", "%enquiry%");
  return {
    calendar: { on: on(cal), url: on(cal) ? `${BASE}?cal=${cal!.settings.token}` : null, what: cal?.settings?.what ?? ["appraisals", "callbacks", "followups"], last: cal?.last_sync_at ?? null },
    leadform: { on: on(lf), url: on(lf) ? `${BASE}?lead=${lf!.settings.token}` : null, source: lf?.settings?.source ?? "Website", last: lf?.last_sync_at ?? null, week: enq ?? 0 },
    workmail: { addr: wm?.settings?.addr ?? null, kind: wm?.settings?.kind ?? null },
    linear: { on: !!Deno.env.get("LINEAR_API_KEY"), last: lin?.created_at ?? null, ok: lin?.ok ?? null },
    zapier: hookOut(zp), slack: hookOut(sl), notion: { on: on2(nt), events: nt?.settings?.events ?? ["note_added"], db: nt?.settings?.db ?? null, last: nt?.last_sync_at ?? null, error: nt?.last_error ?? null },
    dncr: { on: !!(Deno.env.get("DNCR_TELEMARKETER_ID") && Deno.env.get("DNCR_PASSWORD")) },
    feeds,
  };
}


// ---------- Zapier, Slack and Notion (11 Dec): Prospect sends events out when things happen ----------
const HOOK_RX: Record<string, RegExp> = { zapier: /^https:\/\/(hooks\.zapier\.com|hook\.[a-z0-9]+\.make\.com)\//, slack: /^https:\/\/hooks\.slack\.com\// };
const EVENTS = ["lead_added", "appraisal_booked", "listing_won", "sold", "note_added"];
const SAY: Record<string, (d: Record<string, unknown>) => string> = {
  lead_added: d => `New lead: ${d.name ?? "someone"}${d.address ? `, ${d.address}` : ""}`,
  appraisal_booked: d => `Appraisal booked${d.name ? ` with ${d.name}` : ""}${d.address ? ` at ${d.address}` : ""}${d.when ? `, ${d.when}` : ""}`,
  listing_won: d => `Listing won${d.address ? `: ${d.address}` : ""}${d.name ? ` (${d.name})` : ""}`,
  sold: d => `Sold${d.address ? `: ${d.address}` : ""}${d.name ? ` (${d.name})` : ""}`,
  note_added: d => `Note on ${d.name ?? "a lead"}: ${String(d.note ?? "").slice(0, 300)}`,
};
async function notionTitle(tokenN: string, dbId: string) {
  const r = await fetch(`https://api.notion.com/v1/databases/${dbId}`, { headers: { Authorization: `Bearer ${tokenN}`, "Notion-Version": "2022-06-28" } });
  if (!r.ok) throw new Error(r.status === 404 ? "Notion can't see that database. Share it with your Prospect connection in Notion." : "Notion didn't accept that secret");
  const j = await r.json(); return Object.entries(j.properties ?? {}).find(([, v]: [string, any]) => v.type === "title")?.[0] ?? "Name";
}
async function fire(event: string, d: Record<string, unknown>) {
  const out: string[] = [];
  for (const kind of ["zapier", "slack", "notion"]) {
    const it: any = await row(kind); if (it?.status !== "connected") continue;
    const ev: string[] = it.settings?.events ?? EVENTS; if (!ev.includes(event)) continue;
    try {
      let r: Response;
      if (kind === "zapier") r = await fetch(it.settings.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event, at: new Date().toISOString(), ...d }) });
      else if (kind === "slack") r = await fetch(it.settings.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: SAY[event]?.(d) ?? event }) });
      else r = await fetch("https://api.notion.com/v1/pages", { method: "POST", headers: { Authorization: `Bearer ${it.settings.token}`, "Notion-Version": "2022-06-28", "Content-Type": "application/json" },
        body: JSON.stringify({ parent: { database_id: it.settings.db }, properties: { [it.settings.title ?? "Name"]: { title: [{ text: { content: (SAY[event]?.(d) ?? event).slice(0, 180) } }] } },
          children: d.note ? [{ object: "block", type: "paragraph", paragraph: { rich_text: [{ text: { content: String(d.note).slice(0, 1900) } }] } }] : [] }) });
      await db.from("agency_integrations").update({ last_sync_at: new Date().toISOString(), last_error: r.ok ? null : `HTTP ${r.status}` }).eq("agency_id", AGENCY).eq("kind", kind);
      if (r.ok) out.push(kind);
    } catch (e) { await db.from("agency_integrations").update({ last_error: String(e).slice(0, 200) }).eq("agency_id", AGENCY).eq("kind", kind); }
  }
  return out;
}

const ZT: Record<string, string> = {
  epi: "https://mapprod3.environment.nsw.gov.au/arcgis/rest/services/Planning/EPI_Primary_Planning_Layers/MapServer/export",
  cad: "https://portal.spatial.nsw.gov.au/server/rest/services/NSW_Land_Parcel_Property_Theme/FeatureServer/export" };
async function zoneTile(u: URL) {
  const base = ZT[u.searchParams.get("zt") ?? ""], bb = (u.searchParams.get("bbox") ?? "").split(",").map(Number);
  if (!base || bb.length !== 4 || bb.some((n) => !isFinite(n)) || bb[2] - bb[0] > 200000) return new Response("Bad tile", { status: 400, headers: cors });
  const layer = u.searchParams.get("zt") === "epi" ? 2 : 9;
  const r = await fetch(`${base}?bbox=${bb.map((n) => n.toFixed(1)).join(",")}&bboxSR=3857&imageSR=3857&size=256,256&format=png32&transparent=true&layers=show:${layer}&f=image`);
  if (!r.ok) return new Response("Tile failed", { status: 502, headers: cors });
  return new Response(await r.arrayBuffer(), { headers: { ...cors, "Content-Type": r.headers.get("content-type") ?? "image/png", "Cache-Control": "public, max-age=604800" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const u = new URL(req.url);
  try {
    if (u.searchParams.get("cal")) return await calendar(u.searchParams.get("cal")!);
    // 11 Dec: zoning and lot line map tiles, passed through so the browser map is allowed to draw them (NSW servers send no CORS)
    if (u.searchParams.get("zt")) return await zoneTile(u);
    if (u.searchParams.get("lead")) return req.method === "POST" ? await enquiry(req, u.searchParams.get("lead")!) : json({ ok: true, note: "Send enquiries here with POST" });
    if (req.method !== "POST") return json({ error: "Not found" }, 404);
    const t = req.headers.get("x-session") ?? "";
    if (!t) return json({ error: "Not signed in" }, 401);
    if (!((seen.get(t) ?? 0) > Date.now())) {
      const { data } = await db.rpc("auth_check", { p_token: t });
      if (!data) return json({ error: "Not signed in" }, 401);
      seen.set(t, Date.now() + 60_000); if (seen.size > 50) seen.clear();
    }
    const b = await req.json().catch(() => ({}));
    const kind = String(b.kind ?? "");
    if (b.action === "list") return json(await list());
    if (b.action === "on" || b.action === "reset") {
      if (!["calendar", "leadform"].includes(kind)) return json({ error: "Unknown integration" }, 400);
      await put(kind, { status: "connected", connected_at: new Date().toISOString(), settings: { token: token() } });
      return json(await list());
    }
    // 11 Dec: the latest sale of every other unit in the same building
    if (b.action === "building_sales") { const { data, error } = await db.rpc("building_sales", { p_id: Number(b.id) }); if (error) return json({ error: error.message }, 400); return json({ rows: data ?? [] }); }
    // 11 Dec: a follow up can have a time (null = no time); the date itself still saves through save_lead
    if (b.action === "fu_time") { const t = b.time == null || b.time === "" ? null : String(b.time);
      if (t !== null && !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) return json({ error: "Bad time" }, 400);
      const { error } = await db.from("leads").update({ follow_up_time: t }).eq("id", Number(b.id)); if (error) return json({ error: error.message }, 400); return json({ ok: true }); }
    // 11 Dec: possible duplicates of one person, and merging two people into one (the database picks which to keep)
    if (b.action === "dupes") { const { data, error } = await db.rpc("lead_dupes", { p_id: Number(b.id) }); if (error) return json({ error: error.message }, 400); return json({ rows: data ?? [] }); }
    if (b.action === "merge") { const { data, error } = await db.rpc("merge_leads", { p_a: Number(b.a), p_b: Number(b.b) }); if (error) return json({ error: error.message }, 400); return json({ id: data }); }
    // 11 Dec: the zone of every home on the card drop map, ids delta packed ("5,3,1" means 5, 8, 9)
    if (b.action === "drop_zones") {
      const { data, error } = await db.rpc("drop_zones"); if (error) return json({ error: error.message }, 400);
      const out: Record<string, string> = {};
      for (const [z, ids] of Object.entries((data ?? {}) as Record<string, number[]>)) { let prev = 0; out[z] = ids.map((n) => { const d = n - prev; prev = n; return d; }).join(","); }
      return json({ zones: out });
    }
    // 11 Dec: a call list around an address, only the zones picked (the main api's area_list has no zones)
    if (b.action === "area_zoned") {
      const zones = (Array.isArray(b.zones) ? b.zones : []).map((z: unknown) => String(z).toUpperCase().slice(0, 6)).filter(Boolean).slice(0, 20);
      const { data, error } = await db.rpc("make_area_campaign", { p_property_id: Number(b.id), p_radius: Math.max(50, Math.min(1000, Math.round(Number(b.radius) || 800))), p_zones: zones.length ? zones : null });
      if (error) return json({ error: error.message }, 400); if ((data as any)?.error) return json({ error: (data as any).error }, 400); return json(data);
    }
    if (b.action === "fire") { if (!EVENTS.includes(String(b.event))) return json({ error: "Unknown event" }, 400); return json({ sent: await fire(String(b.event), b.data ?? {}) }); }
    if (b.action === "test") { if (!["zapier", "slack", "notion"].includes(kind)) return json({ error: "Unknown integration" }, 400);
      const it = await row(kind); if (it?.status !== "connected") return json({ error: "Turn it on first" }, 400);
      const sent = await fire(kind === "notion" ? "note_added" : "lead_added", { name: "Test from Prospect", address: "1 Test St, Thirroul", note: "This is a test. You can delete it.", test: true });
      return json({ ok: sent.includes(kind) }); }
    if (b.action === "off") {
      if (!["calendar", "leadform", "workmail", "zapier", "slack", "notion"].includes(kind)) return json({ error: "Unknown integration" }, 400);
      await put(kind, { status: "not_connected", settings: { token: null } });
      return json(await list());
    }
    if (b.action === "save") {
      const s = b.settings ?? {};
      if (kind === "calendar") { const what = (Array.isArray(s.what) ? s.what : []).filter((x: string) => ["appraisals", "callbacks", "followups"].includes(x)); await put(kind, { settings: { what } }); }
      else if (kind === "leadform") await put(kind, { settings: { source: String(s.source ?? "Website").slice(0, 40) || "Website" } });
      else if (kind === "workmail") {
        const addr = String(s.addr ?? "").trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(addr)) return json({ error: "That email address doesn't look right" }, 400);
        await put(kind, { status: "connected", connected_at: new Date().toISOString(), settings: { addr, kind: s.kind === "gmail" ? "gmail" : "outlook" } });
      } else if (kind === "zapier" || kind === "slack") {
        const url = String(s.url ?? "").trim(); if (!HOOK_RX[kind].test(url)) return json({ error: kind === "slack" ? "Paste the Slack webhook address, it starts with https://hooks.slack.com/" : "Paste the Zapier webhook address, it starts with https://hooks.zapier.com/" }, 400);
        const events = (Array.isArray(s.events) ? s.events : EVENTS).filter((x: string) => EVENTS.includes(x));
        await put(kind, { status: "connected", connected_at: new Date().toISOString(), settings: { url, events } });
      } else if (kind === "notion") {
        const cur: any = await row("notion"); const tk = String(s.token ?? "").trim() || cur?.settings?.token || "";
        const dbId = (String(s.db ?? "").replace(/-/g, "").match(/[0-9a-f]{32}/i) || [])[0] || cur?.settings?.db || "";
        if (!/^(secret_|ntn_)/.test(tk)) return json({ error: "Paste the secret from your Notion connection, it starts with ntn_ or secret_" }, 400);
        if (!dbId) return json({ error: "Paste the link to the Notion database" }, 400);
        const title = await notionTitle(tk, dbId);
        const events = (Array.isArray(s.events) ? s.events : ["note_added"]).filter((x: string) => EVENTS.includes(x));
        await put(kind, { status: "connected", connected_at: new Date().toISOString(), settings: { token: tk, db: dbId, title, events } });
      } else return json({ error: "Unknown integration" }, 400);
      return json(await list());
    }
    return json({ error: "Unknown action" }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
