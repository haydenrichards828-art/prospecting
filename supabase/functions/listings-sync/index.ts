// Hourly import of Dignam's homes for sale from dignam.com.au, so leads can be matched against them (HAY-25).
// Runs from pg_cron at 2 past every hour. Reads the site's own listings feed, then the
// description of any new or week old listing so must haves (pool, flat block, granny flat) can be matched.
// Homes the site shows as Sold, Deposit taken or Leased are left out, so they drop off Properties (HAY-25).
// (9 Dec, HAY-71) Under Offer and Under Contract homes are kept as for sale, with src.under_offer = true so the app can flag them.
// The listing agent and associate names from the site are kept in src (no phones or emails, no photos copied).
// (7 Dec) src also keeps the links to every listing photo and each agent's staff photo on Dignam's own image hosts
// (the app shows them straight from there, nothing is copied), the listing's heading and its open home times.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SITE = "https://www.dignam.com.au";
const UA = { "User-Agent": "Mozilla/5.0 (compatible; DignamProspect/1.0; listing matcher)", Accept: "application/json, text/html" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

// The cron key is remembered, but read again when it doesn't match (it changes every quarter) (HAY-40)
let cronKey: string | null = null;
async function cronOk(req: Request) {
  const got = req.headers.get("x-cron-key") ?? "";
  if (!got) return false;
  if (cronKey && got === cronKey) return true;
  const { data } = await db.from("app_secrets").select("value").eq("name", "cron_key").maybeSingle(); cronKey = data?.value ?? null;
  return !!cronKey && got === cronKey;
}

// "Price Guide $1,450,000 - $1,550,000", "$1.2M", "Offers over $850k", "Contact Agent" -> {min, max}
export function parsePrice(text: string): { min: number | null; max: number | null } {
  const t = String(text || "");
  const nums = [...t.matchAll(/\$?\s?(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(m|mil|million|k)?\b/gi)].map((m) => {
    let n = parseFloat(m[1].replace(/,/g, "")); const u = (m[2] || "").toLowerCase();
    if (u.startsWith("m")) n *= 1e6; else if (u === "k") n *= 1e3;
    return n;
  }).filter((n) => n >= 100_000 && n <= 50_000_000);
  if (!nums.length) return { min: null, max: null };
  if (/over|above|from|excess|\+/i.test(t)) return { min: nums[0], max: null };
  if (/under|below|up to|less than/i.test(t)) return { min: null, max: nums[nums.length - 1] };
  return { min: Math.min(...nums), max: Math.max(...nums) };
}

// Dignam shows "Under Offer" in the price, not the status caption, so check both
const UNAVAILABLE = /\bsold\b|deposit\s*taken|\bleased\b/i;
const UNDER_OFFER = /under\s*offer|under\s*contract/i;

// Agents come in site order; anyone whose position says Associate is the associate, everyone else is a listing agent
function people(x: Record<string, unknown>) {
  const list = (Array.isArray(x.agents) ? x.agents : []).map((a: Record<string, unknown>) => ({
    name: String(a?.name ?? "").trim(), role: String(a?.position ?? "").trim(),
    // the agent's staff photo on Dignam's own site (linked, not copied)
    photo: String(a?.thumbnail ?? a?.avatar ?? "").trim() || null,
  })).filter((a: { name: string }) => a.name);
  const isAssoc = (a: { role: string }) => /associate/i.test(a.role);
  return {
    agent: list.find((a: { role: string }) => !isAssoc(a))?.name ?? null,
    associate: list.find(isAssoc)?.name ?? null,
    agents: list,
  };
}

const strip = (h: string) => h.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|li|div|h\d)>/gi, "\n").replace(/<[^>]+>/g, " ")
  .replace(/&#0?39;|&rsquo;|&lsquo;/g, "'").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/&[a-z#0-9]+;/gi, " ")
  .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();

async function description(url: string): Promise<string | null> {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20_000) });
  if (!r.ok) return null;
  const h = await r.text();
  const i = h.indexOf('class="content-description"'); if (i < 0) return null;
  const j = h.indexOf("single-listing-container__content-right", i);
  const text = strip(h.slice(h.indexOf(">", i) + 1, j > i ? j : i + 30_000)).split(/\n\s*Disclaimer/i)[0].replace(/•/g, "").trim();
  return text ? text.slice(0, 6000) : null;
}

Deno.serve(async (req) => {
  try {
    if (!(await cronOk(req))) return json({ error: "Forbidden" }, 403);
    await req.json().catch(() => ({}));

    const out: Record<string, unknown>[] = [];
    const who = new Map<string, ReturnType<typeof people>>();
    const more = new Map<string, Record<string, unknown>>();
    let total = Infinity, seen = 0, underOffer = 0, leftOut = 0;
    for (let page = 1; seen < total && page <= 10; page++) {
      const r = await fetch(`${SITE}/wp-json/api/listings/all?status=current&type=property&paged=${page}&limit=100`, { headers: UA, signal: AbortSignal.timeout(30_000) });
      if (!r.ok) throw new Error(`Listings feed answered ${r.status}`);
      const j = await r.json();
      total = Number(j.total) || 0;
      const rows = Array.isArray(j.results) ? j.results : [];
      if (!rows.length) break;
      seen += rows.length;
      for (const x of rows) {
        const caption = String(x.statusCaption ?? "");
        if (caption && !/sale/i.test(caption) && !UNDER_OFFER.test(caption)) continue;
        const a = x.address ?? {}, priceText = String(x.price?.value ?? "").trim();
        if (UNAVAILABLE.test(priceText) || UNAVAILABLE.test(caption)) { leftOut++; continue; }
        const uo = UNDER_OFFER.test(priceText) || UNDER_OFFER.test(caption);
        if (uo) underOffer++;
        const p = parsePrice(priceText);
        const land = Number(x.landDetails?.value) || null;
        const ext = String(x.uniqueID || x.ID);
        who.set(ext, people(x));
        const imgs = (Array.isArray(x.images?.list) ? x.images.list : Array.isArray(x.propertyImage?.list) ? x.propertyImage.list : []).filter((u: unknown) => typeof u === "string" && /^https:\/\//.test(u as string)).slice(0, 40);
        const opens = (Array.isArray(x.inspectionTime) ? x.inspectionTime.flat() : []).filter((o: Record<string, unknown>) => o && o.dateTimeFrom)
          .map((o: Record<string, unknown>) => ({ from: String(o.dateTimeFrom), to: String(o.dateTimeTo ?? "") })).slice(0, 6);
        const c = a.coordinates ?? {};
        more.set(ext, { under_offer: uo, photos: imgs, heading: String(x.heading ?? "").trim() || null, opens, lat: Number(c.lat) || null, lng: Number(c.lng) || null });
        out.push({
          ext_id: ext, address: [a.unit ? `${a.unit}/` : "", a.streetAddress || x.title || ""].join("").trim(),
          suburb: a.suburb ?? null, price_text: priceText || null, price_min: p.min, price_max: p.max,
          beds: x.bedrooms ?? null, baths: x.bathrooms ?? null, cars: x.parkingSpaces ?? null, ptype: x.categories ?? null,
          land: land && String(x.landDetails?.unit || "").toLowerCase().startsWith("ha") ? land * 10_000 : land,
          url: x.link ?? null, photo: x.images?.featured ?? x.propertyImage?.featured ?? null,
          off_market: !!x.isOffMarket || /off market/i.test(priceText),
        });
      }
    }
    if (!out.length) throw new Error("The website returned no homes for sale; kept the last list");
    const { data: res, error } = await db.rpc("sync_listings", { p: out });
    if (error) throw new Error(error.message);

    // Listing agent and associate, merged into src after sync_listings has rewritten it
    let tagged = 0;
    const { data: cur } = await db.from("listings").select("id, ext_id, src").eq("manual", false).in("ext_id", [...who.keys()]);
    for (const l of cur ?? []) {
      const p = who.get(l.ext_id); if (!p) continue;
      const src = { ...(l.src ?? {}), agent: p.agent, associate: p.associate, agents: p.agents, ...(more.get(l.ext_id) ?? {}) };
      const { error: e2 } = await db.from("listings").update({ src }).eq("id", l.id);
      if (!e2) tagged++;
    }

    // Descriptions for new listings and anything not read in a week, a few at a time
    const { data: need } = await db.from("listings").select("ext_id, url").eq("status", "for_sale").eq("manual", false)
      .or(`desc_at.is.null,desc_at.lt.${new Date(Date.now() - 7 * 864e5).toISOString()}`).limit(80);
    let read = 0;
    const queue = [...(need ?? [])];
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (queue.length) {
        const l = queue.shift()!; if (!l.url) continue;
        try { const d = await description(l.url); if (d) { await db.rpc("set_listing_desc", { p_ext: l.ext_id, p_desc: d }); read++; } } catch { /* try again next hour */ }
      }
    }));
    const detail = `${out.length - underOffer} for sale, ${underOffer} under offer, ${leftOut} sold or taken left out (${(res as Record<string, number>).new} new, ${(res as Record<string, number>).gone} gone), ${tagged} with agent, ${read} descriptions read`;
    await db.from("run_log").insert({ job: "dignam_listings", ok: true, detail });
    return json({ ok: true, ...(res as object), under_offer: underOffer, left_out: leftOut, tagged, read, detail });
  } catch (e) {
    await db.from("run_log").insert({ job: "dignam_listings", ok: false, detail: (e as Error).message });
    return json({ error: (e as Error).message }, 500);
  }
});
