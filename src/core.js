/* Helpers, shared components, forms, router. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
/* All markup goes through DOMPurify before it reaches the page. Values are escaped with h() as well. */
const paint = (el, html) => el.replaceChildren(DOMPurify.sanitize(html, { RETURN_DOM_FRAGMENT: true }));
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n, d = 0) => Number(n || 0).toLocaleString('en-GB', { maximumFractionDigits: d });
const lira = n => '₺' + num(Math.round(n));
const liraShort = n => Math.abs(n) >= 1e6 ? '₺' + num(n / 1e6, 1) + 'M' : Math.abs(n) >= 1e4 ? '₺' + num(n / 1e3) + 'K' : lira(n);
const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dayTime = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const isoDay = t => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const isoTime = t => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const plural = (n, one, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`;
function ago(t) {
  const m = Math.max(0, Math.round((Date.now() - t) / 6e4));
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : plural(Math.round(m / 1440), 'day') + ' ago';
}
const daysText = d => d < 0 ? `${plural(-d, 'day')} ago` : d === 0 ? 'today' : `in ${plural(d, 'day')}`;
/* Search ignores case, spaces and Turkish accents, so "sahin" finds "Şahin". */
const fold = s => String(s ?? '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ə/g, 'e').normalize('NFD').replace(/[\u0300-\u036f\s-]/g, '');

const P = {
  home: 'M4 11.500 12 4l8 7.500V20h-5v-6H9v6H4z', phone: 'M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A14.500 14.500 0 0 1 3 6a2 2 0 0 1 2-2z', aim: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10M12 2v5M12 17v5M2 12h5M17 12h5', back: 'M9 7 4 12l5 5M4 12h11a5 5 0 0 1 5 5v2',
  key: 'M14.5 9.5a4.5 4.5 0 1 0-4 4.5L12 15.5h2v2h2v2h4v-3.5l-6-6M8.5 8.6v.1', map: 'M9 4 3 6.5v13L9 17l6 3 6-2.5v-13L15 7 9 4v13M15 7v13',
  car: 'M4 16v-4l2-5.5h12L20 12v4M3 12h18M4 16h16v3h-3v-3M7 16v3H4v-3M7.5 13.8v.1M16.5 13.8v.1', user: 'M12 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 20.5c.5-4 3.5-6 8-6s7.5 2 8 6',
  fuel: 'M4 20.5v-16h9v16M3 20.5h11M6.5 7.5h4v4h-4zM13 12h2.500v5a1.700 1.700 0 0 0 3.500 0V9l-3-3', shield: 'M12 3 4.5 6v6c0 4.500 3 7.500 7.500 9 4.500-1.500 7.500-4.500 7.500-9V6zM12 8.500v4M12 15.600v.1',
  tag: 'M5 8.500a10 10 0 0 1 0 7M9 6a14 14 0 0 1 0 12M13 4a18 18 0 0 1 0 16M17 2.500a22 22 0 0 1 0 19', file: 'M6 3.500h8l4 4v13H6zM14 3.500v4h4M9 12h6M9 15.500h6', coin: 'M4 20h16M6 16v-4M10.500 16V8M15 16v-6M19 16V5', plan: 'M4 6h3M4 12h3M4 18h3M10 6h10M10 12h10M10 18h10',
  out: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9.500', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', rows: 'M4 6h16M4 12h16M4 18h16', plus: 'M12 5v14M5 12h14', check: 'm5 12.500 4.500 4.500L19 7.500', x: 'm6 6 12 12M18 6 6 18', warn: 'M12 4 2.500 20h19zM12 10v4.500M12 17.200v.1', menu: 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z', sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', wrench: 'M14.500 6.500a4 4 0 0 1 5-1l-2.500 2.500 1.500 1.500L21 7a4 4 0 0 1-5.500 5L8 19.500 4.500 16 12 8.500a4 4 0 0 1 2.500-2z', road: 'M7 20 10 4M17 20 14 4M12 5v2M12 11v2M12 17v2', play: 'M7 4.500v15l12-7.500z', print: 'M7 8V3.500h10V8M7 17H4V8h16v9h-3M7 14h10v6.500H7z', down: 'M12 4v11M7.500 11 12 15.500 16.500 11M5 20h14', up: 'M12 16V5M7.500 9 12 4.500 16.500 9M5 20h14'
};
const icon = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const plate = (v, big, link) => { const t = link ? 'a' : 'span', c = !v.plate; return `<${t} class="plate${big ? ' big' : ''}${c ? ' mno' : ''}"${link ? ` href="#/${c ? 'fuel' : 'vehicles'}/${v.id}"` : ''}>${c ? '' : `<i>${h(v.cc)}</i>`}<b>${h(v.plate || v.code)}</b></${t}>`; };
const TONE_ICON = { ok: 'check', blue: 'road', grey: 'wrench', red: 'warn', amber: 'warn' };
const state = (tone, text, ic) => `<span class="state ${tone}">${icon(ic || TONE_ICON[tone])}${h(text)}</span>`;
const vState = v => state(STATUS[v.status].tone, STATUS[v.status].label);
const model = v => `${v.make} ${v.model}`;
const empty = (title, text, btn = '') => `<div class="empty"><h3>${title}</h3><p>${text}</p>${btn}</div>`;
const opts = (list, cur, any) => (any ? `<option value="">${any}</option>` : '') + list.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${h(v)}"${String(v) === String(cur ?? '') ? ' selected' : ''}>${h(t)}</option>`; }).join('');
const pick = (path, label, list, any = 'All') => `<label>${label}<select id="f-${path.replace(/\W/g, '-')}" data-bind="${path}">${opts(list, get(path), any)}</select></label>`;
const search = (path, label, ph) => `<label class="grow">${label}<input type="search" id="f-${path.replace(/\W/g, '-')}" data-bind="${path}" value="${h(get(path))}" placeholder="${ph}"></label>`;
const siteOpts = () => myS().map(s => [s.id, s.name]);
const vehOpts = (f = () => true) => myV().filter(f).map(v => [v.id, `${v.plate}, ${model(v)}`]);
const drvOpts = (f = () => true) => myD().filter(f).map(d => [d.id, d.name]).sort((a, b) => a[1].localeCompare(b[1], 'tr'));

/* ---- view state (filters and choices, not saved) ---- */
const blankV = () => ({ q: '', site: '', status: '', type: '', make: '', fuel: '', gap: '', papers: '', risk: '' });
const ui = {
  look: (() => { try { return localStorage.getItem('tekfen-fleet-look') || 'photos'; } catch { return 'photos'; } })(),
  v: blankV(), vs: { key: 'plate', dir: 1 }, sel: new Set(), board: '',
  d: { q: '', site: '', lic: '', has: '' }, f: { q: '', site: '', days: '30', flag: '', type: '', kind: '' },
  a: { site: '', rule: '', state: 'open' }, t: { q: '', kind: '', state: '' }, p: { kind: '', when: '30', site: '' },
  map: { x: 0, y: 0, w: null, site: null, sel: '', q: '', stat: '', rate: 10, follow: false, list: false, flat: false }, spot: 'windscreen', can: '',
  tap: { lang: 'en', step: 'idle', vehicleId: '', driverId: '', error: '' }, sim: ''
};
const get = p => p.split('.').reduce((o, k) => o?.[k], ui);
const set = (p, v) => { const k = p.split('.'), l = k.pop(); k.reduce((o, x) => o[x], ui)[l] = v; };

/* ---- charts: plain HTML, one series each ---- */
function niceMax(m) { const e = 10 ** Math.floor(Math.log10(m || 1)); return [1, 2, 2.5, 5, 10].map(k => k * e).find(x => x >= m) || 10; }
function columns(data, { ref, refLabel, label } = {}) {
  const max = niceMax(Math.max(...data.map(d => d.value), ref || 0, 1) * 1.02);
  const every = Math.ceil(data.length / (phone() ? 5 : 7));
  return `<div class="chart" role="group" aria-label="${h(label)}"><div class="plot">
    ${[0.25, 0.5, 0.75, 1].map(k => `<div class="grid" style="bottom:${k * 100}%"><span>${max * k >= 1e4 ? num(max * k / 1e3, 1) + 'K' : num(max * k, 1)}</span></div>`).join('')}
    ${ref ? `<div class="ref" style="bottom:${ref / max * 100}%"><span>${h(refLabel)}</span></div>` : ''}
    ${data.map((d, i) => `<button type="button" class="col${d.flag ? ' flag' : ''}" style="--i:${i}" data-tip="${h(d.tip)}" aria-label="${h(d.tip)}"><i style="height:${d.value / max * 100}%"></i>${i % every === 0 ? `<em>${h(d.label)}</em>` : ''}</button>`).join('')}
  </div></div>`;
}
function hbars(data, fmt) {
  const max = Math.max(...data.map(d => d.value), 1);
  return `<ul class="bars">${data.map(d => `<li data-tip="${h(d.tip || '')}"><span>${h(d.label)}</span><span class="track"><i style="width:${d.value / max * 78}%"></i>${fmt(d.value)}</span></li>`).join('')}</ul>`;
}

/* ---- toast and dialogs ---- */
function toast(text, tone = '') {
  const t = document.createElement('div'); t.className = 'toast ' + tone; t.textContent = text;
  $('#toasts').append(t); setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 300); }, tone ? 5200 : 3600);
  if (tone) buzz([40, 60, 40]);
}
function dialog(html, cls = '') {
  const d = document.createElement('dialog'); d.className = cls; paint(d, '<div class="grab"></div>' + html);
  document.body.append(d); d.close = () => closeSheet(d); d.addEventListener('cancel', e => { e.preventDefault(); d.close(); });
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  dragSheet(d); d.showModal(); return d;
}
function ask({ title, text, yes, red, run }) {
  const d = dialog(`<div class="in"><h2>${h(title)}</h2><p>${h(text)}</p><div class="dlg-acts"><button class="btn" data-close="1">Cancel</button><button class="btn ${red ? 'red' : 'main'}" data-yes="1">${h(yes)}</button></div></div>`);
  $('[data-yes]', d).onclick = () => { d.close(); run(); };
}
/* Crops a picture to a small square so it can be kept with the record. */
async function shrink(file) {
  const b = await createImageBitmap(file), s = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 240;
  c.getContext('2d').drawImage(b, (b.width - s) / 2, Math.max(0, (b.height - s) * 0.3), s, s, 0, 0, 240, 240); return c.toDataURL('image/jpeg', 0.82);
}
/* fields: {name,label,type,options,value,required,hint,min,max,full,check(value, all)} */
function form({ title, intro, fields, submit, run }) {
  const inp = f => {
    const a = `id="i-${f.name}"${f.required ? ' required' : ''}${f.min != null ? ` min="${f.min}"` : ''}${f.max != null ? ` max="${f.max}"` : ''}${f.list ? ` list="l-${f.name}"` : ''}`;
    if (f.type === 'photo') return `<div class="full photof"><span class="pfv">${face({ name: f.name1, photo: f.value }, 'xl')}</span><label>Photo<input type="file" accept="image/*" id="p-${f.name}"><span class="hint">A clear picture of the face. Gate staff and site managers see it at every handover.</span></label><input type="hidden" ${a} value="${h(f.value)}"></div>`;
    if (f.type === 'tick') return `<label class="tick${f.full ? ' full' : ''}"><input type="checkbox" ${a}${f.value ? ' checked' : ''}>${h(f.label)}</label>`;
    const c = f.options ? `<select ${a}>${opts(f.options, f.value, f.any)}</select>`
      : f.type === 'area' ? `<textarea ${a} rows="${f.rows || 3}">${h(f.value)}</textarea>`
      : `<input type="${f.type || 'text'}"${f.type === 'number' ? ' step="any"' : ''} ${a} value="${h(f.value)}" autocomplete="off">`;
    return `<label class="${f.full ? 'full' : ''}"><span>${h(f.label)}${f.required ? '' : ' <span class="hint">(optional)</span>'}</span>${c}${f.list ? `<datalist id="l-${f.name}">${opts(f.list)}</datalist>` : ''}${f.hint ? `<span class="hint">${h(f.hint)}</span>` : ''}<span class="err" id="e-${f.name}" hidden></span></label>`;
  };
  const d = dialog(`<form><h2>${h(title)}</h2>${intro ? `<p class="muted">${h(intro)}</p>` : ''}<div class="fields">${fields.map(inp).join('')}</div><div class="dlg-acts"><button type="button" class="btn" data-close="1">Cancel</button><button class="btn main">${h(submit)}</button></div></form>`);
  const fm = $('form', d); fm.noValidate = true;
  fields.filter(f => f.type === 'photo').forEach(f => { $('#p-' + f.name, d).onchange = async e => { try { const s = await shrink(e.target.files[0]); $('#i-' + f.name, d).value = s; paint($('.pfv', d), face({ name: f.name1, photo: s }, 'xl')); } catch { toast('That picture could not be read. Try a JPG or PNG.', 'red'); } }; });
  fm.onsubmit = e => {
    e.preventDefault();
    const out = {}; let bad = null;
    fields.forEach(f => { const el = $('#i-' + f.name, d); out[f.name] = f.type === 'tick' ? el.checked : f.type === 'number' ? (el.value === '' ? null : +el.value) : el.value.trim(); });
    fields.forEach(f => {
      if (f.type === 'tick') return;
      const el = $('#i-' + f.name, d), er = $('#e-' + f.name, d), v = out[f.name]; if (!er) return;
      const msg = f.required && (v === '' || v == null) ? `Enter ${f.label.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase())}`
        : f.type === 'number' && v != null && (Number.isNaN(v) || (f.min != null && v < f.min) || (f.max != null && v > f.max)) ? `Enter a number ${f.max != null ? `from ${num(f.min ?? 0, 1)} to ${num(f.max)}` : `of ${num(f.min ?? 0)} or more`}`
        : f.check && v !== '' && v != null ? f.check(v, out) : '';
      er.hidden = !msg; er.textContent = msg || ''; el.setAttribute('aria-invalid', !!msg);
      if (msg) { el.setAttribute('aria-describedby', 'e-' + f.name); bad ??= el; }
    });
    if (bad) return bad.focus();
    d.close(); run(out);
  };
  return d;
}

/* ---- CSV: reads comma or semicolon files, which Turkish Excel writes ---- */
function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const head = text.split(/\r?\n/, 1)[0], sep = [';', '\t', ','].sort((a, b) => head.split(b).length - head.split(a).length)[0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cell.trim()); cell = ''; }
    else if (c === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  row.push(cell.trim()); rows.push(row);
  return rows.filter(r => r.some(Boolean));
}
function download(name, text, type = 'text/csv') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([(type === 'text/csv' ? '\uFEFF' : '') + text], { type: type + ';charset=utf-8' })); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
/* A leading = + @ or - would run as a formula in Excel, so it gets a quote mark in front. */
const toCsv = rows => rows.map(r => r.map(c => { let s = String(c ?? ''); if (/^[=+@]|^-(?!\d)/.test(s)) s = "'" + s; return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');

/* ---- router ---- */
const NAV = [
  ['board', 'Home', 'home'], ['map', 'Live map', 'map'], ['vehicles', 'Vehicles', 'car'], ['drivers', 'Drivers', 'user'], ['fuel', 'Fuel', 'fuel'], ['security', 'Theft alerts', 'shield'],
  ['papers', 'Service and papers', 'file'], ['tags', 'Tags and cards', 'tag'], null, ['savings', 'Savings', 'coin'], ['plan', 'What we can do', 'plan'], ['people', 'Who can sign in', 'user']
];
const views = {}, actions = {};
const route = () => { const [name = 'board', id] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean); return { name, id: id && decodeURIComponent(id) }; };
const go = p => { if (location.hash === '#/' + p) render(); else location.hash = '#/' + p; };

function drawNav() {
  shellNav();
  paint($('.side footer'), (me ? `<button class="mebtn" data-act="${me.role === 'driver' ? 'signOut' : 'account'}">${face(me)}<span><b>${h(me.name)}</b><small>${ROLES[me.role].label}</small></span></button>` : '') + (me?.role !== 'manager' ? '' : db.sample
    ? '<p>You are looking at sample vehicles and people.</p><button data-act="startOwn">Start with your own fleet</button>'
    : '<p>Your data stays in this browser.</p><button data-act="yourData">Back up or restore</button>'));
}
function render(moved) {
  let { name, id } = route();
  /* A machine or fuel flap tag opens the pump screen. Windscreen tags open the checkout. */
  if (name === 'tap' && id) { const g = db.tags.find(t => t.id === id && ['machine', 'fuel'].includes(t.kind) && t.state === 'active'), a = g && assetOf(g); if (a) { Object.assign(ui.pump, { scan: true, from: '' }); history.replaceState(null, '', '#/pump/' + a.id); lastRoute = route(); name = 'pump'; id = a.id; } }
  /* Leaving the pump page starts the next visit fresh. A running nozzle ends itself first. */
  if (name !== 'pump' && ui.pump.step !== 'flow') { clearPump(true); ui.pump.driverId = ''; }
  const solo = name === 'tap';
  if (name === 'demo') { /* index.html#/demo opens the demo without the sign-in screen */
    if (!me && demoUser()) { me = demoUser(); remember(me.id); $('#login').hidden = true; $('#login').replaceChildren(); $('#app').hidden = false; shellNav(true); setTimeout(welcome, 1500); }
    name = home(); id = undefined; history.replaceState(null, '', me ? '#/' + name : location.pathname + location.search); lastRoute = route();
  }
  if (!me && !solo) { $('#app').hidden = $('#tabs').hidden = $('#solo').hidden = true; showLogin(); return; }
  if (!me) { $('#login').hidden = true; $('#login').replaceChildren(); }
  if (me && !allowed(name)) { name = home(); id = undefined; history.replaceState(null, '', '#/' + name); }
  $('#app').hidden = solo; $('#solo').hidden = !solo;
  $('#tabs').hidden = solo;
  if (solo) { paint($('#solo'), soloTap(id)); document.body.dataset.page = 'tap'; freshTap(); return; }
  if (name !== 'tags' && ui.tap.step !== 'idle') clearTap();
  const f = document.activeElement, fid = f?.id, inMain = f && $('main').contains(f), s = inMain && f.type === 'search' ? f.selectionStart : null;
  const v = views[name] || views[home()];
  drawNav();
  paint($('main'), v(id));
  const t = $('main h1')?.textContent; document.title = (t ? t + ' | ' : '') + 'Tekfen Fleet';
  $('main').classList.toggle('enter', !!moved);
  afterRender(moved);
  if (moved) { $$('.cards,.tiles', $('main')).forEach(c => [...c.children].slice(0, 9).forEach((e, i) => e.style.setProperty('--i', i))); scrollTo(0, 0); $('main').focus({ preventScroll: true }); }
  else if (inMain && fid) { const n = document.getElementById(fid); if (n) { n.focus({ preventScroll: true }); if (s != null) n.setSelectionRange(s, s); } }
}

/* ---- one listener for the whole page ---- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) { if (!mayAct(b.dataset.act) || !idOk(b.dataset.id)) return; actions[b.dataset.act]?.(b.dataset.id, b); return; }
  if (!e.target.closest('.find')) $('#hits').hidden = true;
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-act]')) { e.preventDefault(); if (mayAct(e.target.dataset.act) && idOk(e.target.dataset.id)) actions[e.target.dataset.act](e.target.dataset.id, e.target); }
  if (e.key === '/' && !e.target.matches('input,textarea,select') && !$('dialog[open]')) { e.preventDefault(); $('#find').focus(); }
});
document.addEventListener('input', e => {
  const b = e.target.dataset?.bind; if (!b) return;
  set(b, e.target.value); if (b === 'map.q' && $('#llist')) return drawMapUi(); if (b.startsWith('v.')) ui.sel.clear(); render();
});
document.addEventListener('change', e => { const a = e.target.dataset?.change; if (a && mayAct(a) && idOk(e.target.dataset.id)) actions[a](e.target.dataset.id, e.target); });
let tipEl;
const showTip = e => {
  const t = e.target.closest?.('[data-tip]'); tipEl?.remove(); tipEl = null;
  if (phone() && !t?.matches('.col')) return;
  if (!t || !t.dataset.tip) return;
  tipEl = document.createElement('div'); tipEl.className = 'tip'; tipEl.textContent = t.dataset.tip; document.body.append(tipEl);
  const r = t.getBoundingClientRect(), w = tipEl.offsetWidth, i = (t.matches('.col') && $('i', t).getBoundingClientRect()) || r;
  tipEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
  tipEl.style.top = Math.max(8, i.top - tipEl.offsetHeight - 8) + 'px';
};
document.addEventListener('pointerover', showTip); document.addEventListener('focusin', showTip);
document.addEventListener('scroll', () => { tipEl?.remove(); tipEl = null; }, true);
