// Reads public listing pages from agency websites whose terms and robots.txt allow it, facts only
// (address, status, sold date and price when shown, beds, baths, cars, land size, agent). No photos, no descriptions.
//   {"mode":"discover"}  reads each agency's sitemaps, queues listing pages in our suburbs, marks listings that vanished
//   {"mode":"work"}      fetches queued pages for about 50 seconds, keeping each site's polite delay
//   {"mode":"remap"}     one off (HAY-86): follows The Agency's old page addresses to their new ones for about 45 seconds,
//                        saves them in agency_url_moves, and when none are left moves the saved homes over (agency_move_urls)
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

type Agency = { key: string; name: string; delay: number; sitemaps: () => Promise<{ url: string; kind: string }[]>; strict?: boolean };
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
// The Agency moved to a WordPress site on 1 Dec (HAY-86): wp-sitemap.xml lists wp-sitemap-listings-N.xml files of /property/ pages.
// There is no sale or sold split, so kind is "page" and the status comes from the page itself. The files are slow (about 7s each),
// so 3 are read at a time. Any file failing fails the whole read, so a half read list never marks homes gone.
const wpListings = (base: string) => async () => {
  const files = locs(await sitemap(`${base}/wp-sitemap.xml`)).filter((u) => /\/wp-sitemap-listings-\d+\.xml$/.test(u));
  if (!files.length) throw new Error("wp-sitemap.xml lists no listings files");
  const out: { url: string; kind: string }[] = [];
  for (let i = 0; i < files.length; i += 3) {
    const got = await Promise.all(files.slice(i, i + 3).map((f) => sitemap(f)));
    for (const xml of got) for (const u of locs(xml)) if (u.includes("/property/")) out.push({ url: u, kind: "page" });
    await sleep(1000);
  }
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
  { key: "the_agency", name: "The Agency", delay: 1500, sitemaps: wpListings("https://theagency.com.au"), strict: true },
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
// The Agency lists all of Australia (77,000 pages): its addresses end "-woonona-nsw-2517-392721/", so the suburb must sit right before
// "-nsw-postcode-id", or a Figtree Avenue in Abbotsford or a Dunmore Street in Toowoomba would count as ours
const inAreaStrict = (url: string, ss: string[]) => { const m = /\/property\/(.+)-nsw-\d{4}-\d+\/?$/.exec(url.toLowerCase()); return !!m && ss.some((s) => m[1].endsWith(`-${s}`)); };

async function discover() {
  const ss = await slugs();
  // each agency is a different website, so they are read side by side (The Agency alone takes over a minute)
  const notes: string[] = await Promise.all(AGENCIES.map(async (a) => {
    try {
      const listed = await a.sitemaps();
      // an empty sitemap means the site changed, not that every listing sold: nothing is marked off the market (HAY-40)
      if (!listed.length) throw new Error("sitemaps listed no pages at all");
      const seen = new Set<string>();
      const all = listed.filter((x) => (a.strict ? inAreaStrict(x.url, ss) : inArea(x.url, ss)) && !seen.has(x.url) && !!seen.add(x.url));
      // new pages are queued; pages last seen live are rechecked every round so a sale shows up fast
      const rows = all.map((x) => ({ url: x.url, agency: a.key, kind: x.kind }));
      for (let i = 0; i < rows.length; i += 500) await db.from("agency_queue").upsert(rows.slice(i, i + 500), { onConflict: "url", ignoreDuplicates: true });
      await db.rpc("agency_requeue_live", { p_agency: a.key }); // recheck pages last seen for sale, under offer or for lease
      // a saved live home is only gone when its page left the sitemap altogether, not when a stricter suburb match no longer
      // counts it as local (The Agency's old loose match saved two Berkeley Vale homes, HAY-86)
      const { data: live } = await db.from("agency_listings").select("url").eq("agency", a.key).in("status", ["for_sale", "under_offer"]);
      const everywhere = new Set(listed.map((x) => x.url));
      const keep = [...seen, ...(live ?? []).map((r: { url: string }) => r.url).filter((u: string) => everywhere.has(u) && !seen.has(u))];
      const { data: gone } = await db.rpc("agency_mark_gone", { p_agency: a.key, p_urls: keep });
      return `${a.name}: ${all.length} local pages${gone ? `, ${gone} taken off the market` : ""}`;
    } catch (e) { return `${a.name} failed: ${(e as Error).message}`; }
  }));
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

// The Agency's new pages (HAY-86). ld+json RealEstateListing: about.name is the full address ("52 Gayantay Way, Woonona NSW, 2517";
// streetAddress drops the street type, so it is not used), about.address the suburb and postcode, about.geo the map point.
// The page header holds the rest: the first badge is the status, the outline badge the type, key stats, the sold price and date, agents.
const TA_TYPE: Record<string, string> = { house: "hou", apartment: "apt", unit: "unt", townhouse: "tow", villa: "vil", duplex: "dup", "semi-detached": "dup", land: "lan", commercial: "com", retail: "ret", office: "off" };
const txt = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
// deno-lint-ignore no-explicit-any
function parseTheAgency(html: string, url: string, agency: string): any | null {
  // deno-lint-ignore no-explicit-any
  let res: any = null;
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]); const items = Array.isArray(j) ? j : j["@graph"] ?? [j];
      // deno-lint-ignore no-explicit-any
      const r = items.find((x: any) => x?.["@type"] === "RealEstateListing" && x.about?.name);
      if (r) { res = r; break; }
    } catch { /* not JSON */ }
  }
  if (!res) return null;
  const about = res.about, addr = about.address ?? {};
  const suburb = String(addr.addressLocality ?? "").trim(), pc = String(addr.postalCode ?? "").trim();
  // "52 Gayantay Way, Woonona NSW, 2517" -> "52 Gayantay Way"
  const street = String(about.name).split(",")[0].replace(/\s+/g, " ").trim();
  if (!street || !suburb || street.toLowerCase() === suburb.toLowerCase()) return null;
  const head = /the-agency-section-listing-header[\s\S]*?<\/header>/.exec(html)?.[0] ?? "";
  if (!head) return null;
  const badges = [...head.matchAll(/<span class="badge ([^"]*)">([^<]*)<\/span>/g)].map((m) => ({ cls: m[1], t: txt(m[2]).toLowerCase() }));
  const b = badges.find((x) => !x.cls.includes("badge-outline"))?.t ?? "";
  const status = /^sold/.test(b) ? "sold" : /under (offer|contract)/.test(b) ? "under_offer" : /^leased/.test(b) ? "leased"
    : /for (rent|lease)/.test(b) ? "for_lease" : /for sale|auction|^new/.test(b) ? "for_sale" : "";
  if (!status) return null; // an unknown badge is skipped, never guessed
  const kind = badges.find((x) => x.cls.includes("badge-outline"))?.t ?? "";
  const stat = (re: RegExp) => { for (const m of head.matchAll(/<span class="key-stat">([\s\S]*?)<\/span>/g)) { const t = txt(m[1]); const r = re.exec(t); if (r) return r[1].replace(/,/g, ""); } return ""; };
  let price = "", sold = "";
  if (status === "sold") {
    // the big figure under the "Sold" eyebrow: "$925,000", or "Price undisclosed"
    const p = /eyebrow-tight[^>]*>\s*Sold\s*<\/div>\s*<p[^>]*>([^<]*)<\/p>/i.exec(head);
    const v = p ? /\$\s?([0-9]{1,3}(?:,[0-9]{3}){1,2})(?![0-9,])/.exec(p[1]) : null;
    if (v && Number(v[1].replace(/,/g, "")) >= 50000) price = v[1].replace(/,/g, "");
    const d = />\s*Sold\s+(\d{1,2}\s+[A-Za-z]+\s+20\d\d)\s*</.exec(head); if (d) sold = longDate(d[1]);
  }
  const agents = [...new Set([...html.matchAll(/data-measure-agent="([^"]+)"/g)].map((m) => txt(m[1])))].join(", ");
  return { url, agency, status, street_address: street, suburb, postcode: pc, lat: about.geo?.latitude ?? "", lng: about.geo?.longitude ?? "",
    ptype: TA_TYPE[kind] ?? "", beds: stat(/^(\d+) Bed/i), baths: stat(/^(\d+) Bath/i), cars: stat(/^(\d+) Car/i),
    land_m2: stat(/^([0-9][0-9,.]*) m²$/), price, sold_date: sold, agents };
}
const parseFor = (html: string, url: string, agency: string, kind: string) => url.includes("theagency.com.au/property/") ? parseTheAgency(html, url, agency) : parse(html, url, agency, kind);

// One off move of The Agency's saved homes to their new addresses (HAY-86). Each call follows old addresses for about 45 seconds,
// 1.5s apart, without following the redirect. A 301 or 302 to a theagency.com.au/property/ page is the new address; anything else
// (404, same page, home page) saves a null new address. When none are left, agency_move_urls moves the homes and the result is logged.
async function remap(started: number) {
  const done = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("agency_url_moves").select("old_url").eq("agency", "the_agency").range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const r of data ?? []) done.add(r.old_url);
    if ((data ?? []).length < 1000) break;
  }
  const { data: rows, error } = await db.from("agency_listings").select("url").eq("agency", "the_agency").not("url", "like", "%theagency.com.au/property/%");
  if (error) throw new Error(error.message);
  const todo = (rows ?? []).map((r: { url: string }) => r.url).filter((u: string) => !done.has(u));
  let checked = 0, found = 0, tried = 0;
  for (const old of todo) {
    if (Date.now() - started > 45e3) break;
    if (tried++) await sleep(1500);
    let next: string | null = null;
    try {
      const r = await fetch(old, { method: "HEAD", headers: UA, redirect: "manual", signal: AbortSignal.timeout(15_000) });
      const loc = r.headers.get("location");
      if ((r.status === 301 || r.status === 302) && loc) {
        const n = new URL(loc, old);
        if (n.protocol === "https:" && n.hostname === "theagency.com.au" && /^\/property\/[^/]+\/?$/.test(n.pathname)) next = n.origin + n.pathname.replace(/\/?$/, "/");
      }
    } catch (e) { console.log(`remap ${old}: ${(e as Error).message}`); continue; } // a network fault is tried again next call
    const { error: ue } = await db.from("agency_url_moves").upsert({ old_url: old, new_url: next, agency: "the_agency", checked_at: new Date().toISOString() }, { onConflict: "old_url" });
    if (ue) throw new Error(ue.message);
    checked++; if (next) found++;
  }
  const left = todo.length - checked;
  if (left > 0) return { checked, found, left };
  const { data: moved, error: me } = await db.rpc("agency_move_urls", { p_agency: "the_agency" });
  if (me) throw new Error(me.message);
  await log(true, `The Agency moved to new page addresses: ${JSON.stringify(moved)}`);
  return { checked, found, left: 0, moved };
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
        const row = parseFor(html, url, a.key, kind);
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
    if (b.mode === "test" && b.url) return json(parseFor(await get(b.url), b.url, "test", b.kind ?? "sold"));
    if (b.mode === "remap") return json(await remap(Date.now()));
    return json(await work(Date.now()));
  } catch (e) { await log(false, (e as Error).message); return json({ ok: false, error: (e as Error).message }, 500); }
});
