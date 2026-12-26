/* Data model, sample fleet and the checks that run on it. */
const HOUR = 36e5, DAY = 864e5;
const STORE = 'tekfen-fleet-v1';

const STATUS = {
  parked:  { label: 'Parked',             tone: 'ok' },
  out:     { label: 'Out',                tone: 'blue' },
  service: { label: 'In service',         tone: 'grey' },
  alert:   { label: 'No known driver',    tone: 'red' },
  stolen:  { label: 'Reported stolen',    tone: 'red' }
};
const TYPES = ['Pickup', 'Van', 'Car', 'SUV', 'Truck'];
const FUELS = ['Diesel', 'Petrol', 'Hybrid', 'Electric', 'LPG'];
const LICENCES = ['B', 'C', 'CE', 'D'];

/* make, model, type, fuel, tank (L), expected L/100 km, replacement value (TRY) */
const MODELS = [
  ['Ford', 'Ranger', 'Pickup', 'Diesel', 80, 8.9, 2350000],
  ['Toyota', 'Hilux', 'Pickup', 'Diesel', 80, 9.1, 2600000],
  ['Isuzu', 'D-Max', 'Pickup', 'Diesel', 76, 8.6, 2150000],
  ['Mitsubishi', 'L200', 'Pickup', 'Diesel', 75, 8.8, 2100000],
  ['Ford', 'Transit', 'Van', 'Diesel', 80, 9.4, 1950000],
  ['Mercedes-Benz', 'Sprinter', 'Van', 'Diesel', 71, 10.2, 2900000],
  ['Volkswagen', 'Transporter', 'Van', 'Diesel', 70, 8.4, 2250000],
  ['Fiat', 'Egea', 'Car', 'Diesel', 50, 5.2, 1150000],
  ['Renault', 'Megane', 'Car', 'Petrol', 50, 6.4, 1450000],
  ['Toyota', 'Corolla', 'Car', 'Hybrid', 43, 4.8, 1700000],
  ['Dacia', 'Duster', 'SUV', 'Petrol', 50, 7.1, 1550000],
  ['Ford', 'F-MAX', 'Truck', 'Diesel', 600, 31, 5400000],
  ['Mercedes-Benz', 'Actros', 'Truck', 'Diesel', 600, 30, 6100000]
];

const RULES = [
  { id: 'notap', name: 'Moved without a driver tap', tone: 'red', needs: 'NFC tag and tracker',
    why: 'The engine started and nobody checked the vehicle out.', does: 'Alerts the site manager and marks the vehicle red on Home and the map.' },
  { id: 'fence', name: 'Left the site out of hours', tone: 'red', needs: 'Tracker',
    why: 'The vehicle crossed the site boundary while the site was closed.', does: 'Alerts the site manager and the duty phone.' },
  { id: 'tracker', name: 'Tracker lost power', tone: 'red', needs: 'Tracker with backup battery',
    why: 'Someone may have pulled the main tracker. The hidden backup keeps reporting.', does: 'Alerts the duty phone and switches the map to the backup tracker.' },
  { id: 'fueldrop', name: 'Fuel fell while parked', tone: 'amber', needs: 'Fuel level reading', unit: 'litres', value: 15,
    why: 'The level dropped by more than the limit with the engine off.', does: 'Opens a fuel check for the site manager.' },
  { id: 'late', name: 'Not returned on time', tone: 'amber', needs: 'NFC tag', unit: 'hours late', value: 3,
    why: 'The driver kept the vehicle past the return time they gave.', does: 'Messages the driver first, then the site manager.' },
  { id: 'papers', name: 'Out with expired papers', tone: 'amber', needs: 'Nothing extra',
    why: 'Insurance, inspection or the driver’s licence has run out.', does: 'Tells the fleet office and blocks the next checkout.' },
  { id: 'away', name: 'Returned away from its site', tone: 'red', needs: 'Tracker',
    why: 'A driver pressed return, but the tracker shows the vehicle somewhere else.', does: 'Keeps the real position on the map and alerts the site manager.' },
  { id: 'gap', name: 'Fuel or distance does not add up', tone: 'amber', needs: 'Nothing extra', unit: 'litres', value: 15,
    why: 'The fuel level and odometer are compared at every handover. More went missing than the trip can explain.', does: 'Opens a check with the names of both drivers.' },
  { id: 'refused', name: 'Refused at a tap', tone: 'amber', needs: 'NFC tag',
    why: 'Someone tapped a vehicle or machine they may not use, or used a lost card.', does: 'Tells the site manager who tried, and why it was refused.' },
  { id: 'tankloss', name: 'Fuel missing from a site tank', tone: 'red', needs: 'Stock check or tank sensor', unit: 'litres', value: 150,
    why: 'The stock check found less than the deliveries and pump records explain.', does: 'Alerts the site manager with the litres that are missing.' }
];

const CASE_STEPS = [
  ['call', 'Call the last driver and the site manager', 'Rule out a mistake or an emergency first. Most alerts end here.'],
  ['police', 'Call 112 and share the live position', 'Let the police approach the vehicle. Nobody from the site should follow it.'],
  ['starter', 'Block the next engine start', 'The starter lock takes effect once the engine is off. It never stops a moving vehicle.'],
  ['report', 'Record the police report number', 'The insurer and every site will ask for it.'],
  ['gates', 'Warn every site gate', 'The plate shows red on the gate list at all sites.'],
  ['insurer', 'Tell the insurer', 'Send the vehicle sheet with tag history and last positions.']
];

const TAG_KINDS = {
  windscreen: 'Windscreen',
  key: 'Key ring',
  fuel: 'Fuel flap',
  hidden: 'Hidden identity tag',
  card: 'Driver card',
  machine: 'Machine tag'
};

function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function seedDb() {
  const r = rng(1956), now = Date.now();
  const pick = a => a[Math.floor(r() * a.length)];
  const between = (a, b) => a + r() * (b - a);

  const sites = [
    { id: 'ist', name: 'İstanbul head office', short: 'İstanbul', cc: 'TR', lat: 41.08, lon: 29.01, radius: 0.6, open: '07:00', close: '20:00' },
    { id: 'cey', name: 'Ceyhan fabrication', short: 'Ceyhan', cc: 'TR', lat: 36.95, lon: 35.82, radius: 1.8, open: '06:00', close: '19:00' },
    { id: 'der', name: 'Derince fabrication', short: 'Derince', cc: 'TR', lat: 40.75, lon: 29.83, radius: 1.2, open: '06:00', close: '19:00' },
    { id: 'bay', name: 'Bayıl fabrication', short: 'Bayıl', cc: 'AZ', lat: 40.34, lon: 49.83, radius: 1.4, open: '07:00', close: '19:00' },
    { id: 'aty', name: 'Atyrau fabrication', short: 'Atyrau', cc: 'KZ', lat: 47.1, lon: 51.92, radius: 2, open: '07:00', close: '19:00' }
  ];
  const trF = ['Ahmet', 'Mehmet', 'Mustafa', 'Elif', 'Hüseyin', 'Zeynep', 'Emre', 'Burak', 'Serkan', 'Ayşe', 'Murat', 'Okan', 'Hakan', 'Derya', 'Yusuf', 'Kemal', 'Selin', 'Tolga', 'Gökhan', 'Fatma', 'İbrahim', 'Cem', 'Volkan', 'Nuri', 'Ferhat', 'Sibel', 'Onur', 'Rıza', 'Levent', 'Umut'];
  const trL = ['Yıldız', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Aydın', 'Özkan', 'Arslan', 'Doğan', 'Koç', 'Kurt', 'Aksoy', 'Polat', 'Güneş', 'Taş', 'Erdem', 'Bulut', 'Keskin', 'Uçar', 'Sezer', 'Tunç', 'Baran', 'Işık', 'Önal', 'Karaca', 'Tekin', 'Acar', 'Bozkurt', 'Çetin', 'Duman'];
  const azN = ['Elçin Məmmədov', 'Rəşad Əliyev', 'Nigar Hüseynova', 'Tural Quliyev', 'Orxan Həsənov', 'Kamran İsmayılov', 'Vüsal Abbasov', 'Samir Rzayev'];
  const kzN = ['Yerlan Abenov', 'Nurlan Serikov', 'Aigerim Bekova', 'Daulet Omarov', 'Askar Zhunusov', 'Marat Iskakov', 'Dana Kenzhebekova'];

  const plan = {
    ist: [7, 9, 8, 10, 7, 4, 9, 6, 8, 10],
    cey: [0, 1, 4, 0, 2, 11, 3, 4, 1, 12, 0, 5, 2, 6],
    der: [2, 4, 0, 11, 6, 1, 10, 3, 5, 7, 0],
    bay: [1, 0, 5, 3, 1, 4, 10, 2],
    aty: [1, 1, 0, 12, 5, 3, 1]
  };
  const L = 'ABCDEFGHKLMNPRSTUVYZ', used = new Set();
  const letters = n => Array.from({ length: n }, () => L[Math.floor(r() * L.length)]).join('');
  const digits = n => String(Math.floor(r() * 10 ** n)).padStart(n, '0');
  const makePlate = s => {
    let p;
    do {
      p = s.cc === 'AZ' ? `10-${letters(2)}-${digits(3)}`
        : s.cc === 'KZ' ? `${digits(3)} ${letters(3)} 06`
        : `${{ ist: '34', cey: '01', der: '41' }[s.id]} ${letters(3)} ${digits(3)}`;
    } while (used.has(p));
    used.add(p); return p;
  };

  const vehicles = [], drivers = [], fuel = [], tags = [], events = [];
  let ti = 101, fi = 1, ei = 1, nameIx = 0;
  const women = /^(Elif|Zeynep|Ayşe|Derya|Selin|Fatma|Sibel|Nigar|Aigerim|Dana) /, shot = { m: 1, w: 1, k: 1, q: 14 };
  const portrait = (cc, name) => { const g = cc === 'KZ' ? (women.test(name) ? 'q' : 'k') : women.test(name) ? 'w' : 'm'; return (g === 'q' ? 'w' : g) + String(shot[g]++).padStart(2, '0'); };
  const addTag = (kind, on, state = 'active', last = now - between(1, 90) * HOUR) =>
    tags.push({ id: 'TK-' + String(ti++).padStart(4, '0'), kind, ...on, state, lastTap: last });
  const ev = (vehicleId, driverId, type, text, time) =>
    events.push({ id: 'e' + ei++, vehicleId, driverId, type, text, time });

  sites.forEach(s => plan[s.id].forEach((mi, k) => {
    const m = MODELS[mi], n = vehicles.length + 1;
    const did = 'd' + n;
    const truck = m[2] === 'Truck';
    const name = s.cc === 'AZ' ? azN[k] : s.cc === 'KZ' ? kzN[k]
      : `${trF[nameIx % 30]} ${trL[(nameIx * 7 + 3 + Math.floor(nameIx / 30) * 11) % 30]}`;
    if (s.cc === 'TR') nameIx++;
    drivers.push({
      id: did, name, photo: portrait(s.cc, name), phone: `0500 000 ${String(n).padStart(4, '0').replace(/(..)(..)/, '$1 $2')}`,
      siteId: s.id, licence: truck ? 'CE' : 'B', licenceNo: 'SAMPLE-' + String(4000 + n),
      licenceExpiry: now + between(60, 1500) * DAY, active: true, note: ''
    });
    addTag('card', { driverId: did });

    const a = r() * Math.PI * 2, d = s.radius * Math.sqrt(r()) * 0.8;
    const id = 'v' + n;
    const v = {
      id, plate: makePlate(s), cc: s.cc, make: m[0], model: m[1], type: m[2], fuel: m[3],
      tank: m[4], norm: m[5], value: Math.round(m[6] * between(0.72, 1.05) / 10000) * 10000,
      year: 2018 + Math.floor(r() * 8), colour: pick(['White', 'White', 'White', 'Silver', 'Grey', 'Navy']),
      vin: 'SAMPLE' + String(100000 + n * 137) , siteId: s.id, driverId: did, status: 'parked', holderId: null, since: now - between(2, 60) * HOUR,
      due: null, purpose: '', odo: 0, level: Math.round(between(25, 95)),
      lat: s.lat + Math.cos(a) * d / 111, lon: s.lon + Math.sin(a) * d / (111 * Math.cos(s.lat * Math.PI / 180)),
      insurance: now + between(35, 340) * DAY, inspection: now + between(40, 600) * DAY, serviceKm: 0,
      tracker: true, backup: r() > 0.6, starterLock: r() > 0.45
    };
    /* fuel history over about 90 days, worked out from distance and expected use */
    const idle = n % 9 === 5, fills = idle ? 3 : 6 + Math.floor(r() * 4);
    let odo = Math.round(between(28000, 165000)), t = now - 90 * DAY + between(0, 5) * DAY;
    const step = (88 - between(0, 9)) * DAY / (fills - 1);
    for (let i = 0; i < fills; i++) {
      const L0 = m[4] * (idle ? between(0.3, 0.42) : between(0.52, 0.84)), eff = between(0.93, 1.1);
      odo += Math.round(L0 / (m[5] * eff) * 100);
      const price = { Diesel: 58.4, Petrol: 57.1, Hybrid: 57.1 }[m[3]] * between(0.98, 1.02);
      fuel.push({ id: 'f' + fi++, vehicleId: id, driverId: did, time: t, litres: +L0.toFixed(1), cost: Math.round(L0 * price), odo,
        station: pick(['Site pump', 'Fuel card', 'Fuel card']), tapped: true, tank: m[4], norm: m[5] });
      t += step * between(0.85, 1.12); if (t > now) t = now - between(2, 20) * HOUR;
    }
    v.odo = odo + Math.round(between(10, 180));
    v.serviceKm = Math.ceil(v.odo / 15000) * 15000;
    vehicles.push(v);
    addTag('windscreen', { vehicleId: id });
    if (n % 2) addTag('key', { vehicleId: id });
    if (n % 3 === 0) addTag('fuel', { vehicleId: id });
    if (n % 4 === 0) addTag('hidden', { vehicleId: id });
    ev(id, did, 'in', `Returned to ${s.short}`, v.since);
    ev(id, did, 'out', `Taken from ${s.short}`, v.since - between(3, 9) * HOUR);
  }));

  /* vehicles on the road */
  const why = ['Site inspection', 'Material pickup', 'Crew transfer', 'Client visit', 'Parts delivery', 'Survey team'];
  [1, 3, 6, 10, 11, 12, 15, 16, 18, 20, 23, 26, 28, 30, 33, 36, 38, 40, 42, 44, 46, 49].forEach((n, i) => {
    const v = vehicles[n], s = sites.find(x => x.id === v.siteId);
    v.status = 'out'; v.holderId = v.driverId; v.since = now - between(0.4, 6) * HOUR; v.purpose = why[i % 6];
    v.due = v.since + (6 + Math.floor(r() * 5)) * HOUR;
    v.start = { odo: v.odo, level: Math.min(100, v.level + 4), time: v.since };
    /* sample trips follow real roads, see routes.js */
    if (n !== 12 && ROUTES.some(x => x.v === n)) { /* number 13 is back at its site, ready for the driver demo */ v.route = n; v.rd = 0.12 + (i * 0.37) % 0.72; Object.assign(v, wayAt(way(n), way(n).km * v.rd)); }
    ev(v.id, v.driverId, 'out', `Taken from ${s.short} for ${v.purpose.toLowerCase()}`, v.since);
  });
  [8, 21, 34].forEach(n => { vehicles[n].status = 'service'; vehicles[n].holderId = null; vehicles[n].serviceKm = vehicles[n].odo - 400; vehicles[n].due = now + (20 + n) * HOUR; vehicles[n].garage = 'Authorised garage'; vehicles[n].sentWith = drivers[n].name; });

  /* things that need attention */
  const alerts = [];
  const raise = (n, rule, hrs, detail) => {
    alerts.push({ id: 'a' + (alerts.length + 1), vehicleId: vehicles[n].id, rule, time: now - hrs * HOUR, state: 'open', detail, note: '' });
    ev(vehicles[n].id, null, 'alert', RULES.find(x => x.id === rule).name, now - hrs * HOUR);
  };
  Object.assign(vehicles[14], { status: 'alert', holderId: null, since: now - 0.9 * HOUR, route: 14, rd: 0.5, ...wayAt(way(14), way(14).km * 0.5) });
  raise(14, 'notap', 0.9, 'Engine started at Ceyhan with no driver card. It is heading north towards Pozantı.');
  Object.assign(vehicles[29], { status: 'alert', holderId: null, since: now - 1.4 * HOUR });
  raise(29, 'tracker', 1.4, 'Main tracker stopped. The hidden backup still shows the vehicle at Derince.');
  vehicles[29].backup = true;
  raise(19, 'fueldrop', 9, 'Level fell by 140 litres with the engine off.');
  vehicles[3].due = now - 4 * HOUR; vehicles[3].since = now - 12 * HOUR;
  raise(3, 'late', 1, 'Due back 4 hours ago.');

  /* fuel records that should stand out */
  const last = n => fuel.filter(f => f.vehicleId === vehicles[n].id).at(-1);
  const bump = (n, k) => { const f = last(n); f.litres = +(f.litres * k).toFixed(1); f.cost = Math.round(f.cost * k); };
  { const f = last(10), k = 96 / f.litres; f.litres = 96; f.cost = Math.round(f.cost * k); f.tapped = false; }
  bump(17, 1.45); bump(24, 1.38); bump(37, 1.5); last(37).tapped = false; last(41).tapped = false;
  /* protection and paper gaps */
  [2, 13, 25, 39, 47].forEach(n => { vehicles[n].tracker = false; vehicles[n].backup = false; vehicles[n].starterLock = false; });
  [13, 31].forEach(n => { tags.find(t => t.vehicleId === vehicles[n].id && t.kind === 'windscreen').state = 'lost'; });
  vehicles[7].insurance = now + 9 * DAY; vehicles[22].inspection = now - 6 * DAY; vehicles[27].insurance = now + 21 * DAY; vehicles[43].inspection = now + 14 * DAY;
  drivers[31].licenceExpiry = now - 12 * DAY; drivers[5].licenceExpiry = now + 18 * DAY;
  vehicles[45].driverId = null;

  return seedFuel({
    sample: true, touched: false, sites, vehicles, drivers, fuel, tags, events, alerts, cases: [], views: [], archive: [], gone: {}, rev: 0,
    rules: Object.fromEntries(RULES.map(x => [x.id, { on: true, value: x.value ?? null }])),
    settings: { tolerance: 25, soon: 30 },
    calc: { thefts: 3, cut: 60, fuelLoss: 8, fuelCut: 50, tag: 60, card: 90, tracker: 2500, backup: 3000, lock: 900, fit: 1500, monthly: 250 }
  });
}

let db;
function loadDb() {
  try { db = JSON.parse(localStorage.getItem(STORE)); } catch { db = null; }
  /* Untouched sample data is rebuilt each visit so its times stay recent. */
  if (!db || !db.vehicles || (db.sample && !db.touched)) db = seedDb();
  mend(db);
}
/* Fills gaps left by an older version or a damaged file, so the app always starts. */
function mend(x) {
  x.rules ||= {}; for (const r of RULES) { const o = x.rules[r.id]; x.rules[r.id] = { on: o?.on !== false, value: r.unit ? Math.min(500, Math.max(1, +o?.value || r.value)) : null }; }
  x.settings = { tolerance: 25, soon: 30, ...x.settings }; x.users ||= sampleUsers(x); x.archive ||= []; x.gone ||= {}; x.rev ||= 0;
  /* Data saved before tanks and machines were added. */
  if (!x.machines) { x.machines = []; if (x.sample) seedFuel(x); } for (const k of ['tanks', 'projects', 'tanklog', 'pumplog']) x[k] ||= [];
  for (const v of x.vehicles) { if (!STATUS[v.status]) v.status = 'parked'; if (v.status === 'out' && !v.start) v.start = { odo: v.odo, level: v.level, time: v.since }; }
  if (x.sample && x.drivers.some(d => !d.photo && /^d\d+$/.test(d.id))) { const s = seedDb(); x.drivers.forEach(d => { d.photo ||= s.drivers.find(y => y.id === d.id)?.photo; }); }
  return x;
}
/* Returns what is wrong with a backup file, or nothing when it can be used. */
function backupFault(x) {
  if (!x || !['sites', 'vehicles', 'drivers', 'fuel', 'tags', 'events', 'alerts', 'cases', 'views'].every(k => Array.isArray(x[k])) || ['machines', 'tanks', 'projects', 'tanklog', 'pumplog'].some(k => x[k] && !Array.isArray(x[k])) || !x.calc) return 'This is not a fleet backup file. Choose a .json file made with “Back up to a file”.';
  const S = new Set(x.sites.map(s => s.id)), V = new Set(x.vehicles.map(v => v.id));
  if (!x.sites.length || x.sites.some(s => !Number.isFinite(s.lat) || !Number.isFinite(s.lon))) return 'A site in this file has no position.';
  if (x.vehicles.some(v => !v.id || !v.plate || !S.has(v.siteId) || !Number.isFinite(v.odo) || !Number.isFinite(v.tank))) return 'A vehicle in this file has no plate, site, odometer or tank size.';
  if ([...(x.machines || []), ...(x.tanks || [])].some(m => !m.id || !m.code || !S.has(m.siteId)) || (x.machines || []).some(m => ![m.hours, m.tank, m.norm, m.limit].every(Number.isFinite) || !Array.isArray(m.operators)) || (x.tanks || []).some(t => !Number.isFinite(t.size))) return 'A machine or tank in this file has no number, site or size.';
  if (x.drivers.some(d => !d.id || !d.name || !S.has(d.siteId))) return 'A driver in this file has no name or site.';
  if (x.alerts.some(a => !RULES.some(r => r.id === a.rule)) || x.fuel.some(f => !V.has(f.vehicleId) && !f.machineId)) return 'Some alerts or fuel records in this file do not belong to a known rule or vehicle.';
  return '';
}
function save() {
  db.touched = true;
  try {
    const last = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (last && last.rev > db.rev) { db = mend(last); setTimeout(render); toast('This was changed in another window first. Check the page and try again.', 'red'); return false; }
  } catch { /* unreadable copy: replace it */ }
  db.rev = (db.rev || 0) + 1;
  try { localStorage.setItem(STORE, JSON.stringify(db)); return true; }
  catch { toast('This browser is not saving changes. Export your data before you close the page.', 'red'); return false; }
}
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

/* ---- lookups ---- */
const veh = id => db.vehicles.find(v => v.id === id);
const drv = id => db.drivers.find(d => d.id === id);
/* A removed driver keeps their name on old trips, fuel and theft cases. */
const nameOf = id => drv(id)?.name || db.gone?.[id] || '';
const site = id => db.sites.find(s => s.id === id);
const tagsOf = v => db.tags.filter(t => t.vehicleId === v.id);
const hasTag = v => db.tags.some(t => t.vehicleId === v.id && t.kind === 'windscreen' && t.state === 'active');
const openAlerts = v => db.alerts.filter(a => a.state === 'open' && (!v || aboutId(a) === v.id) && mineOnly([a]).length);
/* What a record is about: a vehicle, a machine or a site tank. */
const aboutId = x => x.vehicleId || x.machineId || x.tankId;
const caseOf = v => db.cases.find(c => c.vehicleId === v.id && !c.closed);
const fillsOf = v => db.fuel.filter(f => f.vehicleId === v.id && !f.void).sort((a, b) => a.time - b.time);
const logEvent = (vehicleId, driverId, type, text) => db.events.push({ id: uid('e'), vehicleId, driverId, type, text, time: Date.now(), by: me?.name || '' });
/* Raises an alert once. A second one of the same kind is not added while the first is open. */
function raiseAlert(v, rule, detail, driverId = null) {
  if (!db.rules[rule].on || db.alerts.some(a => aboutId(a) === v.id && a.rule === rule && a.state === 'open')) return false;
  const key = v.plate ? 'vehicleId' : mach(v.id) ? 'machineId' : 'tankId';
  db.alerts.push({ id: uid('a'), [key]: v.id, rule, time: Date.now(), state: 'open', detail, note: '' });
  db.events.push({ id: uid('e'), [key]: v.id, driverId, type: 'alert', text: RULES.find(r => r.id === rule).name, time: Date.now(), by: me?.name || '' }); return true;
}

function kmFromSite(v) {
  const s = site(v.siteId), p = posOf(v); if (!s || p.lat == null) return 0;
  const dy = (p.lat - s.lat) * 111, dx = (p.lon - s.lon) * 111 * Math.cos(s.lat * Math.PI / 180);
  return Math.hypot(dx, dy);
}
const km90 = v => { const f = fillsOf(v).filter(x => x.time > Date.now() - 95 * DAY); return f.length > 1 ? v.odo - f[0].odo : 0; };

/* ---- fuel checks: every flag comes from the record itself ---- */
function checkedFills(v) {
  const f = fillsOf(v), tol = 1 + db.settings.tolerance / 100;
  return f.map((x, i) => {
    const p = f[i - 1], flags = [], tank = x.tank || v.tank, norm = x.norm || v.norm; let rate = null, extra = 0;
    if (x.litres > tank) { flags.push(`${num(x.litres)} L is more than the ${num(tank)} L tank holds`); extra = x.litres - tank; }
    if (p) {
      const km = x.odo - p.odo;
      if (x.room) rate = null; /* the pump already worked out how much fits */
      else if (km <= 0) flags.push('Odometer is not higher than at the last fill');
      else {
        rate = x.litres / km * 100;
        if (rate > norm * tol) {
          flags.push(`Used ${Math.round((rate / norm - 1) * 100)}% more than expected`);
          extra = Math.max(extra, x.litres - km * norm / 100);
        }
      }
      if (x.time - p.time < 6 * HOUR) flags.push('Second fill within 6 hours');
    }
    if (!x.tapped) flags.push('No driver tap at the pump');
    if (!x.driverId) flags.push('No driver named');
    if (x.holder && x.driverId && x.holder !== x.driverId) flags.push(`The vehicle was with ${nameOf(x.holder)} at the time`);
    if (x.entered && x.entered - x.time > DAY) flags.push(`Entered ${plural(Math.round((x.entered - x.time) / DAY), 'day')} after the fill`);
    return { ...x, rate, flags, extra, extraCost: x.litres ? extra * x.cost / x.litres : 0 };
  });
}

/* ---- papers ---- */
function papersOf(v) {
  const now = Date.now(), out = [];
  const add = (label, t) => out.push({ label, time: t, days: Math.floor((t - now) / DAY) });
  add('Insurance', v.insurance); add('Inspection', v.inspection);
  return out;
}
const paperState = v => { const m = Math.min(...papersOf(v).map(p => p.days)); return m < 0 ? 'expired' : m <= db.settings.soon ? 'soon' : 'ok'; };
const licenceDays = d => Math.floor((d.licenceExpiry - Date.now()) / DAY);

/* ---- theft exposure: points add up and are shown to the user ---- */
function exposure(v) {
  const why = [];
  if (!v.tracker) why.push(['No tracker', 35]);
  if (!hasTag(v)) why.push(['No working windscreen tag', 20]);
  if (!v.backup) why.push(['No hidden backup tracker', 10]);
  if (!v.starterLock) why.push(['No starter lock', 15]);
  if (!v.driverId) why.push(['No assigned driver', 10]);
  if (openAlerts(v).length) why.push(['Open alert', 10]);
  const score = why.reduce((a, b) => a + b[1], 0);
  return { score, why, level: score >= 50 ? 'High' : score >= 25 ? 'Medium' : 'Low' };
}

/* ---- the rules that need no equipment run on their own ---- */
function runRules() {
  const now = Date.now(); let n = 0;
  /* A closed alert comes back after a day if nothing has changed. */
  const raise = (v, rule, detail, from) => { if (!db.alerts.some(a => a.vehicleId === v.id && a.rule === rule && a.time >= from && (a.closed || a.time) > now - DAY) && raiseAlert(v, rule, detail, v.holderId)) n++; };
  const late = db.rules.late.value * HOUR;
  db.vehicles.forEach(v => {
    if (v.status !== 'out' && v.status !== 'service') return;
    const due = v.due || (v.status === 'service' ? v.since + 14 * DAY : 0);
    if (due && now > due + late) raise(v, 'late', v.status === 'service' ? `Should have been back from ${v.garage || 'service'} on ${dayTime(due)}.` : `Was due back ${dayTime(due)}.`, due + late);
    if (v.status === 'service') return;
    const d = drv(v.holderId), old = [v.insurance < now && 'Insurance', v.inspection < now && 'Inspection', d && d.licenceExpiry < now && 'Driving licence'].filter(Boolean);
    if (old.length) raise(v, 'papers', `Expired: ${old.join(', ').toLowerCase()}.`, v.since);
  });
  if (n && db.touched) save();
  return n;
}

/* ---- the checks a driver goes through at the windscreen tag ---- */
function checkoutChecks(v, d, tap) {
  const now = Date.now(), c = [];
  const classes = v.type === 'Truck' ? ['C', 'CE'] : LICENCES;
  c.push({ key: 'known', ok: v.status !== 'stolen' && v.status !== 'alert', stop: true });
  c.push({ key: 'home', ok: v.status !== 'out', stop: true });
  c.push({ key: 'service', ok: v.status !== 'service', stop: true });
  if (tap) c.push({ key: 'card', ok: db.tags.some(t => t.kind === 'card' && t.driverId === d.id && t.state === 'active'), stop: true });
  c.push({ key: 'free', ok: !db.vehicles.some(x => x !== v && x.holderId === d.id), stop: true });
  c.push({ key: 'active', ok: d.active, stop: true });
  c.push({ key: 'licence', ok: d.licenceExpiry > now, stop: true });
  c.push({ key: 'class', ok: classes.includes(d.licence), stop: true });
  c.push({ key: 'insurance', ok: v.insurance > now, stop: true });
  c.push({ key: 'inspection', ok: v.inspection > now, stop: true });
  c.push({ key: 'assigned', ok: v.driverId === d.id, stop: false });
  return c;
}
