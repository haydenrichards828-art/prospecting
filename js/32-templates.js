// Message templates (1 Dec). Settings shows a short list: each template's name, the start of its message and when it
// sends. Tapping one opens it on its own to edit, with the fill ins as buttons that drop in at the cursor, instead of
// every template open at once as stacked boxes with the fill ins written as code.
(function(){
  const WHEN = [['now', 'Send now'], ['tomorrow_8am', 'Tomorrow 8am'], ['1w', 'Next week']];
  const FILL = [['first_name', 'First name'], ['address', 'Address'], ['street', 'Street'], ['suburb', 'Suburb'], ['appt_date', 'Appraisal date'], ['callback_date', 'Call back date']];
  const when = k => (WHEN.find(w => w[0] === k) || WHEN[0])[1];
  // show the message as it reads, with each fill in as a small tag
  const nice = b => esc(b || '').replace(/\{(\w+)\}/g, (m, k) => { const f = FILL.find(x => x[0] === k); return f ? `<i>${f[1]}</i>` : m; });

  window.setTemplates = function(){
    const ts = S.templates || [];
    openSheet2('Message templates', `<div class="tl32">${ts.map(t => `<button class="tr32" onclick="tplEdit32(${t.id})"><span class="tx"><b>${esc(t.name || 'Untitled')}</b><em>${nice(t.body) || 'No message yet'}</em></span><span class="wh">${when(t.default_delay)}</span>${ic2('chev', 16)}</button>`).join('')}</div>
      <button class="b2 nw32" onclick="tplEdit32(0)">${ic2('plus', 16)}New template</button>`);
  };

  window.tplEdit32 = function(id){
    const t = (S.templates || []).find(x => x.id === id) || { id: 0, name: '', body: '', default_delay: 'now' };
    openSheet2(id ? 'Edit template' : 'New template', `<div class="te32">
      <label class="fl2">Name<input id="tn${t.id}" value="${esc(t.name)}" placeholder="Appraisal booked" autocomplete="off"></label>
      <label class="fl2">Message<textarea id="tb${t.id}" placeholder="Hi {first_name}, it's Marlowe from Dignam." oninput="tplFit32(this)">${esc(t.body)}</textarea></label>
      <div class="fi32" aria-label="Add a fill in">${FILL.map(([k, l]) => `<button type="button" onmousedown="event.preventDefault()" onclick="tplIns32(${t.id},'{${k}}')">${ic2('plus', 12)}${l}</button>`).join('')}</div>
      <div id="ts32" class="st32"${/stop/i.test(t.body) ? ' hidden' : ''}>${ic2('warn', 14)}<span>Needs a STOP opt out</span><button type="button" onclick="tplIns32(${t.id},' Reply STOP to opt out.',1)">Add it</button></div>
      <div class="fl2">Sends<div class="sg32" role="radiogroup">${WHEN.map(([k, l]) => `<button type="button" role="radio" aria-checked="${k === t.default_delay}" class="${k === t.default_delay ? 'on' : ''}" onclick="tplWhen32(${t.id},'${k}',this)">${l}</button>`).join('')}</div><input type="hidden" id="td${t.id}" value="${esc(t.default_delay || 'now')}"></div>
      <div class="ab32">${id ? `<button class="b2 dl32" onclick="delTpl(${id})">Delete</button>` : ''}<button class="b2 ghost" onclick="setTemplates()">Back</button><button class="b2 pri" onclick="saveTpl(${t.id})">${id ? 'Save' : 'Add template'}</button></div></div>`);
    const ta = $('#tb' + t.id); tplFit32(ta); ta.addEventListener('input', () => { const s = $('#ts32'); if (s) s.hidden = /stop/i.test(ta.value); });
  };
  window.tplFit32 = ta => { ta.style.height = 'auto'; ta.style.height = Math.min(220, Math.max(96, ta.scrollHeight + 2)) + 'px'; };
  window.tplIns32 = (id, txt, end) => { const ta = $('#tb' + id); if (!ta) return;
    const a = end ? ta.value.length : ta.selectionStart ?? ta.value.length, b = end ? a : ta.selectionEnd ?? a;
    ta.value = ta.value.slice(0, a) + txt + ta.value.slice(b); ta.focus(); ta.selectionStart = ta.selectionEnd = a + txt.length; ta.dispatchEvent(new Event('input')); };
  window.tplWhen32 = (id, k, b) => { $('#td' + id).value = k; b.parentElement.querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); };
})();
