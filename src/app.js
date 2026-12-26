/* Phone shell: tab bar, vehicle drawings, cards, sheets, page transitions. */
const phoneMq = matchMedia('(max-width:900px)'), calmMq = matchMedia('(prefers-reduced-motion:reduce)');
const phone = () => phoneMq.matches, calm = () => calmMq.matches;
phoneMq.addEventListener('change', () => { shellNav(true); render(); });
const buzz = p => { try { navigator.vibrate?.(p); } catch { /* not supported */ } };

/* ---- vehicle photographs, tinted to the vehicle's colour and wearing its own plate ---- */
const BY_MODEL = { ranger: 'ranger', hilux: 'hilux', dmax: 'pickup', l200: 'pickup', duster: 'suv' }, BY_TYPE = { Pickup: 'pickup', Van: 'van', Car: 'sedan', SUV: 'suv', Truck: 'truck' };
const PAINT = { silver: '#C3C9D0', grey: '#858D97', gray: '#858D97', navy: '#41527C', black: '#363A42', red: '#B8353C', blue: '#4478B4', green: '#4F7A5C', yellow: '#E9B93A', orange: '#DD7A36', gumus: '#C3C9D0', gri: '#858D97', siyah: '#363A42', kirmizi: '#B8353C', mavi: '#4478B4', lacivert: '#41527C' };
const photoOf = v => MTYPES[v.type] || BY_MODEL[fold(v.model)] || BY_TYPE[v.type] || 'sedan';
function photo(p, colour, { lit, text, cc = 'TR', cls = '', label = '' } = {}) {
  const c = PAINT[fold(colour)];
  return `<span class="car ph-${p} ${cls}"${label ? ` role="img" aria-label="${h(label)}"` : ''}${c ? ` style="--paint:${c}"` : ''}>${c ? '<i class="tint"></i>' : ''}${text ? `<b class="np"><i>${h(cc)}</i>${h(text)}</b>` : ''}${lit ? '<i class="lamp a"></i><i class="lamp b"></i>' : ''}</span>`;
}
const art = (v, cls = '') => photo(photoOf(v), v.colour, { cls, text: v.plate, cc: v.cc, lit: cls === 'go' && !!v.plate, label: `${v.colour || ''} ${model(v)}`.trim() });
/* A vehicle standing in the yard. Used on the key board, the vehicle page and the driver's screen. */
const stage = (v, info, { on, hot, id = '' } = {}) => `<header class="stage${on ? ' on' : ''}${hot ? ' hot' : ''}${v ? ' is-' + photoOf(v) : ' bare'}"${id ? ` id="${id}"` : ''}><div class="bg" aria-hidden="true"></div>${v ? `<div class="spotv">${art(v, on || hot ? 'go' : 'still')}</div>` : ''}<div class="info">${info}</div></header>`;
const moving = v => ['out', 'alert', 'stolen'].includes(v.status);
/* A person's picture. Sample people have a made-up portrait; real staff get the photo you upload; otherwise their initials. */
const face = (d, cls = '') => { const p = d?.photo || ''; return /^[mkw]\d\d$/.test(p) ? `<span class="face ${cls} fc-${p}" aria-hidden="true"></span>` : /^data:image\/(jpeg|png|webp);base64,/.test(p) ? `<img class="face ${cls}" src="${h(p)}" alt="">` : `<span class="face ${cls}" aria-hidden="true">${h((d?.name || '?').split(' ').map(x => x[0]).slice(0, 2).join(''))}</span>`; };
const person = (d, sub = '', cls = 'md') => `<span class="person">${face(d, cls)}<span><b>${h(d?.name || 'Nobody')}</b>${sub ? `<small>${sub}</small>` : ''}</span></span>`;
const cards = html => `<div class="cards">${html}</div>`;
const vehCard = v => { const d = drv(v.holderId) || drv(v.driverId), x = exposure(v).level; return `<a class="card vcard" href="#/vehicles/${v.id}"><span class="bay">${art(v)}${plate(v)}</span><span class="cr"><b>${h(model(v))}</b>${vState(v)}</span><span class="cr sub"><small>${h(site(v.siteId)?.short)}, ${v.year}</small>${x === 'High' ? state('red', 'Easy to steal', 'shield') : ''}</span><span class="cr foot"><span class="who">${d ? face(d, 'sm') : ''}${h(d?.name || 'Nobody assigned')}</span><span class="tank"><span class="meter${v.level < 20 ? ' low' : ''}"><i style="width:${v.level}%"></i></span>${v.level}%</span></span></a>`; };
const drvCard = d => {
  const o = db.vehicles.find(v => v.holderId === d.id), a = db.vehicles.find(v => v.driverId === d.id), n = licenceDays(d), v = o || a, card = db.tags.some(t => t.driverId === d.id && t.state === 'active');
  const warn = !d.active ? 'Not allowed to drive' : n < 0 ? 'Licence expired' : n <= db.settings.soon ? 'Licence ends ' + daysText(n) : !card ? 'No driver card' : '';
  return `<a class="card pcard" href="#/drivers/${d.id}">${face(d, 'big')}<span class="pt"><b>${h(d.name)}</b><small>${h(site(d.siteId)?.short)}, class ${h(d.licence)}</small>${o ? state('blue', trip(o) ? 'Driving now' : 'Has a vehicle') : warn ? '' : state('ok', 'Ready to drive')}${warn ? state(n < 0 || !d.active ? 'red' : 'amber', warn) : ''}</span><span class="pv">${v ? `<span class="pc">${art(v)}</span><span><small>${o ? 'Has' : 'Usually drives'}</small>${plate(v)}</span>` : '<small>No vehicle</small>'}</span></a>`;
};
const useText = x => x.rate ? `${num(x.rate, 1)} L ${x.machineId ? 'an hour' : 'per 100 km'}` : x.room ? 'Within the pump limit' : 'First fill';
const fuelCard = x => `<div class="card"><span class="cr">${plate(x.v, false, true)}<b class="big">${num(x.litres, 1)} L</b></span><span class="cr">${person(drv(x.driverId) || { name: nameOf(x.driverId) || 'Unknown driver' }, dayTime(x.time))}<small>${lira(x.cost)}</small></span><span class="cr"><span>${x.flags.length ? state('amber', 'Needs checking') : state('ok', 'Looks right')}</span><small>${useText(x)}</small></span>${x.flags.length ? `<ul class="flags">${x.flags.map(f => `<li>${h(f)}</li>`).join('')}</ul>` : ''}${x.void ? '' : `<button class="btn bare" data-act="dropFuel" data-id="${x.id}" aria-label="Remove fill-up of ${dayTime(x.time)}">Remove</button>`}</div>`;
const paperCard = x => `<div class="card"><span class="cr">${x.v || x.m ? plate(x.v || x.m, false, true) : `<a href="#/drivers/${x.d.id}"><b>${h(x.d.name)}</b></a>`}<b>${x.kind}</b></span><span class="cr"><span>${state(x.days < 0 ? 'red' : x.days <= 30 ? 'amber' : 'ok', x.text || (x.days < 0 ? 'Expired ' : 'Expires ') + daysText(x.days))}</span><button class="btn" data-act="renew" data-id="${(x.v || x.m || x.d).id}" data-k="${x.kind}">${x.kind === 'Service' ? 'Record' : 'Renew'}</button></span></div>`;
const tagCard = t => { const v = assetOf(t), d = drv(t.driverId); return `<div class="card"><span class="cr">${v ? plate(v, false, true) : d ? `<a href="#/drivers/${d.id}"><b>${h(d.name)}</b></a>` : ''}${tagState(t)}</span><span class="cr"><span><b>${TAG_KINDS[t.kind]}</b><small>${h(t.id)}, ${t.lastTap ? 'tapped ' + ago(t.lastTap) : 'never tapped'}</small></span><span style="display:flex;gap:6px">${LINKED.includes(t.kind) && t.state === 'active' ? `<button class="btn" data-act="writeTag" data-id="${t.id}">Write</button>` : ''}<button class="btn" data-act="tagSwitch" data-id="${t.id}">${t.state === 'active' ? 'Lost' : 'Switch on'}</button></span></span></div>`; };

/* ---- navigation, drawn once so the marker can slide ---- */
const TABS = [['board', 'Home', 'home'], ['map', 'Map', 'map'], ['tap', 'Tap', 'tag'], ['vehicles', 'Vehicles', 'car'], ['more', 'More', 'menu']], DTABS = [['mine', 'My vehicle', 'car'], ['tap', 'Tap', 'tag'], ['pump', 'Fuel', 'fuel']];
const tabList = () => me?.role === 'driver' ? DTABS : TABS;
function shellNav(force) {
  const side = $('.side nav'), tabs = $('#tabs');
  if (force || !side.firstChild) {
    paint(side, '<span class="glide"></span>' + (me?.role === 'driver' ? DTABS : NAV.filter(x => !x || allowed(x[0]))).map(x => x ? `<a href="#/${x[0]}" data-nav="${x[0]}">${icon(x[2])}${x[1]}${x[0] === 'security' ? '<span class="count" hidden></span>' : ''}</a>` : '<hr>').join(''));
    tabs.style.setProperty('--n', tabList().length); paint(tabs, '<span class="glide"></span>' + tabList().map(x => `<a href="#/${x[0]}" data-nav="${x[0]}"${x[0] === 'tap' ? ' class="fab"' : ''}><span class="ic">${icon(x[2])}</span>${x[1]}${x[0] === 'more' ? '<span class="count" hidden></span>' : ''}</a>`).join(''));
  }
  document.body.dataset.role = me?.role || '';
  const { name } = route(), n = openAlerts().length, pill = $('#demopill');
  pill.hidden = !me?.demo; if (me?.demo) $('span', pill).textContent = ': ' + ROLES[me.role].label;
  $$('.count', document.body).forEach(c => { if (c.closest('.side,#tabs')) { c.hidden = !n; c.textContent = n; c.setAttribute('aria-label', plural(n, 'open alert')); } });
  $$('[data-nav]').forEach(a => { const on = a.dataset.nav === name || (name === 'pump' && a.dataset.nav === 'fuel') || (a.dataset.nav === 'more' && a.closest('#tabs') && !tabList().some(t => t[0] === name)); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  for (const box of [side, tabs]) { const a = $('[aria-current]', box), g = $('.glide', box); if (!g) continue; g.style.opacity = a && !a.matches('.fab') ? 1 : 0; if (a) { g.style.transform = `translate(${a.offsetLeft}px,${a.offsetTop}px)`; g.style.width = a.offsetWidth + 'px'; g.style.height = a.offsetHeight + 'px'; } }
}
views.more = () => {
  const n = openAlerts().length, due = myV().filter(v => paperState(v) !== 'ok').length + myD().filter(d => licenceDays(d) <= db.settings.soon).length + myM().filter(m => m.active && (m.cert && certDays(m) <= db.settings.soon || m.serviceH < m.hours || ended(m))).length;
  const sub = { fuel: 'Pump, tanks and machines', drivers: plural(myD().length, 'person', 'people'), tags: plural(mineOnly(db.tags).filter(t => t.state === 'active').length, 'working tag'), security: n ? plural(n, 'open alert') : 'No open alerts', papers: due ? `${due} due or expired` : 'All in order', savings: 'Losses and prices', plan: 'Rollout and ideas', people: plural(db.users.length, 'sign-in') };
  return `<header class="head"><h1>More</h1></header><nav class="tiles" aria-label="More pages">${['security', 'drivers', 'fuel', 'tags', 'papers', 'savings', 'plan', 'people'].filter(allowed).map(k => { const x = NAV.find(y => y?.[0] === k); return `<a class="tile${k === 'security' ? ' lead' : ''}${k === 'security' && n ? ' hot' : ''}" href="#/${k}">${icon(x[2])}<b>${x[1]}</b><small>${sub[k]}</small></a>`; }).join('')}</nav>
  <div class="sheet rows"><button data-act="tour">${icon('play')}Take the tour</button><button data-act="yourData">${icon('down')}Back up or restore your data</button>${db.sample ? `<button data-act="startOwn">${icon('plus')}Start with your own fleet</button>` : ''}<button data-act="signOut">${icon('out')}Sign out</button></div>
  <p class="small muted" style="margin-top:16px;text-align:center">${db.sample ? 'You are looking at sample vehicles and people.' : 'Your data stays in this browser.'}</p>`;
};

/* ---- after each draw: phone header, filter button ---- */
const prune = r => $$('[data-act],[data-change]', r).forEach(e => { if (!mayAct(e.dataset.act || e.dataset.change)) e.remove(); });
function afterRender(moved) {
  const { name, id } = route(), root = tabList().some(t => t[0] === name) && !id;
  document.body.dataset.page = name === 'pump' ? 'pump' : name === 'fuel' && mach(id) ? 'machine' : id ? name + '-one' : name;
  $('#back').hidden = root; $('#ptitle').textContent = $('main h1')?.textContent || 'Tekfen Fleet';
  $$('main .filters').forEach(f => {
    const s = $$('select', f); if (!s.length || !phone()) return;
    const n = s.filter(x => x.value && !x.dataset.bind.startsWith('vs.')).length, b = document.createElement('button');
    b.className = 'btn fbtn'; b.dataset.act = 'filterSheet'; b.type = 'button'; paint(b, icon('sliders') + 'Filters' + (n ? `<span class="count">${n}</span>` : '')); f.append(b);
  });
  prune($('main'));
  if (name === 'tags') freshTap();
  if (name === 'pump') freshPump();
  const tab = $('.fueltabs [aria-current]'); if (tab && phone()) tab.parentElement.scrollLeft = tab.offsetLeft - 60;
  if ($('#geo')) applyMap();
  if ($('#lm')) mountMap($('#lm'));
  onScroll(); if (moved) { countUp(); reveal(); }
  const spot = $('main .spotv'); if (ui.drive && !moved && spot && !calm()) {
    if (scrollY > 200) scrollTo({ top: 0, behavior: 'smooth' });
    const glide = 'cubic-bezier(.16,.84,.34,1)', inn = [{ transform: 'translateX(-190%)' }, { transform: 'translateX(2.2%) rotate(-.5deg)', offset: .74 }, { transform: 'none' }];
    if (ui.drive === 'in') spot.animate(inn, { duration: 1500, easing: glide });
    else spot.animate([{ transform: 'none', easing: 'ease-in-out' }, { transform: 'translateX(-2%) rotate(.6deg)', offset: .12, easing: 'cubic-bezier(.6,.02,.8,.5)' }, { transform: 'translateX(190%)', offset: .5, easing: 'step-end' }, { transform: 'translateX(-190%)', offset: .52, easing: glide }, { transform: 'none' }], { duration: 2600 });
  }
  if (!moved) ui.drive = null;
}
function onScroll() { const t = $('main h1'); document.body.classList.toggle('scrolled', !!t && t.getBoundingClientRect().bottom < 56); document.body.classList.toggle('lifted', scrollY > 4); }
addEventListener('scroll', () => { onScroll(); if (!leaving) spots[location.hash] = scrollY; }, { passive: true });
actions.filterSheet = (_, b) => {
  const L = $$('label:has(select)', b.closest('.filters')).map(l => { const c = l.cloneNode(true), s = $('select', c); s.removeAttribute('id'); return c.outerHTML; }).join('');
  dialog(`<div class="in"><h2>Filters</h2><div class="fields one">${L}</div><div class="dlg-acts"><button class="btn" data-clear="1">Clear all</button><button class="btn main" data-close="1">Show results</button></div></div>`)
    .addEventListener('click', e => { if (!e.target.closest('[data-clear]')) return; const d = e.currentTarget; $$('select', d).forEach(s => { if ($('option[value=""]', s)) { s.value = ''; set(s.dataset.bind, ''); } }); render(); });
};
actions.back = () => { if (depth > 0) history.back(); else go(route().name === 'pump' ? 'fuel' : mach(route().id) ? 'fuel/machines' : tnk(route().id) ? 'fuel/tanks' : FTABS.some(t => t[0] && t[0] === route().id) ? 'more' : route().id ? route().name : 'more'); };
actions.find = () => { document.body.classList.add('finding'); $('#find').focus(); };
actions.findEnd = () => { document.body.classList.remove('finding'); $('#find').value = ''; $('#hits').hidden = true; };

/* ---- numbers count up and sections rise the first time a page is shown ---- */
function countUp() {
  if (calm()) return;
  $$('main .stats dd,main .legend b,main .tally b').forEach(el => {
    const n = el.firstChild; if (n?.nodeType !== 3) return; const m = n.data.match(/^(\D*)([\d,]+(?:\.\d+)?)(.*)$/s); if (!m) return;
    const end = +m[2].replace(/,/g, ''), dp = (m[2].split('.')[1] || '').length, full = n.data, t0 = performance.now(); if (!end) return;
    const f = t => { const k = Math.min(1, (t - t0) / 900), e = 1 - (1 - k) ** 4; n.data = k === 1 ? full : m[1] + (end * e).toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp }) + m[3]; if (k < 1 && n.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f);
  });
}
const seen = 'IntersectionObserver' in window ? new IntersectionObserver(L => { let i = 0; L.forEach(e => { if (!e.isIntersecting) return; e.target.style.setProperty('--d', i++ * 55 + 'ms'); e.target.classList.add('in'); seen.unobserve(e.target); }); }, { rootMargin: '0px 0px -6% 0px' }) : null;
function reveal() {
  if (calm() || !seen || tourAt >= 0 || document.visibilityState !== 'visible') return;
  $$('main .card,main .tile,main .sheet,main .stats,main .board .row,main .can>li,main .phases>li,main .mapwrap').forEach(e => { if (e.parentElement.closest('.up')) return; e.classList.add('up'); seen.observe(e); });
  setTimeout(() => $$('main .up:not(.in)').forEach(e => { const r = e.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) e.classList.add('in'); }), 1200);
}

/* ---- page changes ---- */
const spots = {}; let leaving = false, depth = 0, lastRoute = null, lastClick = null, vt = null;
document.addEventListener('click', e => { lastClick = e.target.closest('a[href^="#/vehicles/"]'); }, true);
const level = r => r.id && r.name !== 'pump' && !FTABS.some(t => t[0] === r.id) ? 2 : phone() && !tabList().some(t => t[0] === r.name) ? 1 : 0;
function changePage() {
  if (me && !allowed(route().name)) history.replaceState(null, '', '#/' + home());
  const from = lastRoute || route(), to = route(); lastRoute = to;
  const kind = to.name === 'tap' ? 'up' : from.name === 'tap' ? 'down' : level(to) > level(from) ? 'push' : level(to) < level(from) ? 'pop' : 'tab', order = (phone() ? tabList() : NAV.filter(Boolean)).map(x => x[0]), side = order.indexOf(to.name) >= order.indexOf(from.name) ? 'fwd' : 'rev';
  if (kind === 'push' || kind === 'up') depth++; else if (kind === 'pop' || kind === 'down') depth = Math.max(0, depth - 1);
  const back = kind === 'pop' || kind === 'down', y = spots[location.hash] || 0;
  const draw = () => {
    document.body.classList.remove('finding'); $('#hits').hidden = true; $('#find').value = '';
    render(true); ui.just = null; ui.drive = null; if (back) scrollTo(0, y); leaving = false;
    if (tourAt >= 0) drawTour();
  };
  leaving = true;
  if (!me || !document.startViewTransition || calm() || tourAt >= 0 || document.visibilityState !== 'visible') return draw();
  document.documentElement.dataset.nav = kind; document.documentElement.dataset.side = side;
  const src = to.name === 'vehicles' && to.id && lastClick?.isConnected && lastClick.getAttribute('href') === '#/vehicles/' + to.id ? $('.car', lastClick) : from.name === 'vehicles' && from.id ? $('.stage .car') : null;
  if (src) src.style.viewTransitionName = 'vcar';
  const t = vt = document.startViewTransition(() => {
    draw(); if (!src) return;
    const e = to.id ? $('.stage .car') : $(`main a[href="#/vehicles/${from.id}"] .car`), r = e?.getBoundingClientRect();
    if (e && r.bottom > 0 && r.top < innerHeight) { e.style.viewTransitionName = 'vcar'; e.closest('.spotv')?.classList.add('here'); }
  });
  t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {});
  t.finished.catch(() => {}).then(() => { $$('[style*="view-transition-name"]').forEach(e => { e.style.viewTransitionName = ''; }); if (vt === t) delete document.documentElement.dataset.nav; });
}

/* ---- sheets: slide up on phones, drag down to close ---- */
function closeSheet(d) {
  if (d.classList.contains('closing')) return; d.classList.add('closing');
  const end = () => { HTMLDialogElement.prototype.close.call(d); d.remove(); };
  calm() ? end() : setTimeout(end, 200);
}
function dragSheet(d) {
  const g = $('.grab', d); let y0 = null, t0 = 0, dy = 0;
  g.addEventListener('pointerdown', e => { if (y0 != null || !phone()) return; y0 = e.clientY; t0 = Date.now(); dy = 0; g.setPointerCapture(e.pointerId); d.style.transition = 'none'; });
  g.addEventListener('pointermove', e => { if (y0 == null) return; dy = e.clientY - y0; d.style.transform = `translateY(${dy > 0 ? dy : dy / 6}px)`; });
  const up = () => { if (y0 == null) return; y0 = null; d.style.transition = ''; if (dy > 110 || (dy > 24 && dy / (Date.now() - t0) > 0.35)) closeSheet(d); else d.style.transform = ''; };
  g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
}
