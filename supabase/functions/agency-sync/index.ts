// Reads public listing pages from agency websites whose terms and robots.txt allow it, facts only
// (address, status, sold date and price when shown, beds, baths, cars, land size, agent). No photos, no descriptions.
//   {"mode":"discover"}  reads each agency's sitemaps, queues listing pages in our suburbs, marks listings that vanished
//   {"mode":"work"}      fetches queued pages for about 50 seconds, keeping each site's polite delay
// Agencies left out on purpose: Stone, Belle, McNeice X (terms forbid scraping or commercial use),
// McGrath and Ray White (block automated access), Seacliff (blocks AI tools). Those come later via Domain.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// The cron key is remembered, but read again when it doesn't match: it changes every quarter, and a remembered old key
// refused the every minute run until this copy of the function restarted (HAY-40)
let cronKey: string | null = null;
async function cronOk(req: Request) {
  const got = req.headers.get("x-cron-key") ?? "";
  if (!got) return false;
  if (cronKey && got === cronKey) return true;
  const { data } = await db.from("app_secrets").select("value").eq("name", "cron_key").maybeSingle(); cronKey = data?.value ?? null;
  return !!cronKey && got === cronKey;
}
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });
const log = (ok: boolean, detail: string) => db.from("run_log").insert({ job: "agency_sync", ok, detail: detail.slice(0, 500) });
const UA = { "User-Agent": "Mozilla/5.0 (compatible; DignamProspect/1.0; listings facts for a local agent)" };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Agency = { key: string; name: string; delay: number; sitemaps: () => Promise<{ url: string; kind: string }[]> };
const locs = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
async function get(url: string) { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30_000) }); if (!r.ok) throw new Error(`${r.status} ${url}`); return await r.text(); }
// A sitemap must answer from where it was asked. HAY-40: The Agency moved its site on 1 Dec and its old sitemaps now redirect
// to an unrelated one, which read as "no listings" and marked its homes off the market every 3 hours.
async function sitemap(url: string) {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  if (r.redirected && new URL(r.url).pathname !== new URL(url).pathname) throw new Error(`sitemap moved: ${url} now goes to ${r.url}`);
  return await r.text();
}
const cns = (base: string) => async () => {
  const out: { url: string; kind: string }[] = [];
  for (const kind of ["forsale", "sold", "forlease"]) for (const u of locs(await sitemap(`${base}/cns/sitemap/${kind}`))) out.push({ url: u, kind });
  return out;
};
const prd = (offices: string[]) => async () => {
  const out: { url: string; kind: string }[] = [];
  for (const o of offices) {
    const idx = locs(await sitemap(`https://www.prd.com.au/${o}/sitemap-index.xml`)).filter((u) => /listing|propert|sold|sale|lease/i.test(u));
    for (const sm of idx) for (const u of locs(await sitemap(sm))) out.push({ url: u, kind: /sold/i.test(sm) ? "sold" : /lease|rent/i.test(sm) ? "forlease" : "forsale" });
    await sleep(10000);
  }
  return out;
};
const AGENCIES: Agency[] = [
  { key: "laurence_morgan", name: "Laurence Morgan", delay: 1500, sitemaps: cns("https://www.laurencemorgan.com.au") },
  { key: "the_agency", name: "The Agency", delay: 1500, sitemaps: cns("https://theagency.com.au") },
  { key: "prd", name: "PRD", delay: 10000, sitemaps: prd(["woonona-bulli", "dapto"]) },
];

let suburbSlugs: string[] | null = null;
async function slugs(): Promise<string[]> {
  if (suburbSlugs) return suburbSlugs;
  const { data } = await db.rpc("known_suburbs");
  const out: string[] = (data ?? []).map((s: { suburb: string }) => s.suburb.toLowerCase().replace(/[^a-z0-9]+/g, "-"));
  suburbSlugs = out;
  return out;
}
const inArea = (url: string, ss: string[]) => { const u = url.toLowerCase(); return ss.some((s) => u.includes(`-${s}-`) || u.endsWith(`-${s}`) || u.includes(`/${s}-`)); };

async function discover() {
  const ss = await slugs(); const notes: string[] = [];
  for (const a of AGENCIES) {
    try {
      const listed = await a.sitemaps();
      // an empty sitemap means the site changed, not that every listing sold: nothing is marked off the market (HAY-40)
      if (!listed.length) throw new Error("sitemaps listed no pages at all");
      const all = listed.filter((x) => inArea(x.url, ss));
      // new pages are queued; pages last seen live are rechecked every round so a sale shows up fast
      const rows = all.map((x) => ({ url: x.url, agency: a.key, kind: x.kind }));
      for (let i = 0; i < rows.length; i += 500) await db.from("agency_queue").upsert(rows.slice(i, i + 500), { onConflict: "url", ignoreDuplicates: true });
      await db.rpc("agency_requeue_live", { p_agency: a.key }); // recheck pages last seen for sale, under offer or for lease
      const { data: gone } = await db.rpc("agency_mark_gone", { p_agency: a.key, p_urls: all.map((x) => x.url) });
      notes.push(`${a.name}: ${all.length} local pages${gone ? `, ${gone} taken off the market` : ""}`);
    } catch (e) { notes.push(`${a.name} failed: ${(e as Error).message}`); }
  }
  await log(!notes.some((n) => n.includes("failed")), "Agency sitemaps read. " + notes.join("; "));
  return notes;
}

const MON = ["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
function longDate(s: string) {
  const m = /(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\s+(20\d\d)/.exec(s); if (m) { const i = MON.indexOf(m[2].slice(0, 3).toLowerCase()); if (i >= 0) return `${m[3]}-${String(i + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`; }
  const n = /(\d{1,2})\/(\d{1,2})\/(20\d\d)/.exec(s); if (n) return `${n[3]}-${n[2].padStart(2, "0")}-${n[1].padStart(2, "0")}`;
  return "";
}
// deno-lint-ignore no-explicit-any
function parse(html: string, url: string, agency: string, kind: string): any | null {
  // deno-lint-ignore no-explicit-any
  let res: any = null;
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]); const items = Array.isArray(j) ? j : j["@graph"] ?? [j];
      // deno-lint-ignore no-explicit-any
      const r = items.find((x: any) => /Residence|House|Apartment|SingleFamilyResidence|Product|RealEstateListing/i.test(String(x?.["@type"])) && (x.address || x.name));
      if (r) { res = r; break; }
    } catch { /* not JSON */ }
  }
  const dl = /"propertyInfo":(\{[^}]*\})/.exec(html);
  // deno-lint-ignore no-explicit-any
  let info: any = {}; try { info = dl ? JSON.parse(dl[1]) : {}; } catch { /* ignore */ }
  // PRD pages carry their facts in adfenix comment tags
  const tag: Record<string, string> = {};
  for (const m of html.matchAll(/<!--adfenix-tag-([a-z-]+):"([^"]*)"-->/g)) tag[m[1]] = m[2];
  if (tag["property-status"] && !info.contractText) info.contractText = tag["property-status"];
  if (tag["broker-name"] && !info.agents) info.agents = [tag["broker-name"]];
  if (!info.type && tag["home-type"]) info.type = tag["home-type"];
  const addr = res?.address ?? {};
  let street = String(addr.streetAddress ?? "").replace(/\s+/g, " ").trim(), suburb = String(addr.addressLocality ?? info.suburb ?? "").trim();
  const pc = String(addr.postalCode ?? info.postcode ?? tag["zipcode"] ?? "");
  if (!street) { const t = /<title>([^<]+)<\/title>/i.exec(html)?.[1] ?? ""; const m = /(\d[\w/-]*\s+[^,]+),\s*([A-Za-z ]+?)\s+NSW/i.exec(t); if (m) { street = m[1].trim(); suburb = suburb || m[2].trim(); } }
  if (!street || !suburb) return null;
  const desc = String(res?.description ?? "");
  const num = (re: RegExp) => { const m = re.exec(desc) ?? re.exec(html); return m ? (m[1] ?? m[2] ?? "") : ""; };
  const contract = String(info.contractText ?? "").toLowerCase();
  const status = /sold/.test(contract) || /^sold/i.test(desc) ? "sold" : /under offer|under contract/.test(contract) ? "under_offer" : /leased/.test(contract) ? "leased" : /^(current|for sale|available)/.test(contract) ? (tag["listing-type"] === "Lease" ? "for_lease" : "for_sale")
    : tag["listing-type"] === "Lease" ? "for_lease" : kind === "forlease" ? "for_lease" : kind === "sold" ? "sold" : "for_sale";
  let price = "", sold = "";
  if (status === "sold") {
    // only a price shown right after the word Sold, so a price guide or another listing on the page is never taken
    const p = /sold[^$]{0,300}?\$\s?([0-9]{1,3}(?:,[0-9]{3}){1,2})(?![0-9,])/i.exec(html.replace(/<[^>]+>/g, " ")); if (p && Number(p[1].replace(/,/g, "")) >= 50000) price = p[1].replace(/,/g, "");
    const near = /[Ss]old[^<]{0,80}/g; let m; while ((m = near.exec(html))) { const d = longDate(m[0]); if (d) { sold = d; break; } }
    if (!sold) sold = longDate(html.replace(/<[^>]+>/g, " ").slice(0, 200000));
  }
  const land = /([0-9][0-9,.]*)\s?(?:m²|m2|sqm)\b/i.exec(html.replace(/<[^>]+>/g, " "));
  return { url, agency, status, street_address: street, suburb, postcode: pc, lat: res?.geo?.latitude ?? tag["latitude"] ?? "", lng: res?.geo?.longitude ?? tag["longitude"] ?? "",
    ptype: info.type ?? "", beds: tag["bedrooms"] ?? num(/(\d+)\s*bed/i), baths: tag["bathrooms"] ?? num(/(\d+)\s*bath/i), cars: tag["parking"] ?? num(/parking for (\d+)|(\d+)\s*car/i),
    land_m2: land ? land[1].replace(/,/g, "") : "", price, sold_date: sold, agents: Array.isArray(info.agents) ? info.agents.join(", ") : (info.agentName ?? "") };
}

async function work(started: number) {
  const done: Record<string, number> = {}, last: Record<string, number> = {};
  let fails = 0;
  while (Date.now() - started < 50e3) {
    const ready = AGENCIES.filter((a) => !last[a.key] || Date.now() - last[a.key] >= a.delay);
    if (!ready.length) { await sleep(300); continue; }
    let any = false;
    for (const a of ready) {
      const { data: q } = await db.from("agency_queue").select("url,kind").eq("agency", a.key).is("fetched_at", null).lt("tries", 3).order("added_at").limit(1);
      if (!q?.length) continue;
      any = true; last[a.key] = Date.now();
      const { url, kind } = q[0];
      try {
        const html = await get(url);
        const row = parse(html, url, a.key, kind);
        if (row) { const { error } = await db.rpc("agency_upsert", { rows: [row] }); if (error) throw new Error(error.message); }
        await db.from("agency_queue").update({ fetched_at: new Date().toISOString(), error: row ? null : "no listing found" }).eq("url", url);
        done[a.name] = (done[a.name] ?? 0) + 1;
      } catch (e) {
        fails++;
        const { data: t } = await db.from("agency_queue").select("tries").eq("url", url).single();
        await db.from("agency_queue").update({ tries: (t?.tries ?? 0) + 1, error: (e as Error).message.slice(0, 200), fetched_at: (t?.tries ?? 0) >= 2 ? new Date().toISOString() : null }).eq("url", url);
      }
    }
    if (!any) break;
  }
  return { done, fails };
}

Deno.serve(async (req) => {
  if (!(await cronOk(req))) return new Response("Forbidden", { status: 403 });
  const b = await req.json().catch(() => ({}));
  try {
    if (b.mode === "discover") return json({ notes: await discover() });
    if (b.mode === "test" && b.url) return json(parse(await get(b.url), b.url, "test", b.kind ?? "sold"));
    return json(await work(Date.now()));
  } catch (e) { await log(false, (e as Error).message); return json({ ok: false, error: (e as Error).message }, 500); }
});
