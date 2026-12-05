// Delete a note on a lead (HAY-31, for HAY-23): a small bin on each note in the lead panel.
// Tapping it asks "Delete this note?" right on the note (the panel and any typing stay put),
// Delete takes it off at once and tells the server (delete_lead_note); if the server says no, the note comes back.
(function(){
  const BIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
  const sorted = l => (l.notes || []).slice().sort((a, b) => String(a.at).localeCompare(String(b.at)));

  // the notes list draws oldest to newest, so the nth note on screen is the nth sorted note
  window.notesBlock7 = (function(orig){ return function(l){ const html = orig(l);
    try { const t = document.createElement('template'); t.innerHTML = html; const ns = sorted(l); const nb = t.content.querySelector('.nb7'); if (nb) nb.dataset.lid = l.id;
      t.content.querySelectorAll('.nt7').forEach((li, i) => { const n = ns[i]; if (!n || n.id == null) return;
        li.dataset.nid = n.id;
        li.insertAdjacentHTML('beforeend', `<button class="nd46" aria-label="Delete note" title="Delete note" onclick="event.stopPropagation();noteDel46.ask(${+l.id},${+n.id},this)">${BIN}</button>`); });
      return t.innerHTML; } catch (e) { return html; } }; })(window.notesBlock7);

  // draw the notes again in place, keeping the note box (and what is typed in it) and the earlier notes open if they were
  function redraw(l){ const nb = document.querySelector('#sheet .nb7'); if (!nb || nb.dataset.lid != l.id) return;
    const open = !nb.querySelector('.nmore7');
    const ta = document.getElementById('ln_body'); const t = document.createElement('template'); t.innerHTML = notesBlock7(l);
    const fresh = t.content.firstElementChild; if (open) { fresh.querySelector('.nmore7')?.remove(); fresh.querySelectorAll('.nl7[hidden]').forEach(o => o.hidden = false); }
    if (ta && ta.parentNode === nb) fresh.appendChild(ta); nb.replaceWith(fresh);
    if (ta) ta.placeholder = (l.notes || []).length ? 'Add a note' : 'What did they say?'; }

  window.noteDel46 = {
    ask(leadId, noteId, btn){ const li = btn.closest('.nt7'); if (!li || li.querySelector('.nq46')) return;
      document.querySelectorAll('#sheet .nq46').forEach(q => { q.parentNode.classList.remove('q46'); q.remove(); }); li.classList.add('q46');
      li.insertAdjacentHTML('beforeend', `<div class="nq46"><span>Delete this note?</span><button class="nqn46" onclick="event.stopPropagation();this.closest('.nt7').classList.remove('q46');this.closest('.nq46').remove()">Cancel</button><button class="nqy46" onclick="event.stopPropagation();noteDel46.go(${+leadId},${+noteId})">Delete</button></div>`);
      li.querySelector('.nqy46').focus(); },
    async go(leadId, noteId){ const l = (S.leads || []).find(x => x.id === leadId); if (!l) return;
      const at = (l.notes || []).findIndex(n => n.id === noteId); if (at < 0) return;
      const [gone] = l.notes.splice(at, 1); redraw(l); if (S.tab === 'leads' && window.drawLeads) try { drawLeads(); } catch (e) {}
      try { await api('delete_lead_note', { id: noteId, lead_id: leadId }); toast('Note deleted'); }
      catch (e) { l.notes.splice(Math.min(at, l.notes.length), 0, gone); redraw(l); if (S.tab === 'leads' && window.drawLeads) try { drawLeads(); } catch (x) {}
        toast("Couldn't delete that note. " + e.message); } }
  };
})();
