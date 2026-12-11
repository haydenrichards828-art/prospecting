// Photos, files and links on notes (Hayden, 9 Dec: "the notes and the ability to have a photo or a link underneath or
// just straight up the photo ... could we have old notes updated with new dates when changed").
//  * Under Add a note: Photo or file. Whatever is typed goes with it as one note; with nothing typed it's a photo note.
//    Pasting a screenshot into the note box, or dropping a file on it, does the same.
//  * Each note has a clip (beside the pencil) to add more to it. Adding to a note gives it today's date, as editing does.
//  * Photos show as small squares under the note; tap one to see it full size. PDFs show as a named chip.
//  * Web links in a note can be tapped.
// Files go straight to a private bucket through the notes edge function and are shown with links that last a day.
// Big photos are shrunk to 2000 pixels on the long side first, so they upload fast on a phone.
(function(){
  const NAPI = API.replace(/\/api$/, '/notes');
  const CLIP = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.5l-8.5 8.5a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8.5-8.5"/></svg>';
  const lead = id => (S.leads || []).find(x => x.id === id);
  async function call(action, b){
    let r; try { r = await fetch(NAPI, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': S.token || '' }, body: JSON.stringify({ action, ...b }) }); }
    catch { throw new Error("Can't reach the server. Check your signal."); }
    const j = await r.json().catch(() => ({ error: 'Server error' })); if (!r.ok) throw new Error(j.error || 'Something went wrong'); return j; }
  window.noteApi73 = call;

  // ---- links ----
  const linkify = t => esc(t || '').replace(/\b(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g, u => `<a href="${u}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)}</a>`)
    .replace(/(^|\s)(www\.[^\s<]+[^\s<.,;:!?)\]'"])/g, (m, s, u) => `${s}<a href="https://${u}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${u.slice(4, 64)}</a>`);

  // ---- drawing files under each note ----
  const fileHTML = (lid, nid, f) => {
    const x = `<button class="fx73" aria-label="Remove ${esc(f.name)}" title="Remove" onclick="event.stopPropagation();noteFiles73.unattach(${lid},${nid},'${esc(f.path)}')">×</button>`;
    if (!f.url) return `<span class="ff73 ld73">${esc(f.name)}</span>`;
    if (/^image\//.test(f.type)) return `<span class="fp73"><a href="${esc(f.url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()"><img src="${esc(f.url)}" alt="${esc(f.name)}" loading="lazy"></a>${x}</span>`;
    return `<span class="ff73"><a href="${esc(f.url)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">${CLIP}${esc(f.name)}</a>${x}</span>`; };
  window.notesBlock7 = (function(o){ return function(l){ const html = o(l);
    try { const t = document.createElement('template'); t.innerHTML = html;
      t.content.querySelectorAll('.nt7[data-nid]').forEach(li => { const nid = +li.dataset.nid, n = (l.notes || []).find(x => x.id === nid); if (!n) return;
        const p = li.querySelector('p'); if (p){ p.innerHTML = linkify(n.body); if (!(n.body || '').trim()) p.classList.add('e73'); }
        const fs = n.files || []; if (fs.length) (p || li).insertAdjacentHTML('afterend', `<div class="nf73">${fs.map(f => fileHTML(l.id, nid, f)).join('')}</div>`);
        const pen = li.querySelector('.ne67'), b = `<button class="na73" aria-label="Add a photo or file to this note" title="Add a photo or file" onclick="event.stopPropagation();noteFiles73.pick(${l.id},${nid})">${CLIP}</button>`;
        pen ? pen.insertAdjacentHTML('beforebegin', b) : li.insertAdjacentHTML('beforeend', b); });
      return t.innerHTML; } catch (e){ return html; } }; })(window.notesBlock7);

  // redraw just the notes list, leaving the note box (and whatever is being typed) alone
  function redraw(l){ const nb = document.querySelector('#sheet .nb7'); if (!nb || !l) return;
    const t = document.createElement('template'); t.innerHTML = notesBlock7(l); const fresh = t.content.querySelector('.nb7'); if (!fresh) return;
    const keepOpen = !nb.querySelector('.nl7[hidden]') && nb.querySelector('.nl7');
    nb.querySelectorAll(':scope > .nh7, :scope > .nmore7, :scope > .nl7').forEach(e => e.remove());
    [...fresh.children].reverse().forEach(c => nb.prepend(c));
    if (keepOpen){ nb.querySelector('.nmore7')?.remove(); nb.querySelectorAll('.nl7[hidden]').forEach(o => o.hidden = false); } }
  window.notesRedraw73 = redraw;

  // ---- shrinking photos ----
  async function shrink(file){
    if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type) || file.size < 600e3) return file;
    try { const bm = await createImageBitmap(file), k = Math.min(1, 2000 / Math.max(bm.width, bm.height));
      const c = document.createElement('canvas'); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
      c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85)); if (!blob || blob.size >= file.size) return file;
      return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }); }
    catch { return file; } }   // a HEIC the browser can't open goes up as it is
  const OK = /^(image\/(jpeg|png|webp|heic|heif|gif)|application\/pdf)$/;

  async function upload(lid, file){
    if (DEMO){ await new Promise(r => setTimeout(r, 200)); return { path: lid + '/demo-' + Math.random().toString(36).slice(2), name: file.name, type: file.type, url: URL.createObjectURL(file) }; }
    const u = await call('upload_url', { lead_id: lid, type: file.type });
    let r; try { r = await fetch(u.url, { method: 'PUT', headers: { 'Content-Type': file.type, 'x-upsert': 'false' }, body: file }); }
    catch { throw new Error("Can't reach the server. Check your signal."); }
    if (!r.ok) throw new Error('The upload did not go through');
    return { path: u.path, name: file.name, type: file.type, url: URL.createObjectURL(file) }; }

  async function add(lid, list, nid){
    const l = lead(lid); if (!l) return;
    let files = [...list].filter(f => f && (OK.test(f.type) || /\.(heic|heif)$/i.test(f.name)));
    if (!files.length) return toast('Only photos and PDFs can go on a note');
    files = files.map(f => f.type ? f : new File([f], f.name, { type: /\.heif$/i.test(f.name) ? 'image/heif' : 'image/heic' }));
    if (files.some(f => f.size > 15e6)) return toast('That file is over 15 MB. Try a smaller photo');
    const n0 = nid && (l.notes || []).find(x => x.id === nid);
    const ta = !nid && document.getElementById('ln_body'), typed = ta ? ta.value.trim() : '';
    toast(files.length > 1 ? `Adding ${files.length} files…` : /^image/.test(files[0].type) ? 'Adding the photo…' : 'Adding the file…');
    try {
      const up = []; for (const f of files) up.push(await upload(lid, await shrink(f)));
      const send = up.map(({ path, name, type }) => ({ path, name, type }));
      if (n0){ const j = DEMO ? { at: new Date().toISOString() } : await call('attach', { lead_id: lid, id: nid, files: send });
        n0.files = [...(n0.files || []), ...up]; n0.at = j.at; }
      else { const j = DEMO ? { id: -Date.now(), at: new Date().toISOString() } : await call('add_note', { lead_id: lid, body: typed, files: send });
        if (ta){ ta.value = ''; ta.defaultValue = ''; ta.dispatchEvent(new Event('input', { bubbles: true })); }
        (l.notes = l.notes || []).push({ id: j.id, at: j.at, body: typed, files: up }); }
      redraw(l); toast(n0 ? 'Added to the note' : 'Note saved');
      if (S.tab === 'leads' && window.drawLeads) try { drawLeads(); } catch {}
    } catch (e){ toast("Couldn't add that. " + e.message); } }

  async function load(lid){ if (DEMO) return; const l = lead(lid); if (!l) return;
    try { const j = await call('files', { lead_id: lid }); const by = new Map((j.notes || []).map(n => [n.id, n.files]));
      let any = false; (l.notes || []).forEach(n => { const f = by.get(n.id); if (f){ n.files = f; any = true; } else if (n.files && n.files.length && !by.size) {} });
      if (any && S.ol && S.ol.id === lid) redraw(l); } catch {} }

  window.noteFiles73 = {
    pick(lid, nid){ const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*,application/pdf'; i.multiple = true;
      i.onchange = () => add(lid, i.files, nid); i.click(); },
    async unattach(lid, nid, path){ const l = lead(lid), n = l && (l.notes || []).find(x => x.id === nid); if (!n) return;
      const left = (n.files || []).filter(f => f.path !== path);
      // the only thing on the note: the note goes (with Undo), no question asked
      if (!left.length && !(n.body || '').trim()) return noteDel46.go(lid, nid);
      const prev = n.files, f = prev.find(x => x.path === path); n.files = left; redraw(l);
      try { if (!DEMO) await call('unattach', { lead_id: lid, id: nid, path });
        toast2(/^image/.test(f && f.type) ? 'Photo removed' : 'File removed', 'Undo', async () => { try {
          if (!DEMO) await call('attach', { lead_id: lid, id: nid, files: [{ path: f.path, name: f.name, type: f.type }], keep_date: true });
          n.files = [...(n.files || []), f]; redraw(l); } catch (e){ toast("Couldn't put it back. " + e.message); } }); }
      catch (e){ n.files = prev; redraw(l); toast("Couldn't remove it. " + e.message); } } };

  // the button under the note box, plus paste and drop
  function composer(lid){ const sh = document.getElementById('sheet'), ta = sh && sh.querySelector('#ln_body'); if (!ta || sh.querySelector('.nc73')) return;
    ta.insertAdjacentHTML('afterend', `<div class="nc73"><button type="button" onclick="noteFiles73.pick(${+lid})" aria-label="Photo or file" title="Photo or file">${CLIP}</button></div>`);
    ta.addEventListener('paste', e => { const fs = [...(e.clipboardData?.files || [])]; if (!fs.length) return; e.preventDefault(); add(lid, fs); });
    const box = ta.closest('.lcard') || ta;
    box.addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')){ e.preventDefault(); box.classList.add('dz73'); } });
    box.addEventListener('dragleave', e => { if (!box.contains(e.relatedTarget)) box.classList.remove('dz73'); });
    box.addEventListener('drop', e => { const fs = [...(e.dataTransfer?.files || [])]; box.classList.remove('dz73'); if (!fs.length) return; e.preventDefault(); add(lid, fs); }); }
  window.openLead = (function(o){ return function(id, ...a){ const r = o.call(this, id, ...a);
    const go = () => { try { composer(id); } catch (e){ console.error(e); } }; go(); load(id);
    if (r && typeof r.then === 'function') r.then(go, () => {}); return r; }; })(window.openLead);
})();
