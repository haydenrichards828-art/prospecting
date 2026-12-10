// Integrations tab in Settings (Hayden, 9 Dec: "an integrations tab in the settings for everything you think will be
// useful, front end and back end, all working from the get go"). Laid out like Linear's Settings, Integrations: each
// thing is a card with its icon, one line on what it does and whether it's on; tapping it opens a short sheet to set it up.
// Only things that work with nothing new to sign up for:
//   Calendar           appraisals, booked call backs and follow ups in Apple, Google or Outlook calendar (a private feed)
//   Work email         the mailbox Hand over opens in (also asked for the first time someone hands over)
//   Website enquiries  an address any website form, Zapier, Make or Facebook lead form can send enquiries to
//   Spreadsheet import and Google Sheets (already in Prospect, gathered here)
//   Phone contacts     leads into the phone's contacts, so a call back shows who it is
//   Texts from your phone and iMessage on your Mac (already in Prospect, gathered here)
//   Spreadsheet export leads, and appraisals and listings, as files Excel or Numbers opens
//   Linear             problems reported from Support become Linear issues
//   Do Not Call Register and the automatic data feeds, with when each last ran
// The server side is supabase/functions/integrations.
(function(){
  const IAPI = API.replace(/\/api$/, '/integrations');
  let demo = { calendar: { on: false, url: null, what: ['appraisals', 'callbacks', 'followups'] }, leadform: { on: false, url: null, source: 'Website', week: 2 },
    workmail: { addr: null, kind: null }, linear: { on: true, last: new Date(Date.now() - 3600e3 * 7).toISOString(), ok: true }, dncr: { on: false },
    feeds: [['Dignam\'s homes for sale', 1], ['Other agencies\' listings', 3], ['NSW sales (Valuer General)', 20], ['Development applications', 11], ['Complying development', 12],
      ['Probate notices', 9], ['Today\'s call list', 14], ['Do Not Call Register check', 0], ['Nightly backup', 10], ['Offsite backup', 10]]
      .map(([label, h], i) => ({ job: 'j' + i, label, last: h ? new Date(Date.now() - h * 3600e3).toISOString() : null, ok: !!h, late: !h, detail: h ? null : 'Needs the register keys' })) };
  const fakeUrl = k => `https://example.invalid/integrations?${k === 'calendar' ? 'cal' : 'lead'}=demo${Math.random().toString(36).slice(2, 10)}`;
  async function call(action, b = {}){
    if (DEMO){ await new Promise(r => setTimeout(r, 150)); const k = b.kind;
      if (action === 'on' || action === 'reset') demo[k] = { ...demo[k], on: true, url: fakeUrl(k) };
      if (action === 'off' && ['zapier', 'slack', 'notion'].includes(k)) demo[k] = { on: false };
      else if (action === 'off') demo[k] = k === 'workmail' ? { addr: null, kind: null } : { ...demo[k], on: false, url: null };
      if (action === 'save') demo[k] = { ...demo[k], ...b.settings, ...(['zapier', 'slack', 'notion'].includes(k) ? { on: true, last: null } : {}) };
      return JSON.parse(JSON.stringify(demo)); }
    let r; try { r = await fetch(IAPI, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-session': S.token || '' }, body: JSON.stringify({ action, ...b }) }); }
    catch { throw new Error("Can't reach the server. Check your signal."); }
    const j = await r.json().catch(() => ({ error: 'Server error' })); if (!r.ok) throw new Error(j.error || 'Something went wrong'); return j; }
  window.int76 = call;
  const I = () => S.int76 || {};
  async function load(){ try { S.int76 = await call('list'); } catch (e){ S.int76 = { error: e.message }; } return S.int76; }
  window.int76load = load;

  // ---------- little helpers ----------
  const ago = t => { if (!t) return 'Never'; const m = Math.round((Date.now() - Date.parse(t)) / 60e3);
    return m < 2 ? 'Just now' : m < 60 ? m + ' min ago' : m < 60 * 36 ? Math.round(m / 60) + (Math.round(m / 60) === 1 ? ' hour ago' : ' hours ago') : Math.round(m / 1440) + ' days ago'; };
  // 9 Dec, Hayden: a toggle instead of Ready or Off. Things that are on or off get a switch; tools (import, export,
  // contacts) just open. Tapping the card opens its sheet, tapping the switch turns it on or off
  const card = (c, icon, name, line, st, on) => `<div class="ic76" role="button" tabindex="0" onclick="${on}" onkeydown="if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();this.click()}"><span class="tile" style="--c:${c}">${ic2(icon, 20, '#fff')}</span><span class="it76"><b>${name}</b><span>${line}</span></span>${st || chev2()}</div>`;
  const tog = (isOn, fn, label) => `<button class="sw2 tg76 ${isOn ? 'on' : ''}" role="switch" aria-checked="${!!isOn}" aria-label="${esc(label)}" onclick="event.stopPropagation();${fn}"><i></i></button>`;
  const sec = (t, html) => `<div class="sth2">${t}</div><div class="gr76">${html}</div>`;
  const copyBtn = (v, label = 'Copy') => `<button class="b2 cp76" onclick="int76copy(this,'${esc(v)}')">${label}</button>`;
  window.int76copy = async (btn, v) => { try { await navigator.clipboard.writeText(v); const t = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => btn.textContent = t, 1400); } catch { toast("Couldn't copy. Press and hold the link to copy it"); } };
  const busy = async (btn, fn) => { if (btn){ btn.disabled = true; btn.classList.add('ld76'); } try { await fn(); } catch (e){ toast(e.message); } finally { if (btn && btn.isConnected){ btn.disabled = false; btn.classList.remove('ld76'); } } };
  const nLeads = () => (S.leads || []).filter(l => l.phone).length;

  // ---------- the page ----------
  function page(){
    const x = I(), cal = x.calendar || {}, lf = x.leadform || {}, wm = x.workmail || {}, lin = x.linear || {}, dn = x.dncr || {};
    const ph = S.ib?.srv?.phone, mac = S.ib?.srv;
    if (x.error) return `<div class="in76"><div class="empty2">${ic2('warn', 28)}<b>Couldn't load integrations</b><small>${esc(x.error)}</small><button class="b2 pri" onclick="int76load().then(()=>viewSettings())">Try again</button></div></div>`;
    const feeds = (x.feeds || []).map(f => `<div class="fd76"><span class="dt76 ${f.ok ? 'ok' : f.last ? 'bad' : 'off'}"></span><span class="fl76"><b>${esc(f.label)}</b>${!f.ok && f.detail ? `<span>${esc(f.detail)}</span>` : ''}</span><span class="fa76">${f.last ? (f.ok ? 'Updated ' : f.late ? 'Late, last ran ' : 'Problem, ') + ago(f.last).toLowerCase() : 'Not running'}</span></div>`).join('');
    return `<div class="in76">
      ${sec('Calendar and email',
        card('#e11d48', 'cal', 'Calendar', 'Appraisals, call backs and follow ups in Apple, Google or Outlook calendar', tog(cal.on, `int76flip('calendar',${!cal.on})`, 'Calendar'), 'int76cal()')
        + card('#2563eb', 'mail', 'Work email', 'The mailbox Hand over opens in, so it never goes from a personal one', tog(!!wm.addr, wm.addr ? `int76flip('workmail',false)` : 'int76mail()', 'Work email'), 'int76mail()'))}
      ${sec('Getting leads in',
        card('#0d9488', 'send', 'Website enquiries', 'Enquiries from your website, Facebook or any form arrive as new leads', tog(lf.on, `int76flip('leadform',${!lf.on})`, 'Website enquiries'), 'int76form()'))}
      ${sec('Phone',
        card('#7c3aed', 'user', 'Phone contacts', 'Your leads in your phone, so a call back shows who it is', '', 'int76vcf()')
        + card('#0284c7', 'phone', 'Texts from your phone', 'Replies to your texts come into Messages', tog(!!ph, 'phoneSetup()', 'Texts from your phone'), 'phoneSetup()')
        + card('#4f46e5', 'msg', 'iMessage on your Mac', 'Read and send iMessages from Prospect through your Mac', tog(!!(mac && mac.connected), 'set15Mac()', 'iMessage on your Mac'), 'set15Mac()'))}
      ${sec('Team and notes',
        card('#4a154b', 'msg', 'Slack', 'Posts to your office channel when a lead comes in, an appraisal is booked or a listing is won', tog(!!(x.slack||{}).on, `int76hook('slack')`, 'Slack'), `int76hook('slack')`)
        + card('#9ca3af', 'tag', 'Notion', 'Every note you write on a lead is saved to a Notion database too', tog(!!(x.notion||{}).on, `int76notion()`, 'Notion'), `int76notion()`)
        + card('#00a82d', 'tag', 'Evernote', 'Notes saved to Evernote, through Zapier', '', `int76via('Evernote')`))}
      ${sec('Accounts and automation',
        card('#ff4f00', 'send', 'Zapier', 'Connects Prospect to 7,000 other apps. Leads, appraisals, wins and notes are sent as they happen', tog(!!(x.zapier||{}).on, `int76hook('zapier')`, 'Zapier'), `int76hook('zapier')`)
        + card('#13b5ea', 'chart', 'Xero', 'A sold listing becomes a commission invoice draft in Xero, through Zapier', '', `int76via('Xero')`)
        + card('#6b2d8f', 'chart', 'MYOB', 'A sold listing becomes a commission sale in MYOB, through Zapier', '', `int76via('MYOB')`))}
      </div>`;
  }

  // ---------- Settings: an Integrations section like the others, its row opens the page ----------
  // (9 Dec, Hayden: not a switch at the top of Settings, a section in the list like the rest)
  S.set76 = S.set76 || 'general';
  window.set76 = async k => { S.set76 = k; await viewSettings(); $('#main')?.scrollTo?.(0, 0); };
  window.go = (function(o){ return function(...a){ S.set76 = 'general'; return o.apply(this, a); }; })(window.go);
  const onCount = x => [x.calendar?.on, x.workmail?.addr, x.leadform?.on, S.ib?.srv?.phone, S.ib?.srv?.connected, x.linear?.on, x.dncr?.on].filter(Boolean).length;
  window.viewSettings = (function(o){ return async function(...a){
    const r = await o.apply(this, a); const m = $('#main'); if (!m || S.tab !== 'settings') return r;
    if (S.set76 !== 'int'){
      if (!m.querySelector('#row76')){
        const heads = [...m.querySelectorAll('.sth2')], data = heads.find(h => /^Data$/.test(h.textContent.trim()));
        const n = S.int76 && !S.int76.error ? onCount(S.int76) + ' on' : '';
        const html = `<div class="sth2">Integrations</div><div class="g2">${row2('#0d9488', 'send', 'Integrations', '', `<span class="sv2">${n}${chev2()}</span>`, "set76('int')").replace(/^<(\w+)/, '<$1 id="row76"')}</div>`;
        (data || heads[heads.length - 1])?.insertAdjacentHTML('beforebegin', html);
        if (!S.int76) load().then(() => { const v = document.querySelector('#row76 .sv2'); if (v && S.int76 && !S.int76.error) v.innerHTML = onCount(S.int76) + ' on' + chev2(); });
      }
      return r;
    }
    [...m.children].forEach(c => c.remove());
    m.insertAdjacentHTML('beforeend', `<div class="bk76"><button onclick="set76('general')" aria-label="Back to Settings">${ic2('back', 18)}<span>Settings</span></button><h2>Integrations</h2></div><div id="in76">${S.int76 ? page() : `<div class="in76"><p class="ih76">Loading…</p></div>`}</div>`);
    if (!S.int76 || S.int76.error || Date.now() - (S.int76at || 0) > 60e3){ await load(); S.int76at = Date.now(); const box = document.getElementById('in76'); if (box && S.tab === 'settings') box.innerHTML = page(); }
    return r; }; })(window.viewSettings);
  const repaint = () => { const box = document.getElementById('in76'); if (box) box.innerHTML = page(); };

  // ---------- Calendar ----------
  const WHAT = [['appraisals', 'Appraisals', 'With the address, an hour before reminder'], ['callbacks', 'Booked call backs', 'At the time you booked, 10 minutes before reminder'], ['followups', 'Lead follow ups', 'All day, on the follow up date']];
  window.int76cal = () => { const c = I().calendar || {};
    if (!c.on) return openSheet2('Calendar', `<p class="hint2">Your appraisals, booked call backs and lead follow ups show up in the calendar on your phone and computer, and stay up to date by themselves. Nothing to sign up for.</p>
      <div class="ls76">${WHAT.map(([, t, s]) => `<div><b>${t}</b><span>${s}</span></div>`).join('')}</div>
      <button class="b2 pri w76" onclick="int76go(this,'on','calendar',int76cal)">Turn on</button>`);
    const url = c.url, wc = url.replace(/^https?:/, 'webcal:'), what = c.what || [];
    openSheet2('Calendar', `<p class="hint2">Pick your calendar. It asks once to subscribe, then keeps itself up to date.</p>
      <div class="cl76">
        <a class="b2 pri" href="${esc(wc)}">${ic2('cal', 18)}Apple Calendar</a>
        <a class="b2" href="https://calendar.google.com/calendar/r?cid=${encodeURIComponent(wc)}" target="_blank" rel="noopener">Google Calendar</a>
        <a class="b2" href="https://outlook.office.com/calendar/0/addfromweb?url=${encodeURIComponent(url)}&name=Prospect" target="_blank" rel="noopener">Outlook</a></div>
      <div class="g2 wh76">${WHAT.map(([k, t]) => `<button class="r2" onclick="int76what('${k}')"><span class="tile" style="--c:#e11d48">${ic2(k === 'appraisals' ? 'house' : k === 'callbacks' ? 'phone' : 'clock', 16, '#fff')}</span><span class="rt2"><b>${t}</b></span><span class="sw2 ${what.includes(k) ? 'on' : ''}"><i></i></span></button>`).join('')}</div>
      <div class="lk76"><input readonly value="${esc(url)}" onfocus="this.select()" aria-label="Calendar link">${copyBtn(url)}</div>
      <p class="nt76">Apple and Outlook check for changes about every hour, Google can take up to a day. Anyone with this link can see these events, so keep it to yourself. Reset it if it gets shared.</p>
      <div class="bt76"><button class="b2" onclick="int76go(this,'reset','calendar',int76cal,'New link made. Add it to your calendar again')">Reset link</button><button class="b2 dan" onclick="int76go(this,'off','calendar',()=>{closeOv()},'Calendar turned off')">Turn off</button></div>`);
  };
  window.int76what = k => { const c = I().calendar; const w = new Set(c.what || []); w.has(k) ? w.delete(k) : w.add(k); c.what = [...w]; int76cal();
    call('save', { kind: 'calendar', settings: { what: c.what } }).then(x => { S.int76 = x; }).catch(e => toast("Couldn't save. " + e.message)); };
  window.int76flip = async (kind, on) => { try {
      if (kind === 'workmail'){ S.int76 = await call('off', { kind }); try { localStorage.removeItem('workmail41'); } catch {} repaint(); return toast('Work email removed'); }
      S.int76 = await call(on ? 'on' : 'off', { kind }); repaint();
      if (on) (kind === 'calendar' ? int76cal : int76form)(); else toast(kind === 'calendar' ? 'Calendar turned off' : 'Website enquiries turned off');
    } catch (e){ toast(e.message); } };
  window.int76go = (btn, action, kind, then, msg) => busy(btn, async () => { S.int76 = await call(action, { kind }); repaint(); if (msg) toast(msg); then && then(); });

  // ---------- Work email ----------
  window.int76mail = () => { const w = I().workmail || {}, k = w.kind || 'outlook';
    openSheet2('Work email', `<p class="hint2">Hand over opens a new email in this mailbox with everything about the lead written in. Use your work address, so nothing goes from a personal account.</p>
      <div class="fg2 one"><label><span>Work email</span><input id="wm76" type="email" inputmode="email" autocomplete="email" placeholder="you@dignam.com.au" value="${esc(w.addr || '')}"></label></div>
      <div class="seg2 wk76" role="radiogroup" aria-label="Work email runs on">${[['outlook', 'Outlook (Microsoft 365)'], ['gmail', 'Gmail (Google)']].map(([v, t]) => `<button role="radio" aria-checked="${k === v}" class="${k === v ? 'on' : ''}" data-k="${v}" onclick="this.parentElement.querySelectorAll('button').forEach(b=>{b.classList.toggle('on',b===this);b.setAttribute('aria-checked',b===this)})">${t}</button>`).join('')}</div>
      <div class="bt76">${w.addr ? `<button class="b2" onclick="int76go(this,'off','workmail',()=>{try{localStorage.removeItem('workmail41')}catch{};closeOv()},'Work email removed')">Remove</button>` : ''}<button class="b2 pri" onclick="int76mailSave(this)">Save</button></div>`);
    setTimeout(() => document.getElementById('wm76')?.focus(), 50); };
  window.int76mailSave = btn => { const addr = document.getElementById('wm76').value.trim(), kind = document.querySelector('.wk76 .on')?.dataset.k || 'outlook';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(addr)) return toast("That email address doesn't look right");
    busy(btn, async () => { S.int76 = await call('save', { kind: 'workmail', settings: { addr, kind } }); try { localStorage.setItem('workmail41', JSON.stringify({ addr, kind })); } catch {}
      repaint(); closeOv(); toast('Saved. Handovers open in ' + addr); }); };

  // ---------- Slack, Zapier, Notion, and the apps that go through Zapier (11 Dec) ----------
  const EV76 = [['lead_added', 'A new lead comes in'], ['appraisal_booked', 'An appraisal is booked'], ['listing_won', 'A listing is won'], ['sold', 'A home sells'], ['note_added', 'A note is written on a lead']];
  const evBoxes = on => `<div class="ev76">${EV76.map(([k, t]) => `<label class="ck76"><input type="checkbox" value="${k}" ${on.includes(k) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
  const evPicked = () => [...document.querySelectorAll('.ev76 input:checked')].map(i => i.value);
  const HOW = {
    slack: ['Slack', 'In Slack, open <b>Apps</b>, add <b>Incoming Webhooks</b>, pick the channel and copy the webhook address it gives you.', 'https://hooks.slack.com/services/…', ['lead_added', 'appraisal_booked', 'listing_won', 'sold']],
    zapier: ['Zapier', 'In Zapier, make a Zap that starts with <b>Webhooks by Zapier</b>, choose <b>Catch Hook</b> and copy the address. Every event arrives with the name, phone, address and what happened.', 'https://hooks.zapier.com/hooks/catch/…', EV76.map(e => e[0])] };
  window.int76hook = kind => { const h = I()[kind] || {}, [name, how, ph, def] = HOW[kind];
    openSheet2(name, `<p class="hint2">${how}</p>
      <div class="fg2 one"><label><span>Webhook address</span><input id="hk76" type="url" autocomplete="off" placeholder="${ph}" value=""></label></div>
      ${h.on ? `<p class="hint2">Connected${h.url ? ` to ${esc(h.url)}` : ''}. Paste a new address to change it.${h.error ? ` <b class="bad76">Last send failed: ${esc(h.error)}</b>` : h.last ? ` Last sent ${ago(h.last)}.` : ''}</p>` : ''}
      <div class="sth2">Send when</div>${evBoxes(h.on ? (h.events || def) : def)}
      <div class="bt76">${h.on ? `<button class="b2" onclick="int76go(this,'off','${kind}',closeOv,'${name} turned off')">Turn off</button><button class="b2" onclick="int76test(this,'${kind}')">Send a test</button>` : ''}<button class="b2 pri" onclick="int76hookSave(this,'${kind}')">${h.on ? 'Save' : 'Connect'}</button></div>`); };
  window.int76hookSave = (btn, kind) => { const url = document.getElementById('hk76').value.trim(), h = I()[kind] || {};
    if (!url && !h.on) return toast('Paste the webhook address');
    busy(btn, async () => { S.int76 = await call('save', { kind, settings: { url: url || undefined, events: evPicked() } }); repaint(); closeOv(); toast(HOW[kind][0] + ' connected'); }); };
  window.int76test = (btn, kind) => busy(btn, async () => { const j = DEMO ? { ok: true } : await call('test', { kind }); toast(j.ok ? 'Test sent. Check ' + ({ slack: 'the Slack channel', zapier: 'your Zap', notion: 'the Notion database' })[kind] : "The test didn't go through. Check the address."); });
  window.int76notion = () => { const n = I().notion || {};
    openSheet2('Notion', `<p class="hint2">In Notion, go to <b>Settings</b>, <b>Connections</b>, <b>Develop or manage integrations</b> and make a new connection called Prospect. Copy its secret. Then open the database you want notes in, tap <b>⋯</b>, <b>Connections</b> and add Prospect.</p>
      <div class="fg2 one"><label><span>Secret</span><input id="nt76" type="password" autocomplete="off" placeholder="${n.on ? 'Saved. Paste a new one to change it' : 'ntn_…'}"></label>
      <label><span>Link to the database</span><input id="nd76" type="url" autocomplete="off" placeholder="https://www.notion.so/…" value=""></label></div>
      ${n.on && n.error ? `<p class="hint2"><b class="bad76">Last save failed: ${esc(n.error)}</b></p>` : n.on && n.last ? `<p class="hint2">Last saved ${ago(n.last)}.</p>` : ''}
      <div class="sth2">Save to Notion when</div>${evBoxes(n.on ? (n.events || ['note_added']) : ['note_added'])}
      <div class="bt76">${n.on ? `<button class="b2" onclick="int76go(this,'off','notion',closeOv,'Notion turned off')">Turn off</button><button class="b2" onclick="int76test(this,'notion')">Send a test</button>` : ''}<button class="b2 pri" onclick="int76notionSave(this)">${n.on ? 'Save' : 'Connect'}</button></div>`); };
  window.int76notionSave = btn => { const token = document.getElementById('nt76').value.trim(), dbl = document.getElementById('nd76').value.trim(), n = I().notion || {};
    if (!n.on && (!token || !dbl)) return toast('Paste the secret and the database link');
    busy(btn, async () => { S.int76 = await call('save', { kind: 'notion', settings: { token: token || undefined, db: dbl || undefined, events: evPicked() } }); repaint(); closeOv(); toast('Notion connected'); }); };
  const VIA = { Xero: ['Sold', 'Xero', 'Create Invoice (draft)', 'the vendor name and the address'], MYOB: ['Sold', 'MYOB Business', 'Create Sale Invoice', 'the vendor name and the address'],
    Evernote: ['A note is written on a lead', 'Evernote', 'Create Note', 'the note, the lead and their phone'] };
  window.int76via = app => { const [ev, zapApp, act, what] = VIA[app], z = I().zapier || {};
    openSheet2(app, `<p class="hint2">${app} connects through Zapier, using your own ${app} account.</p>
      <ol class="st76"><li>${z.on ? 'Zapier is connected.' : `Turn on <b>Zapier</b> in Integrations first.`}</li>
      <li>In Zapier, open the Zap that starts with Prospect's webhook and add a step: <b>${zapApp}</b>, <b>${act}</b>.</li>
      <li>Add a filter so it only runs when the event is <b>${ev.toLowerCase()}</b>.</li>
      <li>Fill the fields from ${what}, then turn the Zap on.</li></ol>
      <div class="bt76"><button class="b2 pri" onclick="closeOv();int76hook('zapier')">${z.on ? 'Zapier settings' : 'Set up Zapier'}</button></div>`); };

  // send events out as they happen; nothing waits on it
  const who76 = b => { const pid = +b.property_id || 0, id = +b.id || +(b.lead && b.lead.id) || 0;
    const l = (S.leads || []).find(x => (id && x.id === id) || (pid && +x.property_id === pid)) || {};
    return { name: b.name || l.name || null, phone: b.phone || l.phone || null, address: [b.address || l.address, b.suburb || l.suburb].filter(Boolean).join(', ') || null }; };
  const anyOn = () => { const x = S.int76 || {}; return ['zapier', 'slack', 'notion'].some(k => x[k] && x[k].on); };
  window.api = (function(o){ return async function(action, b = {}, ...rest){ const r = await o.call(this, action, b, ...rest);
    try { if (!DEMO && anyOn()){ let ev = null, d = who76(b);
      if (action === 'add_person' || action === 'make_lead' || action === 'econtact_lead') ev = 'lead_added';
      else if (action === 'set_appt' && b.appt_at) { ev = 'appraisal_booked'; d.when = new Date(b.appt_at).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); }
      else if (action === 'set_stage' && b.stage === 'listed') ev = 'listing_won';
      else if (action === 'set_stage' && b.stage === 'sold') ev = 'sold';
      else if (action === 'lead_note' && typeof b.body === 'string' && b.body.trim()) { ev = 'note_added'; d.note = b.body.trim(); }
      if (ev) call('fire', { event: ev, data: d }).catch(() => {}); } } catch {}
    return r; }; })(window.api);
  if (!DEMO) setTimeout(() => { if (S.token && !S.int76) load(); }, 4000);

  // ---------- Website enquiries ----------
  const formCode = url => `<form action="${url}" method="POST">
  <input name="name" placeholder="Your name" required>
  <input name="phone" type="tel" placeholder="Mobile" required>
  <input name="email" type="email" placeholder="Email">
  <input name="address" placeholder="Property address">
  <textarea name="message" placeholder="How can we help?"></textarea>
  <input name="website" style="display:none" tabindex="-1" autocomplete="off">
  <button>Send</button>
</form>`;
  window.int76form = () => { const f = I().leadform || {};
    if (!f.on) return openSheet2('Website enquiries', `<p class="hint2">Gives you a private address that turns enquiries into leads straight away, with the message as a note and the follow up set to today. If the phone number is already a lead, the enquiry goes on that lead instead of making a copy.</p>
      <div class="ls76"><div><b>Your website</b><span>A ready made form your web person can paste in</span></div><div><b>Facebook lead ads, Zapier or Make</b><span>Send a webhook to the address</span></div><div><b>Any form tool</b><span>Name, phone, email, address and message</span></div></div>
      <button class="b2 pri w76" onclick="int76go(this,'on','leadform',int76form)">Turn on</button>`);
    openSheet2('Website enquiries', `<p class="hint2">Send enquiries to this address. Each one becomes a lead to call today${f.week ? `. ${f.week} came in this week` : ''}.</p>
      <div class="lk76"><input readonly value="${esc(f.url)}" onfocus="this.select()" aria-label="Enquiry address">${copyBtn(f.url)}</div>
      <div class="g2 wh76">
        <button class="r2" onclick="int76copy(this.querySelector('b'),${esc(JSON.stringify(formCode(f.url)))})"><span class="tile" style="--c:#0d9488">${ic2('house', 16, '#fff')}</span><span class="rt2"><b>Copy the website form</b><span>For whoever looks after your website</span></span>${chev2()}</button>
        <button class="r2" onclick="int76copy(this.querySelector('b'),'${esc(f.url)}')"><span class="tile" style="--c:#2563eb">${ic2('send', 16, '#fff')}</span><span class="rt2"><b>Zapier, Make or Facebook</b><span>Add a webhook (POST) step and paste the address</span></span>${chev2()}</button></div>
      <div class="fg2 one"><label><span>Source name for these leads</span><input id="src76" value="${esc(f.source || 'Website')}" maxlength="40" onchange="int76src(this.value)"></label></div>
      <div id="tr76" class="nt76"></div>
      <div class="bt76"><button class="b2" onclick="int76test(this)">Send a test</button><button class="b2" onclick="int76go(this,'reset','leadform',int76form,'New address made. Update your website form')">Reset</button><button class="b2 dan" onclick="int76go(this,'off','leadform',()=>{closeOv()},'Website enquiries turned off')">Turn off</button></div>`);
  };
  window.int76src = v => call('save', { kind: 'leadform', settings: { source: v.trim() || 'Website' } }).then(x => { S.int76 = x; toast('Saved'); }).catch(e => toast(e.message));
  window.int76test = btn => busy(btn, async () => { const box = document.getElementById('tr76'), f = I().leadform;
    let j; if (DEMO){ await new Promise(r => setTimeout(r, 300)); j = { ok: true, would: 'make a new lead' }; }
    else { const r = await fetch(f.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Test enquiry', phone: '0400 000 000', message: 'A test from Prospect, nothing is saved', test: true }) });
      j = await r.json().catch(() => ({ error: 'No answer' })); if (!r.ok) throw new Error(j.error || 'It did not work'); }
    box.innerHTML = `<b class="ok76">${ic2('check', 16)}It works.</b> A real enquiry would ${esc(j.would)}. Nothing was saved.`; });

  // ---------- Phone contacts (.vcf) ----------
  const vEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  window.int76vcf = () => { const n = nLeads(), np = (S.pipe || []).filter(p => p.phone).length;
    openSheet2('Phone contacts', `<p class="hint2">Saves your leads into your phone's contacts, so when one rings back you see their name. On an iPhone, open this on the phone and tap Add all.</p>
      <div class="g2 wh76"><button class="r2" onclick="this.querySelector('.sw2').classList.toggle('on')"><span class="tile" style="--c:#7c3aed">${ic2('users', 16, '#fff')}</span><span class="rt2"><b>Leads</b><span>${n} with a number</span></span><span class="sw2 on" id="vl76"><i></i></span></button>
      <button class="r2" onclick="this.querySelector('.sw2').classList.toggle('on')"><span class="tile" style="--c:#d97706">${ic2('house', 16, '#fff')}</span><span class="rt2"><b>Owners in Appraisals and Listings</b><span>${S.pipe ? np + ' with a number' : 'Loads when you download'}</span></span><span class="sw2 on" id="vp76"><i></i></span></button></div>
      <p class="nt76">Doing it again adds them again, so delete the old ones first if you redo it. Each one is marked "Prospect" in their company, so they're easy to find.</p>
      <button class="b2 pri w76" onclick="int76vcfGo(this)">${ic2('down', 18)}Download contacts</button>`); };
  window.int76vcfGo = btn => busy(btn, async () => {
    const wantL = document.getElementById('vl76')?.classList.contains('on'), wantP = document.getElementById('vp76')?.classList.contains('on');
    if (wantP && !S.pipe) try { S.pipe = (await api('pipeline')).rows || []; } catch {}
    const seen = new Set(), cards = [];
    const add = (name, phone, addr, note) => { const d = String(phone || '').replace(/\D/g, ''); if (d.length < 8 || seen.has(d.slice(-9))) return; seen.add(d.slice(-9));
      const nm = (name || addr || 'Prospect contact').trim(), parts = nm.split(/\s+/), last = parts.length > 1 ? parts.pop() : '', first = parts.join(' ');
      cards.push(['BEGIN:VCARD', 'VERSION:3.0', `N:${vEsc(last)};${vEsc(first)};;;`, `FN:${vEsc(nm)}`, 'ORG:Prospect', `TEL;TYPE=CELL:${d}`, addr ? `ADR;TYPE=HOME:;;${vEsc(addr)};;;;` : '', note ? `NOTE:${vEsc(note)}` : '', 'END:VCARD'].filter(Boolean).join('\r\n')); };
    if (wantL) (S.leads || []).forEach(l => add(l.name, l.phone, [l.address, l.suburb].filter(Boolean).join(', '), ['Prospect lead', l.status && l.status !== 'Lead' ? l.status : '', l.next_action].filter(Boolean).join(', ')));
    if (wantP) (S.pipe || []).forEach(p => add(p.owner_name, p.phone, [p.street_address, p.suburb].filter(Boolean).join(', '), 'Owner, ' + (p.stage || 'appraisal')));
    if (!cards.length) return toast('Nothing to download. Turn on Leads or Owners');
    save76(cards.join('\r\n') + '\r\n', 'Prospect contacts.vcf', 'text/vcard'); toast(cards.length + ' contacts ready'); });
  function save76(text, name, type){ const blob = new Blob([text], { type }), u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }

  // ---------- Spreadsheet export ----------
  const csvCell = v => { const s = v == null ? '' : String(v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = rows => '\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
  const sydDay = d => d ? new Date(d).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Australia/Sydney' }) : '';
  window.int76csv = () => openSheet2('Spreadsheet export', `<p class="hint2">Downloads a file that opens in Excel, Numbers or Google Sheets. Everything in it is as it is right now.</p>
    <div class="g2 wh76"><button class="r2" onclick="int76csvGo('leads',this)"><span class="tile" style="--c:#15803d">${ic2('users', 16, '#fff')}</span><span class="rt2"><b>Leads</b><span>${(S.leads || []).length} people, with status, follow up and latest note</span></span>${ic2('down', 18)}</button>
    <button class="r2" onclick="int76csvGo('pipe',this)"><span class="tile" style="--c:#d97706">${ic2('house', 16, '#fff')}</span><span class="rt2"><b>Appraisals and listings</b><span>Every home in your pipeline, with stage and owner</span></span>${ic2('down', 18)}</button></div>`);
  window.int76csvGo = (k, btn) => busy(btn, async () => { const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
    if (k === 'leads'){ const ls = S.leads || [];
      const rows = [['Name', 'Phone', 'Address', 'Suburb', 'Status', 'Next step', 'Follow up', 'Last spoke', 'When to move', 'Why they would sell', 'Price they hope for', 'Source', 'Tags', 'Latest note'],
        ...ls.map(l => { const n = (Array.isArray(l.notes) ? l.notes.slice() : []).sort((a, b) => String(b.at).localeCompare(String(a.at)))[0];
          return [l.name, l.phone, l.address, l.suburb, l.status || 'Lead', l.next_action, l.follow_up, l.last_contact, l.timeframe, l.motivation, l.expect_price, l.source, (l.tags || []).join(', '), n ? (n.body || n.text || '') : '']; })];
      save76(csv(rows), `Prospect leads ${day}.csv`, 'text/csv'); return toast(ls.length + ' leads downloaded'); }
    if (!S.pipe) S.pipe = (await api('pipeline')).rows || [];
    const rows = [['Address', 'Suburb', 'Stage', 'Owner', 'Phone', 'Appraisal', 'Appraised low', 'Appraised high', 'Deciding by', 'Notes'],
      ...(S.pipe || []).map(p => [p.street_address, p.suburb, p.stage, p.owner_name, p.phone, p.appt_at ? sydDay(p.appt_at) : '', p.appr_low, p.appr_high, p.decide_by, p.notes])];
    save76(csv(rows), `Prospect appraisals and listings ${day}.csv`, 'text/csv'); toast((S.pipe || []).length + ' homes downloaded'); });

  // ---------- Linear and the Do Not Call Register: keys live in Supabase, typed in by Hayden ----------
  const SECRETS = 'https://supabase.com/dashboard/project/hywtghpfhhvbygunokca/functions/secrets';
  window.int76linear = () => { const l = I().linear || {};
    openSheet2('Linear', l.on ? `<p class="hint2">Problems and ideas sent from Support become Linear issues in the HAY team, labelled "From the app".${l.last ? ` The last one went ${ago(l.last).toLowerCase()}${l.ok === false ? ' and had a problem' : ''}.` : ''}</p>
      <div class="bt76"><a class="b2 pri" href="https://linear.app" target="_blank" rel="noopener">Open Linear</a></div>`
      : `<p class="hint2">Problems reported from Support are saved in Prospect, but they only reach Linear once it has your Linear key.</p>
      <div class="ls76"><div><b>1. In Linear</b><span>Settings, Security and access, Personal API keys, make a new key and copy it</span></div><div><b>2. In Supabase</b><span>Edge Functions, Secrets, add one called LINEAR_API_KEY and paste the key</span></div></div>
      <div class="bt76"><a class="b2" href="https://linear.app/settings/account/security" target="_blank" rel="noopener">Open Linear</a><a class="b2 pri" href="${SECRETS}" target="_blank" rel="noopener">Open Supabase secrets</a></div>`); };
  window.int76dncr = () => { const d = I().dncr || {}, f = (I().feeds || []).find(x => /Do Not Call/.test(x.label));
    openSheet2('Do Not Call Register', d.on ? `<p class="hint2">Every number that could go on a list is checked against the register at least every 30 days.${f?.last ? ` Last check ${ago(f.last).toLowerCase()}.` : ''}</p>`
      : `<p class="hint2">Prospect checks numbers against the register by itself once it has your register account details. Until then nothing is checked automatically.</p>
      <div class="ls76"><div><b>1. Register account</b><span>An ACMA telemarketer account with a wash subscription</span></div><div><b>2. In Supabase</b><span>Edge Functions, Secrets: DNCR_TELEMARKETER_ID and DNCR_PASSWORD, plus DNCR_WASH_USER_ID if you have a wash only user</span></div></div>
      <div class="bt76"><a class="b2" href="https://www.donotcall.gov.au/industry/" target="_blank" rel="noopener">Register for industry</a><a class="b2 pri" href="${SECRETS}" target="_blank" rel="noopener">Open Supabase secrets</a></div>`); };

  // Hand over finds the work mailbox saved here, on any device
  if (window.workMail41) window.workMail41 = (function(o){ return async function(subject, body){
    let c = null; try { c = JSON.parse(localStorage.getItem('workmail41') || 'null'); } catch {}
    if (!c || !c.addr){ const x = S.int76 && !S.int76.error ? S.int76 : await load(); const w = x && x.workmail;
      if (w && w.addr) try { localStorage.setItem('workmail41', JSON.stringify({ addr: w.addr, kind: w.kind || 'outlook' })); } catch {} }
    return o.call(this, subject, body); }; })(window.workMail41);
})();
