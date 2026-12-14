// The device copy (Hayden, 14 Dec: "I want everything to be instant", Linear as the reference).
//
// Every screen's data is kept on this device (IndexedDB, the same 'prospect' database the current app and Card drops use,
// under keys starting v2:). A screen shows the saved copy at once and reads the server quietly behind it; when the
// server's answer arrives it replaces the copy and is saved again. So no screen ever waits on the network after the first
// time, and the server stays the boss: whatever it says wins.
//
// Safety:
//  - The copy belongs to the signed in session. A different sign in, or signing out, wipes every v2: key first.
//  - Kill switch without a rebuild: v2/sync.json on the site ({"off": ["leads", ...]} or {"off": ["all"]}) is read in the
//    background; a key listed there is never read from the device again (from the next open) and is wiped now.
//    On one device, localStorage dp_nosync = 1 does the same for everything.
//  - Writes to the device are batched and never block the screen; a full or private browser simply keeps nothing.
//  - Nothing here sends anything: changes still go through the same server functions and checks as before.

const DB = 'prospect', STORE = 'kv', PFX = 'v2:', OWNER = PFX + 'owner';
const mem = new Map<string, unknown>();
let off = new Set<string>();
let hydrated = false;

const ls = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const isDemo = () => new URLSearchParams(location.search).has('demo') || !ls('dp_token');
const owner = () => (ls('dp_token') || '').slice(-16);
try { off = new Set(JSON.parse(ls('dp_syncoff') || '[]')); } catch { /* none */ }
const disabled = (k: string) => isDemo() || ls('dp_nosync') === '1' || off.has('all') || off.has(k.split(':')[0]);

let dbp: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  return dbp || (dbp = new Promise((ok, no) => {
    try { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains(STORE)) q.result.createObjectStore(STORE); };
      q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); q.onblocked = () => no(new Error('blocked')); }
    catch (e) { no(e); } }));
}
const range = () => IDBKeyRange.bound(PFX, PFX + '￿');

// read every saved copy into memory before the first screen draws (capped, so a slow disk never delays opening)
export async function hydrate(maxMs = 350): Promise<void> {
  if (hydrated) return;
  const work = (async () => {
    if (isDemo()) return;
    const d = await db();
    const all: [IDBValidKey[], unknown[]] = await new Promise((ok, no) => {
      const t = d.transaction(STORE), s = t.objectStore(STORE), k = s.getAllKeys(range()), v = s.getAll(range());
      t.oncomplete = () => ok([k.result, v.result]); t.onerror = () => no(t.error); });
    const [keys, vals] = all, i = keys.indexOf(OWNER), who = i >= 0 ? vals[i] : null;
    if (who !== owner()) { await wipe(); return; }   // someone else's (or an old session's) copy: start clean
    keys.forEach((k, n) => { if (k !== OWNER) mem.set(String(k).slice(PFX.length), vals[n]); });
  })().catch(() => { /* no IndexedDB: the app works as before, just without the head start */ });
  await Promise.race([work, new Promise(r => setTimeout(r, maxMs))]);
  hydrated = true;
}

// the saved copy of a part, or undefined (switched off, never saved, or a different session)
export function snap<T = any>(key: string): T | undefined { return disabled(key) ? undefined : mem.get(key) as T | undefined; }

// save a part: memory now, the device a moment later (batched)
const dirty = new Set<string>(); let timer = 0;
export function keep(key: string, value: unknown) {
  if (isDemo() || value === undefined) return;
  mem.set(key, value); dirty.add(key);
  if (!timer) timer = window.setTimeout(flushNow, 400);
}
export async function flushNow() {
  clearTimeout(timer); timer = 0; if (!dirty.size || isDemo()) return;
  const keys = [...dirty]; dirty.clear();
  try { const d = await db(); const t = d.transaction(STORE, 'readwrite'), s = t.objectStore(STORE);
    s.put(owner(), OWNER);
    for (const k of keys) { if (disabled(k)) s.delete(PFX + k); else s.put(mem.get(k), PFX + k); } }
  catch { /* full or private: nothing kept, nothing breaks */ }
}
addEventListener('pagehide', () => { flushNow(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });

// forget everything this app keeps on the device (sign out, a different sign in, or the switch)
export async function wipe(key?: string) {
  if (key) mem.delete(key); else mem.clear();
  try { const d = await db(); const t = d.transaction(STORE, 'readwrite'), s = t.objectStore(STORE);
    if (key) s.delete(PFX + key); else { s.delete(range()); s.put(owner(), OWNER); } }
  catch { /* nothing to wipe */ }
}

// the kill switch on the site: read quietly once per open; applies now (wipes) and on every open after
export function checkSwitch() {
  if (isDemo()) return;
  fetch('sync.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then((j: { off?: string[] } | null) => {
    const list = (j && Array.isArray(j.off) ? j.off : []).map(String);
    try { localStorage.setItem('dp_syncoff', JSON.stringify(list)); } catch { /* private */ }
    const was = off; off = new Set(list);
    for (const k of off) if (!was.has(k)) { if (k === 'all') wipe(); else [...mem.keys()].filter(x => x.split(':')[0] === k).forEach(x => wipe(x)); }
  }).catch(() => { /* offline: keep the last answer */ });
}

// how fresh a part is (for the quiet re-reads)
const at = new Map<string, number>();
export const stamp = (key: string) => { at.set(key, Date.now()); };
export const age = (key: string) => Date.now() - (at.get(key) || 0);
