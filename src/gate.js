/* Sign-in, roles, the driver's own screen and the list of people who can sign in. */
const ROLES = {
  manager: { label: 'Fleet manager', about: 'Sees every site, costs and settings' },
  site: { label: 'Site manager', about: 'Sees one site' },
  driver: { label: 'Driver', about: 'Sees their own vehicle' }
};
const PAGES = { site: ['board', 'map', 'vehicles', 'drivers', 'fuel', 'tags', 'security', 'papers', 'sheet', 'more', 'tap', 'pump'], driver: ['mine', 'tap', 'pump'] };
/* Each role may only use the actions on its list. Anything new is refused until it is added here. */
const ACTS = {
  site: 'account addCard addDriver addFuel addTag addVehicle back boardShow bulkNone canShow caseRef caseStep clearV closeAlert closeCase demoMenu dropView editDriver editVehicle exportF exportV filterSheet find findEnd fit follow gapTag give goTap look mapFlat mapList mapPick mapRate mapSite mapStat mapTry moreF openVeh print printSheet realScan renew reportTheft returnV saveView selAll selOne serviceDone showGap showKeys showOnMap showSite showStatus signOut simulate sortV spot tagSwitch takeV tapBack tapCard tapLang tapPick tapReset tapTag tapTake toService useView writeTag zoom addDelivery addDip addMachine addProject certM dropMachine editMachine editProject exportCost gatePass pumpCard pumpOpen pumpPick pumpReset pumpRun pumpScan pumpStop pumpTag serviceM setCode addTank editTank dropFuel'.split(' '),
  driver: 'addFuel reportTheft signOut tapLang tapPick tapReset tapTag tapCard tapTake tapBack realScan back goTap demoMenu pumpCard pumpOpen pumpPick pumpReset pumpRun pumpScan pumpStop pumpTag'.split(' ')
};
const SEEN = 'tekfen-fleet-user', DEMO_PASS = 'tekfen-demo';
let me = null;
const home = () => me?.role === 'driver' ? 'mine' : 'board';
const allowed = p => !me || me.role === 'manager' ? p !== 'mine' : PAGES[me.role].includes(p);
const mayAct = a => !me ? /^tap|^realScan$/.test(a) : me.role === 'manager' || ACTS[me.role].includes(a);
const inScope = x => !me || me.role === 'manager' || (me.role === 'site' ? x.siteId === me.siteId : [x.id, x.driverId, x.holderId].includes(me.driverId));
/* The record behind an id has to be one this person may see, whichever button carried it. */
const idOk = id => {
  if (!me || me.role === 'manager' || !id) return true;
  const v = veh(id) || drv(id); if (v) return inScope(v); const k = mach(id) || tnk(id) || prj(id); if (k) return siteOk(k);
  if (site(id)) return me.role === 'site' && id === me.siteId;
  const x = ['alerts', 'cases', 'tags', 'fuel'].map(z => db[z].find(y => y.id === id)).find(Boolean); return !x || mineOnly([x]).length > 0;
};
const boss = () => me?.role === 'manager';
/* Activity, alerts, cases and tags belong to a site through their vehicle, machine or tank, or their driver when there is none. */
const mineOnly = L => !me || me.role === 'manager' ? L : L.filter(x => { const k = !x.vehicleId && (mach(x.machineId) || tnk(x.tankId)); return k ? me.role === 'site' && siteOk(k) : inScope(veh(x.vehicleId) || drv(x.driverId) || {}); });
const myV = () => db.vehicles.filter(inScope), myD = () => db.drivers.filter(inScope), myS = () => db.sites.filter(s => !me || me.role === 'manager' || s.id === (me.siteId || drv(me.driverId)?.siteId));

/* Sample accounts open with one shared sample password. Accounts you add are stored as salted hashes, never as the password. */
const sampleUsers = (x = db) => [
  { id: 'u1', name: 'Deniz Arman', email: 'manager@sample.fleet', role: 'manager', photo: 'm35', demo: true },
  { id: 'u2', name: 'Ceren Toprak', email: 'ceyhan@sample.fleet', role: 'site', siteId: 'cey', photo: 'w10', demo: true },
  { id: 'u3', name: x.drivers.find(d => d.id === 'd13')?.name || 'Driver', photo: x.drivers.find(d => d.id === 'd13')?.photo, email: 'driver@sample.fleet', role: 'driver', driverId: 'd13', demo: true }
];
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hashPass(pass, salt) {
  if (!crypto.subtle) throw new Error('This page has to be opened over https before passwords can be set.');
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 210000 }, k, 256));
}
async function checkPass(u, pass) { return u.demo ? db.sample && pass === DEMO_PASS : await hashPass(pass, u.salt) === u.hash; }
const store = (k, keep) => { try { return keep ? localStorage : sessionStorage; } catch { return null; } };
function remember(id, keep) { try { sessionStorage.removeItem(SEEN); localStorage.removeItem(SEEN); if (id) store(SEEN, keep).setItem(SEEN, id); } catch { /* private mode */ } }
function recall() { try { const id = sessionStorage.getItem(SEEN) || localStorage.getItem(SEEN); me = db.users.find(u => u.id === id && (db.sample || !u.demo)) || null; } catch { me = null; } }
function signIn(u, keep) {
  me = u; remember(u.id, keep); ui.v = blankV(); ui.sel.clear(); ui.introDone = false; depth = 0; clearTap(); Object.assign(ui.map, { site: null, sel: '', q: '', stat: '', follow: false });
  if (!allowed(route().name)) history.replaceState(null, '', '#/' + home());
  lastRoute = route(); shellNav(true);
}

/* ---- the sign-in screen: the yard at dawn, with the fleet rolling in ---- */
const demoUser = () => !db.sample ? null : db.users.find(u => u.demo && u.role === 'manager') || db.users.find(u => u.demo);
function loginView() {
  const demo = demoUser();
  const cars = [['truck', '', '34 TKF 004'], ['van', '', '41 TKF 003'], ['hilux', '', '01 TKF 001']];
  return `<div class="scene" aria-hidden="true"><div class="bg"></div><div class="mist"></div>${cars.map(([p, , n], i) => `<div class="park p${i}">${photo(p, null, { lit: true, text: n })}</div>`).join('')}<div class="fg"></div></div>
  <div class="gatebox"><div class="gatehead"><img src="https://tekfeninsaat.com.tr/img/logo.1d92e347.svg" alt="Tekfen Construction" width="132" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><b hidden>Tekfen Construction</b></div>
    <form id="loginf" novalidate><h1>Fleet sign-in</h1>${demo ? `<button type="button" class="btn main enterbtn" id="lg-d"><span>Open the demo</span></button><p class="lgnote">No email or password needed. Everything inside is sample data.</p><div class="or"><span>or sign in with your account</span></div>` : '<p>Every vehicle, driver and litre, from İstanbul to Atyrau.</p>'}
      <label>Work email<input id="lg-e" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" enterkeyhint="next"></label>
      <label>Password<span class="pw"><input id="lg-p" type="password" autocomplete="current-password" enterkeyhint="go"><button type="button" id="lg-s" aria-pressed="false">Show</button></span></label>
      <p class="lgerr" id="lg-x" role="alert"></p>
      <label class="keep"><input type="checkbox" id="lg-k">Keep me signed in on this device</label>
      <button class="btn enterbtn ${demo ? 'second' : 'main'}" id="lg-b"><span>Sign in</span></button>
      <a class="taplink" href="#/tap">${icon('tag')}I am a driver at a vehicle</a>${db.sample ? '<p class="lgnote">Demo for review, not an official Tekfen website.</p>' : ''}</form></div>`;
}
function showLogin() {
  const box = $('#login'); if (!box.hidden && box.firstChild) return;
  box.hidden = false; box.className = ''; paint(box, loginView()); document.title = 'Sign in | Tekfen Fleet'; document.body.dataset.page = 'login';
  $('#splash')?.remove();
  const e = $('#lg-e'), p = $('#lg-p'), x = $('#lg-x'), b = $('#lg-b');
  $('#lg-s').onclick = ev => { const on = p.type === 'password'; p.type = on ? 'text' : 'password'; ev.target.textContent = on ? 'Hide' : 'Show'; ev.target.setAttribute('aria-pressed', on); p.focus(); };
  const fail = (t, el) => { x.textContent = t; $('.gatebox').classList.remove('no'); void $('.gatebox').offsetWidth; $('.gatebox').classList.add('no'); buzz([40, 50, 40]); el?.focus(); };
  let busy = false;
  $('#loginf').onsubmit = async ev => {
    ev.preventDefault(); if (busy) return; x.textContent = '';
    if (!e.value.trim()) return fail('Enter your work email.', e); if (!p.value) return fail('Enter your password.', p);
    busy = true; b.classList.add('wait');
    const u = db.users.find(z => z.email.toLowerCase() === e.value.trim().toLowerCase()); let ok = false;
    try { ok = !!u && await checkPass(u, p.value); } catch (er) { busy = false; b.classList.remove('wait'); return fail(er.message); }
    await new Promise(r => setTimeout(r, calm() ? 0 : 420));
    if (!ok) { busy = false; b.classList.remove('wait'); return fail('That email and password do not match. Ask your fleet manager to reset your password.', p); }
    b.classList.add('yes'); openGate(u, $('#lg-k').checked);
  };
  const dm = $('#lg-d'); if (dm) dm.onclick = () => { if (busy) return; busy = true; dm.classList.add('wait', 'yes'); openGate(demoUser(), false); };
}
/* The vehicles pull away, then the whole scene lifts like a yard gate and the app is behind it. */
let gateT = [];
function openGate(u, keep) {
  const box = $('#login'), go = () => { signIn(u, keep); $('#app').hidden = false; render(true); };
  const done = () => { box.hidden = true; box.replaceChildren(); box.className = ''; ui.introDone = true; if (me?.role === 'manager') setTimeout(welcome, 500); };
  if (calm()) { go(); return done(); }
  box.classList.add('leave'); buzz(20);
  gateT = [setTimeout(() => { go(); box.classList.add('lift'); }, 720), setTimeout(done, 1560)];
}
actions.signOut = () => { gateT.forEach(clearTimeout); remember(null); me = null; clearTap(); tourAt = -1; drawTour(); $$('dialog').forEach(d => d.remove()); history.replaceState(null, '', location.pathname + location.search); $('#login').replaceChildren(); render(true); };
/* ---- the demo: no account, and one button to see the app as each kind of user ---- */
const demoAbout = u => u.role === 'manager' ? `Everything: ${plural(db.sites.length, 'site')}, ${plural(db.vehicles.length, 'vehicle')}, ${plural(db.machines.length, 'machine')}, fuel, theft alerts, costs and who can sign in` : u.role === 'site' ? `${h(site(u.siteId)?.short)} only: its vehicles, drivers, fuel and alerts, without company costs` : 'Their own vehicle: take it, return it, tap to fuel or report it stolen';
function demoAs(u) {
  let keep = false; try { keep = !!localStorage.getItem(SEEN); } catch { /* private mode */ }
  signIn(u, keep); history.replaceState(null, '', '#/' + home()); lastRoute = route(); ui.introDone = true; render(true); scrollTo(0, 0);
  toast(`You are now seeing the app as a ${ROLES[u.role].label.toLowerCase()}`);
}
actions.demoMenu = () => {
  const d = dialog(`<div class="in"><h2>See the demo as</h2><div class="demoas">${db.users.filter(u => u.demo).map(u => `<button type="button" data-as="${u.id}"${u.id === me.id ? ' aria-current="true"' : ''}>${face(u)}<span><b>${ROLES[u.role].label}</b><small>${demoAbout(u)}</small></span></button>`).join('')}</div><div class="dlg-acts"><button class="btn" id="dm-x">Leave the demo</button>${me.role === 'manager' ? `<button class="btn main" id="dm-t">${icon('play')}Take the tour</button>` : ''}</div></div>`);
  $$('[data-as]', d).forEach(b => { b.onclick = () => { d.close(); if (b.dataset.as !== me.id) demoAs(db.users.find(u => u.id === b.dataset.as)); }; });
  $('#dm-x', d).onclick = actions.signOut; if ($('#dm-t', d)) $('#dm-t', d).onclick = () => { d.close(); actions.tour(); };
};
actions.goTap = id => { clearTap(); const d = drv(me?.driverId); if (d) ui.tap.driverId = d.id; if (veh(id)) ui.tap.vehicleId = id; go('tap'); };
actions.account = () => { const d = dialog(`<div class="in"><h2>${h(me.name)}</h2><p>${ROLES[me.role].label}${me.siteId ? ', ' + h(site(me.siteId)?.short) : ''}<br><span class="muted">${h(me.email)}</span></p><div class="dlg-acts"><button class="btn" data-close="1">Close</button>${me.role === 'manager' ? '<button class="btn" id="ac-p">Who can sign in</button>' : ''}<button class="btn main" id="ac-o">Sign out</button></div></div>`); $('#ac-o', d).onclick = actions.signOut; if ($('#ac-p', d)) $('#ac-p', d).onclick = () => { d.close(); go('people'); }; };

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
  ${kit.length ? `<section class="sec" id="mykit"><header><h2>Machines you may fuel</h2></header><div class="cards">${kit.map(m => `<a class="card vcard mcard" href="#/pump/${m.id}"><span class="bay">${art(m)}${plate(m)}</span><span class="cr"><b>${h(model(m))}</b>${icon('fuel')}</span></a>`).join('')}</div></section>` : ''}
  <p style="margin-top:24px"><button class="btn bare" data-act="signOut">Sign out</button></p>`;
};

/* ---- who can sign in ---- */
views.people = () => `<header class="head"><h1>Who can sign in</h1><p>The people who use this app, and what each of them sees.</p><div class="acts"><button class="btn main" data-act="addUser">${icon('plus')}Add a person</button></div></header>
  <div class="note" style="margin-bottom:16px"><p>These sign-ins live in this browser only. Company-wide sign-in needs the server version, which can use Tekfen’s own staff accounts.</p></div>
  <div class="sheet"><ul class="list people">${db.users.map(u => `<li>${face(u)}<div><b>${h(u.name)}</b>${u.id === me?.id ? ' <span class="muted">(you)</span>' : ''}<p>${h(u.email)}</p></div><div class="acts"><span class="role">${ROLES[u.role].label}${u.siteId ? ', ' + h(site(u.siteId)?.short) : ''}</span>${u.demo ? '<span class="muted">Sample</span>' : `<button class="btn" data-act="resetUser" data-id="${u.id}">New password</button>`}${u.id !== me?.id ? `<button class="btn" data-act="dropUser" data-id="${u.id}">Remove</button>` : ''}</div></li>`).join('')}</ul></div>`;
const passField = { name: 'pass', label: 'Password', type: 'password', required: true, hint: 'At least 10 characters', check: x => x.length < 10 ? 'Use at least 10 characters' : '' };
const rawPass = () => $('#i-pass')?.value || '';
async function setPass(u, pass) { u.salt = hex(crypto.getRandomValues(new Uint8Array(16))); u.hash = await hashPass(pass, u.salt); delete u.demo; }
actions.addUser = first => { let typed = ''; const d = form({ title: first === true ? 'Create the first manager' : 'Add a person', intro: first === true ? 'This account manages your fleet. The sample data and sample sign-ins are removed when you save it.' : '', submit: 'Save person', fields: [
  { name: 'name', label: 'Full name', required: true, full: true }, { name: 'email', label: 'Work email', type: 'email', required: true, full: true, check: x => !/^\S+@\S+\.\S+$/.test(x) ? 'Enter a full email address' : db.users.some(u => u.email.toLowerCase() === x.toLowerCase()) ? 'Someone already signs in with this email' : '' },
  ...(first === true ? [] : [{ name: 'role', label: 'Role', options: Object.entries(ROLES).map(([k, r]) => [k, r.label]), value: 'site', required: true }, { name: 'siteId', label: 'Site', options: siteOpts(), any: 'Only for site managers' }, { name: 'driverId', label: 'Driver record', options: drvOpts(), any: 'Only for drivers', full: true }]), { ...passField, full: true }],
  run: async x => {
    const u = { id: uid('u'), name: x.name, email: x.email, role: x.role || 'manager' };
    if (u.role === 'site') { if (!x.siteId) return toast('Person not added. Choose the site they manage.', 'red'); u.siteId = x.siteId; } if (u.role === 'driver') { if (!x.driverId) return toast('Choose the driver record this sign-in belongs to.', 'red'); u.driverId = x.driverId; }
    try { await setPass(u, typed || x.pass); } catch (e) { return toast(e.message, 'red'); }
    db.users.push(u); if (first === true) { wipeSample(); db.users = [u]; me = u; remember(u.id); save(); go('board'); toast('Ready for your fleet'); return; } save(); render(); toast(`${u.name} can sign in`);
  } }); $('#i-pass', d).addEventListener('input', e => { typed = e.target.value; }); return d; };
actions.resetUser = id => { const u = db.users.find(x => x.id === id); let typed = ''; const d = form({ title: `New password for ${u.name}`, submit: 'Save password', fields: [{ ...passField, full: true }], run: async x => { try { await setPass(u, typed || x.pass); } catch (e) { return toast(e.message, 'red'); } save(); render(); toast('Password changed'); } }); $('#i-pass', d).addEventListener('input', e => { typed = e.target.value; }); };
actions.dropUser = id => { const u = db.users.find(x => x.id === id); if (u.role === 'manager' && db.users.filter(x => x.role === 'manager').length < 2) return toast('Keep at least one fleet manager.', 'red'); ask({ title: `Remove ${u.name}?`, text: 'They can no longer sign in. Their driver record and trips stay.', yes: 'Remove person', red: true, run: () => { db.users = db.users.filter(x => x.id !== id); save(); render(); toast(`${u.name} removed`); } }); };
