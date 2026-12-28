/* Who sees what. There are no accounts and no sign-in: "View as" shows the demo as each role. */
const ROLES = {
  manager: { label: 'Management', about: 'Everything, at all sites' },
  site: { label: 'Site manager', about: 'Site C only, without bank details' },
  finance: { label: 'Finance', about: 'Overview, Money and Check a file' },
  driver: { label: 'Driver', about: 'Their own vehicle' }
};
/* Pages outside the five main screens. The other old pages stay in the code and cannot be opened. */
const ALSO = [['pump', 'Tap to fuel', 'fuel', 'For sites without a fuel system'], ['map', 'Live map', 'map', 'Where each vehicle is'], ['vehicles', 'Vehicles', 'car', 'Who has each one'], ['drivers', 'Drivers', 'user', 'Licences and vehicles'], ['tags', 'Tags', 'tag', 'NFC tags and cards'], ['papers', 'Service and papers', 'wrench', 'What expires next']];
const PAGES = {
  manager: ['overview', 'deliveries', 'money', 'machines', 'file', 'next', 'also', 'tap', 'sheet', ...ALSO.map(x => x[0])],
  site: ['overview', 'deliveries', 'money', 'machines', 'next', 'also', 'tap', 'sheet', ...ALSO.map(x => x[0])],
  finance: ['overview', 'money', 'file', 'next'], driver: ['mine', 'tap', 'pump']
};
/* Buttons that change records are hidden everywhere in this demo. */
const OFF = /^(add|edit|drop|import|export)[A-Z]|^(yourData|startOwn|reseed|renew|serviceDone|serviceM|certM|gatePass|tagSwitch|writeTag|reportTheft|saveView|setCode|toService|simulate|gapTag|caseRef|caseStep|closeAlert|closeCase|filterSheet)$/;
/* Each role may only use the actions on its list. Anything new is refused until it is added here. */
const BASIC = 'back viewAs resetDemo tour tourNext tourBack tourEnd openRow copyMsg', ACTS = {
  site: (BASIC + ' tapDelivery shootNote readTank sendFinance againDelivery machCat bulkNone canShow clearV fit follow goTap look mapFlat mapList mapPick mapRate mapSite mapStat moreF openVeh pickSite print printSheet realScan returnV selAll selOne showOnMap showSite showStatus sortV spot takeV tapBack tapCard tapLang tapPick tapReset tapTag tapTake useView zoom pumpCard pumpOpen pumpPick pumpReset pumpRun pumpScan pumpStop pumpTag').split(' '),
  finance: (BASIC + ' fileAdd filePick fileTry fileSample fileAnswer fileClear').split(' '),
  driver: 'back goTap realScan tapLang tapPick tapReset tapTag tapCard tapTake tapBack pumpCard pumpOpen pumpPick pumpReset pumpRun pumpScan pumpStop pumpTag'.split(' ')
};
const SEEN = 'fuel-check-view';
let me = null;
const home = () => me?.role === 'driver' ? 'mine' : 'overview';
const allowed = p => PAGES[me?.role || 'manager'].includes(p);
const mayAct = a => !OFF.test(a) && (!me || me.role === 'manager' || ACTS[me.role].includes(a));
const inScope = x => allSites() || (me.role === 'site' ? x.siteId === me.siteId : [x.id, x.driverId, x.holderId].includes(me.driverId));
/* The record behind an id has to be one this person may see, whichever button carried it. */
const idOk = id => {
  if (allSites() || !id) return true;
  const v = veh(id) || drv(id); if (v) return inScope(v); const k = mach(id) || tnk(id) || prj(id); if (k) return siteOk(k);
  if (site(id)) return me.role === 'site' && id === me.siteId;
  const x = ['alerts', 'cases', 'tags', 'fuel'].map(z => db[z].find(y => y.id === id)).find(Boolean); return !x || mineOnly([x]).length > 0;
};
const allSites = () => !me || me.role === 'manager' || me.role === 'finance';
const boss = () => me?.role === 'manager';
/* Activity, alerts, cases and tags belong to a site through their vehicle, machine or tank, or their driver when there is none. */
const mineOnly = L => allSites() ? L : L.filter(x => { const k = !x.vehicleId && (mach(x.machineId) || tnk(x.tankId)); return k ? me.role === 'site' && siteOk(k) : inScope(veh(x.vehicleId) || drv(x.driverId) || {}); });
const myV = () => db.vehicles.filter(inScope), myD = () => db.drivers.filter(inScope), myS = () => db.sites.filter(s => allSites() || s.id === (me.siteId || drv(me.driverId)?.siteId));


/* Finance and Management see payments and bank accounts. A site manager does not. */
const seesBank = () => me?.role !== 'site';
const sampleUsers = () => [
  { id: 'u1', name: 'Deniz Arman', role: 'manager', photo: 'm35' },
  { id: 'u2', name: 'Ceren Toprak', role: 'site', siteId: 'bay', photo: 'w10' },
  { id: 'u3', name: 'Murat Ersoy', role: 'finance', photo: 'm33' }
];
function recall() { let id = ''; try { id = sessionStorage.getItem(SEEN); } catch { /* private mode */ } me = db.users.find(u => u.id === id) || db.users[0]; }
function viewAs(u) {
  me = u; try { sessionStorage.setItem(SEEN, u.id); } catch { /* private mode */ }
  ui.v = blankV(); ui.sel.clear(); depth = 0; clearTap(); clearPump(true); ui.dl = { step: 'idle' }; Object.assign(ui.map, { site: null, sel: '', q: '', stat: '', follow: false });
  history.replaceState(null, '', '#/' + home()); lastRoute = route(); shellNav(true); render(true);
}
actions.viewAs = () => {
  const d = dialog(`<div class="in"><h2>View as</h2><p class="muted">Each person sees only what they need.</p><div class="demoas">${db.users.map(u => `<button type="button" data-as="${u.id}"${u.id === me.id ? ' aria-current="true"' : ''}>${face(u)}<span><b>${ROLES[u.role].label}</b><small>${ROLES[u.role].about}</small></span></button>`).join('')}</div><div class="dlg-acts"><button class="btn" id="va-r">Reset demo</button><button class="btn" data-close="1">Close</button></div></div>`);
  $$('[data-as]', d).forEach(b => { b.onclick = () => { d.close(); if (b.dataset.as !== me.id) { viewAs(db.users.find(u => u.id === b.dataset.as)); toast(`You now see the demo as ${ROLES[me.role].label}`); } }; });
  $('#va-r', d).onclick = () => { d.close(); actions.resetDemo(); };
};
actions.resetDemo = () => { try { localStorage.removeItem(STORE); } catch { /* private mode */ } db = mend(seedDb()); ui.file = blankFile(); ui.mcat = ''; tourAt = -1; drawTour(); viewAs(db.users[0]); toast('The demo is back at the start'); };
actions.goTap = id => { clearTap(); const d = drv(me?.driverId); if (d) ui.tap.driverId = d.id; if (veh(id)) ui.tap.vehicleId = id; go('tap'); };

/* ---- the driver's own screen ---- */
views.mine = () => {
  const d = drv(me?.driverId); if (!d) return `<header class="head"><h1>Your driver record is missing</h1><p>Ask your fleet manager to link your sign-in to a driver.</p></header>`;
  const o = db.vehicles.find(v => v.holderId === d.id), a = db.vehicles.find(v => v.driverId === d.id), v = o || a, n = licenceDays(d), late = o?.due && o.due < Date.now(), kit = db.machines.filter(m => m.active && m.operators.includes(d.id));
  const card = db.tags.find(t => t.driverId === d.id && t.state === 'active'), ev = db.events.filter(e => e.driverId === d.id).sort((x, y) => y.time - x.time).slice(0, 6);
  return `${stage(v, `<h1>${o ? 'You have the ' + h(model(v)) : v ? 'Your ' + h(model(v)) + ' is ready' : 'You have no vehicle'}</h1><p>${o ? (o.due ? (late ? 'It was due back ' : 'Bring it back by ') + dayTime(o.due) : 'Taken ' + ago(o.since)) : v ? 'Parked at ' + h(site(v.siteId)?.short) + '. Tap its windscreen tag to take it.' : 'Tap the windscreen tag of any free vehicle to take it.'}</p>`, { on: !!o, hot: late })}
  <div class="vacts mineacts">${o ? `<button class="btn main" data-act="goTap" data-id="${o.id}">${icon('tag')}Return vehicle</button>${o.fuel === 'Diesel' && myT().length ? `<a class="btn" href="#/pump/${o.id}">${icon('fuel')}Fuel at the site pump</a>` : ''}<button class="btn" data-act="addFuel" data-id="${o.id}">${icon('plus')}Add station fuel</button><button class="btn red" data-act="reportTheft" data-id="${o.id}">Report stolen</button>` : `<button class="btn main" data-act="goTap" data-id="${v?.status === 'parked' ? v.id : ''}">${icon('tag')}Take a vehicle</button>`}</div>
  ${n <= db.settings.soon ? `<div class="note ${n < 0 ? 'red' : 'amber'}" style="margin-bottom:16px"><p>Your driving licence ${n < 0 ? 'expired' : 'expires'} ${daysText(n)}. Show the new one to your site manager.</p></div>` : ''}
  <div class="cols"><section class="sheet pad"><div style="margin-bottom:16px">${person(d, h(site(d.siteId)?.name), 'xl')}</div><dl class="facts">${[['Fuel in the tank', v ? v.level + '%' : 'None'], ['Odometer', v ? num(v.odo) + ' km' : 'None'], ['Driver card', card ? h(card.id) : 'None'], ['Licence', `Class ${h(d.licence)}, until ${day(d.licenceExpiry)}`]].map(([k, y]) => `<div><dt>${k}</dt><dd>${y}</dd></div>`).join('')}</dl></section>
  <section class="sheet pad"><h2 style="margin-bottom:14px">Your latest trips</h2><ul class="line">${ev.map(e => `<li class="${e.type}">${assetOf(e) ? plate(assetOf(e)) + ' ' : ''}${h(e.text)}<time>${dayTime(e.time)}</time></li>`).join('') || '<li>No trips yet</li>'}</ul></section></div>
  ${kit.length ? `<section class="sec" id="mykit"><header><h2>Machines you may fuel</h2></header><div class="cards">${kit.map(m => `<a class="card vcard mcard" href="#/pump/${m.id}"><span class="bay">${art(m)}${plate(m)}</span><span class="cr"><b>${h(model(m))}</b>${icon('fuel')}</span></a>`).join('')}</div></section>` : ''}`;
};
