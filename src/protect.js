/* Map, NFC tags and driver phone, security, savings, plan, tour, start-up. */

/* ================= Map ================= */
const px = (lat, lon) => [MAP_K * lon * Math.PI / 180 + MAP_T[0], MAP_T[1] - MAP_K * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))];
const HOME = ['Turkey', 'Azerbaijan', 'Kazakhstan'];
const DOT = { parked: '#0B7A54', out: '#0B5C9E', service: '#566072', alert: '#C4232B', stolen: '#C4232B' };
/* The simple drawn map: used only when the street map cannot load. */
const flatMap = () => {
  if (ui.map.w == null) Object.assign(ui.map, homeView());
  const m = ui.map, sel = site(m.site), st = m.status || '';
  const V = myV().filter(v => !st || v.status === st), k = m.w / 1000;
  const mark = (lat, lon, inner, attrs, tip) => { const [x, y] = px(lat, lon); return `<g class="mk" tabindex="0" role="button" ${attrs} aria-label="${h(tip)}" data-tip="${h(tip)}" data-x="${x.toFixed(2)}" data-y="${y.toFixed(2)}" transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${k})">${inner}</g>`; };
  return `<header class="head"><h1>Live map</h1><p>This is the simple map, shown because the street map could not load. Circles are sites with the number of vehicles there. Dots are vehicles away from their site. Drag to move, scroll or use the buttons to zoom.</p><div class="acts"><button class="btn main" data-act="mapTry">Try the street map again</button>${pick('map.status', 'Show', Object.entries(STATUS).map(([a, s]) => [a, s.label]), 'All vehicles').replace('<label>', '<label class="inline">')}<button class="btn" data-act="addSite">${icon('plus')}Add a site</button></div></header>
  <div class="mapwrap" id="mapwrap"><div class="map"><svg class="geo" id="geo" viewBox="${m.x} ${m.y} ${m.w} ${m.w * 0.64}" preserveAspectRatio="xMidYMid ${phone() ? 'meet' : 'slice'}" role="group" aria-label="Map of sites and vehicles">
    ${MAP_LANDS.map(l => `<path class="land${HOME.includes(l[0]) ? ' home' : ''}" d="${l[1]}"/>`).join('')}
    ${myS().map(s => { const n = V.filter(v => v.siteId === s.id && !isAway(v)).length, left = s.id === 'aty', up = s.id === 'ist'; return mark(s.lat, s.lon, `<circle r="17" fill="#1B1C46" stroke="${m.site === s.id ? '#16A59F' : '#fff'}" stroke-width="${m.site === s.id ? 5 : 2.500}"/><text y="5" text-anchor="middle" style="fill:#fff;stroke:none">${n}</text><text x="${up ? 0 : left ? -23 : 23}" y="${up ? -25 : 5}" text-anchor="${up ? 'middle' : left ? 'end' : 'start'}">${h(s.short)}</text>`, `data-act="pickSite" data-id="${s.id}"`, `${s.name}, ${plural(n, 'vehicle')} on site`); }).join('')}
    ${V.filter(isAway).sort((a, b) => (a.status === 'alert') - (b.status === 'alert')).map(v => { const bad = ['alert', 'stolen'].includes(v.status); return mark(posOf(v).lat, posOf(v).lon, `<circle r="13" fill="transparent"/>${bad ? `<circle class="pulse" r="14" fill="${DOT.alert}" opacity=".3"/>` : ''}<circle r="${bad ? 8 : 6}" fill="${DOT[v.status]}" stroke="#fff" stroke-width="2"/>${bad ? `<text y="-20" text-anchor="middle">${h(v.plate)}</text>` : ''}`, `data-act="openVeh" data-id="${v.id}"`, `${v.plate}, ${model(v)}\n${STATUS[v.status].label}${drv(v.holderId) ? ' with ' + drv(v.holderId).name : ''}\n${num(kmFromSite(v))} km from ${site(v.siteId).short}`); }).join('')}
  </svg><div class="zoom"><button class="btn" data-act="zoom" data-id="0.6" aria-label="Zoom in">+</button><button class="btn" data-act="zoom" data-id="1.67" aria-label="Zoom out">−</button></div></div>
  <div class="mapside">${sel ? siteSide(sel, V) : `<h2 style="padding:16px 18px 8px">Sites</h2>${myS().map(s => { const L = myV().filter(v => v.siteId === s.id), a = L.filter(v => ['alert', 'stolen'].includes(v.status)).length; return `<button class="sitebtn" data-act="pickSite" data-id="${s.id}"><b>${h(s.name)}</b><span class="muted">${plural(L.length, 'vehicle')}, ${L.filter(v => v.status === 'out').length} out</span>${a ? ' ' + state('red', plural(a, 'alert')) : ''}</button>`; }).join('')}`}</div></div>
  <p class="muted small" style="margin-top:10px">Positions here are sample data. Live positions need a tracker in each vehicle.</p>`;
};
function siteSide(s, V) {
  const L = V.filter(v => v.siteId === s.id), near = L.filter(v => !isAway(v)), R = 118;
  return `<div class="pad"><button class="btn bare" style="padding:0;margin-bottom:8px" data-act="pickSite" data-id="">All sites</button><h2>${h(s.name)}</h2><p class="muted">Open ${s.open} to ${s.close}. Boundary ${num(s.radius, 1)} km around the gate.</p>
    <svg viewBox="-140 -140 280 280" style="margin:12px 0" role="img" aria-label="Vehicles around the gate"><circle r="${R}" fill="#E6EFF7" stroke="#0B5C9E" stroke-width="2"/><circle r="${R / 2}" fill="none" stroke="#B9CCDD"/><path d="M-6 0h12M0-6v12" stroke="#1B1C46" stroke-width="2"/><text y="-124" text-anchor="middle" style="font:500 12px var(--body);fill:#566072">Site boundary</text>
    ${near.map(v => { const f = R / s.radius, x = (v.lon - s.lon) * 111 * Math.cos(s.lat * Math.PI / 180) * f, y = -(v.lat - s.lat) * 111 * f; return `<g class="mk" tabindex="0" role="button" data-act="openVeh" data-id="${v.id}" aria-label="${h(v.plate)}" data-tip="${h(v.plate)}, ${h(model(v))}\n${STATUS[v.status].label}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="transparent"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${DOT[v.status]}" stroke="#fff" stroke-width="2"/></g>`; }).join('')}</svg>
    <button class="btn" data-act="editSite" data-id="${s.id}">Edit site</button></div>
    ${L.map(v => `<a class="sitebtn" style="text-decoration:none;color:inherit" href="#/vehicles/${v.id}">${plate(v)} <span style="float:right">${vState(v)}</span></a>`).join('')}`;
}
function flyTo(x, y, w) {
  const m = ui.map, a = { x: m.x, y: m.y, w: m.w }, t0 = performance.now(), my = flyTo.id = (flyTo.id || 0) + 1;
  if (calm() || document.visibilityState !== 'visible') { Object.assign(m, { x, y, w }); return applyMap(); }
  const step = t => { if (flyTo.id !== my) return; const k = Math.min(1, (t - t0) / 480), e = 1 - (1 - k) ** 4; m.x = a.x + (x - a.x) * e; m.y = a.y + (y - a.y) * e; m.w = a.w + (w - a.w) * e; applyMap(); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
actions.pickSite = id => { ui.map.site = id; const s = site(id); if (route().name === 'map') { render(); if (s) { const [x, y] = px(s.lat, s.lon); flyTo(x - 210, y - 134, 420); } else flyTo(phone() ? -45 : 0, 0, 1000); } };
actions.openVeh = id => go('vehicles/' + id);
/* Phones open on Türkiye, where three of the sites are. Wider screens show everything. */
const homeView = () => phone() ? { x: 10, y: 308, w: 460 } : { x: 0, y: 0, w: 1000 };
/* Markers keep the same size on screen at every zoom. */
function mapScale() { const g = $('#geo'), m = ui.map, a = g.clientWidth / m.w, b = g.clientHeight / (m.w * 0.64); return ((phone() ? 0.78 : 1) / ((phone() ? Math.min(a, b) : Math.max(a, b)) || 1)).toFixed(3); }
function applyMap() { const m = ui.map, g = $('#geo'); if (!g) return; m.w = Math.min(1000, Math.max(90, m.w)); const H = m.w * 0.64; m.x = Math.min(1000 - m.w / 2, Math.max(-m.w / 2, m.x)); m.y = Math.min(640 - H / 2, Math.max(-H / 2, m.y)); g.setAttribute('viewBox', `${m.x} ${m.y} ${m.w} ${H}`); $$('.mk[data-x]', g).forEach(e => e.setAttribute('transform', `translate(${e.dataset.x} ${e.dataset.y}) scale(${mapScale()})`)); }
function zoomBy(k, fx = 0.5, fy = 0.5) { const m = ui.map, w = Math.min(1000, Math.max(90, m.w * k)); m.x += (m.w - w) * fx; m.y += (m.w - w) * 0.64 * fy; m.w = w; applyMap(); }
actions.zoom = k => { const m = ui.map, w = Math.min(1000, Math.max(90, m.w * +k)); flyTo(m.x + (m.w - w) / 2, m.y + (m.w - w) * 0.32, w); };
document.addEventListener('wheel', e => { const g = e.target.closest?.('#geo'); if (!g) return; e.preventDefault(); const r = g.getBoundingClientRect(); zoomBy(e.deltaY > 0 ? 1.18 : 0.85, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }, { passive: false });
let drag;
document.addEventListener('pointerdown', e => { const g = e.target.closest?.('#geo'); if (g && !e.target.closest('.mk')) flyTo.id = (flyTo.id || 0) + 1; if (g && !e.target.closest('.mk')) drag = { x: e.clientX, y: e.clientY, mx: ui.map.x, my: ui.map.y, k: ui.map.w / g.clientWidth }; });
document.addEventListener('pointermove', e => { if (!drag) return; ui.map.x = drag.mx - (e.clientX - drag.x) * drag.k; ui.map.y = drag.my - (e.clientY - drag.y) * drag.k; applyMap(); });
document.addEventListener('pointerup', () => { drag = null; }); document.addEventListener('pointercancel', () => { drag = null; });
function siteForm(s) {
  const mid = !s && mb && mbEl.isConnected ? mb.getCenter() : null, n = s || { cc: 'TR', lat: mid && +mid.lat.toFixed(5), lon: mid && +mid.lng.toFixed(5), radius: 1, open: '07:00', close: '19:00' };
  form({ title: s ? `Edit ${s.name}` : 'Add a site', submit: s ? 'Save changes' : 'Add site', fields: [
    { name: 'name', label: 'Site name', value: n.name, required: true, full: true }, { name: 'short', label: 'Short name', value: n.short, required: true }, { name: 'radius', label: 'Boundary around the gate (km)', type: 'number', min: 0.1, max: 50, value: n.radius, required: true },
    { name: 'lat', label: 'Gate latitude', type: 'number', min: -80, max: 80, value: n.lat, required: true, hint: s ? 'Right-click the gate in any online map to copy it' : 'Filled in from the middle of the map you were looking at' }, { name: 'lon', label: 'Gate longitude', type: 'number', min: -180, max: 180, value: n.lon, required: true },
    { name: 'open', label: 'Opens', type: 'time', value: n.open, required: true }, { name: 'close', label: 'Closes', type: 'time', value: n.close, required: true }],
    run: x => { if (s) Object.assign(s, x); else db.sites.push(s = { id: uid('s'), cc: 'TR', ...x }); save(); ui.map.site = s.id; mapSeen = ''; render(); toast(`${s.name} saved`); } });
}
actions.addSite = () => siteForm(); actions.editSite = id => siteForm(site(id));

/* ================= NFC tags ================= */
const tagState = t => ({ active: state('ok', 'Working'), lost: state('red', 'Lost or removed'), off: state('grey', 'Switched off', 'x') }[t.state]);
const tagUrl = t => location.href.split('#')[0] + '#/tap/' + t.id;
const SPOTS = [
  ['windscreen', 448, 88, 'Windscreen tag', 'The driver taps here to take or return the vehicle. Glued behind the glass, so it can be read from outside.', 'Use a type that signs every tap (such as NTAG 424 DNA), so a photo or a copied link cannot stand in for the tag. It should tear when peeled off.'],
  ['key', 358, 142, 'Key ring tag', 'Tapped at the key cabinet. Shows which key is missing and who took it last.', 'A closed plastic or epoxy fob survives site work better than a sticker.'],
  ['fuel', 84, 142, 'Fuel flap tag', 'Tapped together with the driver card at the pump, so every litre has a vehicle and a name.', 'Needs an on-metal tag. A normal one stops working on a steel body.'],
  ['hidden', 482, 142, 'Hidden identity tag', 'Placed where only the fleet office knows. If a vehicle turns up with new plates, this proves which one it is.', 'It helps to identify a vehicle, not to find it. Record its place in a sealed note, never in the app.'],
  ['card', 600, 62, 'Driver card', 'One card per person. The app checks their licence and permission on every tap.', 'A lost card is switched off here in one click. An existing site badge may work too, if it is an NFC type.']
];
views.tags = () => {
  const f = ui.t, q = fold(f.q), sp = SPOTS.find(s => s[0] === ui.spot);
  const L = mineOnly(db.tags).filter(t => { const v = veh(t.vehicleId), d = drv(t.driverId); return (!q || fold([t.id, v?.plate, v && model(v), d?.name].join(' ')).includes(q)) && (!f.kind || t.kind === f.kind) && (!f.state || t.state === f.state); });
  const miss = myV().filter(v => !hasTag(v)).length;
  return `<header class="head"><h1>Tags and cards</h1><p>Each vehicle has an NFC tag and each driver has a card. The driver taps both to take a vehicle, so you always know who has it.</p><div class="acts"><button class="btn main" data-act="addTag">${icon('plus')}Add a tag</button></div></header>
  <section class="bench" id="bench"><div><h2>Try a checkout</h2><p class="muted" style="margin:4px 0 16px">Choose a vehicle and a card, then tap them in order. Home and the map change as they would on site. Drivers can use the screen in Turkish or English.</p>${tapControls()}<a class="btn main openTap" href="#/tap">${icon('tag')}Open the tap screen</a>
    <div class="note" style="margin-top:20px"><p><b>What a tag cannot do:</b> it only works within a few centimetres of a phone, so it never shows where a vehicle is. Finding a stolen vehicle needs a GPS tracker as well.</p></div>
    <h3 style="margin-top:24px">Checked at every tap</h3><ul class="checks" style="columns:2 240px;margin-top:6px">${Object.values(TT.en.c).map(x => `<li class="yes" style="break-inside:avoid">${icon('check')}<span>${x[0]}</span></li>`).join('')}</ul></div>
    <div class="phone">${tapScreen()}</div></section>
  <section class="sec" id="spots"><header><h2>Where the tags go</h2><p>Select a point on the vehicle.</p></header><div class="cols wide-l"><div class="sheet spots"><svg viewBox="0 0 680 260" role="group" aria-label="Tag positions on a pickup">
    <path d="M20 222h640" stroke="#D5DBE4" stroke-width="2"/><path d="M40 178v-58h208l24-54q4-10 16-10h106q10 0 18 8l52 50 106 14q28 5 30 32v18z" fill="#E6EFF7" stroke="#1B1C46" stroke-width="3" stroke-linejoin="round"/><path d="M286 70h50v46h-70zM348 70h42q6 0 10 4l44 42h-96z" fill="#fff" stroke="#1B1C46" stroke-width="2"/><path d="M342 58v120M250 120v58M40 136h208" stroke="#1B1C46" stroke-width="2" fill="none"/>
    ${[140, 512].map(x => `<circle cx="${x}" cy="182" r="38" fill="#1B1C46"/><circle cx="${x}" cy="182" r="18" fill="#D5DBE4"/>`).join('')}<rect x="566" y="40" width="68" height="44" rx="6" fill="#fff" stroke="#1B1C46" stroke-width="2.500"/>
    ${SPOTS.map((s, i) => `<g class="spot" data-act="spot" data-id="${s[0]}" tabindex="0" role="button" aria-pressed="${ui.spot === s[0]}" aria-label="${s[3]}"><circle cx="${s[1]}" cy="${s[2]}" r="15"/><text x="${s[1]}" y="${s[2] + 5}">${i + 1}</text></g>`).join('')}</svg></div>
    <div aria-live="polite"><h3>${SPOTS.indexOf(sp) + 1}. ${sp[3]}</h3><p style="margin:6px 0 12px">${sp[4]}</p><p class="muted">${sp[5]}</p><p style="margin-top:12px">${plural(mineOnly(db.tags).filter(t => t.kind === sp[0] && t.state === 'active').length, 'working tag')} of this kind.</p></div></div></section>
  <section class="sec" id="tagreg"><header><h2>All tags</h2>${miss ? `<p>${plural(miss, 'vehicle')} without a working windscreen tag. <a href="#/vehicles" data-act="gapTag">Show them</a></p>` : ''}</header>
  <div class="filters">${search('t.q', 'Search', 'Tag number, plate or driver')}${pick('t.kind', 'Kind', Object.entries(TAG_KINDS))}${pick('t.state', 'State', [['active', 'Working'], ['lost', 'Lost or removed'], ['off', 'Switched off']], 'Any')}</div>
  <div class="scroll">${L.length && phone() ? cards(L.slice(0, 40).map(tagCard).join('')) + (L.length > 40 ? `<p class="muted" style="padding:14px 4px">Showing 40 of ${L.length}. Search to narrow it down.</p>` : '') : L.length ? `<table><thead><tr><th>Tag</th><th>Kind</th><th>Belongs to</th><th>Last tap</th><th>State</th><th></th></tr></thead><tbody>${L.slice(0, 60).map(t => { const v = veh(t.vehicleId), d = drv(t.driverId); return `<tr><td>${h(t.id)}</td><td>${TAG_KINDS[t.kind]}</td><td>${v ? plate(v, false, true) : d ? `<a class="plain" href="#/drivers/${d.id}">${person(d)}</a>` : ''}</td><td>${t.lastTap ? ago(t.lastTap) : 'Never'}</td><td>${tagState(t)}</td><td class="r" style="white-space:nowrap">${t.kind === 'windscreen' && t.state === 'active' ? `<button class="btn" data-act="writeTag" data-id="${t.id}">Write tag</button> ` : ''}<button class="btn" data-act="tagSwitch" data-id="${t.id}">${t.state === 'active' ? 'Mark lost' : 'Switch on'}</button></td></tr>`; }).join('')}</tbody></table>${L.length > 60 ? `<p class="pad muted">Showing 60 of ${L.length}. Search to narrow it down.</p>` : ''}` : empty('No tags match', 'Change the filters or add a tag.', '<button class="btn main" data-act="addTag">Add a tag</button>')}</div></section>`;
};
actions.spot = id => { ui.spot = id; render(); $(`.spot[data-id="${id}"]`).focus(); };
actions.gapTag = () => { ui.v = { ...blankV(), gap: 'tag' }; go('vehicles'); };
actions.tagSwitch = id => {
  const t = db.tags.find(x => x.id === id), on = t.state !== 'active', twin = on && db.tags.find(x => x !== t && x.state === 'active' && x.kind === t.kind && ['windscreen', 'card'].includes(t.kind) && (t.vehicleId ? x.vehicleId === t.vehicleId : x.driverId === t.driverId));
  if (twin) return toast(`${twin.id} is already the working one. Mark it lost first.`, 'red');
  t.state = on ? 'active' : 'lost'; logEvent(t.vehicleId || null, t.driverId || null, 'edit', `${TAG_KINDS[t.kind]} ${t.id} ${on ? 'switched on' : 'marked lost'}`); save(); render(); toast(on ? `${id} works again` : `${id} no longer opens a checkout`);
};
const nextTag = () => 'TK-' + String(Math.max(100, ...db.tags.map(t => +t.id.slice(3) || 0)) + 1).padStart(4, '0');
actions.addTag = vid => form({ title: vid ? `Add a tag to ${veh(vid).plate}` : 'Add a tag', submit: 'Add tag', fields: [
  { name: 'id', label: 'Tag number', value: nextTag(), required: true, hint: 'Print this on the tag', check: x => !/^[\w-]+$/.test(x) ? 'Use letters, numbers and dashes only' : db.tags.some(t => t.id === x) ? 'This number is already used' : '' },
  { name: 'kind', label: 'Kind', options: Object.entries(TAG_KINDS).filter(k => !vid || k[0] !== 'card'), value: 'windscreen', required: true },
  ...(vid ? [] : [{ name: 'v', label: 'Vehicle', options: vehOpts(), any: 'Choose a vehicle', full: true, hint: 'For every kind except driver cards' }, { name: 'd', label: 'Driver', options: drvOpts(), any: 'Choose a driver', full: true, hint: 'For driver cards only' }])],
  run: x => { const card = x.kind === 'card', v = vid || x.v; if (card ? !x.d : !v) return toast(card ? 'Tag not added. A driver card needs a driver.' : 'Tag not added. Choose the vehicle it belongs to.', 'red'); db.tags.unshift({ id: x.id, kind: x.kind, ...(card ? { driverId: x.d } : { vehicleId: v }), state: 'active', lastTap: null }); if (['windscreen', 'card'].includes(x.kind)) db.tags.slice(1).filter(t => t.kind === x.kind && t.state === 'active' && (card ? t.driverId === x.d : t.vehicleId === v)).forEach(t => { t.state = 'off'; }); logEvent(card ? null : v, card ? x.d : null, 'edit', `${TAG_KINDS[x.kind]} ${x.id} added`); save(); render(); toast(`${x.id} added`); } });
actions.addCard = id => { const n = nextTag(); db.tags.unshift({ id: n, kind: 'card', driverId: id, state: 'active', lastTap: null }); logEvent(null, id, 'edit', `Card ${n} given`); save(); render(); toast(`Card ${n} given to ${drv(id).name}`); };
actions.writeTag = async id => {
  const t = db.tags.find(x => x.id === id), url = tagUrl(t), can = 'NDEFReader' in window, web = location.protocol === 'https:';
  const d = dialog(`<div class="in"><h2>Write tag ${h(id)}</h2><p>The tag stores one link. A phone that touches it opens the checkout screen for ${h(veh(t.vehicleId).plate)}.</p><label style="display:grid;gap:4px;font-weight:500">Link<input readonly id="turl" value="${h(url)}"></label>
    <p class="muted">${can ? 'Hold a blank tag to the back of this phone after you press the button.' : 'This device cannot write tags from the browser. Open this page in Chrome on an Android phone, or copy the link into any NFC writer app.'}${web ? '' : ' The link starts working for drivers once this site is online at an https address.'}</p>
    <div class="dlg-acts"><button class="btn" data-close="1">Close</button><a class="btn" href="#/tap/${h(id)}" data-close="1">Open the driver screen</a>${can ? '<button class="btn main" id="twr">Write tag</button>' : '<button class="btn main" id="tcp">Copy link</button>'}</div></div>`);
  if ($('#tcp', d)) $('#tcp', d).onclick = async () => { try { await navigator.clipboard.writeText(url); } catch { $('#turl', d).select(); document.execCommand('copy'); } toast('Link copied'); };
  if ($('#twr', d)) $('#twr', d).onclick = async () => { try { await new NDEFReader().write({ records: [{ recordType: 'url', data: url }] }); d.close(); toast(`${id} written`); } catch (e) { toast('The tag was not written. Hold it still against the phone and try again.', 'red'); } };
};

/* ---- the driver's phone ---- */
const TT = {
  en: { hold: 'Hold your phone to the windscreen tag', card: 'Now tap your driver card', isout: 'is out with you. Tap your card to return it.', back: 'Start again', ok: 'You can take this vehicle', no: 'Do not take this vehicle', told: 'The site manager has been told.', other: 'It is already out with', badtag: 'This tag is switched off or unknown. Tell the site manager.', warn: 'You are not the assigned driver. The site manager will see this.', odo: 'Odometer (km)', level: 'Fuel level (%)', why: 'Why do you need it?', hours: 'Back in (hours)', dmg: 'Any damage? Leave empty if none', take: 'Take the vehicle', ret: 'Return the vehicle', gone: 'The vehicle is yours', home: 'Vehicle returned', drive: 'Drive safely. Tap the same tag when you are back.', thanks: 'Hang the key on its hook. Thank you.', odoerr: 'The odometer cannot be lower than', fill: 'Enter the odometer and a fuel level from 0 to 100', next: 'Next driver', me: 'Continue as', scan: 'Open this screen by holding your phone to the tag on a vehicle.', sign: 'Sign in, or scan your driver card.', signin: 'Sign in',
    c: { known: ['Vehicle is free to use', 'Vehicle is blocked'], home: ['Vehicle is here', 'Vehicle is already out'], card: ['Your card works', 'Your card is lost or switched off'], free: ['You have no other vehicle', 'You still have another vehicle'], service: ['Not in service', 'Vehicle is in service'], active: ['You are allowed to drive', 'You are not allowed to drive'], licence: ['Licence is valid', 'Licence has expired'], class: ['Licence class fits', 'Licence class does not cover this vehicle'], insurance: ['Insured', 'Insurance has expired'], inspection: ['Inspection is valid', 'Inspection has expired'] },
    w: ['Site inspection', 'Material pickup', 'Crew transfer', 'Client visit', 'Parts delivery', 'Other'] },
  tr: { hold: 'Telefonunuzu ön camdaki etikete tutun', card: 'Şimdi sürücü kartınızı okutun', isout: 'sizde görünüyor. İade etmek için kartınızı okutun.', back: 'Baştan başla', ok: 'Bu aracı alabilirsiniz', no: 'Bu aracı almayın', told: 'Saha yöneticisine bildirildi.', other: 'Araç şu anda başka bir sürücüde:', badtag: 'Bu etiket kapalı veya tanınmıyor. Saha yöneticisine haber verin.', warn: 'Bu araç size atanmış değil. Saha yöneticisi bunu görecek.', odo: 'Kilometre', level: 'Yakıt seviyesi (%)', why: 'Kullanım nedeni', hours: 'Kaç saat sonra dönecek?', dmg: 'Hasar var mı? Yoksa boş bırakın', take: 'Aracı al', ret: 'Aracı iade et', gone: 'Araç size teslim edildi', home: 'Araç iade edildi', drive: 'İyi yolculuklar. Dönünce aynı etikete tekrar okutun.', thanks: 'Anahtarı yerine asın. Teşekkürler.', odoerr: 'Kilometre şu değerden düşük olamaz:', fill: 'Kilometreyi ve 0 ile 100 arasında yakıt seviyesini girin', next: 'Sonraki sürücü', me: 'Devam et:', scan: 'Bu ekranı açmak için telefonunuzu araçtaki etikete tutun.', sign: 'Giriş yapın veya sürücü kartınızı okutun.', signin: 'Giriş yap',
    c: { known: ['Araç kullanıma açık', 'Araç bloke edildi'], home: ['Araç yerinde', 'Araç zaten dışarıda'], card: ['Kartınız çalışıyor', 'Kartınız kayıp veya kapalı'], free: ['Üzerinizde başka araç yok', 'Üzerinizde başka bir araç var'], service: ['Serviste değil', 'Araç serviste'], active: ['Araç kullanma izniniz var', 'Araç kullanma izniniz yok'], licence: ['Ehliyet geçerli', 'Ehliyetin süresi dolmuş'], class: ['Ehliyet sınıfı uygun', 'Ehliyet sınıfı bu araç için yeterli değil'], insurance: ['Sigortalı', 'Sigortanın süresi dolmuş'], inspection: ['Muayene geçerli', 'Muayenenin süresi dolmuş'] },
    w: ['Saha denetimi', 'Malzeme alımı', 'Personel transferi', 'Müşteri ziyareti', 'Parça teslimatı', 'Diğer'] }
};
/* A signed-in driver is always themself here. Only sample data, or a manager at the desk, may choose a card from a list. */
const tapMe = () => me?.role === 'driver' ? me.driverId : '', tapAny = () => db.sample || boss() || me?.role === 'site';
const tapVeh = () => (me?.role === 'site' ? myV() : db.vehicles).filter(z => tagsOf(z).some(q => q.kind === 'windscreen')).map(v => [v.id, `${v.plate}, ${model(v)}`]);
function clearTap() { Object.assign(ui.tap, { step: 'idle', vehicleId: '', driverId: '', error: '', other: '', forTag: '' }); }
function tapControls() {
  const t = ui.tap, one = t.step !== 'idle' && t.step !== 'done';
  if (!db.vehicles.length || !db.drivers.length) return '<p class="note amber">Add at least one vehicle and one driver to try this.</p>';
  t.vehicleId ||= (db.vehicles.find(v => tapMe() && v.holderId === tapMe()) || myV().find(v => v.status === 'parked' && v.driverId) || myV()[0] || db.vehicles[0]).id;
  if (tapMe()) t.driverId = tapMe(); else if (!drv(t.driverId)) t.driverId = veh(t.vehicleId)?.holderId || veh(t.vehicleId)?.driverId || myD()[0]?.id;
  return `<div class="sheet pad" style="display:grid;gap:18px"><div class="fields"><label>Vehicle<select id="tapv" data-change="tapPick" data-id="vehicleId">${opts(tapVeh(), t.vehicleId)}</select></label><label>Driver card<select id="tapd" data-change="tapPick" data-id="driverId">${opts(drvOpts(), t.driverId)}</select></label></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn${one ? '' : ' main'}" id="tapA" data-act="tapTag" ${one ? 'disabled' : ''}>${icon('tag')}Tap windscreen tag</button><button class="btn${t.step === 'vehicle' ? ' main' : ''}" id="tapB" data-act="tapCard" ${t.step === 'vehicle' ? '' : 'disabled'}>${icon('user')}Tap driver card</button>${'NDEFReader' in window ? '<button class="btn" data-act="realScan">Scan a real tag</button>' : ''}</div></div>`;
}
function tapScreen(solo) {
  const t = ui.tap, X = TT[t.lang], v = veh(t.vehicleId), d = drv(t.driverId), row = (cls, ic, s) => `<li class="${cls}">${icon(ic)}<span>${s}</span></li>`;
  const who = v && t.step !== 'idle' && t.step !== 'bad' ? `<div>${plate(v, true)}<p class="muted" style="margin-top:6px">${h(model(v))}, ${h(site(v.siteId)?.short)}</p></div>` : '';
  const mine = drv(tapMe()), chip = d ? `<div class="tapwho">${face(d, 'lg')}<b>${h(d.name)}</b></div>` : '';
  const again = `<div class="end"><button class="btn" data-act="tapReset">${X.back}</button></div>`;
  const body = {
    idle: () => `<div class="tapring">${icon('tag')}</div><h2 style="text-align:center">${X.hold}</h2>${solo && !(v && tapAny()) ? `<p style="text-align:center">${X.scan}</p>` : ''}${solo && v && tapAny() ? `<div class="end"><label>Sample vehicle<select id="tapv" data-change="tapPick" data-id="vehicleId">${opts(tapVeh(), t.vehicleId)}</select></label><button class="btn main" data-act="tapTag">${icon('tag')}Tap windscreen tag</button>${'NDEFReader' in window ? '<button class="btn" data-act="realScan">Scan a real tag</button>' : ''}</div>` : ''}`,
    bad: () => `<div class="big-no"><h2>${X.no}</h2><p>${X.badtag}</p></div>${again}`,
    vehicle: () => `${who}${mine ? chip : `<div class="tapring">${icon('user')}</div><h2 style="text-align:center">${X.card}</h2>`}${mine ? `<button class="btn main" data-act="tapCard">${X.me} ${h(mine.name.split(' ')[0])}</button>` : solo && tapAny() ? `<label>Sample card<select id="tapd" data-change="tapPick" data-id="driverId">${opts(drvOpts(), t.driverId)}</select></label><button class="btn main" data-act="tapCard">${icon('user')}Tap driver card</button>` : solo ? `<p style="text-align:center">${X.sign}</p><a class="btn main" href="#/mine">${X.signin}</a>${'NDEFReader' in window ? '<button class="btn" data-act="realScan">Scan a driver card</button>' : ''}` : ''}${again}`,
    blocked: () => `${who}<div class="big-no"><h2>${X.no}</h2><p>${X.told}</p></div>${t.other ? `<p>${X.other} <b>${h(t.other)}</b></p>` : `${chip}<ul class="checks">${checkoutChecks(v, d, true).filter(c => X.c[c.key]).map(c => row(c.ok ? 'yes' : 'no', c.ok ? 'check' : 'x', X.c[c.key][c.ok ? 0 : 1])).join('')}</ul>`}${again}`,
    take: () => `${who}<div class="big-ok"><h2>${X.ok}</h2></div>${chip}${v.driverId !== d.id ? `<p class="small">${X.warn}</p>` : ''}<label>${X.why}<select id="tw">${opts(X.w.map((w, i) => [TT.en.w[i], w]))}</select></label><div class="fields"><label>${X.odo}<input type="number" id="to" value="${v.odo}" inputmode="numeric"></label><label>${X.level}<input type="number" id="tl" value="${v.level}" inputmode="numeric"></label></div><label>${X.hours}<input type="number" id="th" value="8" min="1" max="${maxHours()}" inputmode="numeric"></label><p class="state red" role="alert">${h(t.error)}</p><div class="end"><button class="btn main" data-act="tapTake">${X.take}</button><button class="btn" data-act="tapReset">${X.back}</button></div>`,
    ret: () => `${who}${chip}<div class="fields"><label>${X.odo}<input type="number" id="to" value="${v.odo}" inputmode="numeric"></label><label>${X.level}<input type="number" id="tl" value="${v.level}" inputmode="numeric"></label></div><label>${X.dmg}<input id="tg"></label><p class="state red" role="alert">${h(t.error)}</p><div class="end"><button class="btn main" data-act="tapBack">${X.ret}</button><button class="btn" data-act="tapReset">${X.back}</button></div>`,
    done: () => `${who}<div class="big-ok"><h2>${t.took ? X.gone : X.home}</h2><p>${t.took ? X.drive : X.thanks}</p>${art(v, t.took ? 'go' : 'arrive')}</div><div class="end"><button class="btn" data-act="tapReset">${X.next}</button><a class="btn" href="#/${me ? home() : ''}">${t.lang === 'tr' ? 'Kapat' : 'Close'}</a></div>`
  }[t.step]();
  return `<div class="screen" lang="${t.lang}"><div class="bar">${solo ? `<a class="shut" href="#/${me ? home() : ''}" aria-label="Close">${icon('x')}</a>` : '<span>Tekfen Fleet</span>'}<span class="lang">${['tr', 'en'].map(l => `<button data-act="tapLang" data-id="${l}" aria-pressed="${t.lang === l}">${l.toUpperCase()}</button>`).join('')}</span></div>${body}</div>`;
}
let tapWas = '';
function freshTap() { const s = $('.screen'), k = ui.tap.step + ui.tap.vehicleId; if (!s) return; if (k !== tapWas) { s.classList.add('fresh'); $$('.checks li', s).forEach((e, i) => e.style.setProperty('--i', i)); if (ui.tap.step === 'blocked' || ui.tap.step === 'bad') buzz([60, 50, 60]); else if (ui.tap.step !== 'idle') buzz(25); } tapWas = k; }
function soloTap(id) {
  const t = ui.tap;
  if (id && t.forTag !== id) { t.forTag = id; const g = db.tags.find(x => x.id === id && x.kind === 'windscreen'); if (g) t.vehicleId = g.vehicleId; t.step = g?.state === 'active' ? 'vehicle' : 'bad'; t.driverId = tapMe() || (g && tapAny() ? veh(g.vehicleId)?.holderId || veh(g.vehicleId)?.driverId || db.drivers[0]?.id : ''); }
  if (!id) tapControls();
  return `<div class="solo-screen">${tapScreen(true)}</div>`;
}
actions.tapLang = l => { ui.tap.lang = l; render(); };
actions.tapPick = (k, el) => { if (!tapAny() || (k === 'driverId' && tapMe())) return; ui.tap[k] = el.value; if (k === 'vehicleId') { ui.tap.step = 'idle'; const v = veh(el.value); ui.tap.driverId = tapMe() || v.holderId || v.driverId || ui.tap.driverId; } else if (!['idle', 'vehicle'].includes(ui.tap.step)) ui.tap.step = 'vehicle'; render(); };
actions.tapReset = () => { const id = route().name === 'tap' && route().id; Object.assign(ui.tap, { step: 'idle', error: '', other: '', forTag: '' }); render(); if (id) return; $('#tapA')?.focus(); };
actions.tapTag = () => { const v = veh(ui.tap.vehicleId), g = tagsOf(v).find(x => x.kind === 'windscreen' && x.state === 'active'); if (g) g.lastTap = Date.now(); ui.tap.step = g ? 'vehicle' : 'bad'; render(); };
actions.tapCard = () => {
  const t = ui.tap; if (tapMe()) t.driverId = tapMe(); const v = veh(t.vehicleId), d = drv(t.driverId); t.error = ''; t.other = ''; if (!v || !d) return;
  const card = db.tags.find(x => x.kind === 'card' && x.driverId === d.id && x.state === 'active'); if (card) card.lastTap = Date.now();
  if (v.status === 'out' && v.holderId === d.id) t.step = 'ret';
  else { const no = checkoutChecks(v, d, true).filter(c => c.stop && !c.ok); t.step = no.length ? 'blocked' : 'take'; if (v.status === 'out') t.other = nameOf(v.holderId) || '?'; if (no.length) { logEvent(v.id, d.id, 'edit', 'Checkout refused'); raiseAlert(v, 'refused', `${d.name} tapped it. ${no.map(c => CHECK_TEXT[c.key]).join('. ')}.`, d.id); save(); } }
  render();
};
function tapRead() { const t = ui.tap; if (tapMe()) t.driverId = tapMe(); const v = veh(t.vehicleId), X = TT[t.lang], a = $('#to').value, b = $('#tl').value; t.error = a === '' || b === '' || +b < 0 || +b > 100 ? X.fill : +a < v.odo ? `${X.odoerr} ${num(v.odo)}` : ''; if (t.error) { $('.screen [role=alert]').textContent = t.error; return null; } return { odo: +a, level: +b }; }
const tapSay = e => { ui.tap.error = e; $('.screen [role=alert]').textContent = e; };
actions.tapTake = () => { const t = ui.tap; if (t.step !== 'take') return; const x = tapRead(); if (!x) return; const e = checkOut(veh(t.vehicleId), drv(t.driverId), { ...x, tap: true, purpose: $('#tw').value, hours: Math.max(1, +$('#th').value || 8) }); if (e) return tapSay(e); t.step = 'done'; t.took = true; render(); };
actions.tapBack = () => { const t = ui.tap, v = veh(t.vehicleId); if (t.step !== 'ret') return; if (v.holderId !== t.driverId) return tapSay('This vehicle is not out with you any more.'); const x = tapRead(); if (!x) return; const e = checkIn(v, { ...x, damage: $('#tg').value.trim() }); if (e) return tapSay(e); t.step = 'done'; t.took = false; render(); };
actions.realScan = async () => { try { const r = new NDEFReader(); await r.scan(); toast('Hold the phone to a tag'); r.onreading = e => { for (const c of e.message.records) { const id = new TextDecoder().decode(c.data).split('#/tap/')[1]; if (!id) continue; const g = db.tags.find(x => x.id === id); if (g?.kind === 'card') { if (ui.tap.step !== 'vehicle' || g.state !== 'active' || tapMe()) return toast(g.state === 'active' ? 'Hold the phone to the vehicle tag first' : 'This card is lost or switched off', 'red'); ui.tap.driverId = g.driverId; return actions.tapCard(); } return go('tap/' + id); } toast('This tag has no vehicle link on it', 'red'); }; } catch { toast('Scanning was not allowed. Turn on NFC and allow it for this page.', 'red'); } };

/* ================= Security ================= */
const alertRow = a => { const v = veh(a.vehicleId), r = RULES.find(x => x.id === a.rule); return v ? `<li><span>${plate(v, false, true)}</span><div>${a.state === 'open' ? state(r.tone, r.name) : `<b style="font-weight:600">${h(r.name)}</b>`}<p>${h(a.detail)} <span style="white-space:nowrap">${ago(a.time)}</span></p>${a.state === 'open' && drv(v.holderId) ? `<span style="display:block;margin-top:7px">${person(drv(v.holderId), 'Has it now')}</span>` : ''}${a.state === 'closed' ? `<p>Resolved${a.by ? ' by ' + h(a.by) : ''}: ${h(a.note)}</p>` : ''}</div><div class="acts">${a.state === 'open' && (trip(v) || isAway(v)) ? `<button class="btn" data-act="showOnMap" data-id="${v.id}">Map</button>` : ''}${a.state === 'open' ? `<button class="btn" data-act="closeAlert" data-id="${a.id}">Resolve</button>${r.tone === 'red' && !caseOf(v) ? `<button class="btn red" data-act="reportTheft" data-id="${v.id}">Report stolen</button>` : ''}` : ''}</div></li>` : ''; };
views.security = () => {
  const f = ui.a, L = mineOnly(db.alerts).filter(a => (!f.state || a.state === f.state) && (!f.rule || a.rule === f.rule) && (!f.site || veh(a.vehicleId)?.siteId === f.site)).sort((a, b) => b.time - a.time), C = mineOnly(db.cases).filter(c => !c.closed);
  const lvl = l => myV().filter(v => exposure(v).level === l).length, gap = k => myV().filter(GAPS[k][1]).length;
  return `<header class="head"><h1>Theft alerts</h1><p>What needs checking, stolen vehicles, and the rules that raise an alert.</p><div class="acts"><button class="btn red" data-act="reportTheft">Report a stolen vehicle</button></div></header>
  ${C.map(caseCard).join('')}
  <section id="alerts"><div class="filters">${pick('a.state', 'Alerts', [['open', 'Open'], ['closed', 'Resolved']])}${pick('a.rule', 'Reason', RULES.map(r => [r.id, r.name]), 'Any')}${pick('a.site', 'Site', siteOpts())}</div><div class="scroll">${L.length ? `<ul class="list">${L.map(alertRow).join('')}</ul>` : empty('No alerts here', f.state === 'open' ? 'Every alert has been dealt with.' : 'Change the filters to see others.')}</div></section>
  ${closedCases()}
  ${!db.sample ? '' : `<section class="sec" id="sim"><header><h2>See how the system reacts</h2><p>Pick a vehicle and make something happen to it. This shows what the site manager would see. It uses the same rules as below.</p></header>
    <div class="sheet pad">${myV().length ? `<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end"><label class="small" style="display:grid;gap:3px;font-weight:500">Vehicle<select id="simv">${opts(vehOpts(v => v.status === 'parked'), ui.sim)}</select></label>${[['notap', 'Drive off without a tap'], ['fence', 'Leave the site at night'], ['tracker', 'Pull out the tracker'], ['fueldrop', 'Drain the tank']].map(x => `<button class="btn" data-act="simulate" data-id="${x[0]}">${x[1]}</button>`).join('')}</div>` : '<p class="muted">Add a vehicle first.</p>'}</div></section>`}
  <section class="sec" id="gaps"><header><h2>Protection gaps</h2><p>Theft risk goes up with each missing layer. ${lvl('High')} vehicles are high, ${lvl('Medium')} medium and ${lvl('Low')} low.</p></header>
    <dl class="stats">${Object.entries(GAPS).map(([k, g]) => `<div><dt>${g[0]}</dt><dd>${gap(k)}</dd><button class="btn bare" style="padding:0" data-act="showGap" data-id="${k}">Show vehicles</button></div>`).join('')}</dl></section>
  <section class="sec" id="rules"><header><h2>Alert rules</h2><p>Lateness, expired papers, refused taps and fuel or distance that does not add up are checked already. The others start working when trackers and fuel sensors are connected. Only the fleet manager can change these. Alerts appear on this screen; sending them to phones is a next step.</p></header><div class="sheet"><ul class="list">${RULES.map(r => { const s = db.rules[r.id]; return `<li style="grid-template-columns:auto minmax(0,1fr) auto">${boss() ? `<input type="checkbox" id="r-${r.id}" data-change="ruleOn" data-id="${r.id}" ${s.on ? 'checked' : ''}>` : state(s.on ? 'ok' : 'red', s.on ? 'On' : 'Off')}<div><label for="r-${r.id}"><b style="font-weight:600">${r.name}</b></label><p>${r.why} ${r.does}</p><p class="small">Needs: ${r.needs}</p></div>${r.unit && !boss() ? `<span class="small">${s.value} ${r.unit}</span>` : r.unit ? `<label class="small" style="display:flex;gap:8px;align-items:center"><input type="number" id="rv-${r.id}" style="width:76px" min="1" max="500" value="${s.value}" data-change="ruleVal" data-id="${r.id}">${r.unit}</label>` : '<span></span>'}</li>`; }).join('')}</ul></div></section>`;
};
const closedCases = () => { const L = mineOnly(db.cases).filter(c => c.closed); return L.length ? `<section class="sec" id="oldcases"><header><h2>Closed theft cases</h2></header><div class="sheet"><ul class="list">${L.map(c => `<li><span>${veh(c.vehicleId) ? plate(veh(c.vehicleId), false, true) : ''}</span><div><b>${OUTCOME[c.outcome] || 'Closed'}</b><p>${h(c.note || 'No note')}</p><p class="small">Opened ${dayTime(c.opened)}${c.by ? ' by ' + h(c.by) : ''}, closed ${dayTime(c.closed)}${c.closedBy ? ' by ' + h(c.closedBy) : ''}. ${Object.keys(c.steps).length} of ${CASE_STEPS.length} steps done${c.ref ? ', police report ' + h(c.ref) : ''}.</p></div><span></span></li>`).join('')}</ul></div></section>` : ''; };
function caseCard(c) {
  const v = veh(c.vehicleId), n = CASE_STEPS.filter(s => c.steps[s[0]]).length;
  return `<section class="sheet" style="border:2px solid var(--red);margin-bottom:24px"><div class="pad" style="padding-bottom:8px"><div class="hero" style="margin:0">${plate(v, true, true)}${drv(c.lastDriver) ? face(drv(c.lastDriver), 'lg') : ''}<div><h2>Theft case, ${n} of ${CASE_STEPS.length} steps done</h2><p class="muted">Opened ${dayTime(c.opened)}. Last seen: ${h(c.where)}. Last driver: ${h(nameOf(c.lastDriver) || 'unknown')}.</p></div><div class="acts"><a class="btn" href="#/sheet/${v.id}">Vehicle sheet</a><button class="btn" data-act="closeCase" data-id="${c.id}">Close case</button></div></div></div>
  <ol class="list">${CASE_STEPS.map(s => `<li><input type="checkbox" id="c-${c.id}-${s[0]}" data-change="caseStep" data-id="${c.id}" data-k="${s[0]}" ${c.steps[s[0]] ? 'checked' : ''}><div><label for="c-${c.id}-${s[0]}"><b style="font-weight:600">${s[1]}</b></label><p>${s[0] === 'starter' && !v.starterLock ? 'This vehicle has no starter lock, so this step does not apply.' : s[2]}</p></div><span class="muted small">${s[0] === 'report' ? `<label>Report number <input id="ref-${c.id}" value="${h(c.ref)}" data-change="caseRef" data-id="${c.id}" style="width:150px"></label>` : c.steps[s[0]] ? dayTime(c.steps[s[0]]) : ''}</span></li>`).join('')}</ol></section>`;
}
actions.ruleOn = (id, el) => { db.rules[id].on = el.checked; logEvent(null, null, 'edit', `Alert rule “${RULES.find(r => r.id === id).name}” switched ${el.checked ? 'on' : 'off'}`); save(); toast(`Rule ${el.checked ? 'on' : 'off'}`); };
actions.ruleVal = (id, el) => { logEvent(null, null, 'edit', `Limit for “${RULES.find(r => r.id === id).name}”: ${db.rules[id].value} to ${el.value}`); db.rules[id].value = Math.min(500, Math.max(1, +el.value || RULES.find(r => r.id === id).value)); save(); render(); toast('Limit saved'); };
actions.showGap = k => { ui.v = { ...blankV(), gap: k }; go('vehicles'); };
actions.caseStep = (id, el) => { const c = db.cases.find(x => x.id === id); if (el.checked) c.steps[el.dataset.k] = Date.now(); else delete c.steps[el.dataset.k]; logEvent(c.vehicleId, null, 'edit', `Theft case: “${CASE_STEPS.find(s => s[0] === el.dataset.k)[1]}” ${el.checked ? 'done' : 'unticked'}`); save(); render(); };
actions.caseRef = (id, el) => { const c = db.cases.find(x => x.id === id); c.ref = el.value.trim(); if (c.ref) c.steps.report ||= Date.now(); save(); render(); };
actions.simulate = rule => {
  if (!db.sample) return;
  const v = veh($('#simv').value); ui.sim = v?.id; if (!v) return toast('No parked vehicle to try this on.', 'red');
  const r = RULES.find(x => x.id === rule), s = site(v.siteId), set = db.rules[rule];
  if (!set.on) return toast(`“${r.name}” is switched off, so nobody would have been told.`, 'red');
  if (rule !== 'fueldrop' && !v.tracker) return toast(`${v.plate} has no tracker, so the system cannot see this. That is the gap to close first.`, 'red');
  let text;
  if (rule === 'notap' || rule === 'fence') { Object.assign(v, { status: 'alert', holderId: null, since: Date.now() }, simRoute(v)); text = rule === 'notap' ? `Engine started at ${s.short} with no driver card. Now ${num(kmFromSite(v))} km from the site.` : `Crossed the ${s.short} boundary outside ${s.open} to ${s.close}.`; }
  if (rule === 'tracker') { Object.assign(v, { status: 'alert', since: Date.now() }); text = v.backup ? `Main tracker stopped. The hidden backup still shows the vehicle at ${s.short}.` : `Main tracker stopped. There is no backup, so the last position is ${s.short}.`; }
  if (rule === 'fueldrop') { const L = Math.round(v.tank * v.level / 100 * 0.6); if (L < set.value) return toast(`Only ${L} litres would go, which is under the ${set.value} litre limit. No alert.`); v.level = Math.max(0, Math.round(v.level - L / v.tank * 100)); text = `Level fell by ${L} litres with the engine off.`; }
  db.alerts.push({ id: uid('a'), vehicleId: v.id, rule, time: Date.now(), state: 'open', detail: text, note: '' }); logEvent(v.id, null, 'alert', r.name); save(); ui.a = { site: '', rule: '', state: 'open' }; render(); scrollTo(0, 0); toast(`${v.plate}: ${r.name}`, 'red');
};
const MOVES = ['notap', 'fence', 'tracker'];
actions.closeAlert = id => {
  const a = db.alerts.find(x => x.id === id), v = veh(a.vehicleId), moving = v.status === 'alert' && MOVES.includes(a.rule), late = a.rule === 'late' && ['out', 'service'].includes(v.status), far = v.tracker && isAway(v);
  form({ title: `Resolve alert for ${v.plate}`, intro: a.detail, submit: 'Resolve', fields: [
    { name: 'out', label: 'What happened?', required: true, full: true, any: 'Choose one', options: moving ? [['driver', 'A known driver has it and forgot to tap'], ['back', 'It is back at the site'], ['theft', 'It may be stolen']] : late ? [['more', 'The driver needs more time'], ['theft', 'It may be stolen']] : [['ok', 'Checked, nothing wrong'], ['fixed', 'Found a problem and fixed it'], ['theft', 'It may be stolen']],
      check: (x, all) => x === 'back' && far ? `The tracker shows it ${num(kmFromSite(v))} km from ${site(v.siteId).short}` : x === 'driver' && !all.d ? 'Choose the driver below' : x === 'driver' ? blockers(v, drv(all.d), ['known']) : '' },
    ...(moving ? [{ name: 'd', label: 'Driver', options: drvOpts(d => d.active), any: 'Choose if a driver has it', value: '', full: true }] : []), ...(late ? [{ name: 'h', label: 'New return time, hours from now', type: 'number', min: 1, max: 72, value: 4, required: true, full: true }] : []),
    { name: 'note', label: 'What did you check, and with whom?', required: true, full: true }],
    run: x => {
      if (x.out === 'theft') return actions.reportTheft(v.id);
      const w = { driver: `${drv(x.d)?.name} had the vehicle`, back: 'Vehicle is back at the site', ok: 'Nothing wrong', fixed: 'Problem fixed', more: `New return time in ${x.h} h` }[x.out];
      if (x.out === 'driver') { const e = checkOut(v, drv(x.d), { hours: 8, purpose: '', skip: ['known'] }); if (e) return toast(e, 'red'); }
      if (x.out === 'back') { const s = site(v.siteId); Object.assign(v, { status: 'parked', since: Date.now(), lat: s.lat, lon: s.lon }); delete v.route; }
      if (x.out === 'more') v.due = Date.now() + x.h * HOUR;
      (moving ? openAlerts(v).filter(y => MOVES.includes(y.rule)) : [a]).forEach(y => Object.assign(y, { state: 'closed', closed: Date.now(), by: me?.name || '', note: w + '. ' + x.note }));
      logEvent(v.id, x.d || null, 'edit', `Alert resolved: ${w}. ${x.note}`); save(); render(); toast('Alert resolved');
    } });
};
actions.reportTheft = id => { if (!db.vehicles.length) return toast('Add a vehicle first.', 'red'); const v0 = veh(id); form({ title: v0 ? `Report ${v0.plate} stolen` : 'Report a stolen vehicle', intro: 'This opens a case with the steps to follow, marks the plate red everywhere and blocks checkouts. It does not contact the police. Call 112 yourself.', submit: 'Open theft case', fields: [
  ...(v0 ? [] : [{ name: 'v', label: 'Vehicle', options: vehOpts(v => !caseOf(v)), any: 'Choose a vehicle', required: true, full: true }]), { name: 'where', label: 'Last seen at', value: v0 ? (isAway(v0) ? `${num(kmFromSite(v0))} km from ${site(v0.siteId).short}` : site(v0.siteId).name) : '', required: true, full: true }],
  run: x => {
    const v = v0 || veh(x.v), last = v.holderId || db.events.filter(e => e.vehicleId === v.id && e.driverId).sort((a, b) => b.time - a.time)[0]?.driverId || null, open = db.alerts.filter(a => a.vehicleId === v.id && a.state === 'open');
    db.cases.unshift({ id: uid('c'), vehicleId: v.id, opened: Date.now(), by: me?.name || '', where: x.where, lastDriver: last, steps: {}, ref: '', closed: null, alerts: open.map(a => a.id), before: { status: v.status, holderId: v.holderId, due: v.due, since: v.since } });
    open.forEach(a => Object.assign(a, { state: 'closed', closed: Date.now(), by: me?.name || '', note: 'Moved to a theft case' })); Object.assign(v, { status: 'stolen', holderId: null, since: Date.now(), due: null }); logEvent(v.id, null, 'stolen', 'Reported stolen'); save();
    if (me?.role === 'driver') { render(); return toast('Reported. Call 112 and your site manager now.', 'red'); } go('security'); toast('Theft case opened. Start with the first step.', 'red');
  } }); };
const OUTCOME = { found: 'Recovered', mistake: 'Not a theft', lost: 'Not found' };
actions.closeCase = id => { const c = db.cases.find(x => x.id === id), v = veh(c.vehicleId); form({ title: `Close the case for ${v.plate}`, submit: 'Close case', intro: boss() ? '' : 'Only the fleet manager can close a case as a mistake or as not found.', fields: [{ name: 'o', label: 'Outcome', options: [['found', 'Recovered, back at the site'], ...(boss() ? [['mistake', 'It was not a theft'], ['lost', 'Not found']] : [])], any: 'Choose one', required: true, full: true }, { name: 'note', label: 'What happened?', required: true, full: true }], run: x => {
  const far = v.tracker && isAway(v) ? `, tracker last showed it ${num(kmFromSite(v))} km away` : ''; Object.assign(c, { closed: Date.now(), closedBy: me?.name || '', outcome: x.o, note: x.note });
  if (x.o === 'found') freeVehicle(v, `Recovered after theft${far}`);
  else if (x.o === 'mistake') { const b = c.before || { status: 'parked' }; if (b.status === 'out' && db.vehicles.some(y => y !== v && y.holderId === b.holderId)) b.status = 'parked'; Object.assign(v, b); if (v.status !== 'out') v.holderId = null; (c.alerts || []).forEach(k => { const a = db.alerts.find(y => y.id === k); if (a) Object.assign(a, { state: 'open', closed: null, note: '' }); }); logEvent(v.id, null, 'edit', 'Theft report withdrawn. Earlier alerts are open again'); }
  else logEvent(v.id, null, 'edit', 'Case closed, vehicle not found');
  save(); render(); toast('Case closed'); } }); };
function freeVehicle(v, text) { const s = site(v.siteId); Object.assign(v, { status: 'parked', holderId: null, since: Date.now(), lat: s.lat, lon: s.lon }); delete v.route; logEvent(v.id, null, 'in', text); }
actions.recovered = id => { freeVehicle(veh(id), 'Recovered after theft'); save(); render(); toast('Vehicle is back in the fleet'); };
views.sheet = id => {
  const v = veh(id); if (!v || !inScope(v)) return views.vehicles(id || 'none');
  const c = db.cases.find(x => x.vehicleId === id), ev = db.events.filter(e => e.vehicleId === id).sort((a, b) => b.time - a.time).slice(0, 15), last = ev.find(e => e.driverId);
  return `<header class="head"><h1>Vehicle sheet, ${h(v.plate)}</h1><p>Prepared ${dayTime(Date.now())}${db.sample ? ' from sample data' : ''}.</p><div class="acts"><a class="btn" href="#/vehicles/${id}">Back to vehicle</a><button class="btn main" data-act="print">${icon('print')}Print</button></div></header>
  <div class="sheet pad"><div style="margin-bottom:18px">${plate(v, true)}</div><dl class="facts">${[['Vehicle', h(model(v))], ['Year', v.year], ['Colour', h(v.colour || 'Not set')], ['Type', h(v.type)], ['VIN', h(v.vin || 'Not set')], ['Odometer', num(v.odo) + ' km'], ['Home site', h(site(v.siteId)?.name)], ['Status', STATUS[v.status].label], ['Last position', `${posOf(v).lat.toFixed(4)}, ${posOf(v).lon.toFixed(4)}`], ['Last driver', h(nameOf(last?.driverId) || 'Unknown')], ['Tags', h(tagsOf(v).filter(t => t.kind !== 'hidden').map(t => t.id).join(', ') || 'None')], ['Insured until', day(v.insurance)], ...(c ? [['Theft reported', dayTime(c.opened)], ['Last seen', h(c.where)], ['Police report', h(c.ref || 'Not recorded')]] : [])].map(([k, y]) => `<div><dt>${k}</dt><dd>${y}</dd></div>`).join('')}</dl></div>
  <section class="sec"><h2 style="margin-bottom:12px">Latest events</h2><div class="sheet pad"><ul class="line">${ev.map(e => evRow(e)).join('')}</ul></div></section>`;
};
actions.printSheet = id => go('sheet/' + id); actions.print = () => print();

/* ================= Costs and savings ================= */
function calcOut() {
  const c = db.calc, V = db.vehicles, n = V.length, avg = n ? V.reduce((s, v) => s + (v.value || 0), 0) / n : 0;
  const year = db.fuel.filter(f => f.time > Date.now() - 90 * DAY).reduce((s, f) => s + f.cost, 0) / 90 * 365;
  const theft = c.thefts * avg * c.cut / 100, fuel = year * c.fuelLoss / 100 * c.fuelCut / 100, once = n * (c.tag * 2 + c.tracker + c.backup + c.lock + c.fit) + db.drivers.length * c.card, run = n * c.monthly * 12, net = theft + fuel - once - run, m = theft + fuel - run;
  return `<dl class="stats"><div><dt>Theft losses avoided</dt><dd>${liraShort(theft)}<small>a year: ${num(c.thefts, 1)} thefts, average value ${liraShort(avg)}, ${c.cut}% fewer</small></dd></div><div><dt>Fuel saved</dt><dd>${liraShort(fuel)}<small>a year: ${c.fuelLoss}% lost of ${liraShort(year)} spent, ${c.fuelCut}% of it stopped</small></dd></div><div><dt>Cost to fit the fleet</dt><dd>${liraShort(once)}<small>once, then ${liraShort(run)} a year</small></dd></div><div><dt>First-year result</dt><dd>${net < 0 ? '−' : ''}${liraShort(Math.abs(net))}<small>${m > 0 ? `pays back in ${num(once / m * 12, 1)} months` : 'does not pay back with these numbers'}</small></dd></div></dl>`;
}
views.savings = () => {
  const c = db.calc, F = db.fuel.filter(f => f.time > Date.now() - 90 * DAY);
  const by = db.sites.map(s => { const ids = new Set(db.vehicles.filter(v => v.siteId === s.id).map(v => v.id)), r = F.filter(f => ids.has(f.vehicleId)); return { label: s.short, value: r.reduce((a, f) => a + f.cost, 0), tip: `${num(r.reduce((a, f) => a + f.litres, 0))} L, ${plural(ids.size, 'vehicle')}` }; }).sort((a, b) => b.value - a.value);
  const idle = db.vehicles.map(v => ({ v, km: km90(v) })).filter(x => fillsOf(x.v).length > 1 && x.km < (x.v.type === 'Truck' ? 5000 : 1800)).sort((a, b) => a.km - b.km);
  const inp = (k, l, u) => `<label>${l}<input type="number" min="0" ${u === '%' ? 'max="100"' : ''} step="any" data-calc="${k}" id="k-${k}" value="${c[k]}"></label>`;
  return `<header class="head"><h1>Savings</h1><p>Where the money goes now, and what protection could return.</p></header>
  <section id="calc"><header style="margin-bottom:12px"><h2>What this could save</h2><p class="muted">The numbers below are placeholders. Replace them with your own losses and supplier quotes, and the result updates. Insurance payouts are not counted.</p></header>
    <div id="calcout">${calcOut()}</div><div class="cols" style="margin-top:20px"><div class="sheet pad"><h3 style="margin-bottom:10px">Your losses</h3><div class="calc">${inp('thefts', 'Vehicles stolen per year')}${inp('cut', 'Thefts prevented or recovered (%)', '%')}${inp('fuelLoss', 'Fuel lost to misuse (%)', '%')}${inp('fuelCut', 'Share of that stopped (%)', '%')}</div></div>
    <div class="sheet pad"><h3 style="margin-bottom:10px">Prices (₺)</h3><div class="calc">${inp('tag', 'NFC tag, two per vehicle')}${inp('card', 'Driver card')}${inp('tracker', 'GPS tracker')}${inp('backup', 'Hidden backup tracker')}${inp('lock', 'Starter lock')}${inp('fit', 'Fitting per vehicle')}${inp('monthly', 'SIM and service per month')}</div></div></div></section>
  <div class="cols sec"><section class="sheet pad"><h2>Fuel cost by site</h2><p class="muted" style="margin-bottom:10px">Last 90 days</p>${hbars(by, liraShort)}</section>
  <section class="sheet pad" id="idle"><h2>Hardly used vehicles</h2><p class="muted" style="margin-bottom:10px">Under 1,800 km in 90 days (trucks under 5,000 km). Move them to a busier site, or stop paying for them.</p>${idle.length ? `<table><tbody>${idle.map(x => `<tr><td style="padding-left:0">${plate(x.v, false, true)}</td><td>${h(model(x.v))}<small>${h(site(x.v.siteId)?.short)}</small></td><td class="r" style="padding-right:0">${num(x.km)} km</td></tr>`).join('')}</tbody></table>` : '<p>Every vehicle with fuel records is well used.</p>'}</section></div>`;
};
document.addEventListener('input', e => { const k = e.target.dataset?.calc; if (!k) return; const max = +e.target.max || 1e9; db.calc[k] = Math.min(max, Math.max(0, +e.target.value || 0)); save(); paint($('#calcout'), calcOut()); });

/* ================= What we can do ================= */
const CAN = [
  ['now', 'Vehicle and driver records', 'Plate, model, VIN, colour, driver, site, papers and history in one place.'], ['now', 'Tap to take, tap to return', 'Licence, insurance and permission are checked before the key leaves the hook.'], ['now', 'Fuel checks', 'Finds fills larger than the tank, unusual use and fills without a driver.'],
  ['now', 'Theft case steps', 'The same six steps every time, with a printed sheet for the police and insurer.'], ['now', 'Import and export', 'Bring in the Excel list you have. Take filtered lists out.'], ['now', 'Under-used vehicles', 'Shows what to move, share or hand back.'], ['now', 'Renewal queue', 'Insurance, inspection, service and licences, soonest first.'],
  ['kit', 'Live position', 'A wired tracker for each vehicle, plus a hidden one with its own battery.'], ['kit', 'Starter lock', 'Blocks the next engine start from the office. Never acts on a moving vehicle.'], ['kit', 'Fuel level readings', 'From the vehicle’s own data port or a tank sensor. Trucks gain the most.'], ['kit', 'Electronic key cabinet', 'Releases one key, only after a valid tap.'], ['kit', 'Site pump control', 'The pump runs only after a vehicle tag and driver card are tapped.'], ['kit', 'Gate plate cameras', 'Opens for known plates and warns when a red plate reaches any site.'], ['kit', 'Tags on tools and generators', 'The same tap for welders, compressors and other things that go missing.'], ['kit', 'Driving style and crash alerts', 'Harsh braking, speeding and impacts, taken from the tracker.'],
  ['link', 'Fuel card import', 'Card transactions arrive by themselves, with no typing.'], ['link', 'SMS, email and WhatsApp alerts', 'The right manager gets the alert on their phone.'], ['link', 'Company sign-in and roles', 'Drivers, site managers, fleet office and auditors each see their part.'], ['link', 'Fines and motorway tolls', 'Matched to whoever had the vehicle at that time.'], ['link', 'Booking ahead', 'Reserve a vehicle for tomorrow and see clashes.'], ['link', 'Damage photos', 'Four photos at checkout and return, kept with the trip.'], ['link', 'Accounting and HR links', 'Costs go to the right project. Leavers lose access the same day.'], ['link', 'Monthly report', 'Losses, fuel, use and open risks per site, sent as a PDF.']
];
const CAN_K = { now: 'Works in this version', kit: 'Needs equipment', link: 'Next software steps' };
views.plan = () => `<header class="head"><h1>What we can do for the fleet</h1><p>A theft gets harder with each layer, and fuel losses show up as soon as every litre has a name. This is the order we suggest.</p></header>
  <ol class="phases" id="phases">${[['1. Know the fleet', 'About 2 weeks', ['Import every vehicle and driver', 'Check papers and photos', 'Name one owner per site', 'Agree who is told about alerts']], ['2. Tag it', 'About 3 weeks', ['Windscreen and key tags', 'A card for each driver', 'Start with Ceyhan as the trial site', 'Train guards and drivers in Turkish']], ['3. Track and lock it', 'About 6 weeks', ['Trackers in high-exposure vehicles first', 'Hidden backup and starter lock', 'Site boundaries and night rules', 'Run one theft drill per site']], ['4. Save with it', 'Ongoing', ['Fuel card and pump data', 'Move or return idle vehicles', 'Monthly report per site', 'Extend tags to tools and generators']]].map(p => `<li><h2>${p[0]}</h2><p class="muted">${p[1]}</p><ul>${p[2].map(x => `<li>${x}</li>`).join('')}</ul></li>`).join('')}</ol>
  <p class="small muted" style="margin-top:8px">The times are our first estimate and depend on vehicle access and supplier delivery.</p>
  <section class="sec"><header><h2>Four layers against theft</h2></header><div class="scroll solo"><table class="layers"><thead><tr><th>Layer</th><th>Stops or shows</th><th>Weak point</th><th>Covered by</th></tr></thead><tbody>${[['Tap to take', 'Use by someone who is not allowed, and vehicles with no known driver', 'Cannot locate a vehicle', 'The tracker'], ['Wired tracker', 'Live position, movement at night', 'Can be found and unplugged, or jammed', 'The hidden backup and the power-loss alert'], ['Hidden backup tracker', 'Position after the first tracker is gone', 'Reports less often to save its battery', 'Used only once an alert is open'], ['Starter lock', 'A second engine start', 'Does nothing while the engine runs', 'Position shared with the police']].map(r => `<tr><td><b style="font-weight:600">${r[0]}</b></td>${r.slice(1).map((x, i) => `<td data-l="${['Stops or shows', 'Weak point', 'Covered by'][i]}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
  <section class="sec" id="can"><header><h2>Everything the system can grow into</h2></header><div class="views" role="group" aria-label="Filter">${[['', 'All'], ...Object.entries(CAN_K)].map(([k, l]) => `<button class="pill" id="cn-${k || 'all'}" data-act="canShow" data-id="${k}" aria-pressed="${ui.can === k}">${l}</button>`).join('')}</div>
    <ul class="can">${CAN.filter(c => !ui.can || c[0] === ui.can).map(c => `<li><h3>${c[1]}</h3><p>${c[2]}</p><p class="small">${state({ now: 'ok', kit: 'grey', link: 'blue' }[c[0]], CAN_K[c[0]], { now: 'check', kit: 'wrench', link: 'plus' }[c[0]])}</p></li>`).join('')}</ul></section>
  <div class="cols sec"><section class="sheet pad"><h2>Fair to drivers</h2><ul class="checks" style="margin-top:8px">${['Tell drivers in writing what is recorded and why, before the first tracker goes in. Location is personal data under KVKK.', 'Do not follow private trips. Switch position off outside working hours if private use is allowed.', 'Keep position history only as long as it is needed, then delete it.', 'Ask your legal team about the rules in Azerbaijan and Kazakhstan, which differ.'].map(x => `<li class="yes">${icon('check')}<span>${x}</span></li>`).join('')}</ul></section>
  <section class="sheet pad"><h2>What we need from Tekfen</h2><ul class="checks" style="margin-top:8px">${['The current vehicle and driver list, in any Excel format', 'Theft and fuel loss figures for the last two years', 'The fuel card provider and which sites have their own pump', 'One contact per site, and who answers the phone at night', 'The IT team’s rules for hosting and company sign-in'].map(x => `<li>${icon('file')}<span>${x}</span></li>`).join('')}</ul></section></div>`;
actions.canShow = k => { ui.can = k; render(); };

/* ================= Data: start own, back up, restore ================= */
function wipeSample() { for (const k of ['vehicles', 'drivers', 'fuel', 'tags', 'events', 'alerts', 'cases', 'views', 'archive']) db[k] = []; db.gone = {}; db.sample = false; db.users = db.users.filter(u => !u.demo); ui.v = blankV(); ui.sel.clear(); clearTap(); Object.assign(ui.map, { sel: '', q: '', stat: '', site: null }); }
actions.startOwn = () => ask({ title: 'Start with your own fleet?', text: 'All sample vehicles, drivers, fuel records and tags are removed. The five sites stay, and you can edit them on the map. You can bring the sample data back later.', yes: 'Remove sample data', red: true, run: () => { if (me?.demo) return setTimeout(() => actions.addUser(true), 400); wipeSample(); save(); go('board'); toast('Ready for your fleet'); } });
actions.reseed = () => ask({ title: 'Go back to sample data?', text: 'Everything you entered is replaced. Back up your data first if you want to keep it.', yes: 'Replace with sample data', red: true, run: () => { localStorage.removeItem(STORE); db = seedDb(); db.users = sampleUsers(); if (me && !db.users.some(u => u.id === me.id)) { me = db.users[0]; remember(me.id); } clearTap(); go('board'); toast('Sample data is back'); } });
actions.yourData = () => {
  const d = dialog(`<div class="in"><h2>Your data</h2><p>Everything you enter is kept in this browser on this device. Other people do not see it. Back it up to a file to keep it safe or move it to another computer.</p><label style="display:grid;gap:4px;font-weight:500">Restore from a backup file<input type="file" id="rst" accept=".json,application/json"></label><p id="rste" role="alert" style="color:var(--red)"></p><div class="dlg-acts"><button class="btn" data-close="1">Close</button>${db.touched ? '<button class="btn" id="rsd">Reset to sample data</button>' : ''}<button class="btn main" id="bkp">Back up to a file</button></div></div>`);
  $('#bkp', d).onclick = () => { download(`tekfen-fleet-${isoDay(Date.now())}.json`, JSON.stringify(db), 'application/json'); toast('Backup saved to your downloads'); };
  if ($('#rsd', d)) $('#rsd', d).onclick = () => { d.close(); actions.reseed(); };
  $('#rst', d).onchange = async e => { try { let x = null; try { x = JSON.parse(await e.target.files[0].text()); } catch { /* not JSON */ } const bad = backupFault(x); if (bad) { $('#rste', d).textContent = bad; return; } d.close(); ask({ title: 'Restore this backup?', text: `It holds ${plural(x.vehicles.length, 'vehicle')} and ${plural(x.drivers.length, 'driver')}. It replaces what you see now.`, yes: 'Restore', red: true, run: () => { const rev = db.rev; db = mend(x); db.rev = rev; runRules(); if (!db.users.some(u => u.id === me?.id)) return save(), actions.signOut(); me = db.users.find(u => u.id === me.id); save(); go('board'); toast('Backup restored'); } }); } catch { $('#rste', d).textContent = 'The file could not be read.'; } };
};

/* ================= Search everywhere ================= */
function drawHits() {
  const q = fold($('#find').value), box = $('#hits'); if (!q) { box.hidden = true; return; }
  const V = myV().filter(v => fold([v.plate, model(v), v.vin].join(' ')).includes(q)).slice(0, 5), D = myD().filter(d => fold(d.name).includes(q)).slice(0, 4), T = mineOnly(db.tags).filter(t => fold(t.id).includes(q)).slice(0, 3);
  paint(box, V.map(v => `<li><a href="#/vehicles/${v.id}">${plate(v)}<span>${h(model(v))}</span></a></li>`).join('') + D.map(d => `<li><a href="#/drivers/${d.id}">${face(d, 'md')}${h(d.name)}</a></li>`).join('') + T.map(t => `<li><a href="#/${t.driverId ? 'drivers/' + t.driverId : 'vehicles/' + t.vehicleId}">${h(t.id)} <span class="muted">${TAG_KINDS[t.kind]}, ${h(veh(t.vehicleId)?.plate || drv(t.driverId)?.name)}</span></a></li>`).join('') || '<li class="none">Nothing found. Try part of a plate or a name.</li>');
  box.hidden = false;
}

/* ================= Tour ================= */
const TOUR = [
  ['board', '#quick', 'The four everyday jobs', 'Give a vehicle to a driver, take it back, add fuel, or report one stolen. Each opens a short form.'],
  ['board', '#status', 'The whole fleet in four numbers', 'What is on the road, at its site, in service, or needs checking. Press a number to see those vehicles.'],
  ['board', '#attention', 'What needs you now', 'Most serious first. See it on the map, resolve it with a note, or report the vehicle stolen.'],
  ['map', '#mapwrap', 'The live map', 'Real streets, with each driver’s face where their vehicle is. Pick one to see speed, road, fuel and return time, or press Follow.'],
  ['drivers', 'main .pcard', 'Every driver, with a photo', 'Who they are, what they have now, and whether their licence is valid. Upload your own staff photos under Edit.'],
  ['vehicles', '#vfilters', 'Find any vehicle', 'Search by plate, driver, tag or VIN. Site and status are here, and “More filters” holds the other six.'],
  ['vehicles/v15', '#vhero', 'One page per vehicle', 'Driver, fuel, papers, tags and history. Check it out, return it, edit it or report it stolen from here.'],
  ['vehicles/v15', '#protection', 'How well it is protected', 'Each missing layer raises the theft risk. Mark a layer as fitted when the work is done.'],
  ['fuel', '#fuelrows', 'Every litre is checked', 'Each fill-up is compared with the tank size, the distance and the driver’s tap. Anything odd is flagged with the reason.'],
  ['tags', '#bench', 'Tap to take a vehicle', 'This is the driver’s phone. Tap the windscreen tag, then the driver card. Expired papers, lost cards and drivers who still have another vehicle are refused.'],
  ['tags', '#spots', 'Where the tags go', 'Five places, each with its own job. Select one to see what it does and which type to buy.'],
  ['security', '#sim,#rules', 'Try a theft', 'Make a vehicle drive off without a tap and watch the alert appear. Then open a theft case and follow its steps.'],
  ['security', '#gaps', 'Close the gaps', 'See how many vehicles have no tracker, tag or starter lock, and open the list.'],
  ['papers', 'main .filters', 'Nothing expires unnoticed', 'Insurance, inspection, service and licences in one queue.'],
  ['savings', '#calc', 'What it could save', 'Put in your own losses and prices. The result updates as you type.'],
  ['plan', '#phases', 'How we would roll it out', 'Four phases, starting with the vehicle list you already have. Below is everything the system can grow into.']
];
let tourAt = -1;
function drawTour() {
  const box = $('#tour'); if (tourAt < 0) { box.hidden = true; box.replaceChildren(); return; }
  const [r, sel, title, text] = TOUR[tourAt], want = r === 'vehicles/v15' && !veh('v15') ? (db.vehicles[0] ? 'vehicles/' + db.vehicles[0].id : 'vehicles') : r;
  if (location.hash !== '#/' + want) { location.hash = '#/' + want; return; }
  const el = $(sel), first = box.hidden; box.hidden = false;
  if (first || !$('.say', box)) paint(box, '<div class="hole"></div><div class="say" role="dialog" aria-modal="true" aria-labelledby="tt" tabindex="-1"></div>');
  paint($('.say', box), `<h2 id="tt">${title}</h2><p>${text}</p><div class="steps"><i style="width:${(tourAt + 1) / TOUR.length * 100}%"></i></div><div class="dlg-acts"><span>${tourAt + 1} of ${TOUR.length}</span><button class="btn bare" data-act="tourEnd">Leave tour</button>${tourAt ? '<button class="btn" data-act="tourBack">Back</button>' : ''}<button class="btn main" data-act="tourNext">${tourAt === TOUR.length - 1 ? 'Finish' : 'Next'}</button></div>`);
  const top = 72;
  if (el) { const r0 = el.getBoundingClientRect(); scrollBy(0, r0.height > innerHeight * 0.55 ? r0.top - top - 16 : r0.top - (phone() ? top + 16 : innerHeight * 0.22)); }
  placeTour(el); $('.say', box).focus({ preventScroll: true });
}
function placeTour(el) {
  const hole = $('#tour .hole'), say = $('#tour .say'); if (!hole) return;
  const r = el?.getBoundingClientRect() || { left: innerWidth / 2, top: innerHeight / 2, right: innerWidth / 2, bottom: innerHeight / 2 };
  const a = { l: Math.max(6, r.left - 8), t: Math.max(6, r.top - 8), r: Math.min(innerWidth - 6, r.right + 8), b: Math.min(innerHeight - 6, r.bottom + 8) };
  const W = say.offsetWidth, H = say.offsetHeight;
  if (phone()) a.b = Math.max(a.t + 60, Math.min(a.b, innerHeight - H - 28));
  Object.assign(hole.style, { left: a.l + 'px', top: a.t + 'px', width: a.r - a.l + 'px', height: Math.max(0, a.b - a.t) + 'px' });
  const y = innerHeight - a.b >= H + 24 ? a.b + 14 : a.t >= H + 24 ? a.t - H - 14 : innerHeight - H - 18;
  say.style.top = Math.max(12, y) + 'px'; say.style.left = Math.max(12, Math.min(innerWidth - W - 12, y === innerHeight - H - 18 ? innerWidth - W - 24 : a.l)) + 'px';
}
actions.tour = () => { ui.v = blankV(); Object.assign(ui.map, homeView(), { status: '', site: null, sel: '', q: '', stat: '', follow: false, list: false }); mapSeen = ''; tourAt = 0; drawTour(); };
actions.tourNext = () => { if (tourAt === TOUR.length - 1) return actions.tourEnd(true); tourAt++; drawTour(); };
actions.tourBack = () => { tourAt--; drawTour(); };
actions.tourEnd = done => { tourAt = -1; drawTour(); if (done === true) { go('board'); toast('That is the whole system. Run the tour again from the top bar.'); } else $('main').focus({ preventScroll: true }); };
document.addEventListener('keydown', e => {
  if (tourAt < 0) return;
  if (e.key === 'Escape') actions.tourEnd(); else if (e.key === 'ArrowRight') actions.tourNext(); else if (e.key === 'ArrowLeft' && tourAt) actions.tourBack();
  else if (e.key === 'Tab') { const f = $$('#tour button'), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
});
addEventListener('resize', () => { if (tourAt >= 0) placeTour($(TOUR[tourAt][1])); });

/* Two open windows share one store. The one that did not make the change picks it up straight away. */
addEventListener('storage', e => { if (e.key !== STORE || !e.newValue) return; try { db = mend(JSON.parse(e.newValue)); } catch { return; } me = me && db.users.find(u => u.id === me.id) || null; const n = $$('dialog').length; $$('dialog').forEach(d => d.remove()); if (n) toast('Updated from another window. Open the form again.', 'red'); render(); });

/* ================= Start ================= */
function welcome() {
  try { if (localStorage.getItem('tekfen-fleet-seen')) return; localStorage.setItem('tekfen-fleet-seen', '1'); } catch { /* private mode: show it each time */ }
  const d = dialog(`<div class="band"></div><div class="in"><h2>Know who has every vehicle</h2><p>This system ties each Tekfen vehicle to a driver, a site and every litre of fuel, and tells you when one moves without a known driver.</p><p class="muted">The vehicles, people and figures you see are samples. You can change anything.</p><div class="dlg-acts"><button class="btn" data-close="1">Look around myself</button><button class="btn main" id="wt">${icon('play')}Take the tour</button></div></div>`, 'welcome');
  $('#wt', d).onclick = () => { d.close(); actions.tour(); }; $('#wt', d).focus();
}
addEventListener('hashchange', changePage);
loadDb(); recall(); runRules(); lastRoute = route(); render(true); setTimeout(() => { ui.introDone = true; }, 1500);
addEventListener('resize', () => shellNav());
setInterval(() => { if (runRules() && !$('dialog[open]') && tourAt < 0 && !document.activeElement?.matches('input,select,textarea')) render(); }, 60000);
$('#find').addEventListener('input', drawHits); $('#find').addEventListener('focus', drawHits);
$('.find').addEventListener('keydown', e => { const L = $$('#hits a'), i = L.indexOf(document.activeElement); if (e.key === 'ArrowDown' && L.length) { e.preventDefault(); L[(i + 1) % L.length].focus(); } if (e.key === 'ArrowUp' && L.length) { e.preventDefault(); i <= 0 ? $('#find').focus() : L[i - 1].focus(); } if (e.key === 'Enter' && i < 0 && L[0]) L[0].click(); if (e.key === 'Escape') { $('#hits').hidden = true; $('#find').focus(); } });
setTimeout(() => $('#splash')?.remove(), 1400);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
