// Calling from the list (29 Nov). The phone button on a list row rings the number straight away and you stay on the
// list: a sheet with that person's result buttons and a note box sits on the list, ready when you come back from the
// call. Tapping the row itself still opens the full call screen.
// On the call screen, finishing a group never sends you back to the list: it moves on to the next person on today's list.
function listCall21(id, tel) {
  if (!hoursOk()) return;
  const r = queue().find(x => x.property_id === id); if (!r) return;
  markDial(id); S.listCall21 = id;
  openUrl('tel:' + tel);
  setTimeout(() => sheet21(id), 350);
}
function sheet21(id) {
  const r = queue().find(x => x.property_id === id); if (!r || r.today_outcome) return;
  const nm = people(r.owner_name)[0] || 'Owner';
  openSheet2(esc(nm), `<div class="ls21"><div class="ls21a">${esc(r.street_address || '')}${r.suburb ? ', ' + esc(r.suburb) : ''}</div>
    <textarea class="ls21n" rows="3" placeholder="Notes" aria-label="Notes" oninput="notes[${id}]=this.value">${esc(notes[id] || '')}</textarea>
    <div class="ls21b" onclick="if(event.target.closest('button'))S.listCall21=null">${barHTML2(id, true)}</div>
    <button class="b2 ls21o" onclick="closeOv();open2(${id})">Open the full call screen</button></div>`);
}
// Back from the phone app: bring the sheet back if it was closed
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !S.listCall21 || S.tab !== 'calls' || S.view !== 'list') return;
  if (!document.querySelector('#ov.show .ls21')) sheet21(S.listCall21);
});
// Call screen: at the end of a group, carry on with the rest of today's list instead of sending you back to the list
window.drawCall2 = (function (orig) { return function () {
  if (S.view === 'call' && (S.lsub || S.focusSub) && !curCall()) {
    const rest = queue().filter(r => !r.today_outcome && !S.skipped.has(r.property_id));
    if (rest.length) { const g = S.lsub || S.focusSub; S.lsub = null; S.focusSub = null; S.pick = null; toast(`That's everyone in ${g}. On to the rest of today's list.`); }
  }
  return orig.apply(this, arguments);
}; })(window.drawCall2);
