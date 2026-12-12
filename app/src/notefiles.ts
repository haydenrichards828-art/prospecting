// Photos and files on notes, the current app's way (js/73-note-files.js): a one time link from the notes function, the file
// goes straight into the private note-files store, and the note is saved with it. Photos over 600 KB are shrunk to 2000 pixels
// on the long side first so they go up quickly on a phone. Photos and PDFs only, 15 MB at most.
import { isDemo, send } from './live';

export type NoteFile = { path: string; name: string; type: string; url?: string };
export const OK = /^(image\/(jpeg|png|webp|heic|heif|gif)|application\/pdf)$/;

export function usable(list: FileList | File[]): { files: File[]; error?: string } {
  let files = [...list].filter(f => f && (OK.test(f.type) || /\.(heic|heif)$/i.test(f.name)));
  if (!files.length) return { files, error: 'Only photos and PDFs can go on a note' };
  files = files.map(f => f.type ? f : new File([f], f.name, { type: /\.heif$/i.test(f.name) ? 'image/heif' : 'image/heic' }));
  if (files.some(f => f.size > 15e6)) return { files: [], error: 'That file is over 15 MB. Try a smaller photo' };
  return { files };
}

async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type) || file.size < 600e3) return file;
  try { const bm = await createImageBitmap(file), k = Math.min(1, 2000 / Math.max(bm.width, bm.height));
    const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
    c.getContext('2d')!.drawImage(bm, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.85)); if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }); }
  catch { return file; }   // a HEIC the browser can't open goes up as it is
}

export async function upload(lid: number, raw: File): Promise<NoteFile> {
  const file = await shrink(raw);
  if (isDemo()) { await new Promise(r => setTimeout(r, 150)); return { path: `${lid}/demo-${Math.random().toString(36).slice(2)}`, name: file.name, type: file.type, url: URL.createObjectURL(file) }; }
  const u = await send('upload_url', { lead_id: lid, type: file.type });
  let r: Response;
  try { r = await fetch(u.url, { method: 'PUT', headers: { 'Content-Type': file.type, 'x-upsert': 'false' }, body: file }); }
  catch { throw new Error("Can't reach the server. Check your signal."); }
  if (!r.ok) throw new Error('The upload did not go through');
  return { path: u.path, name: file.name, type: file.type, url: URL.createObjectURL(file) };
}

// links for every file on a lead's notes (they last a day), keyed by path
export async function links(lid: number): Promise<Record<string, string>> {
  if (isDemo()) return {};
  const j = await send('files', { lead_id: lid }); const out: Record<string, string> = {};
  for (const n of j.notes || []) for (const f of n.files || []) if (f.url) out[f.path] = f.url;
  return out;
}
export const bare = (f: NoteFile) => ({ path: f.path, name: f.name, type: f.type });
