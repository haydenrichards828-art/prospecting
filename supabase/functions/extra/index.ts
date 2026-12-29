// Smaller actions kept apart from the main api: referrals, the record of messages sent, street updates.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-session", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });
const seen = new Map<string, number>();
const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "") || null;
const num = (v: unknown) => (v === "" || v == null || !Number.isFinite(Number(v)) ? null : Number(v));
const digits = (v: unknown) => { const d = String(v ?? "").replace(/\D/g, ""); return d.length >= 8 && d.length <= 15 ? d.replace(/^61(\d{9})$/, "0$1") : null; };
const KINDS = ["finance", "conveyancing", "agent", "buyers_agent", "property_management", "trades", "other"];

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
    switch (b.action) {
      case "referrals": { const { data, error } = await db.rpc("referral_overview"); if (error) throw error; return json(data); }
      case "save_partner": {
        const p = b.partner ?? {};
        const row = { name: str(p.name, 120), business: str(p.business, 120), kind: KINDS.includes(p.kind) ? p.kind : "other", phone: digits(p.phone), email: str(p.email, 160) };
        if (!row.name) return json({ error: "Add their name" }, 400);
        if (p.phone && !row.phone) return json({ error: "That phone number doesn't look right" }, 400);
        const q = p.id ? db.from("referral_partners").update(row).eq("id", p.id).select("id").single() : db.from("referral_partners").insert(row).select("id").single();
        const { data, error } = await q; if (error) throw error; return json({ id: data.id });
      }
      case "archive_partner": { const { error } = await db.from("referral_partners").update({ archived: true }).eq("id", b.id); if (error) throw error; return json({ ok: true }); }
      case "save_referral": {
        const r = b.referral ?? {};
        if (r.id) {
          const upd: Record<string, unknown> = { updated_at: new Date().toISOString() };
          if (["sent", "in_progress", "won", "lost"].includes(r.status)) upd.status = r.status;
          if ("fee" in r) upd.fee = num(r.fee);
          if ("paid_at" in r) upd.paid_at = r.paid_at || null;
          if ("note" in r) upd.note = str(r.note, 1000);
          const { error } = await db.from("referrals").update(upd).eq("id", r.id); if (error) throw error; return json({ ok: true });
        }
        if (!r.consent) return json({ error: "Tick that they agreed to be passed on" }, 400);
        if (!r.partner_id) return json({ error: "Pick who you're referring them to" }, 400);
        const row = { partner_id: Number(r.partner_id), person_name: str(r.person_name, 120), person_phone: digits(r.person_phone), lead_id: num(r.lead_id), property_id: num(r.property_id),
          kind: KINDS.includes(r.kind) ? r.kind : null, note: str(r.note, 1000), consent: true, fee: num(r.fee) };
        const { data, error } = await db.from("referrals").insert(row).select("id").single(); if (error) throw error;
        if (row.lead_id) await db.from("lead_notes").insert({ lead_id: row.lead_id, body: `Referred${r.partner_label ? " to " + String(r.partner_label).slice(0, 120) : ""}${row.note ? ": " + row.note : ""}` });
        return json({ id: data.id });
      }
      case "log_send": {
        const row = { channel: ["text", "email", "copy"].includes(b.channel) ? b.channel : "text", kind: str(b.kind, 40), body: str(b.body, 2000), person_name: str(b.person_name, 120),
          phone: digits(b.phone), email: str(b.email, 160), lead_id: num(b.lead_id), property_id: num(b.property_id) };
        const { error } = await db.from("sends").insert(row); if (error) throw error;   // HAY-40: a failed save is no longer reported as saved
        if (row.lead_id && b.channel !== "copy") await db.from("lead_notes").insert({ lead_id: row.lead_id, body: `Sent by ${row.channel}: ${row.body ?? ""}`.slice(0, 4000) });
        return json({ ok: true });
      }
      // what a home sold for and when, typed by hand; and where a deal came from (29 Dec)
      case "set_sale": {
        const p = num(b.sold_price), d = typeof b.sold_on === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.sold_on) ? b.sold_on : null;
        if (p !== null && (p < 50000 || p > 1e8)) return json({ error: "Type the price like 1.76m or 950k" }, 400);
        const { data, error } = await db.from("pipeline").update({ sold_price: p, sold_on: d, updated_at: new Date().toISOString() }).eq("property_id", Number(b.property_id)).select("property_id");
        if (error) throw error; if (!data?.length) return json({ error: "That home isn't in the pipeline" }, 404); return json({ ok: true });
      }
      case "set_source": {
        if (!["calls", "card_drop", "crm", "referral", "open_home", "door_knock", "just_listed", "just_sold", "social", "website", "previous_buyer", "previous_seller", "other"].includes(b.source)) return json({ error: "Unknown source" }, 400);
        const { error } = await db.from("pipeline").update({ source: b.source, updated_at: new Date().toISOString() }).eq("property_id", Number(b.property_id)); if (error) throw error; return json({ ok: true });
      }
      // sharing with other agents (29 Dec): the rules are in the database (share_save, share_undo)
      case "share_data": {
        const [p, h] = await Promise.all([db.from("share_people").select("id,name,job,phone,email,by,outside").eq("archived", false).order("name"),
          db.from("shares").select("id,listing_id,who,why,due,by,created_at").not("listing_id", "is", null).is("undone_at", null).order("created_at", { ascending: false }).limit(300)]);
        if (p.error || h.error) throw p.error || h.error; return json({ people: p.data, homes: h.data });
      }
      case "save_share_person": {
        const p = b.person ?? {}, row = { name: str(p.name, 80), job: str(p.job, 80), phone: digits(p.phone), email: str(p.email, 160), by: ["text", "whatsapp", "email"].includes(p.by) ? p.by : "text", outside: p.outside === true };
        if (!row.name) return json({ error: "Add their name" }, 400);
        if (p.phone && !row.phone) return json({ error: "That phone number doesn't look right" }, 400);
        if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email ?? "")) return json({ error: "That email doesn't look right" }, 400);
        const q = p.id ? db.from("share_people").update({ ...row, archived: p.archived === true }).eq("id", p.id) : db.from("share_people").insert(row);
        const { data, error } = await q.select("id,name,job,phone,email,by,outside").single(); if (error) throw error; return json({ person: data });
      }
      case "share_save": { const { data, error } = await db.rpc("share_save", { p: b.share ?? {} }); if (error) throw error; return json(data); }
      case "share_undo": { const { data, error } = await db.rpc("share_undo", { p_id: b.id }); if (error) throw error; return json(data); }
      case "street_update": { const { data, error } = await db.rpc("street_update", { p_id: Number(b.property_id) }); if (error) throw error; return json({ rows: data }); }
      default: return json({ error: "Unknown action" }, 400);
    }
  } catch (e) {
    return json({ error: (e as Error).message ?? String(e) }, 500);
  }
});
