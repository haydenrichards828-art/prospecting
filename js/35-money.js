// Prices in millions and thousands (1 Dec, Hayden: "use millions or K so you can't type an extra zero").
// Every price box reads 1.4m, 950k, 1.4, 950 or 1400000 the same way, shows what it will save as while you type,
// tidies itself to $1.4m when you leave the box, and flags a price that looks like an extra or missing zero.
(function(){
  const SEL = '#t_price_min,#t_price_max,#b_min,#b_max,#qa_max,#ad_max,#ap_low,#ap_high,#ap_hope,#ff_price';
  // One reading for every box: m or k if typed, otherwise under 100 is millions, under 10,000 is thousands
  function read(s){ s = String(s || '').toLowerCase().replace(/[$,\s]/g, ''); if (!s) return null;
    const m = s.match(/^(\d+(?:\.\d+)?)(m|mil|million|k|thousand)?$/); if (!m) return NaN; let n = +m[1];
    if (/^m/.test(m[2] || '')) n *= 1e6; else if (/^(k|t)/.test(m[2] || '')) n *= 1e3; else if (n < 100) n *= 1e6; else if (n < 10000) n *= 1e3;
    return Math.round(n); }
  const num = s => { const v = read(s); return v == null || isNaN(v) ? null : v; };
  window.money35 = read; window.parseMoney = num; window.qaMoney = num;
  // $1.4m when that is exact, otherwise the full number so nothing gets rounded on save
  const show = v => { const m = money(v); return read(m) === v ? m : '$' + v.toLocaleString('en-AU'); };
  const odd = v => v > 8e6 || v < 1e5;
  window.showMoney35 = show;

  function tip(i){ let t = i.nextElementSibling;
    if (!t || !t.classList.contains('mr35')){ t = document.createElement('output'); t.className = 'mr35'; t.innerHTML = '<b></b>'; i.after(t);
      const p = i.parentElement; if (getComputedStyle(p).position === 'static') p.style.position = 'relative'; }
    Object.assign(t.style, { top: i.offsetTop + 'px', left: i.offsetLeft + 'px', width: i.offsetWidth + 'px', height: i.offsetHeight + 'px' });
    return t; }
  function upd(i){ const raw = i.value.trim(), v = read(raw), t = tip(i), b = t.firstChild; let txt = '', cls = '';
    if (raw && isNaN(v)){ txt = 'Not a price'; cls = ' bad'; }
    else if (raw){ const s = show(v); if (odd(v)){ txt = s + '?'; cls = ' warn'; } else if (raw.replace(/\s/g, '').toLowerCase() !== s.toLowerCase()) txt = s; }
    b.textContent = txt; t.className = 'mr35' + cls; i.style.paddingRight = txt ? (b.offsetWidth + 22) + 'px' : '';
    if (!cls) i.classList.remove('bad2'); }
  document.addEventListener('input', e => { const i = e.target; if (!(i.matches && i.matches(SEL))) return; upd(i);
    const go = $('#ls_go'); if (go && go.dataset.ok35){ delete go.dataset.ok35; go.textContent = 'Save listing'; } });
  document.addEventListener('focusout', e => { const i = e.target; if (!(i.matches && i.matches(SEL))) return;
    const v = read(i.value); if (v && !isNaN(v)) i.value = show(v); upd(i); });

  // Listing form: a price it can't read stops the save, a price that looks a zero out asks first, and From and To swap if backwards
  window.saveListing = (function(o){ return async function(lid){
    const a = $('#t_price_min'), b = $('#t_price_max'), x = a && read(a.value), y = b && read(b.value);
    const nan = [[a, x], [b, y]].find(([, v]) => v != null && isNaN(v));
    if (nan){ nan[0].classList.add('bad2'); nan[0].focus(); return toast('Type the price like 1.4m or 950k'); }
    // a price that looks a zero out: first tap points at it, a second tap on the same price saves it (no box over the form)
    const big = [[a, x], [b, y]].find(([, v]) => v && odd(v)), go = $('#ls_go');
    if (big && go && go.dataset.ok35 !== String(big[1])){ go.dataset.ok35 = big[1]; go.textContent = 'Save anyway'; big[0].focus();
      return toast(`${show(big[1])} looks ${big[1] > 8e6 ? 'high' : 'low'} for a home. Check it, or tap Save anyway`); }
    if (x && y && x > y){ a.value = show(y); b.value = show(x); }
    return o(lid); }; })(window.saveListing);
})();
