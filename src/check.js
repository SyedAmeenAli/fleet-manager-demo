/* The five main screens: Overview, Deliveries, Money, Machines and Check a file. Plus the next step and Also possible.
   Every litre and dollar here is worked out from one list of deliveries, invoices and payments (db.book). */

const blankFile = () => ({ got: {}, unknown: [], answers: {}, faults: [], sample: false });
Object.assign(ui, { dl: { step: 'idle' }, mcat: '', file: blankFile() });
const goLink = (to, text, cls = 'btn main') => `<a class="${cls}" href="#/${to}">${text}</a>`;
const facts = L => `<dl class="facts">${L.map(([k, y]) => `<div><dt>${k}</dt><dd>${y}</dd></div>`).join('')}</dl>`;
const figs = (L, cls = '', id = '') => `<dl class="figs ${cls}"${id ? ` id="${id}"` : ''}>${L.map(([k, y, sub, c]) => `<div class="${c || ''}"><dt>${k}</dt><dd>${y}</dd>${sub ? `<small>${sub}</small>` : ''}</div>`).join('')}</dl>`;
/* Lets parts of a page slide from where they were to where they are after a redraw. */
function glide(draw, sel) {
  if (calm()) return draw();
  const was = new Map($$(sel).map(e => [e.dataset.f, e.getBoundingClientRect()])); draw();
  $$(sel).forEach((e, i) => { const a = was.get(e.dataset.f), b = e.getBoundingClientRect(); if (!a) return e.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: Math.min(i, 8) * 24, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'backwards' }); const x = a.left - b.left, y = a.top - b.top; if (Math.abs(x) + Math.abs(y) > 1) e.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.32,.72,0,1)' }); });
}

/* ---- the invoices this person may see, already compared ---- */
const accounts = () => ACCOUNTS.filter(siteOk);
function fuelBook() {
  const S = accounts().map(a => a.site), D = db.book.deliveries.filter(d => S.includes(d.site)), N = new Set(D.map(d => d.note)), I = db.book.invoices.filter(i => N.has(i.note)), V = new Set(I.map(i => i.invoice));
  const L = { deliveries: D, invoices: I, payments: db.book.payments.filter(p => V.has(p.invoice)) }, r = matchFuel(L);
  r.lines = r.lines.map(l => ({ ...l, id: l.invoice + (l.copyOf ? '-copy' : ''), site: l.delivery.site, got: l.delivery.litres, short: l.copyOf || Math.abs(l.litres - l.delivery.litres) <= l.litres * TOLERANCE ? 0 : l.litres - l.delivery.litres, pay: l.copyOf ? null : L.payments.find(p => p.invoice === l.invoice) || null }));
  r.rows = accounts().map(a => { const s = r.sites.find(x => x.site === a.site), off = r.lines.filter(l => l.site === a.site).reduce((n, l) => n + l.short, 0), due = s.invoiced - s.paid; return { ...a, ...s, key: a.site.slice(-1).toLowerCase(), left: a.budget - s.invoiced, off, due }; });
  return r;
}
const worth = l => l.short * l.amount / l.litres;
const lineState = l => l.copyOf ? state('amber', 'On hold', 'lock') : l.short ? state('red', `${litres(l.short)} short`) : !l.pay && seesBank() ? state('blue', `${usd(l.amount)} due`, 'check') : state('ok', 'Matched');
const rowState = r => r.off ? state('red', `${litres(r.off)} short`) : r.due && seesBank() ? state('blue', `${usd(r.due)} due`, 'check') : state('ok', 'Matched');

/* ================= Overview ================= */
views.overview = () => {
  const r = fuelBook(), short = r.lines.find(l => l.short), copy = r.lines.find(l => l.copyOf), due = seesBank() && r.lines.find(l => !l.copyOf && !l.pay);
  const item = (l, tone, word, title, text, sum) => `<li><a class="need" href="#/money/${l.id}"><span class="nsum">${usd(sum)}</span><span class="ntx"><b>${title}</b><small>${text}</small></span><span class="word ${tone}">${word}</span>${icon('next')}</a></li>`;
  const L = [short && item(short, 'red', 'Short', `${h(short.site)}: billed ${litres(short.short)} more than received`, `Invoice <span data-m>${h(short.invoice)}</span>. Worth ${usd(worth(short))}.`, worth(short)),
    copy && item(copy, 'amber', 'On hold', `${h(copy.site)}: a second copy of an invoice arrived`, `Invoice <span data-m>${h(copy.invoice)}</span>. Not counted in any total.`, copy.amount),
    due && item(due, 'ok', 'Ready to pay', `${h(due.site)}: an invoice is ready for finance to pay`, `Invoice <span data-m>${h(due.invoice)}</span>. It matches the measured litres.`, due.amount)].filter(Boolean);
  return `<header class="hero"><div class="hbg" aria-hidden="true"></div><div class="wrap"><div class="htext"><h1>Every fuel invoice, checked against measured litres.</h1>${allowed('deliveries') ? goLink('deliveries', 'Check a delivery', 'btn main hugebtn') : goLink('money', 'See the invoices', 'btn main hugebtn')}</div>${stripArt(r.lines)}</div></header>
  ${figs([['Billed', litres(r.billed)], ['Received', litres(r.received), '', 'minus'], ['Difference', litres(r.difference), '', 'equals bad'], ...(seesBank() ? [['Waiting to be paid', usd(r.due), '', 'apart']] : [])], 'sum', 'four')}
  <section class="sec" id="needs"><header><h2>Needs attention</h2></header><ol class="needs">${L.join('')}</ol></section>
  <section class="sec" id="systems"><header><h2>Connected systems</h2></header><ul class="systems">${['Tekfen 4.0', 'Site fuel system', 'Oracle', ...(seesBank() ? ['Bank'] : [])].map(n => `<li><b>${n}</b><small>Sample connection</small></li>`).join('')}</ul></section>`;
};
/* Every delivery on one litre scale: the outline is what was billed, the filled part is what was measured. */
function stripArt(lines) {
  const L = lines.filter(l => !l.copyOf).sort((a, b) => a.delivery.time - b.delivery.time), top = 20000, dm = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).split(' ');
  return `<figure class="strip"><figcaption><span class="kg">Measured in the tank</span><span class="kb">Billed</span></figcaption><div class="splot"><span class="gl" style="--y:100"><i>20,000 L</i></span><span class="gl" style="--y:50"><i>10,000 L</i></span><ol>${L.map((l, i) => `<li style="--i:${i}"${l.short ? ' class="gap"' : ''}><a href="#/money/${l.id}" aria-label="${h(l.site)}, ${day(l.delivery.time)}. Billed ${litres(l.litres)}, measured ${litres(l.got)}" data-tip="${h(l.invoice)}, ${h(l.site)}\nBilled ${litres(l.litres)}\nMeasured ${litres(l.got)}"><span class="scol"><u style="height:${l.litres / top * 100}%"></u><i style="height:${l.got / top * 100}%"></i>${l.short ? `<em style="bottom:${l.got / top * 100}%;height:${l.short / top * 100}%"></em><strong>${litres(l.short)} short</strong>` : ''}</span><small>${dm(l.delivery.time).join('<br>')}</small></a></li>`).join('')}</ol></div></figure>`;
}

/* ================= Deliveries ================= */
/* The sample delivery is the short one, so the litres and dollars are the same here, on Overview and in Money. */
const DEMO_INVOICE = 'INV-C-4304', TANK_BEFORE = 6100;
const demoLine = () => { const l = fuelBook().lines.find(x => x.invoice === DEMO_INVOICE); return l && { ...l, tank: db.tanks.find(t => t.code === 'Tank C1'), supplier: 'Supplier A', by: 'A. Yılmaz' }; };
const DSTEPS = ['Tap the NFC tag on the tank', 'Photograph the delivery note', 'Tank reading confirms it', 'Finance gets the result'];
const noteArt = l => `<div class="dnote" role="img" aria-label="Sample delivery note: ${l.supplier}, ${litres(l.litres)}"><p class="dnh"><b data-r="supplier">${l.supplier}</b><span>Sample</span></p><h3>Delivery note</h3><dl><div><dt>Number</dt><dd>${h(l.note)}</dd></div><div><dt>Date</dt><dd>${day(l.delivery.time)}</dd></div><div><dt>Product</dt><dd>Diesel</dd></div><div class="q"><dt>Litres</dt><dd data-r="litres">${num(l.litres)}</dd></div></dl><p class="dns"><i>${l.by}</i><span>Received by</span></p></div>`;
/* Tank C1 drawn to scale. Every line on it sits at its own litre mark. */
function rigArt(l, step) {
  const size = l.tank.size, pc = n => (n / size * 100).toFixed(2), end = ['done', 'sent'].includes(step), now = end ? TANK_BEFORE + l.got : TANK_BEFORE, marks = Array.from({ length: size / 5000 + 1 }, (_, i) => i * 5000), paper = ['photo', 'noted'].includes(step), late = ['read', 'done', 'sent'].includes(step);
  return `<figure class="rig r-${step}" id="rig"><figcaption><b>Tank C1</b><span>Main tank, ${h(l.site)}. Holds ${litres(size)}.</span></figcaption>
    <div class="tk${paper ? ' dim' : ''}" role="img" aria-label="Tank C1 holds ${litres(now)}"><span class="roof"></span><span class="shell"><i class="liq" id="dtank" style="--l:${pc(now)}"><svg viewBox="0 0 240 8" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4q15-4 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0V8H0z"/></svg></i>${late ? `<span class="hope" style="--l:${pc(TANK_BEFORE + l.litres)}"></span>` : ''}${end ? `<span class="lack" style="--l:${pc(now)};--g:${pc(l.short)}"></span>` : ''}</span><span class="base"></span><span class="pipe"></span>
      <span class="scale" aria-hidden="true">${marks.map(m => `<i style="--l:${pc(m)}">${num(m)}</i>`).join('')}</span>
      <span class="tagp"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9.500a5 5 0 0 1 0 5M10.500 7a9 9 0 0 1 0 10M14 4.500a13 13 0 0 1 0 15"/></svg></span>
      ${late ? `<span class="mk want" style="--l:${pc(TANK_BEFORE + l.litres)}"><b>${litres(TANK_BEFORE + l.litres)}</b><small>expected</small></span>` : ''}<span class="mk now" id="dmark" style="--l:${pc(now)}"><b id="dlevel">${litres(now)}</b><small>${end ? 'measured' : step === 'read' ? 'measuring' : 'before the delivery'}</small></span></div>
    ${paper ? `<div class="cam${step === 'noted' ? ' shot' : ''}"><span class="vf"></span>${noteArt(l)}<i class="flash"></i></div>` : ''}${step === 'idle' ? '<span class="handset" aria-hidden="true"><i></i></span>' : ''}</figure>`;
}
views.deliveries = () => {
  const l = demoLine(), p = ui.dl; if (!l) return `<header class="head"><h1>Deliveries</h1><p>There is no delivery to check at your site.</p></header>`;
  const at = { idle: 0, photo: 1, noted: 1, read: 2, done: 3, sent: 4 }[p.step];
  const past = [`Tank C1, ${h(l.site)}`, `${l.supplier}, ${litres(l.litres)}. Received by ${l.by}.`, `${litres(l.got)} measured`, `Sent ${ui.sentAt ? dayTime(ui.sentAt) : ''}`];
  const body = {
    idle: () => `<p>The storekeeper holds a phone to the tag. That says which tank it is.</p><button class="btn main" data-act="tapDelivery">Tap the tag on Tank C1</button>`,
    photo: () => `<p>One photo of the paper note is the only new work.</p><button class="btn main" data-act="shootNote">Take the photo</button>`,
    noted: () => `<p>Read from the photo. Nobody typed anything.</p><dl class="readout"><div><dt>Supplier</dt><dd data-to="supplier">${l.supplier}</dd></div><div><dt>Litres on the note</dt><dd data-to="litres">${litres(l.litres)}</dd></div></dl><button class="btn main" data-act="readTank">Compare with the tank reading</button>`,
    read: () => `<p>The site fuel system measures what goes into the tank.</p><p class="live"><b id="dcount">0 L</b><span>of ${litres(l.litres)} on the note</span></p>`,
    done: () => `<div class="verdict"><b>${litres(l.short)} short</b><p>Worth ${usd(worth(l))}. The note says ${litres(l.litres)}. The tank received ${litres(l.got)}.</p></div><button class="btn main" data-act="sendFinance">Send to finance</button>`
  }[p.step];
  const recent = fuelBook().lines.filter(x => !x.copyOf).sort((a, b) => b.delivery.time - a.delivery.time).slice(0, 6);
  return `<header class="head"><h1>Check a delivery</h1><p>One tap, one photo, measured litres.</p></header>
  <div class="dcheck s-${p.step}" id="dcheck"><section class="dsteps" id="dstep"><ol>${DSTEPS.map((t, i) => { const k = i < at ? 'past' : i === at ? 'now' : 'next', H = k === 'now' ? 'h2' : 'h3'; return `<li class="${k}" data-f="s${i}"${k === 'now' ? ' aria-current="step"' : ''}><span class="n">${k === 'past' ? icon('check') : i + 1}</span><div><${H}>${t}</${H}>${k === 'past' ? `<p class="got">${past[i]}</p>` : k === 'now' ? `<div class="sb">${body()}</div>` : ''}</div></li>`; }).join('')}</ol>
    ${p.step === 'sent' ? `<div class="fin" data-f="fin"><h2>Finance has the result</h2><p>${litres(l.short)} short, worth ${usd(worth(l))}, with the photo and the tank reading.</p><div class="pend">${goLink('money/' + l.id, 'See it beside the invoice')}<button class="btn" data-act="againDelivery">Start again</button></div></div>` : ''}</section>${rigArt(l, p.step)}</div>
  <section class="sec" id="recent"><header><h2>Recent deliveries</h2><p>Up to ${TOLERANCE * 100}% is allowed. Diesel volume changes with temperature, so small differences are normal.</p></header><ul class="drows rec">${recent.map(x => `<li><a href="#/money/${x.id}"><span class="dtx"><b>${h(x.site)}</b><small>${day(x.delivery.time)}</small></span><span class="mini" aria-hidden="true"><i style="width:${x.got / 200}%"></i>${x.short ? `<u style="width:${x.short / 200}%"></u>` : ''}</span><span class="dtx num"><b>${litres(x.got)}</b><small>measured</small></span><span class="dtx num"><b>${litres(x.litres)}</b><small>on the note</small></span>${x.short ? state('red', 'Short') : state('ok', 'Matched')}${icon('next')}</a></li>`).join('')}</ul></section>`;
};
let dlTimer = 0, dlWas = '';
function clearCheck() { clearInterval(dlTimer); dlTimer = 0; ui.dl = { step: 'idle' }; }
function dlStep(s) { ui.dl.step = s; ui.dl.busy = false; buzz(25); glide(() => render(), '#dstep [data-f]'); if (tourAt >= 0) drawTour(true); }
/* Plays the entrance once for each new step, not on every redraw. */
function freshCheck() {
  const e = $('#dcheck'), k = ui.dl.step; if (e && k !== dlWas) { e.classList.add('fresh'); if (k === 'noted') setTimeout(carry); } dlWas = k; if (k === 'read' && !dlTimer) measure();
}
/* The two values lift off the paper note and land in the form. */
function carry() {
  if (calm()) return;
  for (const to of $$('[data-to]')) { const a = $(`.dnote [data-r="${to.dataset.to}"]`)?.getBoundingClientRect(), b = to.getBoundingClientRect(); if (a) to.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)`, opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'none', opacity: 1 }], { duration: 720, delay: to.dataset.to === 'litres' ? 1000 : 820, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'backwards' }); }
}
actions.tapDelivery = () => { if (ui.dl.step !== 'idle' || ui.dl.busy) return; if (calm()) return dlStep('photo'); ui.dl.busy = true; $('#rig').classList.add('tapping'); setTimeout(() => { buzz(30); if (ui.dl.busy && ui.dl.step === 'idle' && route().name === 'deliveries') dlStep('photo'); ui.dl.busy = false; }, 760); };
actions.shootNote = () => { if (ui.dl.step === 'photo') dlStep('noted'); };
actions.readTank = () => { if (ui.dl.step === 'noted') dlStep('read'); };
actions.sendFinance = () => { if (ui.dl.step !== 'done') return; ui.sentAt = Date.now(); dlStep('sent'); };
actions.againDelivery = () => { clearCheck(); glide(() => render(), '#dstep [data-f]'); };
/* The level climbs with the reading, slows, and stops below the line the note promised. */
function measure() {
  const l = demoLine(), t0 = performance.now(), long = calm() ? 0 : 2400, end = () => { clearInterval(dlTimer); dlTimer = 0; if (ui.dl.step !== 'read') return; route().name === 'deliveries' ? dlStep('done') : ui.dl.step = 'done'; };
  dlTimer = setInterval(() => {
    const k = Math.min(1, (performance.now() - t0) / (long || 1)), n = l.got * (1 - (1 - k) ** 2.6), y = (TANK_BEFORE + n) / l.tank.size * 100;
    for (const e of [$('#dtank'), $('#dmark')]) e?.style.setProperty('--l', y); const v = $('#dlevel'), c = $('#dcount'); if (v) v.textContent = litres(TANK_BEFORE + n); if (c) c.textContent = litres(n);
    if (k === 1) { clearInterval(dlTimer); dlTimer = setTimeout(end, long ? 420 : 0); }
  }, 32);
}

/* ================= Money ================= */
const CHAIN = [['Budget set', 'Oracle'], ['Fuel delivered', 'Tank reading and note'], ['Invoice arrives', 'Oracle'], ['Litres compared', 'Fuel Invoice Check'], ['Payment matched', 'Bank, read-only']];
/* The whole line is the budget: paid, invoiced but not paid, and what is left. */
const budgetBar = (x, bank) => `<span class="bud" role="img" aria-label="${Math.round(x.invoiced / x.budget * 100)}% of the budget is invoiced"><i style="width:${(bank ? x.paid : x.invoiced) / x.budget * 100}%"></i>${bank && x.due ? `<u style="width:${x.due / x.budget * 100}%"></u>` : ''}</span>`;
const BANK_LINE = 'Bank data is read-only. Your finance team still makes every payment.';
views.money = id => {
  const r = fuelBook(), bank = seesBank(), one = id && r.rows.find(x => x.key === id.toLowerCase()), l = id && r.lines.find(x => x.id === id);
  if (l) return invoicePage(l, r); if (one) return accountPage(one, r);
  if (id) return `<header class="head"><h1>Not in your view</h1><p>This invoice does not exist, or this role may not see it.</p></header>${goLink('money', 'Back to Money')}`;
  const sum = k => r.rows.reduce((s, x) => s + x[k], 0), cells = (x, b = '') => `<td class="r" data-l="Budget">${usd(x('budget'))}</td><td class="r" data-l="Invoiced">${usd(x('invoiced'))}</td>${bank ? `<td class="r" data-l="Paid">${usd(x('paid'))}</td>` : ''}<td class="r" data-l="Budget left">${usd(x('left'))}</td><td class="r" data-l="Litres billed">${num(x('billed'))}</td><td class="r" data-l="Litres received">${num(x('received'))}</td>`;
  return `<header class="head"><h1>Money</h1><p>${bank ? 'What was billed, what arrived and what was paid, for each project account.' : 'What was billed and what arrived, for your project account.'}</p></header>
  <ol class="rail" id="chain">${CHAIN.filter((_, i) => bank || i < 4).map(([a, b], i) => `<li style="--k:${i}"><b>${a}</b><small>${b}</small></li>`).join('')}</ol>
  <div class="scroll solo" id="accounts"><table class="stack mtable"><thead><tr><th>Project account</th><th>Budget used</th><th class="r">Budget</th><th class="r">Invoiced</th>${bank ? '<th class="r">Paid</th>' : ''}<th class="r">Budget left</th><th class="r">Litres billed</th><th class="r">Litres received</th><th>Result</th></tr></thead><tbody>${r.rows.map(x => `<tr class="go" data-act="openRow" data-id="money/${x.key}"><td><a href="#/money/${x.key}"><b data-m>${h(x.site)}</b></a>${bank ? `<small>bank ${x.bank}</small>` : ''}</td><td class="bc">${budgetBar(x, bank)}<small>${Math.round(x.invoiced / x.budget * 100)}%</small></td>${cells(k => x[k])}<td>${rowState(x)}</td></tr>`).join('')}${r.rows.length > 1 ? `<tr class="sum"><td><b>All accounts</b></td><td class="bc"></td>${cells(sum)}<td></td></tr>` : ''}</tbody></table></div>
  ${bank ? `<p class="bankline">${BANK_LINE}</p>` : ''}`;
};
actions.openRow = id => go(id);
const invoiceRows = L => `<ul class="drows inv">${L.map(l => `<li><a href="#/money/${l.id}"><span class="dtx"><b data-m>${h(l.invoice)}</b><small>${l.copyOf ? 'Second copy, arrived ' + day(l.time) : 'Delivery ' + day(l.delivery.time)}</small></span><span class="dtx num"><b>${litres(l.litres)}</b><small>${l.copyOf ? 'not counted' : litres(l.got) + ' received'}</small></span><span class="dtx num"><b>${usd(l.amount)}</b><small>${l.copyOf ? 'not counted' : !seesBank() ? 'invoiced' : l.pay ? 'Paid' : 'Not paid yet'}</small></span>${lineState(l)}${icon('next')}</a></li>`).join('')}</ul>`;
function accountPage(x, r) {
  const L = r.lines.filter(l => l.site === x.site), bank = seesBank();
  return `<header class="head"><h1 data-m-in>${h(x.site)}</h1><p>${bank ? `Project account, bank ${x.bank}. ` : ''}${plural(L.filter(l => !l.copyOf).length, 'invoice')} add up to these figures.</p></header>
  ${figs([['Budget left', usd(x.left), `of ${usd(x.budget)}`], ['Invoiced', usd(x.invoiced), bank ? `${usd(x.paid)} paid` : ''], ['Litres billed', num(x.billed)], ['Litres received', num(x.received), x.off ? `${litres(x.off)} short` : 'All matched', x.off ? 'bad' : '']])}<div class="budwide">${budgetBar(x, bank)}</div>
  <section class="sec"><header><h2>Invoices</h2></header>${invoiceRows(L.filter(l => !l.copyOf))}</section>
  ${L.some(l => l.copyOf) ? `<section class="sec" id="held"><header><h2>On hold</h2><p>A second copy of an invoice that was already paid. It is not counted in any total.</p></header>${invoiceRows(L.filter(l => l.copyOf))}</section>` : ''}
  ${bank ? `<p class="bankline">${BANK_LINE}</p>` : ''}`;
}
/* ---- one invoice ---- */
const messageFor = l => `Subject: Invoice ${l.invoice}, please correct ${litres(l.short)}

Hello,

Invoice ${l.invoice} bills ${litres(l.litres)} for delivery note ${l.note} of ${day(l.delivery.time)}.
Our tank reading for this delivery shows ${litres(l.got)}.
The difference is ${litres(l.short)}, worth ${usd(worth(l))}.

Please check your records and send a credit note or a corrected invoice for ${usd(worth(l))}.
We can share the signed delivery note and the tank reading.

Thank you.`;
/* Two bars on one litre scale. Where the second one stops, the missing part begins. */
const pairArt = l => { const k = l.got / l.litres * 100, ax = [0, .25, .5, .75, 1].map(f => Math.round(l.litres * f)); return `<figure class="versus" role="img" aria-label="Billed ${litres(l.litres)}, received ${litres(l.got)}"><div class="vr"><span class="vl"><b>${litres(l.litres)}</b>Billed on the invoice</span><span class="vb"><i style="width:100%"></i></span></div><div class="vr got"><span class="vl"><b>${litres(l.got)}</b>Measured in the tank</span><span class="vb"><i style="width:${Math.min(100, k)}%"></i>${l.short ? `<u style="left:${k}%;width:${100 - k}%"></u>` : ''}</span></div>${l.short ? `<div class="vr gapr"><span class="vl"></span><span class="vb"><em style="left:${k}%;width:${100 - k}%"></em><strong>${litres(l.short)} short, worth ${usd(worth(l))}</strong></span></div>` : ''}<div class="vr ax" aria-hidden="true"><span class="vl"></span><span class="vb">${ax.map((n, i) => `<small style="left:${i * 25}%">${num(n)}</small>`).join('')}</span></div></figure>`; };
/* The two copies, field by field. */
const twinArt = (a, b, bank) => `<table class="twins"><thead><tr><th></th><th>First copy</th><th></th><th>Second copy</th></tr></thead><tbody>${[['Invoice', h(a.invoice), h(b.invoice)], ['Delivery note', h(a.note), h(b.note)], ['Litres', litres(a.litres), litres(b.litres)], ['Amount', usd(a.amount), usd(b.amount)]].map(([k, x, y], i) => `<tr style="--k:${i}"><th>${k}</th><td>${x}</td><td class="eq"><span>same</span></td><td>${y}</td></tr>`).join('')}<tr class="diff"><th>Arrived</th><td>${day(a.time)}</td><td></td><td>${day(b.time)}</td></tr><tr class="diff"><th>Status</th><td>${state('ok', bank ? 'Paid' : 'Matched')}</td><td></td><td>${state('amber', 'On hold', 'lock')}</td></tr></tbody></table>`;
function trail(l) {
  const H = 36e5, T = l.delivery.time, bank = seesBank(), L = [[T + H, { 'Site A': 'S. Kaya', 'Site B': 'M. Demir' }[l.site] || 'A. Yılmaz', 'Took the photo of the delivery note', ''], [T + 1.2 * H, 'Site fuel system', `Tank reading: ${litres(l.got)}`, l.short ? 'alert' : ''], [l.copyOf ? l.copyOf.time : l.time, 'Oracle', `Invoice ${h(l.invoice)} arrived for ${litres(l.litres)}`, '']];
  const P = l.copyOf ? fuelBook().lines.find(x => x.invoice === l.invoice && !x.copyOf)?.pay : l.pay; if (P && bank) L.push([P.time, 'Bank', `${usd(P.amount)} paid by the finance team`, '']);
  if (l.copyOf) L.push([l.time, 'Oracle', 'The same invoice arrived again', 'alert'], [l.time + 0.1 * H, 'Fuel Invoice Check', 'Second copy put on hold', '']); else L.push([(P ? P.time + 20 * H : l.time + 0.1 * H), 'Fuel Invoice Check', l.short ? `Compared: ${litres(l.short)} short` : 'Compared: litres match', l.short ? 'alert' : 'in']);
  if (l.invoice === DEMO_INVOICE && ui.sentAt) L.push([ui.sentAt, 'You, in this demo', 'Sent the delivery check to finance', '']);
  return L.sort((a, b) => b[0] - a[0]);
}
function invoicePage(l, r) {
  const bank = seesBank(), first = l.copyOf && r.lines.find(x => x.invoice === l.invoice && !x.copyOf);
  const lead = l.copyOf ? 'This is a second copy of an invoice that was already paid. It is on hold and not counted in any total.' : l.short ? `This invoice bills ${litres(l.short)} more than the tank received. That is worth ${usd(worth(l))}.` : !l.pay && bank ? 'The litres match, so it is ready for finance to pay.' : 'The billed litres match the tank reading.';
  const F = [['Site', h(l.site)], ['Delivery note', h(l.note)], ['Delivered', day(l.delivery.time)], ['Invoice amount', usd(l.amount)], ...(bank && !l.copyOf ? [['Payment', l.pay ? `Paid ${day(l.pay.time)}` : 'Not paid yet']] : [])];
  return `<header class="head ihead"><h1 data-m-in>${h(l.invoice)}</h1><div class="acts">${lineState(l)}</div><p>${lead}</p></header>
  <section class="cmp" id="compare"><h2>${l.copyOf ? 'The same invoice, twice' : 'Billed and received'}</h2>${l.copyOf ? twinArt(first, l, bank) : pairArt(l)}${facts(F)}</section>
  <div class="two${l.short ? '' : ' one'}">${l.short ? `<section id="supplier"><h2>Write to the supplier</h2><p class="muted">Ready to copy into your own email. The demo sends nothing.</p><div class="letter"><pre id="msg" tabindex="0">${h(messageFor(l))}</pre></div><button class="btn main" data-act="copyMsg">${icon('copy')}Copy the message</button></section>` : ''}
  <section id="trail"><h2>Who and when</h2><p class="muted">Kept for every check. It cannot be edited.</p><ul class="line">${trail(l).map(([t, who, what, c], i) => `<li class="${c}" style="--k:${i}">${what}<time>${who}, ${dayTime(t)}</time></li>`).join('')}</ul></section></div>
  ${bank ? `<p class="bankline">${BANK_LINE}</p>` : ''}`;
}
actions.copyMsg = async (_, b) => {
  const pre = $('#msg'), text = pre.textContent; let ok = false; try { await navigator.clipboard.writeText(text); ok = true; } catch { const s = getSelection(), g = document.createRange(); g.selectNodeContents(pre); s.removeAllRanges(); s.addRange(g); try { ok = document.execCommand('copy'); } catch { /* the text stays selected */ } if (ok) s.removeAllRanges(); }
  if (ok && b) { paint(b, icon('check') + 'Copied'); setTimeout(() => { if (b.isConnected) paint(b, icon('copy') + 'Copy the message'); }, 2200); } else toast('The message is selected. You can copy it now.');
};

/* ================= Machines ================= */
const MCATS = { Cranes: ['Mobile crane', 'Crawler crane'], Earthmoving: ['Excavator', 'Backhoe loader', 'Wheel loader', 'Bulldozer', 'Telehandler'], Pipelayers: ['Pipelayer'], Power: ['Generator', 'Air compressor'] };
const catOf = m => Object.keys(MCATS).find(k => MCATS[k].includes(m.type)), catRank = m => Object.values(MCATS).flat().indexOf(m.type);
/* The last 30 days: litres and hours from the same fills, so litres per hour is one divided by the other. */
function machStat(m) { let l = 0, hr = 0; const F = mFills(m); F.forEach((f, i) => { if (i && f.time > Date.now() - 30 * DAY) { l += f.litres; hr += Math.max(0, f.hours - F[i - 1].hours); } }); l = Math.round(l); hr = Math.round(hr); return { litres: l, hours: hr, rate: hr ? l / hr : 0 }; }
const certState = m => { const n = certDays(m); return n < 0 ? state('red', 'Certificate expired') : n <= db.settings.soon ? state('amber', 'Certificate ends ' + daysText(n)) : state('ok', 'Certificate valid'); };
const machNums = m => { const s = machStat(m); return figs([['Litres this month', num(s.litres), 'Litres from the site fuel system'], ['Hours worked', num(s.hours), 'Hours from Tekfen 4.0'], ['Litres per hour', num(s.rate, 1), `${m.norm} expected`], ...(m.cert ? [['Largest load', `${num(m.cert.load)} t`, `Certificate until ${day(m.cert.until)}`]] : [])]); };
/* Litres per hour on a short scale, with a tick where it is expected to be. */
const rateBar = (s, m) => { const top = Math.max(s.rate, m.norm) * 1.35 || 1; return `<span class="rate" aria-hidden="true"><i style="width:${s.rate / top * 100}%"></i><u style="left:${m.norm / top * 100}%"></u></span>`; };
views.machines = id => {
  if (id) { const m = mach(id); return m && siteOk(m) ? machPage(m) : `<header class="head"><h1>Not in your view</h1><p>This machine does not exist, or this role may not see it.</p></header>${goLink('machines', 'Back to Machines')}`; }
  const L = myM().filter(m => !ui.mcat || catOf(m) === ui.mcat).sort((a, b) => catRank(a) - catRank(b) || a.code.localeCompare(b.code));
  return `<header class="head"><h1>Machines</h1><p>Fuel and hours side by side, for the last 30 days. Sample values.</p></header>
  <div class="mbar"><nav class="seg" aria-label="Type of machine">${['', ...Object.keys(MCATS)].map(k => `<button data-act="machCat" data-id="${k}" aria-pressed="${ui.mcat === k}">${k || 'All'}</button>`).join('')}</nav><p class="sources"><span>Litres from the site fuel system</span><span>Hours from Tekfen 4.0</span></p></div>
  ${L.length ? `<div class="mgrid" id="machs">${L.map(m => { const s = machStat(m), crane = catOf(m) === 'Cranes'; return `<a class="mcard" data-f="${m.id}" href="#/machines/${m.id}"><span class="mph">${art(m).replace('class="car', 'data-m class="car')}</span><span class="mt"><b>${h(model(m))}</b><span class="code">${h(m.code)}</span><small>${h(m.type)}, ${h(site(m.siteId)?.short)}</small></span><span class="three"><span><b>${num(s.litres)}</b><small>litres this month</small></span><span><b>${num(s.hours)}</b><small>hours worked</small></span><span><b>${num(s.rate, 1)}</b><small>litres per hour</small></span></span>${rateBar(s, m)}${crane ? `<span class="lift">${certState(m)}<small>Until ${day(m.cert.until)}. Largest load ${num(m.cert.load)} t.</small></span>` : ''}</a>`; }).join('')}</div>` : `<div class="sheet">${empty('None at this site', 'Choose another type.')}</div>`}`;
};
actions.machCat = id => { ui.mcat = id || ''; glide(() => render(), '#machs [data-f]'); };

/* ================= Check a file ================= */
const KINDS = ['deliveries', 'invoices', 'payments'];
function fileState() {
  const f = ui.file, R = {}, asks = [], errors = []; for (const k of KINDS) { if (!f.got[k]) continue; const r = R[k] = readFile(k, f.got[k].rows, f.answers); r.asks.forEach(a => { if (!asks.some(x => x.id === a.id)) asks.push(a); }); if (r.error) errors.push([k, r.error]); }
  const missing = KINDS.filter(k => !f.got[k]), ready = !missing.length && !asks.length && !errors.length && !f.unknown.length;
  return { R, asks, errors, missing, ready, result: ready ? matchFuel({ deliveries: R.deliveries.data, invoices: R.invoices.data, payments: R.payments.data }) : null };
}
views.file = () => {
  const f = ui.file, s = fileState(), any = Object.keys(f.got).length || f.unknown.length || f.faults.length;
  /* Each file is shown as a sheet: first the columns it needs, then its own first lines. */
  const row = (k, i) => { const g = f.got[k], bad = s.errors.find(e => e[0] === k), F = FILES[k].fields.map(x => x[1]); return `<li class="${g ? bad ? 'bad' : 'yes' : ''}" style="--k:${i}"><header><b>${FILES[k].label}</b><button class="btn bare" data-act="fileSample" data-id="${k}">Sample</button></header>${g ? `<small>${h(g.name)}, ${plural(g.rows.length - 1, 'line')}</small>${bad ? `<p>${h(bad[1])}</p>` : ''}<div class="pv" aria-hidden="true"><table>${g.rows.slice(0, 5).map((r, n) => `<tr style="--n:${n}">${r.slice(0, 4).map(c => n ? `<td>${h(String(c).slice(0, 22))}</td>` : `<th>${h(String(c).slice(0, 22))}</th>`).join('')}</tr>`).join('')}</table></div>` : `<small>Needs these columns</small><ul>${F.map(x => `<li>${x}</li>`).join('')}</ul>`}</li>`; };
  const q = s.asks[0], who = f.unknown[0];
  const ask = who ? `<section class="sheet pad fask" id="ask"><h2>What is in ${h(who.name)}?</h2><p class="muted">Its headings are: ${h(who.rows[0].slice(0, 8).join(', ').slice(0, 160))}</p><div class="pick">${[...KINDS.map(k => [k, FILES[k].label, FILES[k].fields.map(x => x[1]).join(', ')]), ['none', 'None of these', 'Leave this file out']].map(([v, a, b]) => `<button class="btn" data-act="fileAnswer" data-id="kind" data-v="${v}"><b>${a}</b><small>${b}</small></button>`).join('')}</div></section>`
    : q ? `<section class="sheet pad fask" id="ask"><h2>${h(q.text)}</h2>${s.asks.length > 1 ? `<p class="muted">${plural(s.asks.length, 'question')} left. We ask, so nothing is guessed.</p>` : '<p class="muted">We ask, so nothing is guessed.</p>'}<div class="pick">${q.choices.map(([v, a, b]) => `<button class="btn" data-act="fileAnswer" data-id="${h(q.id)}" data-v="${h(v)}"><b>${h(a)}</b>${b ? `<small>${h(b)}</small>` : ''}</button>`).join('')}</div></section>` : '';
  return `<header class="head"><h1>Check a file</h1><p>Add your deliveries, invoices and payments as CSV files. Mismatches show in seconds.</p></header>
  <section class="filebox" id="filebox"><div class="drop" id="drop"><div><h2>Drop your three files here</h2><p>Your files stay in this browser. They are never uploaded or stored, and this works with the network switched off.</p></div><div class="pend"><button class="btn${any ? '' : ' main'}" data-act="fileTry">Try with sample files</button><button class="btn${any ? ' main' : ''}" data-act="filePick">Choose your files</button>${any ? '<button class="btn bare" data-act="fileClear">Clear</button>' : ''}</div><input type="file" id="fin" class="vh" data-change="fileAdd" accept=".csv,.txt,text/csv,text/plain" multiple tabindex="-1" aria-label="Choose CSV files"></div>
    <ul class="slots${any ? ' on' : ''}">${KINDS.map(row).join('')}</ul></section>
  <div id="fout" aria-live="polite">${f.faults.map(x => `<div class="note red"><p><b>${h(x[0])}</b><br>${h(x[1])}</p></div>`).join('')}${ask}${s.result ? fileResult(s) : any && s.missing.length && !ask ? `<div class="note"><p>Still needed: ${s.missing.map(k => FILES[k].label.toLowerCase()).join(', ').replace(/, (?=[^,]*$)/, ' and ')}.</p></div>` : ''}</div>`;
};
function fileResult(s) {
  const r = s.result, cur = s.R.invoices.currency || s.R.payments.currency, m = n => cur + Number(n).toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }), q = n => `${num(n, 1)} L`, L = r.issues, notes = [...KINDS.flatMap(k => s.R[k].notes), ...r.notes], cap = 100;
  return `<section class="sec" id="found"><header><h2 class="fsum">${L.length ? `${plural(L.length, 'thing')} to check in ${plural(r.count, 'invoice line')}` : `Nothing to check in ${plural(r.count, 'invoice line')}`}</h2><p>${L.length ? 'The largest amount is first.' : 'Every invoice matches its delivery and its payment.'}</p></header>
  ${L.length ? `<ol class="found">${L.slice(0, cap).map((x, i) => `<li class="${x.type}" style="--k:${Math.min(i, 12)}"><span class="ntx"><b>${ISSUES[x.type]}</b><small>${h(issueText(x, m, q))}</small></span><span class="nsum">${x.type === 'noinvoice' ? 'about ' : ''}${h(m(x.amount))}</span></li>`).join('')}</ol>${L.length > cap ? `<p class="muted small">The ${cap} largest of ${num(L.length)} are shown.</p>` : ''}` : ''}</section>
  ${figs([['Billed', q(r.billed)], ['Received', q(r.received), '', 'minus'], ['Difference', q(r.difference), '', 'equals' + (r.difference > 0 ? ' bad' : '')], ['Waiting to be paid', h(m(r.due)), '', 'apart']], 'sum sec')}
  <section class="sec"><header><h2>By site</h2>${cur ? '' : '<p>Your files name no currency, so amounts are shown as plain numbers.</p>'}</header><div class="scroll solo"><table class="stack"><thead><tr><th>Site</th><th class="r">Invoiced</th><th class="r">Paid</th><th class="r">Litres billed</th><th class="r">Litres received</th></tr></thead><tbody>${r.sites.slice(0, 60).map(x => `<tr><td><b>${h(x.site)}</b></td><td class="r" data-l="Invoiced">${h(m(x.invoiced))}</td><td class="r" data-l="Paid">${h(m(x.paid))}</td><td class="r" data-l="Litres billed">${num(x.billed, 1)}</td><td class="r" data-l="Litres received">${num(x.received, 1)}</td></tr>`).join('')}</tbody></table></div></section>
  ${notes.length ? `<section class="sec"><h2>How we read your files</h2><ul class="fnotes">${notes.slice(0, 12).map(n => `<li>${h(n)}</li>`).join('')}</ul></section>` : ''}
  <div class="nextline">${goLink('next', 'See the next step', 'btn')}</div>`;
}
const putFile = (k, name, rows) => { ui.file.got[k] = { name, rows }; for (const a of Object.keys(ui.file.answers)) if (a.includes(`:${k}:`) || a.startsWith('num:')) delete ui.file.answers[a]; };
async function takeFiles(list) {
  if (ui.file.sample) ui.file = blankFile(); ui.file.faults = [];
  for (const x of [...list].slice(0, 6)) {
    const no = t => ui.file.faults.push([x.name, t]);
    if (x.size > 20e6) { no('This file is larger than 20 MB. Try one month at a time.'); continue; }
    let text = ''; try { text = readText(await x.arrayBuffer()); } catch { no('This file could not be opened.'); continue; }
    const bad = isFault(text), rows = bad ? [] : parseCsv(text); if (bad) { no(bad); continue; }
    if (rows.length < 2 || rows[0].length < 2) { no('There is no table in this file. It needs one heading for each column and one line for each record.'); continue; }
    const k = kindOf(rows); k ? putFile(k, x.name, rows) : ui.file.unknown.push({ name: x.name, rows });
  }
  fileShow();
}
function fileShow() { if (route().name !== 'file') return; render(); $('main').classList.add('landed'); setTimeout(() => $('main').classList.remove('landed'), 1800); const t = $('#ask') || $('#found') || $('#fout .note'); if (t && tourAt < 0) t.scrollIntoView({ block: phone() ? 'start' : 'nearest', behavior: calm() ? 'auto' : 'smooth' }); if (tourAt >= 0) drawTour(true); }
actions.filePick = () => $('#fin').click();
actions.fileAdd = (_, el) => { if (el.files.length) takeFiles(el.files); };
actions.fileTry = () => { ui.file = blankFile(); ui.file.sample = true; for (const k of KINDS) putFile(k, `sample-${k}.csv`, parseCsv(toCsv(sampleRows(k, db.book)))); fileShow(); };
actions.fileSample = k => { download(`sample-${k}.csv`, toCsv(sampleRows(k, db.book))); toast(`sample-${k}.csv is in your downloads`); };
actions.fileClear = () => { ui.file = blankFile(); render(); };
actions.fileAnswer = (id, b) => { const v = b.dataset.v, f = ui.file; if (id === 'kind') { const x = f.unknown.shift(); if (x && KINDS.includes(v)) putFile(v, x.name, x.rows); } else f.answers[id] = v; fileShow(); };
for (const n of ['dragover', 'dragleave', 'drop']) document.addEventListener(n, e => { if (route().name !== 'file' || !allowed('file') || !e.dataTransfer?.types.includes('Files')) return; e.preventDefault(); $('#drop')?.classList.toggle('over', n === 'dragover'); if (n === 'drop') takeFiles(e.dataTransfer.files); });

/* ================= The next step, and what else is possible ================= */
views.next = () => `<header class="head"><h1>One site, six weeks</h1><p>We use past data, so nothing changes in how you work.</p></header>
  <ol class="weeks">${[['Weeks 1–2', 'Collect', 'Past invoices, delivery notes, tank readings and payments of one site.'], ['Weeks 3–4', 'Match', 'Every invoice is compared with the measured litres and the payment.'], ['Weeks 5–6', 'Decide', 'You see what was found, and choose whether to go on.']].map(([w, t, x], i) => `<li style="--k:${i}"><small>${w}</small><h2>${t}</h2><p>${x}</p></li>`).join('')}</ol>
  <section class="askbox"><div class="hbg" aria-hidden="true"></div><div class="wrap"><h2>Can we have 30 minutes?</h2><p>Mohammed Ali Khan</p><div class="pend"><a class="btn main" href="mailto:alikhanwork649@gmail.com?subject=Fuel%20Invoice%20Check">alikhanwork649@gmail.com</a><a class="btn ghost" href="tel:+916305357392">+91 63053 57392</a></div></div></section>`;
views.also = () => `<header class="head"><h1>Also possible</h1><p>Extra parts from an earlier demo. They are not needed for the invoice check.</p></header><ul class="also">${ALSO.map(([k, t, i, x]) => `<li><a href="#/${k}">${icon(i)}<b>${t}</b><small>${x}</small>${icon('next')}</a></li>`).join('')}</ul><p style="margin-top:28px">${goLink('next', 'See the next step', 'btn')}</p>`;
