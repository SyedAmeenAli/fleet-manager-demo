/* Live street map: real streets, vehicles with their driver's face, routes, and a card with everything about the one you pick. */

/* ---- real road routes for the sample trips ---- */
const WAYS = {};
function way(n) {
  if (WAYS[n]) return WAYS[n];
  const r = ROUTES.find(x => x.v === n); if (!r) return null;
  const P = [], D = [0]; let i = 0, a = 0, b = 0;
  const step = () => { let s = 0, v = 0, c; do { c = r.g.charCodeAt(i++) - 63; v |= (c & 31) << s; s += 5; } while (c >= 32); return v & 1 ? ~(v >> 1) : v >> 1; };
  while (i < r.g.length) { a += step(); b += step(); P.push([a / 1e5, b / 1e5]); }
  for (let k = 1; k < P.length; k++) D.push(D[k - 1] + Math.hypot((P[k][0] - P[k - 1][0]) * 111.32, (P[k][1] - P[k - 1][1]) * 111.32 * Math.cos(P[k][0] * Math.PI / 180)));
  return WAYS[n] = { r, P, D, km: D.at(-1) };
}
function legAt(w, km) { let lo = 0, hi = w.D.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; w.D[m] <= km ? lo = m : hi = m - 1; } return lo; }
function wayAt(w, km) {
  const i = legAt(w, km), a = w.P[i], b = w.P[i + 1], k = Math.min(1, Math.max(0, (km - w.D[i]) / (w.D[i + 1] - w.D[i] || 1)));
  return { lat: a[0] + (b[0] - a[0]) * k, lon: a[1] + (b[1] - a[1]) * k, hdg: Math.atan2((b[1] - a[1]) * Math.cos(a[0] * Math.PI / 180), b[0] - a[0]) * 180 / Math.PI };
}
const wayCut = (w, a, b) => { a = Math.max(0, a); b = Math.min(w.km, b); const p = wayAt(w, a), q = wayAt(w, b); return [[p.lon, p.lat], ...w.P.slice(legAt(w, a) + 1, legAt(w, b) + 1).map(x => [x[1], x[0]]), [q.lon, q.lat]]; };

/* ---- where each vehicle is right now ---- */
const TRIPS = new Map(); let tickAt = Date.now();
function trip(v) {
  if (!db.sample || v.route == null || !['out', 'alert', 'stolen'].includes(v.status)) return null;
  let t = TRIPS.get(v.id); const w = way(v.route); if (!w) return null;
  if (!t || t.v !== v || t.route !== v.route) TRIPS.set(v.id, t = { v, route: v.route, w, d: w.km * (v.rd ?? 0.3), dir: 1, wait: 0, p: 0, seed: v.route, kmh: w.r.km / w.r.min * 60 });
  return t;
}
function advance() {
  const now = Date.now(), dt = Math.min((now - tickAt) / HOUR, 0.05) * ui.map.rate; tickAt = now; if (!db?.sample) return;
  for (const v of db.vehicles) {
    const t = trip(v); if (!t) continue;
    if (t.wait > 0) { t.wait -= dt; t.kmh = 0; continue; }
    t.p += dt; t.kmh = t.w.r.km / t.w.r.min * 60 * (0.93 + 0.14 * Math.sin(t.p * 30 + t.seed)); t.d += t.dir * t.kmh * dt;
    if (t.d >= t.w.km || t.d <= 0) { t.d = Math.min(t.w.km, Math.max(0, t.d)); t.wait = v.status === 'out' ? 0.35 : 1e9; if (v.status === 'out') t.dir *= -1; }
  }
}
const posOf = v => { const t = trip(v); return t ? wayAt(t.w, t.d) : v; };
/* A sample theft drives off along a real road from the vehicle's own site. */
function simRoute(v) { const s = site(v.siteId), r = ROUTES.find(x => { const p = way(x.v).P[0]; return Math.hypot(p[0] - s.lat, p[1] - s.lon) < 0.1 && way(x.v).km > 20; }); TRIPS.delete(v.id); return r ? { route: r.v, rd: 0.3, ...wayAt(way(r.v), way(r.v).km * 0.3) } : { lat: v.lat + 0.16, lon: v.lon - 0.2 }; }
function roadOf(t) { const k = t.d * t.w.r.km / t.w.km; return t.w.r.r.filter(x => x[0] <= k).at(-1)?.[1].match(/^[A-ZİO]+-?\d+/)?.[0] || ''; }
function whereText(v) {
  const t = trip(v), s = site(v.siteId)?.short;
  if (v.status === 'service') return `At ${v.garage || 'the garage'}${v.due ? ', back ' + dayTime(v.due) : ''}`;
  if (t) { const end = t.d > t.w.km / 2 ? 'the supplier' : s; return t.wait > 0 ? `Stopped at ${end}` : `${Math.round(t.kmh)} km/h${roadOf(t) ? ' on ' + roadOf(t) : ''}, towards ${t.dir > 0 ? 'the supplier' : s}`; }
  if (!v.tracker) return v.status === 'out' ? 'Out, but it has no tracker' : `Last returned to ${s}. No tracker`;
  return isAway(v) ? `Standing ${num(kmFromSite(v))} km from ${s}` : `At ${s}`;
}
const isAway = v => kmFromSite(v) > (site(v.siteId)?.radius || 1) * 1.5;

/* ---- the page ---- */
const MSTAT = [['', 'All'], ['out', 'Driving'], ['bad', 'Problems'], ['parked', 'At site'], ['service', 'In service']];
const isBad = v => ['alert', 'stolen'].includes(v.status) || openAlerts(v).some(a => a.rule === 'away');
const mapStat = (v, k) => !k || (k === 'bad' ? isBad(v) : v.status === k);
const mapSiteNow = () => { const m = ui.map; if (m.site == null) { const bad = myV().find(v => v.status === 'alert' && trip(v)); m.site = bad?.siteId || (myS().length === 1 ? myS()[0].id : ''); } return m.site; };
function mapRows() {
  const m = ui.map, q = fold(m.q), s = mapSiteNow(), rank = v => isBad(v) ? 0 : v.status === 'out' ? 1 : v.status === 'service' ? 3 : 2;
  return myV().filter(v => (!s || v.siteId === s) && mapStat(v, m.stat) && (!q || fold([v.plate, model(v), nameOf(v.holderId), nameOf(v.driverId)].join(' ')).includes(q))).sort((a, b) => rank(a) - rank(b) || a.plate.localeCompare(b.plate));
}
const mapSites = () => `${myS().length > 1 ? `<button data-act="mapSite" data-id="" aria-pressed="${!mapSiteNow()}">All sites</button>` : ''}${myS().map(s => { const L = myV().filter(v => v.siteId === s.id); return `<button data-act="mapSite" data-id="${s.id}" aria-pressed="${ui.map.site === s.id}"${L.some(isBad) ? ' class="bad"' : ''}>${h(s.short)} <b>${L.length}</b></button>`; }).join('')}`;
const mapChips = () => { const s = mapSiteNow(), V = myV().filter(v => !s || v.siteId === s); return MSTAT.map(([k, l]) => `<button data-act="mapStat" data-id="${k}" aria-pressed="${ui.map.stat === k}"><i class="${k}"></i>${l} <b>${V.filter(v => mapStat(v, k)).length}</b></button>`).join(''); };
const mapListHtml = () => { const L = mapRows(); return L.length ? L.map(v => { const d = drv(v.holderId); return `<button class="lrow${isBad(v) ? ' bad' : ''}" data-act="mapPick" data-id="${v.id}" aria-pressed="${ui.map.sel === v.id}">${d ? face(d, 'md') : `<span class="lcar">${art(v)}</span>`}<span><b>${h(d?.name || model(v))}</b><small data-live="${v.id}">${h(whereText(v))}</small></span>${plate(v)}</button>`; }).join('') : '<p class="muted pad">No vehicle matches. Clear the search or choose another site.</p>'; };
function mapCard() {
  const v = veh(ui.map.sel); if (!v || !inScope(v)) return '';
  const d = drv(v.holderId), t = trip(v), last = Math.max(0, ...tagsOf(v).map(x => x.lastTap || 0)), a = openAlerts(v)[0], tel = d?.phone?.replace(/[^\d+]/g, '');
  return `<div class="lc${isBad(v) ? ' bad' : ''}"><button class="lx" data-act="mapPick" data-id="" aria-label="Close">${icon('x')}</button>
    <div class="lch"><span class="lcv">${art(v)}</span><span>${plate(v)}<b>${h(model(v))}</b>${vState(v)}</span></div>
    ${a ? `<p class="lca">${icon('warn')}<span>${h(a.detail)}</span></p>` : ''}
    ${d ? `<div class="lcd">${face(d, 'lg')}<span><b>${h(d.name)}</b><small>${h(v.purpose || 'No reason given')}, taken ${ago(v.since)}</small></span>${tel ? `<a class="btn" href="tel:${tel}">${icon('phone')}Call</a>` : ''}</div>` : `<div class="lcd"><span class="face lg none">${icon('user')}</span><span><b>${v.status === 'parked' ? 'Nobody has it' : v.status === 'service' ? 'Taken in by ' + h(v.sentWith || 'unknown') : 'No known driver'}</b><small>Last driver: ${h(nameOf(db.events.filter(e => e.vehicleId === v.id && e.driverId).sort((x, y) => y.time - x.time)[0]?.driverId) || 'unknown')}</small></span></div>`}
    <p class="lcw" data-live="${v.id}">${h(whereText(v))}</p>
    <dl><div><dt>From ${h(site(v.siteId)?.short)}</dt><dd data-km="${v.id}">${num(kmFromSite(v), 1)} km</dd></div><div><dt>Fuel</dt><dd>${v.level}%</dd></div><div><dt>${v.due ? 'Due back' : 'Last tap'}</dt><dd>${v.due ? new Date(v.due).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : last ? ago(last) : 'Never'}</dd></div></dl>
    <div class="lcb">${t ? `<button class="btn${ui.map.follow ? ' main' : ''}" data-act="follow" aria-pressed="${ui.map.follow}">${icon('aim')}${ui.map.follow ? 'Following' : 'Follow'}</button>` : ''}<a class="btn" href="#/vehicles/${v.id}">Open vehicle</a>${v.status === 'stolen' ? '' : `<button class="btn red" data-act="reportTheft" data-id="${v.id}">Report stolen</button>`}</div></div>`;
}
views.map = () => {
  if (ui.map.flat) return flatMap();
  const s = site(mapSiteNow());
  return `<header class="head maphead"><h1>Live map</h1><p>Pick a driver or vehicle to see where it is and who has it.${db.sample ? ' These are sample trips on real roads.' : ''}</p><div class="acts">${s ? `<button class="btn" data-act="editSite" data-id="${s.id}">Edit ${h(s.short)}</button>` : ''}<button class="btn" data-act="addSite">${icon('plus')}Add a site</button></div></header>
  <div class="lmap${ui.map.list ? ' listing' : ''}" id="mapwrap"><aside class="lside"><div class="lfind"><input type="search" id="mapq" data-bind="map.q" value="${h(ui.map.q)}" placeholder="Plate or driver name" aria-label="Search the map"></div><div class="lchips" id="lchips" role="group" aria-label="Show">${mapChips()}</div><div class="llist" id="llist">${mapListHtml()}</div></aside>
    <div class="lview"><div id="lm"></div><div class="lsites" id="lsites" role="group" aria-label="Site">${mapSites()}</div>
      ${db.sample ? `<div class="lrate" role="group" aria-label="Speed of the sample trips"><span>Sample trips</span>${[1, 10, 60].map(k => `<button data-act="mapRate" data-id="${k}" aria-pressed="${ui.map.rate === k}">${k}×</button>`).join('')}</div>` : ''}
      <button class="btn main llistb" data-act="mapList">${icon('rows')}<span>${ui.map.list ? 'Map' : 'List'}</span></button><div class="lcard" id="lcard">${mapCard()}</div></div></div>
  ${db.sample ? '' : '<p class="muted small" style="margin-top:10px">Positions update when a tracker is connected. Until then the map shows where each vehicle was last returned.</p>'}`;
};
function drawMapUi() { for (const [id, f] of [['#lchips', mapChips], ['#llist', mapListHtml], ['#lsites', mapSites], ['#lcard', mapCard]]) { const e = $(id); if (e) { const y = e.scrollTop, x = e.scrollLeft; paint(e, f()); prune(e); e.scrollTop = y; e.scrollLeft = x; } } $$('.lrate button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.id === ui.map.rate)); syncMap(); }
actions.mapPick = id => { ui.map.sel = id || ''; if (!id) ui.map.follow = false; if (phone() && ui.map.list) { ui.map.list = false; $('.lmap')?.classList.remove('listing'); const b = $('.llistb span'); if (b) b.textContent = 'List'; } drawMapUi(); if (id) { ui.map.follow = !!trip(veh(id)); focusVeh(id); drawMapUi(); } };
actions.mapSite = id => { Object.assign(ui.map, { site: id || '', sel: '', follow: false }); render(); focusSite(); };
actions.mapStat = k => { ui.map.stat = k || ''; drawMapUi(); };
actions.mapRate = k => { ui.map.rate = +k; drawMapUi(); };
actions.mapList = () => { ui.map.list = !ui.map.list; $('.lmap').classList.toggle('listing', ui.map.list); $('.llistb span').textContent = ui.map.list ? 'Map' : 'List'; };
actions.follow = () => { ui.map.follow = !ui.map.follow; if (ui.map.follow) focusVeh(ui.map.sel, 15); drawMapUi(); };
actions.showSite = id => { Object.assign(ui.map, { site: id, sel: '', stat: '', q: '' }); mapSeen = ''; go('map'); };
actions.showOnMap = id => { const v = veh(id); Object.assign(ui.map, { site: v.siteId, sel: id, stat: '', q: '', follow: !!trip(v), list: false }); mapSeen = ''; go('map'); };
actions.mapTry = () => { ui.map.flat = false; if (mb) { mb.remove(); mb = null; } mbEl = null; mbUp = false; render(); };

/* ---- the map itself is built once and moved between Home and the map page ---- */
let mb = null, mbEl = null, mbUp = false, mapSeen = '', PINS = new Map(), SPINS = new Map(), mbRaf = 0, mbSlow = 0;
const mapLib = () => { if (!window.maplibregl) { const s = document.createElement('script'); s.textContent = $('#mlsrc').textContent; document.head.append(s); } return window.maplibregl; };
/* Some browsers have 3D graphics switched off or very slow. They get plain map tiles instead. */
let can3d = null; const has3d = () => can3d ??= (() => { try { return !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); } catch { return false; } })();
const ring = s => { const p = [], k = Math.cos(s.lat * Math.PI / 180); for (let a = 0; a <= 64; a++) p.push([s.lon + Math.cos(a / 32 * Math.PI) * s.radius / 111.32 / k, s.lat + Math.sin(a / 32 * Math.PI) * s.radius / 111.32]); return p; };
const geo = L => ({ type: 'FeatureCollection', features: L });
const line = (c, props = {}) => ({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: c } });
function mountMap(host) {
  const mini = host.dataset.mini != null; host.inert = mini;
  if (!mbEl) { mbEl = document.createElement('div'); mbEl.className = 'mb'; }
  host.append(mbEl);
  if (!mb) buildMap(); else mb.resize();
  if (!mb) return;
  const want = (mini ? 'mini' : 'full') + mapSiteNow() + ui.map.sel; mbEl.dataset.mini = mini;
  if (want !== mapSeen) { mapSeen = want; !mini && ui.map.sel ? focusVeh(ui.map.sel, 0, true) : focusSite(true); }
  syncMap(); cancelAnimationFrame(mbRaf); mbRaf = requestAnimationFrame(mapFrame);
}
function buildMap() {
  try {
    if (!has3d() && location.protocol === 'file:') throw 0; /* the tile server refuses pages opened as a file */
    if (!has3d()) mb = new TileMap({ container: mbEl, center: [35.4, 37.1], zoom: 7.5 });
    else { const M = mapLib(); mb = new M.Map({ container: mbEl, style: 'https://tiles.openfreemap.org/styles/liberty', center: [35.4, 37.1], zoom: 7.5, maxPitch: 65, attributionControl: { compact: true } });
    mb.addControl(new M.NavigationControl({ visualizePitch: true }), 'bottom-right'); mb.addControl(new M.ScaleControl({ maxWidth: 110 }), 'bottom-left'); }
  } catch { mb = null; return setTimeout(mapFail); }
  const me0 = mb; let bad = false; mb.on('error', () => { bad = true; });
  mb.on('dragstart', () => { if (ui.map.follow) { ui.map.follow = false; drawMapUi(); } });
  mb.on('zoom', zoomMark); mb.on('load', () => {
    mbUp = true;
    for (const k of ['sites', 'trails', 'ahead']) mb.addSource(k, { type: 'geojson', data: geo([]) });
    mb.addLayer({ id: 'site-f', type: 'fill', source: 'sites', paint: { 'fill-color': '#0B5C9E', 'fill-opacity': 0.12 } }); mb.addLayer({ id: 'site-l', type: 'line', source: 'sites', paint: { 'line-color': '#0B5C9E', 'line-width': 2, 'line-dasharray': [3, 2] } });
    mb.addLayer({ id: 'ahead', type: 'line', source: 'ahead', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#12183A', 'line-width': 3, 'line-opacity': 0.55, 'line-dasharray': [0.6, 2] } });
    mb.addLayer({ id: 'trails', type: 'line', source: 'trails', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': ['case', ['get', 'on'], 6, 4], 'line-opacity': ['case', ['get', 'on'], 0.95, 0.5] } });
    zoomMark(); syncMap();
  });
  const wait = n => setTimeout(() => { if (mbUp || mb !== me0) return; if (document.visibilityState !== 'visible' || !mbEl.isConnected) return wait(n); if (bad || !navigator.onLine || n > 1) return mapFail(); wait(n + 1); }, 9000); wait(0);
}
function mapFail() { if (ui.map.flat) return; ui.map.flat = true; if (mb) { try { mb.remove(); } catch { /* already gone */ } mb = null; } mbEl = null; mbUp = false; PINS.clear(); SPINS.clear(); if (route().name === 'map' && !$('dialog[open]')) { render(); toast(location.protocol === 'file:' && !has3d() ? 'In this browser the street map only works from a web address, not from a saved file.' : 'The street map needs internet. Showing the simple map.', 'red'); } else if ($('#lm')) render(); }
const zoomMark = () => { const z = mb.getZoom(); mbEl.dataset.z = z < 6.6 ? 'far' : z < 11.5 ? 'mid' : 'near'; };
const pad = () => { const mini = mbEl.dataset.mini === 'true' || $('#lm')?.dataset.mini != null; return mini ? 74 : phone() ? { top: 76, bottom: ui.map.sel ? 340 : 90, left: 34, right: 34 } : { top: 80, bottom: 60, left: 60, right: ui.map.sel ? 380 : 60 }; };
function focusSite(now) {
  if (!mb) return; const s = ui.map.site, S = myS().filter(x => !s || x.id === s); if (!S.length) return;
  const b = [[180, 90], [-180, -90]], grow = (x, y) => { b[0][0] = Math.min(b[0][0], x); b[0][1] = Math.min(b[0][1], y); b[1][0] = Math.max(b[1][0], x); b[1][1] = Math.max(b[1][1], y); }; S.forEach(x => { grow(x.lon - 0.04, x.lat - 0.03); grow(x.lon + 0.04, x.lat + 0.03); }); if (s) myV().filter(v => v.siteId === s && isAway(v)).forEach(v => { const p = posOf(v); grow(p.lon, p.lat); });
  mb.setPadding({ top: 0, left: 0, right: 0, bottom: 0 }); mb.fitBounds(b, { padding: pad(), maxZoom: 13, pitch: 0, bearing: 0, ...(now || calm() ? { duration: 0 } : { duration: 1400 }) });
}
function focusVeh(id, z = 0, now) { const v = veh(id); if (!mb || !v) return; const p = posOf(v), o = { center: [p.lon, p.lat], zoom: z || Math.max(mb.getZoom(), isAway(v) ? 12.5 : 14.5), padding: { top: 0, left: 0, bottom: phone() ? 260 : 0, right: phone() ? 0 : 340 } }; now || calm() ? mb.jumpTo(o) : mb.flyTo({ ...o, duration: 1500, essential: true }); }
function pinFor(map, key, pos, cls, html, act, id, label) {
  let p = map.get(key);
  if (!p) { const el = document.createElement('button'); el.type = 'button'; el.dataset.act = act; el.dataset.id = id; p = { m: mb.mark ? mb.mark(el, pos) : new maplibregl.Marker({ element: el, subpixelPositioning: true }).setLngLat(pos).addTo(mb), el, sig: '' }; map.set(key, p); }
  if (p.sig !== cls + html) { p.sig = cls + html; const keep = [...p.el.classList].filter(c => c.startsWith('maplibre')); p.el.className = cls + ' ' + keep.join(' '); paint(p.el, html); p.el.setAttribute('aria-label', label); }
  p.m.setLngLat(pos); return p;
}
/* Brings pins in line with the data and the filters. */
function syncMap() {
  if (!mb || !mbEl?.isConnected) return;
  const mini = $('#lm')?.dataset.mini != null, shown = new Set(), m = ui.map, q = fold(m.q);
  for (const v of myV()) {
    if (!mini && v.id !== m.sel && (!mapStat(v, m.stat) || (q && !fold([v.plate, model(v), nameOf(v.holderId), nameOf(v.driverId)].join(' ')).includes(q)))) continue;
    const p = posOf(v), d = drv(v.holderId), bad = isBad(v); shown.add(v.id);
    pinFor(PINS, v.id, [p.lon, p.lat], `mv ${bad ? 'bad' : v.status}${m.sel === v.id && !mini ? ' on' : ''}${trip(v) ? ' go' : ''}`, `<i class="dir"></i><span class="pin">${d ? face(d) : bad ? icon('warn') : ''}</span><b>${h(v.plate)}</b>`, 'mapPick', v.id, `${v.plate}, ${d?.name || STATUS[v.status].label}`);
  }
  for (const [k, p] of PINS) if (!shown.has(k)) { p.m.remove(); PINS.delete(k); }
  const S = new Set(); for (const s of myS()) { S.add(s.id); const L = myV().filter(v => v.siteId === s.id); pinFor(SPINS, s.id, [s.lon, s.lat], `ms${L.some(isBad) ? ' bad' : ''}`, `<b>${h(s.short)}</b><small>${L.filter(v => v.status === 'parked').length} here, ${L.filter(v => v.status === 'out').length} out</small>${L.some(isBad) ? `<small class="pr">${plural(L.filter(isBad).length, 'problem')}</small>` : ''}`, 'mapSite', s.id, s.name); }
  for (const [k, p] of SPINS) if (!S.has(k)) { p.m.remove(); SPINS.delete(k); }
  if (mbUp) mb.getSource('sites').setData(geo(myS().map(s => ({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring(s)] } })))); drawTrails();
}
function drawTrails() {
  if (!mbUp) return; const L = [], A = [];
  for (const [id] of PINS) { const v = veh(id), t = v && trip(v); if (!t) continue; const on = ui.map.sel === id, back = on || isBad(v) ? 1e4 : 12, c = isBad(v) ? '#C4232B' : on ? '#0B5C9E' : '#2C7FC2'; L.push(line(t.dir > 0 ? wayCut(t.w, t.d - back, t.d) : wayCut(t.w, t.d, t.d + back), { c, on })); if (on && t.wait < 1e8) A.push(line(t.dir > 0 ? wayCut(t.w, t.d, t.w.km) : wayCut(t.w, 0, t.d))); }
  mb.getSource('trails').setData(geo(L)); mb.getSource('ahead').setData(geo(A));
}
function mapFrame(now) {
  if (!mb || !mbEl?.isConnected) { mbRaf = 0; return; }
  mbRaf = requestAnimationFrame(mapFrame); advance(); const spin = mb.getBearing();
  for (const [id, p] of PINS) { const v = veh(id), t = v && trip(v); if (!t) continue; const a = wayAt(t.w, t.d); p.m.setLngLat([a.lon, a.lat]); p.el.style.setProperty('--a', Math.round(a.hdg + (t.dir < 0 ? 180 : 0) - spin) + 'deg'); if (ui.map.follow && id === ui.map.sel && !mb.isEasing()) mb.setCenter([a.lon, a.lat]); }
  if (now - mbSlow > 1000) { mbSlow = now; drawTrails(); liveText(); }
}
function liveText() { $$('[data-live]').forEach(e => { const v = veh(e.dataset.live); if (v) { const t = whereText(v); if (e.textContent !== t) e.textContent = t; } }); $$('[data-km]').forEach(e => { const v = veh(e.dataset.km); if (v) e.textContent = num(kmFromSite(v), 1) + ' km'; }); }
/* Keeps going when no map is showing, or when the browser has paused drawing. */
setInterval(() => { if (!me || (mbRaf && performance.now() - mbSlow < 2500)) return; advance(); liveText(); if (mb && mbEl?.isConnected) { syncMap(); if (ui.map.follow) focusVeh(ui.map.sel, 0, true); } }, 2000);
