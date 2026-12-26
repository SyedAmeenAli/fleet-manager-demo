/* Key board, vehicles, drivers, fuel, service and papers. */

/* ================= Key board ================= */
views.board = () => {
  const V = myV(), n = s => V.filter(v => s === 'bad' ? isBad(v) : v.status === s).length;
  if (!V.length) return `<header class="head"><h1>No vehicles yet</h1><p>Add your vehicles and drivers, and this page shows what is parked, what is out and who has it.</p></header>
    <div class="sheet">${empty('Add your first vehicle', 'Type one in, or bring a whole list from Excel.', '<div><button class="btn main" data-act="addVehicle">Add a vehicle</button> <button class="btn" data-act="importCsv">Import a list</button></div>')}</div>`;
  const al = openAlerts().sort((x, y) => (toneRank(x) - toneRank(y)) || y.time - x.time), hotA = al.find(x => toneRank(x) === 0 && x.vehicleId), hv = hotA && veh(hotA.vehicleId), show = hv || V.find(v => v.status === 'parked') || V[0];
  const out = V.filter(v => v.status === 'out').sort((x, y) => (x.due || 9e15) - (y.due || 9e15));
  const recent = mineOnly(db.events).filter(e => assetOf(e) && e.type !== 'alert').sort((x, y) => y.time - x.time).slice(0, 7);
  const rule = hotA && RULES.find(r => r.id === hotA.rule).name;
  return `${stage(show, hv ? `${plate(hv, true)}<h1>${h(rule)}</h1><p>${h(hotA.detail)}</p><div class="sacts"><button class="btn main" data-act="showOnMap" data-id="${hv.id}">${icon('map')}See it on the map</button>${caseOf(hv) ? '' : `<button class="btn ghost" data-act="reportTheft" data-id="${hv.id}">Report stolen</button>`}</div>` : `<h1>${out.length ? 'Every driver is known' : 'Every vehicle is parked'}</h1><p>${out.length ? `${plural(out.length, 'vehicle')} on the road, and nothing looks wrong.` : 'Nothing needs you right now.'}</p>`, { hot: !!hv })}
  <nav class="quick" id="quick" aria-label="Common jobs">${[['takeV', 'key', 'Give a vehicle', 'to a driver'], ['returnV', 'back', 'Take one back', 'from a driver'], ['addFuel', 'fuel', 'Add fuel', 'litres and cost'], ['reportTheft', 'warn', 'Report stolen', 'open a theft case']].map(x => `<button data-act="${x[0]}" class="q-${x[0]}">${icon(x[1])}<span><b>${x[2]}</b><small>${x[3]}</small></span></button>`).join('')}</nav>
  <div class="tally" id="status">${[['out', 'On the road'], ['parked', 'At their site'], ['service', 'In service'], ['bad', 'Need checking']].map(([k, t]) => `<button data-act="showStatus" data-id="${k}" class="${k}${n(k) ? '' : ' zero'}"><b>${n(k)}</b><span>${t}</span></button>`).join('')}</div>
  <div class="cols home2"><section id="attention"><header class="sec-t"><h2>Needs you now</h2>${al.length > 3 ? `<a href="#/security">See all ${al.length}</a>` : ''}</header>
      <div class="sheet">${al.length ? `<ul class="list">${al.slice(0, 3).map(alertRow).join('')}</ul>` : empty('Nothing needs you right now', 'New alerts show up here and in the menu.')}</div></section>
    <section id="livebox"><header class="sec-t"><h2>Where they are now</h2><a href="#/map">Open the live map</a></header><a class="minimap" href="#/map" aria-label="Open the live map"><span id="lm" data-mini="1"></span></a></section></div>
  <section class="sec" id="outnow"><header class="sec-t"><h2>Who has a vehicle</h2>${out.length > 8 ? `<button class="btn bare" data-act="showStatus" data-id="out">See all ${out.length}</button>` : ''}</header>
    ${out.length ? `<ul class="who">${out.slice(0, 8).map(v => { const d = drv(v.holderId), late = v.due && v.due < Date.now(); return `<li><a class="wp" href="#/vehicles/${v.id}">${face(d, 'lg')}<span><b>${h(d?.name || 'Unknown')}</b><small>${h(model(v))}</small></span>${plate(v)}</a><p data-live="${v.id}">${h(whereText(v))}</p><footer><span class="${late ? 'late' : ''}">${v.due ? (late ? 'Was due ' : 'Back by ') + dayTime(v.due) : 'No return time'}</span><button class="btn" data-act="showOnMap" data-id="${v.id}">Map</button><button class="btn" data-act="returnV" data-id="${v.id}">Take back</button></footer></li>`; }).join('')}</ul>` : `<div class="sheet">${empty('Every vehicle is parked', 'When a driver takes one, they show up here.', '<button class="btn main" data-act="takeV">Give a vehicle to a driver</button>')}</div>`}</section>
  <div class="cols sec"><section><h2 style="margin-bottom:12px">Latest movements</h2><div class="sheet pad"><ul class="line">${recent.map(e => evRow(e, true)).join('') || '<li>No movements yet</li>'}</ul></div></section>
    <section><h2 style="margin-bottom:12px">By site</h2><div class="sheet"><ul class="bysite">${myS().map(s => { const L = V.filter(v => v.siteId === s.id), k = z => L.filter(v => v.status === z).length; return `<li><button data-act="showSite" data-id="${s.id}"><b>${h(s.short)}</b><span class="split" aria-hidden="true">${[['parked', k('parked')], ['out', k('out')], ['service', k('service')], ['alert', k('alert') + k('stolen')]].map(([z, x]) => x ? `<i class="${z}" style="flex:${x}"></i>` : '').join('')}</span><small>${k('parked')} here, ${k('out')} out</small></button></li>`; }).join('')}</ul><p class="pad"><button class="btn" id="keysb" data-act="showKeys" aria-expanded="${!!ui.keys}">${ui.keys ? 'Hide' : 'Show'} every vehicle by site</button></p></div></section></div>
  ${ui.keys ? `<section class="board" id="keyboard" aria-label="Every vehicle by site">${myS().map(s => { const L = V.filter(v => v.siteId === s.id); return L.length ? `<div class="row"><div><h3>${h(s.short)}</h3><p>${L.filter(v => v.status === 'parked').length} of ${L.length} parked</p></div><div class="hooks">${L.map((v, i) => hook(v, i)).join('')}</div></div>` : ''; }).join('')}</section>` : ''}`;
};
actions.showStatus = k => { if (k === 'bad') return go('security'); ui.v = { ...blankV(), status: k }; go('vehicles'); };
actions.showKeys = () => { ui.keys = !ui.keys; render(); if (ui.keys) $('#keyboard').scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); };
const toneRank = a => RULES.find(r => r.id === a.rule).tone === 'red' ? 0 : 1;
const hook = (v, i) => {
  const st = v.status, who = drv(v.holderId)?.name;
  const sub = st === 'out' ? who || 'Out' : STATUS[st].label;
  const dim = ui.board && !(ui.board === st || (ui.board === 'alert' && st === 'stolen'));
  return `<a class="hook ${st}${dim ? ' dim' : ''}${ui.just === v.id ? ' just' : ''}" style="--i:${i}" href="#/vehicles/${v.id}" data-tip="${h(model(v))}\n${h(st === 'out' ? `${who}, ${v.purpose || 'no reason given'}, taken ${ago(v.since)}` : `${STATUS[st].label} since ${dayTime(v.since)}`)}">${plate(v)}<small>${h(sub)}</small></a>`;
};
const evRow = (e, withPlate) => { const v = assetOf(e); return `<li class="${e.type}">${withPlate && v ? plate(v, false, true) + ' ' : ''}${h(e.text)}${nameOf(e.driverId) ? `<span class="muted">, ${h(nameOf(e.driverId))}</span>` : ''}<time>${dayTime(e.time)}${e.by && e.type !== 'alert' ? `, recorded by ${h(e.by)}` : ''}</time></li>`; };

/* ================= Vehicles ================= */
const GAPS = { tracker: ['No tracker', v => !v.tracker], tag: ['No working tag', v => !hasTag(v)], lock: ['No starter lock', v => !v.starterLock], driver: ['No assigned driver', v => !v.driverId] };
const VIEWS = [['All vehicles', {}], ['Out now', { status: 'out' }], ['No tracker', { gap: 'tracker' }], ['Easiest to steal', { risk: 'High' }], ['Papers due or expired', { papers: 'due' }]];
function vehList() {
  const f = ui.v, q = fold(f.q);
  const L = myV().filter(v => (!q || fold([v.plate, v.make, v.model, v.vin, v.colour, v.year, drv(v.driverId)?.name, drv(v.holderId)?.name, ...tagsOf(v).map(t => t.id)].join(' ')).includes(q))
    && (!f.site || v.siteId === f.site) && (!f.status || v.status === f.status) && (!f.type || v.type === f.type) && (!f.make || v.make === f.make) && (!f.fuel || v.fuel === f.fuel)
    && (!f.gap || GAPS[f.gap][1](v)) && (!f.papers || (f.papers === 'due' ? paperState(v) !== 'ok' : paperState(v) === f.papers)) && (!f.risk || exposure(v).level === f.risk));
  const K = { plate: v => v.plate, model: v => model(v), driver: v => drv(v.driverId)?.name || '\uffff', site: v => site(v.siteId)?.short, status: v => v.status, level: v => v.level, odo: v => v.odo, risk: v => exposure(v).score }[ui.vs.key];
  return L.sort((a, b) => { const x = K(a), y = K(b); return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'tr', { numeric: true })) * ui.vs.dir; });
}
const same = (a, b) => Object.keys(blankV()).every(k => (a[k] || '') === (b[k] || ''));
views.vehicles = id => {
  if (id) return vehPage(id);
  const L = vehList(), uniq = k => [...new Set(myV().map(v => v[k]))].sort(), on = Object.values(ui.v).some(Boolean), more = ui.more || ['type', 'make', 'fuel', 'gap', 'papers', 'risk'].some(k => ui.v[k]);
  const th = (k, l, c = '') => `<th class="${c}" ${ui.vs.key === k ? `aria-sort="${ui.vs.dir > 0 ? 'ascending' : 'descending'}"` : ''}><button id="s-${k}" data-act="sortV" data-id="${k}">${l}</button></th>`;
  const all = [...VIEWS.map((x, i) => [x[0], x[1], 'b' + i]), ...db.views.map((x, i) => [x.name, x.f, 'u' + i])];
  return `<header class="head"><h1>Vehicles</h1><p>Pick a vehicle to see its driver, fuel, papers and history.</p>
    <div class="acts"><button class="btn" data-act="importCsv">${icon('up')}Import</button><button class="btn" data-act="exportV">${icon('down')}Export</button><button class="btn main" data-act="addVehicle">${icon('plus')}Add a vehicle</button></div></header>
  <div class="views" id="views" role="group" aria-label="Saved views">${all.map(x => `<button class="pill" id="vw-${x[2]}" data-act="useView" data-id="${x[2]}" aria-pressed="${same(ui.v, x[1])}">${h(x[0])}</button>`).join('')}
    ${on && !all.some(x => same(ui.v, x[1])) ? '<button class="btn bare" data-act="saveView">Save this view</button>' : ''}${db.views.some(x => same(ui.v, x.f)) ? '<button class="btn bare" data-act="dropView">Delete this view</button>' : ''}</div>
  <div class="filters" id="vfilters">${search('v.q', 'Search', 'Plate, model, driver, tag or VIN')}
    ${pick('v.site', 'Site', siteOpts())}${pick('v.status', 'Status', Object.entries(STATUS).map(([k, s]) => [k, s.label]))}<button class="btn moref" data-act="moreF" id="moref" aria-expanded="${more}">${icon('sliders')}${more ? 'Fewer filters' : 'More filters'}</button><span class="extra${more ? ' open' : ''}">${pick('v.type', 'Type', TYPES)}${pick('v.make', 'Make', uniq('make'))}${pick('v.fuel', 'Fuel', uniq('fuel'))}${pick('v.gap', 'Missing protection', Object.entries(GAPS).map(([k, g]) => [k, g[0]]), 'Any')}${pick('v.papers', 'Papers', [['due', 'Due or expired'], ['expired', 'Expired'], ['soon', 'Due soon'], ['ok', 'In order']], 'Any')}${pick('v.risk', 'Theft risk', ['High', 'Medium', 'Low'], 'Any')}${phone() ? pick('vs.key', 'Sort by', [['plate', 'Plate'], ['model', 'Model'], ['driver', 'Driver'], ['site', 'Site'], ['status', 'Status'], ['level', 'Least fuel first'], ['odo', 'Lowest odometer first']], '') : ''}</span>
    ${on ? '<button class="btn" data-act="clearV">Clear filters</button>' : ''}</div>
  <div class="bulk" role="status">${ui.sel.size ? `<b>${plural(ui.sel.size, 'vehicle')} selected</b><button class="btn" data-act="bulkSite">Move to a site</button><button class="btn" data-act="exportV">Export selected</button><button class="btn bare" data-act="bulkNone">Clear selection</button>` : `<span>${plural(L.length, 'vehicle')}${on ? ` of ${myV().length}` : ''}</span>`}<span class="look" role="group" aria-label="Show as"><button id="lk-p" data-act="look" data-id="photos" aria-pressed="${ui.look === 'photos'}">${icon('grid')}Photos</button><button id="lk-t" data-act="look" data-id="table" aria-pressed="${ui.look !== 'photos'}">${icon('rows')}Table</button></span></div>
  <div class="scroll">${L.length && (phone() || ui.look === 'photos') ? cards(L.map(vehCard).join('')) : L.length ? `<table><thead><tr><th><input type="checkbox" id="sel-all" data-change="selAll" aria-label="Select all shown" ${L.every(v => ui.sel.has(v.id)) ? 'checked' : ''}></th>${th('plate', 'Plate')}${th('model', 'Vehicle')}${th('driver', 'Assigned driver')}${th('site', 'Site')}${th('status', 'Status')}${th('level', 'Fuel')}${th('odo', 'Odometer', 'r')}${th('risk', 'Theft risk')}</tr></thead>
    <tbody>${L.map(v => { const x = exposure(v), d = drv(v.driverId), hd = drv(v.holderId); return `<tr><td><input type="checkbox" id="sel-${v.id}" data-change="selOne" data-id="${v.id}" aria-label="Select ${h(v.plate)}" ${ui.sel.has(v.id) ? 'checked' : ''}></td><td>${plate(v, false, true)}</td><td><span class="tcar">${art(v)}<span>${h(model(v))}<small>${v.year} ${h(v.colour)} ${h(v.type.toLowerCase())}</small></span></span></td><td>${d ? `<a class="plain" href="#/drivers/${d.id}">${person(d)}</a>` : '<span class="muted">Nobody</span>'}</td><td>${h(site(v.siteId)?.short)}</td><td>${vState(v)}${hd && hd !== d ? `<small>with ${h(hd.name)}</small>` : ''}</td><td style="white-space:nowrap"><span class="meter${v.level < 20 ? ' low' : ''}"><i style="width:${v.level}%"></i></span>${v.level}%<small>${h(v.fuel)}, ${num(v.tank)} L</small></td><td class="r">${num(v.odo)} km</td><td data-tip="${h(x.why.map(w => w[0]).join('\n') || 'Fully protected')}">${state({ High: 'red', Medium: 'amber', Low: 'ok' }[x.level], x.level)}</td></tr>`; }).join('')}</tbody></table>`
    : empty('No vehicle matches these filters', 'Remove a filter or clear them all.', '<button class="btn" data-act="clearV">Clear filters</button>')}</div>`;
};
actions.moreF = () => { ui.more = !ui.more; if (!ui.more) for (const k of ['type', 'make', 'fuel', 'gap', 'papers', 'risk']) ui.v[k] = ''; render(); };
actions.look = k => { ui.look = k; try { localStorage.setItem('tekfen-fleet-look', k); } catch { /* private mode */ } render(true); };
actions.sortV = k => { ui.vs = { key: k, dir: ui.vs.key === k ? -ui.vs.dir : 1 }; render(); };
actions.clearV = () => { ui.v = blankV(); ui.sel.clear(); render(); };
actions.useView = id => { ui.v = { ...blankV(), ...(id[0] === 'b' ? VIEWS[+id.slice(1)][1] : db.views[+id.slice(1)].f) }; ui.sel.clear(); render(); };
actions.saveView = () => form({ title: 'Save this view', submit: 'Save view', fields: [{ name: 'name', label: 'Name', required: true, full: true, hint: 'For example: Ceyhan pickups without a tracker' }], run: x => { db.views.push({ name: x.name, f: { ...ui.v } }); save(); render(); toast('View saved'); } });
actions.dropView = () => { db.views = db.views.filter(x => !same(ui.v, x.f)); save(); render(); toast('View deleted'); };
actions.selOne = (id, el) => { el.checked ? ui.sel.add(id) : ui.sel.delete(id); render(); };
actions.selAll = (_, el) => { vehList().forEach(v => el.checked ? ui.sel.add(v.id) : ui.sel.delete(v.id)); render(); };
actions.bulkNone = () => { ui.sel.clear(); render(); };
actions.bulkSite = () => form({ title: `Move ${plural(ui.sel.size, 'vehicle')}`, submit: 'Move', fields: [{ name: 's', label: 'New site', options: siteOpts(), required: true, full: true }], run: x => { [...ui.sel].filter(id => veh(id)).forEach(id => { veh(id).siteId = x.s; logEvent(id, null, 'move', `Moved to ${site(x.s).name}`); }); const n = ui.sel.size; ui.sel.clear(); save(); render(); toast(`Moved ${plural(n, 'vehicle')}`); } });
const CSV_COLS = ['plate', 'country', 'make', 'model', 'type', 'year', 'colour', 'vin', 'fuel', 'tank_litres', 'litres_per_100km', 'odometer', 'site', 'driver', 'driver_phone', 'licence_class', 'licence_expiry', 'insurance_until', 'inspection_until'];
actions.exportV = () => {
  const L = ui.sel.size ? myV().filter(v => ui.sel.has(v.id)) : vehList();
  download('tekfen-vehicles.csv', toCsv([CSV_COLS, ...L.map(v => { const d = drv(v.driverId); return [v.plate, v.cc, v.make, v.model, v.type, v.year, v.colour, v.vin, v.fuel, v.tank, v.norm, v.odo, site(v.siteId)?.name, d?.name, d?.phone, d?.licence, d && isoDay(d.licenceExpiry), isoDay(v.insurance), isoDay(v.inspection)]; })]));
  toast(`Exported ${plural(L.length, 'vehicle')}`);
};

/* Plate, tank and expected use decide what counts as missing fuel, so only the fleet manager changes them.
   Readings, driver, site and fitted equipment stay locked while a vehicle is not parked. */
const BOSS_ONLY = ['plate', 'cc', 'tank', 'norm', 'value', 'fuel', 'type'], HOME_ONLY = ['odo', 'level', 'driverId', 'siteId', 'tracker', 'backup', 'starterLock'];
function changed(o, x, fields) {
  const show = (f, y) => f.type === 'tick' ? (y ? 'yes' : 'no') : f.type === 'date' ? day(y) : f.type === 'photo' ? 'new picture' : f.options ? (f.options.find(q => Array.isArray(q) && String(q[0]) === String(y))?.[1] || y || 'none') : y || 'none';
  return fields.filter(f => f.name in x && String(f.type === 'date' ? isoDay(o[f.name] || 0) : o[f.name] ?? '') !== String(f.type === 'date' ? isoDay(x[f.name]) : x[f.name] ?? '')).map(f => f.type === 'photo' ? 'New photo' : `${f.label}: ${show(f, o[f.name])} to ${show(f, x[f.name])}`);
}
function vehicleForm(v) {
  const n = v || { cc: 'TR', type: 'Pickup', fuel: 'Diesel', year: new Date().getFullYear(), siteId: ui.v.site || db.sites[0]?.id, colour: 'White', level: 100, odo: 0, insurance: Date.now() + 365 * DAY, inspection: Date.now() + 365 * DAY };
  const locked = f => v && ((!boss() && BOSS_ONLY.includes(f.name)) || (v.status !== 'parked' && HOME_ONLY.includes(f.name)));
  const cfg = {
    title: v ? `Edit ${v.plate}` : 'Add a vehicle', submit: v ? 'Save changes' : 'Add vehicle', fields: [
      { name: 'plate', label: 'Plate', value: n.plate, required: true, check: x => db.vehicles.some(o => o !== v && fold(o.plate) === fold(x)) ? 'This plate is already on the list' : '' },
      { name: 'cc', label: 'Plate country', options: [['TR', 'Türkiye'], ['AZ', 'Azerbaijan'], ['KZ', 'Kazakhstan'], ['EU', 'Other']], value: n.cc, required: true },
      { name: 'make', label: 'Make', value: n.make, required: true, list: [...new Set(MODELS.map(m => m[0]))] },
      { name: 'model', label: 'Model', value: n.model, required: true, list: MODELS.map(m => m[1]) },
      { name: 'type', label: 'Type', options: TYPES, value: n.type, required: true },
      { name: 'year', label: 'Year', type: 'number', min: 1980, max: new Date().getFullYear() + 1, value: n.year, required: true },
      { name: 'colour', label: 'Colour', value: n.colour }, { name: 'vin', label: 'VIN', value: n.vin },
      { name: 'siteId', label: 'Home site', options: siteOpts(), value: n.siteId, required: true },
      { name: 'driverId', label: 'Assigned driver', options: drvOpts(), any: 'Nobody yet', value: n.driverId },
      { name: 'fuel', label: 'Fuel', options: FUELS, value: n.fuel, required: true },
      ...(projOpts(v?.siteId || me?.siteId).length ? [{ name: 'projectId', label: 'Cost code for fuel', options: projOpts(v?.siteId || me?.siteId), value: n.projectId, any: 'Not decided', check: (x, a) => prj(x) && prj(x).siteId !== (a.siteId || v?.siteId || me?.siteId) ? 'This cost code belongs to another site' : '' }] : []),
      { name: 'tank', label: 'Tank size (litres)', type: 'number', min: 1, max: 1500, value: n.tank, required: true, hint: 'Used to catch fills larger than the tank' },
      { name: 'norm', label: 'Expected use (L per 100 km)', type: 'number', min: 1, max: 80, value: n.norm, required: true, hint: 'Used to catch missing fuel' },
      { name: 'level', label: 'Fuel level (%)', type: 'number', min: 0, max: 100, value: n.level, required: true },
      { name: 'odo', label: 'Odometer (km)', type: 'number', min: v && !boss() ? v.odo : 0, value: n.odo, required: true },
      { name: 'value', label: 'Value (₺)', type: 'number', min: 0, value: n.value, hint: 'Used in the savings figures' },
      { name: 'insurance', label: 'Insured until', type: 'date', value: isoDay(n.insurance), required: true },
      { name: 'inspection', label: 'Inspection valid until', type: 'date', value: isoDay(n.inspection), required: true },
      { name: 'tracker', label: 'GPS tracker fitted', type: 'tick', value: n.tracker }, { name: 'backup', label: 'Hidden backup tracker fitted', type: 'tick', value: n.backup },
      { name: 'starterLock', label: 'Starter lock fitted', type: 'tick', value: n.starterLock }],
    run: x => {
      x.insurance = new Date(x.insurance + 'T23:59').getTime(); x.inspection = new Date(x.inspection + 'T23:59').getTime(); if ('driverId' in x) x.driverId ||= null; if ('value' in x) x.value ||= 0;
      if (v) { const C = changed(v, x, cfg.fields); Object.assign(v, x); if (C.length) logEvent(v.id, null, 'edit', 'Changed ' + C.join('; ')); }
      else { const s = site(x.siteId); v = { id: uid('v'), status: 'parked', holderId: null, since: Date.now(), due: null, purpose: '', serviceKm: x.odo + 15000, lat: s.lat, lon: s.lon, ...x }; db.vehicles.push(v); logEvent(v.id, null, 'edit', 'Added to the fleet'); }
      save(); go('vehicles/' + v.id); toast(`${v.plate} saved`);
    }
  };
  const hid = cfg.fields.filter(locked); cfg.fields = cfg.fields.filter(f => !locked(f));
  if (hid.length) cfg.intro = [!boss() && 'Plate, tank size and expected use can only be changed by the fleet manager.', v.status !== 'parked' && 'Readings, driver, site and trackers are locked until it is parked.'].filter(Boolean).join(' ');
  form(cfg);
}
actions.addVehicle = () => vehicleForm();
actions.editVehicle = id => vehicleForm(veh(id));
actions.dropVehicle = id => { const v = veh(id); if (v.status !== 'parked' || caseOf(v) || openAlerts(v).length) return toast(`${v.plate} cannot be removed while it is ${v.status !== 'parked' ? STATUS[v.status].label.toLowerCase() : 'under an open alert'}.`, 'red'); form({ title: `Remove ${v.plate}?`, intro: 'It leaves every list. Its fuel records, tags, alerts and history move to the archive in your backup file, so nothing is lost as evidence.', submit: 'Remove vehicle', fields: [{ name: 'why', label: 'Reason', required: true, full: true, hint: 'For example: sold, end of lease' }], run: x => {
  const box = { vehicle: v, why: x.why, by: me?.name, time: Date.now() }; for (const k of ['fuel', 'tags', 'events', 'alerts', 'cases']) { box[k] = db[k].filter(y => y.vehicleId === id); db[k] = db[k].filter(y => y.vehicleId !== id); }
  db.archive.push(box); db.vehicles = db.vehicles.filter(y => y.id !== id); save(); go('vehicles'); toast(`${v.plate} moved to the archive`); } }); };

function vehPage(id) {
  const v = veh(id); if (!v || !inScope(v)) return `<div class="sheet">${empty('This vehicle is not on the list', 'It may have been removed.', '<a class="btn" href="#/vehicles">See all vehicles</a>')}</div>`;
  const d = drv(v.driverId), hd = drv(v.holderId), s = site(v.siteId), fills = checkedFills(v), x = exposure(v), c = caseOf(v), T = tagsOf(v), al = openAlerts(v);
  const rated = fills.filter(f => f.rate), total = fills.reduce((a, f) => a + f.cost, 0);
  const prot = [['Windscreen tag', hasTag(v), 'addTag', 'Add tag'], ['GPS tracker', v.tracker, 'fit', 'Mark fitted', 'tracker'], ['Hidden backup tracker', v.backup, 'fit', 'Mark fitted', 'backup'], ['Starter lock', v.starterLock, 'fit', 'Mark fitted', 'starterLock'], ['Assigned driver', !!d, 'editVehicle', 'Assign']];
  const evs = db.events.filter(e => e.vehicleId === id).sort((a, b) => b.time - a.time).slice(0, 12);
  return `${stage(v, `${plate(v, true)}<h1>${h(model(v))}</h1><p>${vState(v)}</p>`, { on: v.status === 'out', hot: ['alert', 'stolen'].includes(v.status), id: 'vhero' })}
    <div class="vacts">${v.status === 'out' ? `<button class="btn main" data-act="returnV" data-id="${id}">Take it back</button>` : v.status === 'parked' ? `<button class="btn main" data-act="takeV" data-id="${id}">Give to a driver</button>` : v.status === 'service' ? `<button class="btn main" data-act="serviceDone" data-id="${id}">Back from service</button>` : ''}
      <button class="btn" data-act="showOnMap" data-id="${id}">${icon('map')}Show on map</button>${v.status === 'parked' ? `<button class="btn" data-act="toService" data-id="${id}">Send to service</button>` : ''}<button class="btn" data-act="editVehicle" data-id="${id}">Edit</button>
      ${c ? '<a class="btn red" href="#/security">Open theft case</a>' : v.status === 'stolen' ? `<button class="btn main" data-act="recovered" data-id="${id}">Mark as recovered</button>` : `<button class="btn red" data-act="reportTheft" data-id="${id}">Report stolen</button>`}</div>
  ${al.map(a => `<div class="note red" style="margin-bottom:12px"><p><b>${h(RULES.find(r => r.id === a.rule).name)}.</b> ${h(a.detail)}</p><button class="btn" data-act="closeAlert" data-id="${a.id}">Resolve</button></div>`).join('')}
  ${v.status === 'out' ? `<div class="sheet holder" id="holder">${face(hd, 'xl')}<div><p class="muted">Who has it now</p><h2><a href="#/drivers/${hd?.id}">${h(hd?.name || 'Unknown')}</a></h2><p>Taken ${ago(v.since)}${v.purpose ? ` for ${h(v.purpose.toLowerCase())}` : ''}. ${v.due ? `${v.due < Date.now() ? 'Was due' : 'Due'} back ${dayTime(v.due)}.` : ''}</p><p data-live="${id}">${h(whereText(v))}</p></div>${hd?.phone ? `<a class="btn main" href="tel:${h(hd.phone.replace(/[^\d+]/g, ''))}">${icon('phone')}${h(hd.phone)}</a>` : ''}</div>` : d && v.status !== 'service' ? `<div class="sheet holder" id="holder">${face(d, 'xl')}<div><p class="muted">Assigned driver</p><h2><a href="#/drivers/${d.id}">${h(d.name)}</a></h2><p data-live="${id}">${h(whereText(v))}</p></div>${d.phone ? `<a class="btn" href="tel:${h(d.phone.replace(/[^\d+]/g, ''))}">${icon('phone')}${h(d.phone)}</a>` : ''}</div>` : v.status === 'service' ? `<div class="note" style="margin-bottom:12px"><p><b>${h(v.garage || 'Garage not named')}.</b> Taken in by ${h(v.sentWith || 'unknown')} ${ago(v.since)}. ${v.due ? `Due back ${dayTime(v.due)}.` : ''}</p></div>` : ''}
  <div class="cols wide-l"><div style="display:grid;gap:24px">
    <section class="sheet pad"><h2 style="margin-bottom:14px">Details</h2><dl class="facts">${[['Assigned driver', d ? `<a href="#/drivers/${d.id}">${h(d.name)}</a>` : 'Nobody'], ['Home site', h(s?.name)], ['Distance from site', `<span data-km="${v.id}">${num(kmFromSite(v), 1)} km</span>`], ['Type', h(v.type)], ['Year', v.year], ['Colour', h(v.colour || 'Not set')], ['VIN', h(v.vin || 'Not set')], ['Odometer', num(v.odo) + ' km'], ['Fuel is charged to', prj(v.projectId) ? h(prj(v.projectId).code) : 'No cost code'], ['Value', v.value ? lira(v.value) : 'Not set'], ['Insured until', day(v.insurance)], ['Inspection until', day(v.inspection)], ['Next service', num(v.serviceKm) + ' km']].map(([k, y]) => `<div><dt>${k}</dt><dd>${y}</dd></div>`).join('')}</dl></section>
    <section class="sheet pad"><header style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><h2>Fuel</h2><button class="btn" style="margin-left:auto" data-act="addFuel" data-id="${id}">${icon('plus')}Add a fill-up</button></header>
      <dl class="facts" style="margin:14px 0">${[['Fuel', h(v.fuel)], ['In the tank', `${v.level}%, about ${num(v.tank * v.level / 100)} L`], ['Expected use', `${v.norm} L per 100 km`], ['Spent in these records', lira(total)]].map(([k, y]) => `<div><dt>${k}</dt><dd>${y}</dd></div>`).join('')}</dl>
      ${rated.length ? `<h3>Litres per 100 km at each fill</h3>${columns(rated.map(f => ({ label: new Date(f.time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), value: f.rate, flag: f.rate > v.norm * (1 + db.settings.tolerance / 100), tip: `${day(f.time)}\n${num(f.rate, 1)} L per 100 km\n${num(f.litres, 1)} L, ${lira(f.cost)}` })), { ref: v.norm, refLabel: `Expected ${v.norm}`, label: 'Litres per 100 km at each fill' })}<p class="small muted">Red bars are more than ${db.settings.tolerance}% above expected use.</p>` : '<p class="muted">Two fill-ups are needed before consumption can be worked out.</p>'}</section>
    <section class="sheet pad"><h2 style="margin-bottom:14px">History</h2><ul class="line">${evs.map(e => evRow(e)).join('') || '<li>Nothing recorded yet</li>'}</ul></section>
  </div><div style="display:grid;gap:24px">
    <section class="sheet pad" id="protection"><h2>Protection</h2><p style="margin:4px 0 8px">Theft risk: ${state({ High: 'red', Medium: 'amber', Low: 'ok' }[x.level], x.level)}</p><ul class="checks">${prot.map(p => `<li class="${p[1] ? 'yes' : 'no'}">${icon(p[1] ? 'check' : 'x')}<span>${p[0]}</span>${p[1] ? '' : `<button class="btn" data-act="${p[2]}" data-id="${id}" data-k="${p[4] || ''}">${p[3]}</button>`}</li>`).join('')}</ul></section>
    <section class="sheet pad"><header style="display:flex;align-items:center;margin-bottom:8px"><h2>NFC tags</h2><button class="btn" style="margin-left:auto" data-act="addTag" data-id="${id}">Add tag</button></header>
      ${T.length ? `<table><tbody>${T.map(t => `<tr><td style="padding-left:0">${TAG_KINDS[t.kind]}<small>${h(t.id)}</small></td><td style="padding-right:0" class="r">${tagState(t)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">No tags on this vehicle yet.</p>'}</section>
    <section class="sheet pad"><h2>Vehicle sheet</h2><p class="muted" style="margin:4px 0 12px">One page with the vehicle’s identity, tags, last driver and last position, for the police or the insurer.</p><button class="btn" data-act="printSheet" data-id="${id}">${icon('print')}Open vehicle sheet</button></section>
    <button class="btn bare" style="justify-self:start;color:var(--red)" data-act="dropVehicle" data-id="${id}">Remove this vehicle</button>
  </div></div>`;
}
actions.fit = (id, el) => { veh(id)[el.dataset.k] = true; logEvent(id, null, 'edit', 'Protection fitted: ' + { tracker: 'GPS tracker', backup: 'hidden backup tracker', starterLock: 'starter lock' }[el.dataset.k]); save(); render(); toast('Marked as fitted'); };
/* Every way of taking or returning a vehicle ends here, so every check applies to all of them. Both return what went wrong, or nothing. */
const maxHours = () => boss() ? 720 : me?.role === 'site' ? 72 : 24;
function checkOut(v, d, x) {
  const bad = checkoutChecks(v, d, x.tap).filter(c => !c.ok && c.stop && !(x.skip || []).includes(c.key));
  if (bad.length) return bad.map(c => CHECK_TEXT[c.key]).join('. ');
  if (x.odo != null && x.odo < v.odo) return `The odometer cannot be lower than ${num(v.odo)}`;
  const lost = x.level != null ? (v.level - x.level) / 100 * v.tank : 0, km = x.odo != null ? x.odo - v.odo : 0, prev = db.events.filter(e => e.vehicleId === v.id && e.driverId).sort((a, b) => b.time - a.time)[0]?.driverId;
  if (lost >= db.rules.gap.value || km > 5) raiseAlert(v, 'gap', `Changed while it was parked: ${[lost >= db.rules.gap.value && `about ${num(lost)} L less in the tank`, km > 5 && `${num(km)} km more on the odometer`].filter(Boolean).join(' and ')}. Last driver ${nameOf(prev) || 'unknown'}, now ${d.name}.`, d.id);
  const hours = Math.min(maxHours(), Math.max(0, x.hours || 0));
  Object.assign(v, { status: 'out', holderId: d.id, since: Date.now(), due: hours ? Date.now() + hours * HOUR : null, purpose: x.purpose || '' }); if (x.odo != null) v.odo = x.odo; if (x.level != null) v.level = x.level;
  v.start = { odo: v.odo, level: v.level, time: v.since };
  logEvent(v.id, d.id, 'out', `Taken from ${site(v.siteId)?.short}${x.purpose ? ' for ' + x.purpose.toLowerCase() : ''}${v.driverId !== d.id ? ' (not the assigned driver)' : ''}`); ui.just = v.id; ui.drive = 'out'; save(); return '';
}
function checkIn(v, x) {
  if (v.status !== 'out') return 'This vehicle is not out, so it cannot be returned.';
  if (x.odo != null && x.odo < v.odo) return `The odometer cannot be lower than ${num(v.odo)}`;
  const s = site(v.siteId), away = v.tracker && isAway(v), at = posOf(v), far = kmFromSite(v), st = v.start || { odo: v.odo, level: v.level, time: v.since }, who = v.holderId;
  const km = (x.odo ?? v.odo) - st.odo, added = fillsOf(v).filter(f => f.time >= st.time).reduce((a, f) => a + f.litres, 0);
  const used = x.level != null ? (st.level - x.level) / 100 * v.tank + added : 0, extra = used - km * v.norm / 100 * (1 + db.settings.tolerance / 100), hrs = (Date.now() - st.time) / HOUR, why = [];
  if (extra >= db.rules.gap.value) why.push(`used about ${num(used)} L for ${num(km)} km, ${num(extra)} L more than expected`);
  if (km > Math.max(40, hrs * 110)) why.push(`odometer rose ${num(km)} km in ${hrs < 1 ? 'under an hour' : plural(Math.round(hrs), 'hour')}`);
  logEvent(v.id, who, 'in', `Returned ${away ? `${num(far)} km from ${s?.short}` : `to ${s?.short}`}${x.damage ? '. Damage noted: ' + x.damage : ''}`);
  Object.assign(v, { status: 'parked', holderId: null, since: Date.now(), due: null, purpose: '' }, away ? { lat: at.lat, lon: at.lon } : { lat: s.lat, lon: s.lon }); delete v.route; delete v.start;
  if (x.odo != null) v.odo = x.odo; if (x.level != null) v.level = x.level;
  db.alerts.filter(a => a.vehicleId === v.id && a.rule === 'late' && a.state === 'open').forEach(a => { a.state = 'closed'; a.closed = Date.now(); a.note = 'Vehicle returned'; });
  if (away) raiseAlert(v, 'away', `${nameOf(who)} pressed return, but the tracker shows it ${num(far)} km from ${s?.short}.`, who);
  if (why.length) raiseAlert(v, 'gap', `Trip by ${nameOf(who)}: ${why.join(', and ')}.`, who);
  ui.just = v.id; ui.drive = 'in'; save(); return '';
}
const CHECK_TEXT = { known: 'Vehicle is blocked', home: 'Vehicle is already out', service: 'Vehicle is in service', card: 'Driver has no working card', free: 'Driver still has another vehicle', active: 'Driver is not active', licence: 'Driving licence has expired', class: 'Licence class does not cover this vehicle', insurance: 'Insurance has expired', inspection: 'Inspection has expired', assigned: 'Driver is not the assigned driver' };
const blockers = (v, d, skip = []) => !v || !d ? '' : checkoutChecks(v, d).filter(c => !c.ok && c.stop && !skip.includes(c.key)).map(c => CHECK_TEXT[c.key]).join('. ');
/* With no vehicle given, both forms start by asking which one, then fill in what is known about it. */
const followPick = (d, back) => { const s = $('#i-v', d); if (s) s.onchange = () => { const v = veh(s.value); if (!v) return; $('#i-odo', d).value = v.odo; $('#i-level', d).value = v.level; if (!back) $('#i-d', d).value = v.driverId || ''; }; };
const odoCheck = v0 => (x, all) => { const v = v0 || veh(all.v); return v && x < v.odo ? `The last reading was ${num(v.odo)} km` : ''; };
actions.takeV = id => { const v0 = veh(id); if (!v0 && !myV().some(v => v.status === 'parked')) return toast('No vehicle is parked right now.', 'red'); followPick(form({ title: v0 ? `Give ${v0.plate} to a driver` : 'Give a vehicle to a driver', submit: 'Hand over', intro: 'The licence, insurance and inspection are checked before it is released.', fields: [
  ...(v0 ? [] : [{ name: 'v', label: 'Vehicle', options: vehOpts(v => v.status === 'parked'), any: 'Choose a vehicle', required: true, full: true }]),
  { name: 'd', label: 'Driver', options: drvOpts(d => d.active), any: 'Choose a driver', value: v0?.driverId, required: true, full: true, check: (x, all) => blockers(v0 || veh(all.v), drv(x)) },
  { name: 'purpose', label: 'Reason' }, { name: 'hours', label: 'Back in (hours)', type: 'number', min: 1, max: maxHours(), value: 8, required: true },
  { name: 'odo', label: 'Odometer (km)', type: 'number', min: 0, value: v0?.odo, required: true, check: odoCheck(v0) }, { name: 'level', label: 'Fuel level (%)', type: 'number', min: 0, max: 100, value: v0?.level, required: true }],
  run: x => { const v = v0 || veh(x.v), e = checkOut(v, drv(x.d), x); render(); toast(e || `${v.plate} is out with ${drv(x.d).name}`, e ? 'red' : ''); } })); };
actions.returnV = id => { const v0 = veh(id); if (!v0 && !myV().some(v => v.status === 'out')) return toast('No vehicle is out right now.', 'red'); followPick(form({ title: v0 ? `Take back ${v0.plate}` : 'Take a vehicle back', submit: 'Vehicle is back', intro: v0 && v0.tracker && isAway(v0) ? `The tracker shows it ${num(kmFromSite(v0))} km from ${site(v0.siteId).short}. If you return it now, an alert is raised.` : '', fields: [
  ...(v0 ? [] : [{ name: 'v', label: 'Vehicle', options: myV().filter(v => v.status === 'out').map(v => [v.id, `${v.plate}, ${nameOf(v.holderId)}`]), any: 'Choose a vehicle', required: true, full: true }]),
  { name: 'odo', label: 'Odometer (km)', type: 'number', min: 0, value: v0?.odo, required: true, check: odoCheck(v0) }, { name: 'level', label: 'Fuel level (%)', type: 'number', min: 0, max: 100, value: v0?.level, required: true },
  { name: 'damage', label: 'Damage', type: 'area', full: true }], run: x => { const v = v0 || veh(x.v), e = checkIn(v, x), al = openAlerts(v).filter(a => a.time > Date.now() - 5000)[0]; render(); toast(e || (al ? `${v.plate} is returned, but needs checking: ${al.detail}` : `${v.plate} is back`), e || al ? 'red' : ''); } }), true); };
actions.toService = id => { const v = veh(id); form({ title: `Send ${v.plate} to service`, submit: 'Send to service', intro: 'Someone has to answer for it while it is away. If it is not back in time, an alert is raised.', fields: [
  { name: 'd', label: 'Who takes it there', options: drvOpts(d => d.active), any: 'Choose a person', value: v.driverId, required: true, full: true, check: x => blockers(v, drv(x), ['insurance', 'inspection']) }, { name: 'garage', label: 'Garage', required: true, full: true }, { name: 'days', label: 'Back in (days)', type: 'number', min: 1, max: 60, value: 2, required: true }],
  run: x => { Object.assign(v, { status: 'service', since: Date.now(), due: Date.now() + x.days * DAY, garage: x.garage, sentWith: drv(x.d).name }); logEvent(id, x.d, 'service', `Sent to ${x.garage}`); save(); render(); toast(`${v.plate} sent to service`); } }); };
const endService = v => { Object.assign(v, { status: 'parked', since: Date.now(), due: null, garage: '', sentWith: '' }); db.alerts.filter(a => a.vehicleId === v.id && a.rule === 'late' && a.state === 'open').forEach(a => { a.state = 'closed'; a.closed = Date.now(); a.note = 'Back from service'; }); };
actions.serviceDone = id => { const v = veh(id); endService(v); v.serviceKm = v.odo + 15000; logEvent(id, null, 'service', 'Back from service'); save(); render(); toast(`${v.plate} is ready. Next service at ${num(v.serviceKm)} km`); };

actions.importCsv = () => {
  const d = dialog(`<form><h2>Import vehicles and drivers</h2><p>Save your Excel list as CSV and choose it here. Each row is one vehicle. Drivers in the list are added and assigned at the same time.</p>
    <p><button type="button" class="btn" id="tpl">${icon('down')}Download the template</button></p>
    <div class="fields"><label class="full">CSV file<input type="file" id="csvf" accept=".csv,text/csv,text/plain"></label><label class="full">Or paste rows here, headings first<textarea id="csvt" rows="5" placeholder="plate,make,model,fuel,driver"></textarea></label></div>
    <p class="err small" style="color:var(--red)" id="csve" role="alert"></p><div class="dlg-acts"><button type="button" class="btn" data-close="1">Cancel</button><button class="btn main">Import</button></div></form>`);
  $('#tpl', d).onclick = () => download('tekfen-fleet-template.csv', toCsv([CSV_COLS, ['34 ABC 123', 'TR', 'Ford', 'Ranger', 'Pickup', 2024, 'White', '', 'Diesel', 80, 8.9, 42000, db.sites[0]?.name || '', 'Driver name', '', 'B', '2030-01-31', '2027-06-30', '2027-09-30']]));
  $('#csvf', d).onchange = async e => { const f = e.target.files[0]; if (f) $('#csvt', d).value = await f.text(); };
  $('form', d).onsubmit = e => {
    e.preventDefault();
    const r = importRows($('#csvt', d).value);
    if (r.error) { $('#csve', d).textContent = r.error; return; }
    d.close(); save(); go('vehicles');
    dialog(`<div class="in"><h2>Imported ${plural(r.added, 'vehicle')}</h2><p>${plural(r.people, 'new driver')} added.</p>${r.skipped.length ? `<p>${plural(r.skipped.length, 'row')} skipped:</p><ul class="small" style="max-height:200px;overflow:auto">${r.skipped.map(s => `<li>Row ${s[0]}: ${h(s[1])}</li>`).join('')}</ul>` : ''}${r.missing.length ? `<div class="note amber"><p><b>Dates missing for ${num(r.missing.length)}.</b> They are treated as expired and cannot be taken until you add the date.</p></div><ul class="small" style="max-height:160px;overflow:auto">${r.missing.map(s => `<li>${h(s)}</li>`).join('')}</ul>` : ''}<div class="dlg-acts"><button class="btn main" data-close="1">Done</button></div></div>`);
  };
};
function importRows(text) {
  const rows = parseCsv(text || ''); if (rows.length < 2) return { error: 'Add a heading row and at least one vehicle row.' };
  const head = rows[0].map(x => fold(x).replace(/_/g, '')), at = (...n) => n.map(x => head.indexOf(x)).find(i => i >= 0) ?? -1;
  const ix = { plate: at('plate', 'plaka'), cc: at('country', 'ulke'), make: at('make', 'marka'), model: at('model'), type: at('type', 'tip'), year: at('year', 'yil'), colour: at('colour', 'color', 'renk'), vin: at('vin', 'sasi', 'sasino'), fuel: at('fuel', 'yakit'), tank: at('tanklitres', 'tank', 'depo'), norm: at('litresper100km'), odo: at('odometer', 'km', 'kilometre'), site: at('site', 'saha', 'santiye'), driver: at('driver', 'surucu', 'sofor'), phone: at('driverphone', 'telefon'), lic: at('licenceclass'), licExp: at('licenceexpiry'), ins: at('insuranceuntil', 'sigorta'), insp: at('inspectionuntil', 'muayene') };
  if (ix.plate < 0 || ix.model < 0) return { error: 'The first row needs at least the headings “plate” and “model”.' };
  const out = { added: 0, people: 0, skipped: [], missing: [] }, NONE = Date.now() - DAY, between = (x, lo, hi) => x != null && x >= lo && x <= hi ? x : null;
  const n = s => { s = String(s).replace(/\s/g, ''); if (!s) return null; const x = +(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) || /,\d{1,2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '')); return Number.isFinite(x) ? x : null; };
  const date = s => { const m = String(s).match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/), t = Date.parse(m ? `${m[3]}-${m[2].padStart(2, 0)}-${m[1].padStart(2, 0)}T23:59` : s); return Number.isNaN(t) ? null : t; };
  rows.slice(1).forEach((r, i) => {
    const g = k => ix[k] >= 0 ? r[ix[k]] || '' : '', p = g('plate');
    if (!p) return out.skipped.push([i + 2, 'no plate']);
    if (db.vehicles.some(v => fold(v.plate) === fold(p))) return out.skipped.push([i + 2, `${p} is already on the list`]);
    const known = MODELS.find(m => fold(m[1]) === fold(g('model')));
    const cc = (g('cc') || 'TR').toUpperCase().slice(0, 2);
    let s = g('site') ? db.sites.find(x => [x.name, x.short].some(y => fold(y) === fold(g('site')))) : db.sites[0];
    if (!s) return out.skipped.push([i + 2, `site “${g('site')}” does not exist yet`]);
    let d = null;
    if (g('driver')) { d = db.drivers.find(x => fold(x.name) === fold(g('driver'))); if (!d) { d = { id: uid('d'), name: g('driver'), phone: g('phone'), siteId: s.id, licence: LICENCES.includes(g('lic').toUpperCase()) ? g('lic').toUpperCase() : known?.[2] === 'Truck' ? 'C' : 'B', licenceNo: '', licenceExpiry: date(g('licExp')) || NONE, active: true, note: '' }; if (!date(g('licExp'))) out.missing.push(`${d.name}: licence date`); db.drivers.push(d); out.people++; } }
    const odo = n(g('odo')) || 0, fuel = FUELS.find(x => fold(x) === fold(g('fuel'))) || { dizel: 'Diesel', motorin: 'Diesel', benzin: 'Petrol', hibrit: 'Hybrid', elektrik: 'Electric' }[fold(g('fuel'))] || known?.[3] || 'Diesel';
    const v = { id: uid('v'), plate: p.toUpperCase(), cc, make: g('make') || known?.[0] || 'Unknown', model: g('model') || 'Unknown', type: TYPES.find(x => fold(x) === fold(g('type'))) || known?.[2] || 'Car', year: n(g('year')) || new Date().getFullYear(), colour: g('colour'), vin: g('vin'), fuel, tank: between(n(g('tank')), 1, 1500) || known?.[4] || 60, norm: between(n(g('norm')), 1, 80) || known?.[5] || 8, value: known?.[6] || 0, odo, level: 100, siteId: s.id, driverId: d?.id || null, status: 'parked', holderId: null, since: Date.now(), due: null, purpose: '', serviceKm: odo + 15000, lat: s.lat, lon: s.lon, insurance: date(g('ins')) || NONE, inspection: date(g('insp')) || NONE, tracker: false, backup: false, starterLock: false };
    const no = [!date(g('ins')) && 'insurance date', !date(g('insp')) && 'inspection date'].filter(Boolean); if (no.length) out.missing.push(`${v.plate}: ${no.join(' and ')}`);
    db.vehicles.push(v); logEvent(v.id, null, 'edit', 'Imported from a list'); out.added++;
  });
  return out;
}

/* ================= Drivers ================= */
views.drivers = id => {
  if (id) return drvPage(id);
  const f = ui.d, q = fold(f.q);
  const L = myD().filter(d => { const n = licenceDays(d), out = myV().some(v => v.holderId === d.id), as = myV().some(v => v.driverId === d.id); return (!q || fold([d.name, d.phone, d.licenceNo].join(' ')).includes(q)) && (!f.site || d.siteId === f.site) && (!f.lic || (f.lic === 'expired' ? n < 0 : f.lic === 'soon' ? n >= 0 && n <= db.settings.soon : n > db.settings.soon)) && (!f.has || { out, none: !as, off: !d.active }[f.has]); }).sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  return `<header class="head"><h1>Drivers</h1><p>Everyone who may drive, what they have now, and whether their licence is still valid.</p><div class="acts"><button class="btn main" data-act="addDriver">${icon('plus')}Add a driver</button></div></header>
  <div class="filters">${search('d.q', 'Search', 'Name, phone or licence number')}${pick('d.site', 'Site', siteOpts())}${pick('d.lic', 'Licence', [['ok', 'Valid'], ['soon', 'Due soon'], ['expired', 'Expired']], 'Any')}${pick('d.has', 'Vehicle', [['out', 'Driving now'], ['none', 'No assigned vehicle'], ['off', 'Not active']], 'Any')}</div>
  <div class="scroll">${L.length ? `<p class="muted" style="margin:0 0 12px">${plural(L.length, 'driver')}</p>` + `<div class="cards people2">${L.map(drvCard).join('')}</div>` : empty(myD().length ? 'No driver matches' : 'No drivers yet', myD().length ? 'Change the search or a filter.' : 'Add the people who are allowed to drive.', myD().length ? '' : '<button class="btn main" data-act="addDriver">Add a driver</button>')}</div>`;
};
function driverForm(d) {
  const n = d || { siteId: db.sites[0]?.id, licence: 'B', active: true, licenceExpiry: Date.now() + 365 * DAY };
  const fields = [
    { name: 'photo', label: 'Photo', type: 'photo', value: n.photo, name1: n.name }, { name: 'name', label: 'Full name', value: n.name, required: true, full: true }, { name: 'phone', label: 'Phone', type: 'tel', value: n.phone }, { name: 'siteId', label: 'Site', options: siteOpts(), value: n.siteId, required: true },
    { name: 'licence', label: 'Licence class', options: LICENCES, value: n.licence, required: true }, { name: 'licenceNo', label: 'Licence number', value: n.licenceNo }, { name: 'licenceExpiry', label: 'Licence valid until', type: 'date', value: isoDay(n.licenceExpiry), required: true },
    { name: 'note', label: 'Note', value: n.note }, { name: 'active', label: 'Allowed to drive', type: 'tick', value: n.active, full: true }];
  form({ title: d ? `Edit ${d.name}` : 'Add a driver', submit: d ? 'Save changes' : 'Add driver', fields,
    run: x => { x.licenceExpiry = new Date(x.licenceExpiry + 'T23:59').getTime(); if (d) { const C = changed(d, x, fields); Object.assign(d, x); if (C.length) logEvent(null, d.id, 'edit', 'Changed ' + C.join('; ')); } else { db.drivers.push(d = { id: uid('d'), ...x }); logEvent(null, d.id, 'edit', 'Added as a driver'); } save(); go('drivers/' + d.id); toast(`${d.name} saved`); } });
}
actions.addDriver = () => driverForm(); actions.editDriver = id => driverForm(drv(id));
actions.dropDriver = id => { const d = drv(id); if (db.vehicles.some(v => v.holderId === id)) return toast(`${d.name} has a vehicle out. Return it first.`, 'red'); ask({ title: `Remove ${d.name}?`, text: 'Their card stops working and their vehicles become unassigned. Past trips and fuel records keep the name.', yes: 'Remove driver', red: true, run: () => { db.gone[id] = d.name; db.drivers = db.drivers.filter(x => x.id !== id); db.tags = db.tags.filter(t => t.driverId !== id); db.vehicles.forEach(v => { if (v.driverId === id) v.driverId = null; }); save(); go('drivers'); toast(`${d.name} removed`); } }); };
function drvPage(id) {
  const d = drv(id); if (!d || !inScope(d)) return `<div class="sheet">${empty('This driver is not on the list', 'They may have been removed.', '<a class="btn" href="#/drivers">See all drivers</a>')}</div>`;
  const a = db.vehicles.filter(v => v.driverId === id), o = db.vehicles.find(v => v.holderId === id), T = db.tags.filter(t => t.driverId === id), n = licenceDays(d);
  const F = [...myV().flatMap(checkedFills), ...myM().flatMap(checkedMach)].filter(f => f.driverId === id), kit = db.machines.filter(m => m.operators.includes(id)), ev = mineOnly(db.events).filter(e => e.driverId === id && (e.vehicleId ? veh(e.vehicleId) : e.machineId ? mach(e.machineId) : true)).sort((x, y) => y.time - x.time).slice(0, 12);
  return `<header class="dhero" id="dhero">${face(d, 'huge')}<div><h1>${h(d.name)}</h1><p>${h(site(d.siteId)?.name)}, licence class ${h(d.licence)}</p><p>${!d.active ? state('red', 'Not allowed to drive') : o ? state('blue', trip(o) ? 'Driving now' : 'Has a vehicle') : n < 0 ? state('red', 'Licence expired') : state('ok', 'Ready to drive')}</p>${o ? `<p data-live="${o.id}">${h(whereText(o))}</p>` : ''}</div><div class="acts">${d.phone ? `<a class="btn main" href="tel:${h(d.phone.replace(/[^\d+]/g, ''))}">${icon('phone')}Call</a>` : ''}${o ? `<button class="btn" data-act="showOnMap" data-id="${o.id}">${icon('map')}Show on map</button>` : ''}<button class="btn" data-act="editDriver" data-id="${id}">Edit</button><button class="btn" data-act="dropDriver" data-id="${id}">Remove</button></div></header>
  ${o || a[0] ? `<a class="sheet drivecar" href="#/vehicles/${(o || a[0]).id}"><span class="dcv">${art(o || a[0])}</span><span><small>${o ? 'Has this vehicle now' : 'Usually drives'}</small><b>${h(model(o || a[0]))}</b>${plate(o || a[0])}</span></a>` : ''}
  ${n <= db.settings.soon ? `<div class="note ${n < 0 ? 'red' : 'amber'}" style="margin-bottom:16px"><p>The driving licence ${n < 0 ? 'expired' : 'expires'} ${daysText(n)}. ${n < 0 ? 'Checkouts are blocked until it is renewed.' : 'Checkouts stop on that day.'}</p></div>` : ''}
  <div class="cols"><section class="sheet pad"><h2 style="margin-bottom:14px">Details</h2><dl class="facts">${[['Phone', h(d.phone || 'Not set')], ['Licence class', h(d.licence)], ['Licence number', h(d.licenceNo || 'Not set')], ['Valid until', day(d.licenceExpiry)], ['Driving now', o ? plate(o, false, true) : 'No'], ['Assigned', a.map(v => plate(v, false, true)).join(' ') || 'None'], ...(kit.length ? [['May fuel', kit.map(m => plate(m, false, true)).join(' ')]] : []), ['Driver card', T.map(t => `${h(t.id)} ${tagState(t)}`).join('<br>') || 'None'], ['Fuel recorded', `${num(F.reduce((s, f) => s + f.litres, 0))} L`], ['Fuel to check', plural(F.filter(f => f.flags.length).length, 'record')]].map(([k, y]) => `<div><dt>${k}</dt><dd>${y}</dd></div>`).join('')}</dl>${T.some(t => t.state === 'active') ? '' : `<button class="btn" style="margin-top:16px" data-act="addCard" data-id="${id}">Give a driver card</button>`}</section>
  <section class="sheet pad"><h2 style="margin-bottom:14px">Trips</h2><ul class="line">${ev.map(e => `<li class="${e.type}">${assetOf(e) ? plate(assetOf(e), false, true) + ' ' : ''}${h(e.text)}<time>${dayTime(e.time)}</time></li>`).join('') || '<li>No trips recorded</li>'}</ul></section></div>`;
}

/* ================= Fuel ================= */
views.fuel = id => {
  if (id) return fuelSub(id);
  const f = ui.f, from = f.days ? Date.now() - f.days * DAY : 0, q = fold(f.q);
  const shown = v => (!f.site || v.siteId === f.site) && (!f.type || v.fuel === f.type) && (!f.kind || (f.kind === 'm') === !v.plate);
  const gone = f.flag === 'void', all = [...myV(), ...myM()].filter(shown).flatMap(v => (gone ? db.fuel.filter(x => x.void && (x.vehicleId || x.machineId) === v.id).map(x => ({ ...x, rate: null, extra: 0, extraCost: 0, flags: [`Removed by ${x.void.by || 'unknown'}: ${x.void.why}`] })) : v.plate ? checkedFills(v) : checkedMach(v)).map(x => ({ ...x, v })));
  const L = all.filter(x => x.time >= from && (!q || fold(codeOf(x.v) + model(x.v) + (drv(x.driverId)?.name || '')).includes(q)) && (!f.flag || gone || (f.flag === 'yes') === !!x.flags.length)).sort((a, b) => b.time - a.time);
  const lit = L.reduce((s, x) => s + x.litres, 0), cost = L.reduce((s, x) => s + x.cost, 0), bad = L.filter(x => x.flags.length), extra = bad.reduce((s, x) => s + x.extraCost, 0);
  const span = f.days ? +f.days : Math.min(365, Math.ceil((Date.now() - Math.min(...L.map(x => x.time), Date.now())) / DAY) || 7), size = span > 120 ? 30 : span > 31 ? 7 : span > 7 ? 2 : 1, n = Math.ceil(span / size), base = Date.now() - n * size * DAY;
  const bins = Array.from({ length: n }, (_, i) => { const t = base + i * size * DAY, b = L.filter(x => x.time > t && x.time <= t + size * DAY), s = b.reduce((y, x) => y + x.litres, 0), lab = new Date(t + DAY).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); return { label: lab, value: s, tip: `${lab}${size > 1 ? ` and ${size === 2 ? 'the next day' : `the ${size - 1} days after`}` : ''}\n${num(s)} L in ${plural(b.length, 'fill-up')}\n${lira(b.reduce((y, x) => y + x.cost, 0))}` }; });
  return `<header class="head"><h1>Fuel</h1><p>Every fill-up is checked against the tank size, the distance or hours worked, and the driver’s tap.</p><div class="acts"><button class="btn" data-act="exportF">${icon('down')}Export</button><button class="btn main" data-act="addFuel">${icon('plus')}Add a fill-up</button></div></header>${fuelTabs('')}
  <div class="filters solo">${search('f.q', 'Search', 'Plate, machine, model or driver')}${pick('f.days', 'Period', [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']], 'All records')}${pick('f.site', 'Site', siteOpts())}${pick('f.kind', 'Show', [['v', 'Vehicles only'], ['m', 'Machines only']], 'Vehicles and machines')}${pick('f.type', 'Fuel', [...new Set(myV().map(v => v.fuel))])}${pick('f.flag', 'Check result', [['yes', 'Needs checking'], ['no', 'Looks right'], ['void', 'Removed records']], 'Any')}</div>
  <dl class="stats"><div><dt>Litres</dt><dd>${num(lit)}</dd></div><div><dt>Spent</dt><dd>${liraShort(cost)}</dd></div><div><dt>Records to check</dt><dd>${bad.length}<small>of ${plural(L.length, 'fill-up')}</small></dd></div><div><dt>Fuel not explained</dt><dd>${liraShort(extra)}<small>litres beyond the tank or the distance</small></dd></div></dl>
  <div class="cols wide-l sec"><section class="sheet pad"><h2>Litres filled</h2>${L.length ? columns(bins, { label: 'Litres filled over time' }) : empty('No fill-ups in this period', 'Choose a longer period.')}</section>
  <section class="sheet pad"><h2>How the checks work</h2><ul class="checks" style="margin-top:8px"><li>${icon('fuel')}<span>More litres than the tank holds</span></li><li>${icon('road')}<span>Use more than <b>${db.settings.tolerance}%</b> above what it should burn</span></li><li>${icon('tag')}<span>No driver card tapped at the pump</span></li><li>${icon('warn')}<span>Odometer or hour meter not higher than last time, or two fills within 6 hours</span></li></ul><label class="small" style="display:block;margin-top:10px">Allowed difference: ${db.settings.tolerance}%<input type="range" id="tol" min="10" max="60" step="5" value="${db.settings.tolerance}" data-change="setTol"></label></section></div>
  <section class="sec" id="fuelrows"><header><h2>Fill-ups</h2><p>Consumption assumes the tank was filled up each time. A flag means someone should look, not that a driver did something wrong.</p></header>
  <div class="scroll solo">${L.length && phone() ? cards(L.slice(0, 40).map(fuelCard).join('')) + (L.length > 40 ? `<p class="muted" style="padding:14px 4px">Showing the latest 40 of ${L.length}. Search or filter to find others.</p>` : '') : L.length ? `<table><thead><tr><th>Date</th><th>Filled</th><th>By</th><th class="r">Litres</th><th class="r">Cost</th><th class="r">Use</th><th>Where</th><th>Check</th><th></th></tr></thead><tbody>${L.slice(0, 80).map(x => `<tr><td style="white-space:nowrap">${dayTime(x.time)}</td><td>${plate(x.v, false, true)}</td><td>${person(drv(x.driverId) || { name: nameOf(x.driverId) || 'Unknown' })}</td><td class="r">${num(x.litres, 1)}</td><td class="r">${lira(x.cost)}</td><td class="r">${useText(x)}<small>expected ${x.norm || x.v.norm}</small></td><td>${h(x.station)}${tnk(x.tankId) ? `<small>${h(tnk(x.tankId).code)}</small>` : ''}</td><td style="min-width:190px">${x.flags.length ? state('amber', 'Needs checking') + `<small>${x.flags.map(h).join('<br>')}</small>` : state('ok', 'Looks right')}</td><td>${x.void ? '' : `<button class="btn bare" data-act="dropFuel" data-id="${x.id}" aria-label="Remove fill-up of ${dayTime(x.time)}">Remove</button>`}</td></tr>`).join('')}</tbody></table>${L.length > 80 ? `<p class="pad muted">Showing the latest 80 of ${L.length}. Export to see them all.</p>` : ''}` : empty('No fill-ups match', 'Change the filters, or add the first one.', '<button class="btn main" data-act="addFuel">Add a fill-up</button>')}</div></section>`;
};
actions.setTol = (_, el) => { logEvent(null, null, 'edit', `Allowed fuel difference: ${db.settings.tolerance}% to ${+el.value}%`); db.settings.tolerance = Math.min(60, Math.max(10, +el.value || 25)); save(); render(); };
actions.addFuel = id => {
  if (!db.vehicles.length) return toast('Add a vehicle first.', 'red');
  const v = veh(id), own = me?.role === 'driver', from = own ? v?.start?.time || Date.now() - DAY : 0; if (own && v?.holderId !== me.driverId) return toast('Take a vehicle first, then add its fuel.', 'red');
  form({ title: v ? `Add a fill-up for ${v.plate}` : 'Add a fill-up', submit: 'Add fill-up', fields: [
    ...(v ? [] : [{ name: 'v', label: 'Vehicle', options: vehOpts(), any: 'Choose a vehicle', required: true, full: true }]),
    ...(own ? [] : [{ name: 'd', label: 'Driver', options: drvOpts(), any: 'Unknown', value: v?.holderId || v?.driverId }]), { name: 'time', label: 'Date and time', type: 'datetime-local', value: isoTime(Date.now()), required: true, check: x => new Date(x) > Date.now() + 6e4 ? 'This is in the future' : own && new Date(x) < from - 6e4 ? `You took the vehicle at ${dayTime(from)}` : '' },
    { name: 'litres', label: 'Litres', type: 'number', min: 0.1, max: 2000, required: true }, { name: 'cost', label: 'Total cost (₺)', type: 'number', min: 0, required: true },
    { name: 'odo', label: 'Odometer (km)', type: 'number', min: 0, value: v?.odo, required: true, check: (x, all) => { const w = v || veh(all.v); return own && x < w.odo ? `The last reading was ${num(w.odo)} km` : w && x > w.odo + 3000 ? `That is ${num(x - w.odo)} km more than the last reading. Check the number` : ''; } }, { name: 'station', label: 'Where', options: ['Fuel card', 'Paid by driver', 'Site pump'], value: 'Fuel card', required: true, hint: 'At the site pump, use Tap to fuel. Choose it here only if the tap did not work.' },
    ...(own ? [] : [{ name: 'tapped', label: 'I have seen the driver card tap on the pump record', type: 'tick', full: true }])],
    run: x => { const w = v || veh(x.v), t = new Date(x.time).getTime(), rec = { id: uid('f'), vehicleId: w.id, driverId: own ? me.driverId : x.d || null, time: t, litres: x.litres, cost: x.cost, odo: x.odo, station: x.station, tapped: !!x.tapped, tank: w.tank, norm: w.norm, projectId: w.projectId || null, ...(x.station === 'Site pump' && w.fuel === 'Diesel' ? { tankId: db.tanks.find(k => k.siteId === w.siteId && !k.bowser)?.id } : {}), entered: Date.now(), by: me?.name || '', holder: w.holderId && t >= w.since ? w.holderId : null };
      db.fuel.push(rec); w.odo = Math.max(w.odo, x.odo); if (rec.time >= Math.max(...fillsOf(w).map(f => f.time))) w.level = Math.min(100, Math.max(w.level, Math.round(w.level + x.litres / w.tank * 100))); logEvent(w.id, rec.driverId, 'fuel', `Filled ${num(x.litres, 1)} L`); save(); render(); const g = checkedFills(w).find(f => f.id === rec.id).flags; toast(g.length ? `Saved, but needs checking: ${g[0]}` : 'Fill-up saved. It looks right.', g.length ? 'red' : ''); } });
};
actions.dropFuel = id => { const f = db.fuel.find(x => x.id === id), v = assetOf(f); form({ title: 'Remove this fill-up?', intro: 'It no longer counts in the totals. The record itself is kept under “Removed records”, with your name and the reason.', submit: 'Remove fill-up', fields: [{ name: 'why', label: 'Reason', required: true, full: true }], run: x => { f.void = { by: me?.name || '', time: Date.now(), why: x.why }; (v?.plate ? (_, ...a) => logEvent(v.id, ...a) : logM)(v || { id: f.machineId }, f.driverId, 'edit', `Fill-up of ${num(f.litres, 1)} L removed: ${x.why}`); save(); render(); toast('Fill-up removed'); } }); };
actions.exportF = () => { const L = [...myV(), ...myM()].flatMap(v => (v.plate ? checkedFills(v) : checkedMach(v)).map(x => ({ ...x, v }))).sort((a, b) => b.time - a.time); download('tekfen-fuel.csv', toCsv([['date', 'plate_or_machine', 'driver', 'litres', 'cost_try', 'odometer', 'hour_meter', 'litres_per_100km', 'litres_per_hour', 'where', 'cost_code', 'to_check'], ...L.map(x => [isoTime(x.time).replace('T', ' '), codeOf(x.v), nameOf(x.driverId), x.litres, x.cost, x.odo, x.hours, x.machineId ? '' : x.rate?.toFixed(1), x.machineId ? x.rate?.toFixed(1) : '', x.station, prj(x.projectId)?.code, x.flags.join('; ')])])); toast(`Exported ${plural(L.length, 'fill-up')}`); };

/* ================= Service and papers ================= */
views.papers = () => {
  const f = ui.p, L = [];
  myV().forEach(v => { papersOf(v).forEach(p => L.push({ kind: p.label, v, siteId: v.siteId, days: p.days, when: day(p.time) })); const k = v.serviceKm - v.odo; L.push({ kind: 'Service', v, siteId: v.siteId, days: k < 0 ? -1 : k < 1500 ? 15 : 400, when: `${num(v.serviceKm)} km`, text: k < 0 ? `${num(-k)} km overdue` : `in ${num(k)} km` }); });
  myM().filter(m => m.active).forEach(m => {
    const k = m.serviceH - m.hours, c = certDays(m), e = m.until ? Math.floor((m.until - Date.now()) / DAY) : null; L.push({ kind: 'Service', m, siteId: m.siteId, days: k < 0 ? -1 : k < 50 ? 15 : 400, when: `${num(m.serviceH)} h`, text: k < 0 ? `${num(-k)} h overdue` : `in ${num(k)} h` });
    if (m.cert) L.push({ kind: 'Lifting certificate', m, siteId: m.siteId, days: c, when: day(m.cert.until) }); if (e != null) L.push({ kind: 'Rental contract', m, siteId: m.siteId, days: e, when: day(m.until), text: (e < 0 ? 'Ended ' : 'Ends ') + daysText(e) });
  });
  myD().filter(d => d.active).forEach(d => L.push({ kind: 'Licence', d, siteId: d.siteId, days: licenceDays(d), when: day(d.licenceExpiry) }));
  const R = L.filter(x => (!f.kind || x.kind === f.kind) && (!f.site || x.siteId === f.site) && (!f.when || (f.when === 'late' ? x.days < 0 : x.days <= +f.when))).sort((a, b) => a.days - b.days);
  return `<header class="head"><h1>Service and papers</h1><p>Insurance, inspection, service, driving licences, lifting certificates and rental contracts in one queue, soonest first. An expired vehicle paper or licence blocks the next checkout.</p></header>
  <div class="filters">${pick('p.kind', 'Show', ['Insurance', 'Inspection', 'Service', 'Licence', 'Lifting certificate', 'Rental contract'], 'Everything')}${pick('p.when', 'Due', [['late', 'Overdue only'], ['30', 'Within 30 days'], ['90', 'Within 90 days']], 'Any time')}${pick('p.site', 'Site', siteOpts())}</div>
  <div class="scroll">${R.length && phone() ? cards(R.slice(0, 60).map(paperCard).join('')) : R.length ? `<table><thead><tr><th>What</th><th>Vehicle, machine or driver</th><th>Site</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>${R.slice(0, 120).map(x => `<tr><td>${x.kind}</td><td>${x.v || x.m ? plate(x.v || x.m, false, true) + `<small>${h(model(x.v || x.m))}</small>` : `<a class="plain" href="#/drivers/${x.d.id}">${person(x.d)}</a>`}</td><td>${h(site(x.siteId)?.short)}</td><td>${x.when}</td><td>${state(x.days < 0 ? 'red' : x.days <= 30 ? 'amber' : 'ok', x.text || (x.days < 0 ? 'Expired ' : 'Expires ') + daysText(x.days))}</td><td class="r"><button class="btn" data-act="renew" data-id="${(x.v || x.m || x.d).id}" data-k="${x.kind}">${x.kind === 'Service' ? 'Record service' : 'Renew'}</button></td></tr>`).join('')}</tbody></table>` : empty('Nothing is due', 'Choose a longer period to look further ahead.')}</div>`;
};
actions.renew = (id, el) => {
  const k = el.dataset.k; if (mach(id)) return actions[{ Service: 'serviceM', 'Lifting certificate': 'certM' }[k] || 'editMachine'](id);
  if (k === 'Service') { const v = veh(id); return form({ title: `Record service for ${v.plate}`, submit: 'Save service', fields: [{ name: 'odo', label: 'Odometer (km)', type: 'number', min: 0, value: v.odo, required: true }, { name: 'next', label: 'Next service after (km)', type: 'number', min: 500, max: 100000, value: 15000, required: true }], run: x => { v.odo = Math.max(v.odo, x.odo); v.serviceKm = x.odo + x.next; if (v.status === 'service') endService(v); logEvent(id, null, 'service', `Serviced at ${num(x.odo)} km`); save(); render(); toast('Service saved'); } }); }
  const o = k === 'Licence' ? drv(id) : veh(id), key = { Licence: 'licenceExpiry', Insurance: 'insurance', Inspection: 'inspection' }[k];
  form({ title: `Renew ${k.toLowerCase()} for ${o.plate || o.name}`, submit: 'Save new date', fields: [{ name: 't', label: 'Valid until', type: 'date', value: isoDay(Math.max(o[key], Date.now()) + 365 * DAY), required: true, full: true }], run: x => { o[key] = new Date(x.t + 'T23:59').getTime(); if (o.plate) logEvent(id, null, 'edit', `${k} renewed until ${day(o[key])}`); save(); render(); toast(`${k} renewed`); } });
};
