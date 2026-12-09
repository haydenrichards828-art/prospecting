// Edit a note on a lead (9 Dec, Hayden: "we need the ability to edit notes"). A pencil sits beside the bin on each note.
// Tapping it (or the note itself on a phone) turns the note into a box with Save and Cancel, right where it is; Save
// (or Ctrl and Enter) changes it at once and tells the server (the notes edge function), and puts it back if the
// server says no. Escape cancels. Since 9 Dec (Hayden: people build on old notes) an edited note takes today's date
// and moves to the bottom as the newest.
(function(){
  const NAPI = API.replace(/\/api$/, '/notes');
  const PEN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4M13.5 6.5l4 4"/></svg>';
  async function save(leadId, noteId, body){
    if (DEMO){ await new Promise(r => setTimeout(r, 120)); return { at: new Date().toISOString() }; }
    let r; try { r = await fetch(NAPI, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': S.token || '' }, body: JSON.stringify({ action: 'edit_lead_note', id: noteId, lead_id: leadId, body }) }); }
    catch { throw new Error("Can't reach the server. Check your signal."); }
    const j = await r.json().catch(() => ({ error: 'Server error' })); if (!r.ok) throw new Error(j.error || 'Something went wrong'); return j; }
  const note = (l, id) => (l.notes || []).find(n => n.id === id);

  // the pencil goes on each note, before the bin
  window.notesBlock7 = (function(o){ return function(l){ const html = o(l);
    try { const t = document.createElement('template'); t.innerHTML = html;
      t.content.querySelectorAll('.nt7[data-nid]').forEach(li => { const nid = +li.dataset.nid, bin = li.querySelector('.nd46');
        const b = `<button class="ne67" aria-label="Edit note" title="Edit note" onclick="event.stopPropagation();noteEdit67.open(${+l.id},${nid})">${PEN}</button>`;
        bin ? bin.insertAdjacentHTML('beforebegin', b) : li.insertAdjacentHTML('beforeend', b); });
      return t.innerHTML; } catch (e){ return html; } }; })(window.notesBlock7);

  window.noteEdit67 = {
    open(leadId, noteId){ const l = (S.leads || []).find(x => x.id === leadId), n = l && note(l, noteId); if (!n) return;
      document.querySelectorAll('#sheet .nt7.ed67').forEach(li => noteEdit67.close(li));
      const li = document.querySelector(`#sheet .nt7[data-nid="${noteId}"]`); if (!li) return; const p = li.querySelector('p'); if (!p) return;
      li.classList.add('ed67');
      p.insertAdjacentHTML('afterend', `<div class="nx67"><textarea id="ne67" rows="3" aria-label="Edit note">${esc(n.body || '')}</textarea>
        <div class="nb67"><button class="c67" onclick="event.stopPropagation();noteEdit67.close(this.closest('.nt7'))">Cancel</button><button class="s67" onclick="event.stopPropagation();noteEdit67.go(${leadId},${noteId})">Save</button></div></div>`);
      const ta = li.querySelector('#ne67'); const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 260) + 'px'; };
      ta.addEventListener('input', fit); fit(); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
      ta.addEventListener('keydown', e => { if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); noteEdit67.close(li); }
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)){ e.preventDefault(); noteEdit67.go(leadId, noteId); } }); },
    close(li){ if (!li) return; li.classList.remove('ed67'); li.querySelector('.nx67')?.remove(); },
    async go(leadId, noteId){ const l = (S.leads || []).find(x => x.id === leadId), n = l && note(l, noteId); const ta = document.getElementById('ne67'); if (!n || !ta) return;
      const body = ta.value.trim(); if (!body && !(n.files || []).length) return toast("A note can't be empty. Use the bin to delete it");
      const li = ta.closest('.nt7'); if (body === (n.body || '').trim()) return noteEdit67.close(li);
      const prev = n.body; n.body = body; const p = li.querySelector('p'); if (p) p.textContent = body; noteEdit67.close(li);
      if (S.tab === 'leads' && window.drawLeads) try { drawLeads(); } catch {}
      try { const j = await save(leadId, noteId, body); n.at = (j && j.at) || new Date().toISOString(); if (window.notesRedraw73) notesRedraw73(l); toast('Note saved, dated today'); }
      catch (e){ n.body = prev; const q = document.querySelector(`#sheet .nt7[data-nid="${noteId}"] p`); if (q) q.textContent = prev; toast("Couldn't save that note. " + e.message); } }
  };
  // on a phone there is no hover, so tapping the note's words opens it too
  document.addEventListener('click', e => { if (matchMedia('(hover:hover)').matches) return; const p = e.target.closest && e.target.closest('#sheet .nt7[data-nid] > p'); if (!p) return;
    const li = p.closest('.nt7'), nb = li.closest('.nb7'); if (li.classList.contains('ed67') || !nb) return; noteEdit67.open(+nb.dataset.lid, +li.dataset.nid); });

  const st = document.createElement('style'); st.textContent = `
#sheet .nt7{grid-template-columns:minmax(0,1fr) auto auto}
#sheet .nd46{grid-column:3}
#sheet .ne67{grid-column:2;grid-row:1/span 2;align-self:start;width:32px;height:32px;margin:-6px 0 0;display:grid;place-items:center;background:none;border:0;border-radius:0;padding:0;color:var(--t3,#6b7686);cursor:pointer}
#sheet .ne67:hover,#sheet .ne67:focus-visible{color:#93c0ff;background:#2563eb22}
@media (hover:hover) and (pointer:fine){#sheet .ne67{opacity:0}#sheet .nt7:hover .ne67,#sheet .ne67:focus-visible{opacity:1}}
@media (max-width:699px){#sheet .ne67{width:44px;height:44px;margin:-10px 0 -6px}}
#sheet .nt7.ed67>p,#sheet .nt7.ed67>.ne67,#sheet .nt7.ed67>.nd46{display:none}
#sheet .nx67{grid-column:1/-1;display:flex;flex-direction:column;gap:6px}
#sheet .nx67 textarea{width:100%;box-sizing:border-box;min-height:60px;padding:8px 10px;border:1px solid #2563eb;border-radius:2px;background:var(--sub,#1e232b);color:#f2f4f7;font:inherit;font-size:14px;line-height:1.45;resize:none}
#sheet .nb67{display:flex;justify-content:flex-end;gap:2px}
#sheet .nb67 button{height:32px;min-height:0!important;padding:0 14px;border:0;border-radius:2px;font:600 13px/1 inherit;cursor:pointer}
#sheet .nb67 .c67{background:var(--btn,#232933);color:#c3cad4}#sheet .nb67 .s67{background:#2563eb;color:#fff}`;
  document.head.appendChild(st);
})();
