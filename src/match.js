/* Reads fuel files and compares invoices with measured litres and payments.
   No page code in here: the Money screens, the file check and the automated tests all use the same functions. */

/* ---- text ---- */
/* Turkish Excel often saves CSV in its own alphabet instead of UTF-8. */
function readText(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b);
  if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1254').decode(b); }
}
const plain = s => String(s ?? '').toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ə/g, 'e').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/* "INV-7 " and "inv-7" are the same number. Dashes and zeros are kept, because they can matter. */
const keyOf = s => plain(s).replace(/\s+/g, '');

/* ---- CSV: reads comma, semicolon and tab files ---- */
function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  let sep = text.match(/^sep=(.)\r?\n/i)?.[1]; if (sep) text = text.replace(/^.*\n/, '');
  const head = text.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, '');
  sep ||= [';', '\t', ','].sort((a, b) => head.split(b).length - head.split(a).length)[0];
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

/* ---- numbers ----
   20.000,50 and 20,000.50 are clear. 20.000 alone is not: it can be twenty thousand or twenty.
   style says which mark is the decimal: '.', ',' or null when the text does not show it. */
const UNITS = /(usd|eur|gbp|try|tl|azn|kzt|litres?|liters?|litre|lt|l)$/;
function numberShape(text) {
  let s = plain(text).replace(/[\s\u00a0\u202f'’]/g, '').replace(/[$€£₺₼₸]/g, '').replace(UNITS, '').replace(/^(usd|eur|gbp|try|tl|azn|kzt)/, ''), neg = false;
  if (/^\(.+\)$/.test(s)) { neg = true; s = s.slice(1, -1); } if (/^[-−]/.test(s)) { neg = !neg; s = s.slice(1); }
  if (!/^\d[\d.,]*$/.test(s) || /[.,]$/.test(s)) return null;
  const dots = s.split('.').length - 1, commas = s.split(',').length - 1, threes = (t, m) => t.split(m).slice(1).every(g => /^\d{3}$/.test(g)) && t.split(m)[0].length <= 3;
  const as = dec => { const v = +s.split(dec === '.' ? ',' : '.').join('').replace(dec, '.'); return neg ? -v : v; };
  if (!dots && !commas) return { style: '', value: neg ? -s : +s };
  if (dots && commas) { const dec = s.lastIndexOf('.') > s.lastIndexOf(',') ? '.' : ',', other = dec === '.' ? ',' : '.'; return s.split(dec).length === 2 && threes(s.split(dec)[0], other) ? { style: dec, value: as(dec) } : null; }
  const m = dots ? '.' : ',', n = dots || commas, [a, z] = s.split(m);
  if (n > 1) return threes(s, m) ? { style: m === '.' ? ',' : '.', value: as(m === '.' ? ',' : '.') } : null;
  if (z.length === 3 && a.length <= 3 && !/^0/.test(a)) return { style: null, mark: m, thousand: as(m === '.' ? ',' : '.'), decimal: as(m) };
  return { style: m, value: as(m) };
}

/* ---- columns ---- */
const FILES = {
  deliveries: { label: 'Deliveries', fields: [
    ['note', 'delivery note', ['deliverynote', 'deliverynoteno', 'deliverynotenumber', 'deliveryno', 'delivery', 'noteno', 'note', 'waybill', 'waybillno', 'docket', 'irsaliye', 'irsaliyeno', 'irsaliyenumarasi', 'sevkirsaliyesi', 'sevkirsaliyesino']],
    ['site', 'site', ['site', 'sitename', 'project', 'location', 'santiye', 'santiyeadi', 'saha', 'proje', 'lokasyon']],
    ['date', 'date', ['date', 'deliverydate', 'tarih', 'teslimtarihi', 'teslimattarihi', 'irsaliyetarihi']],
    ['litres', 'litres measured', ['litresmeasured', 'measuredlitres', 'litersmeasured', 'measuredliters', 'litresreceived', 'receivedlitres', 'litersreceived', 'litres', 'liters', 'measured', 'received', 'quantity', 'olculenlitre', 'olculenmiktar', 'olculen', 'teslimalinanlitre', 'litre', 'miktar'], 'number']] },
  invoices: { label: 'Invoices', fields: [
    ['invoice', 'invoice number', ['invoicenumber', 'invoiceno', 'invoice', 'invoiceid', 'invno', 'faturano', 'faturanumarasi', 'fatura']],
    ['note', 'delivery note', ['deliverynote', 'deliverynoteno', 'deliverynotenumber', 'deliveryno', 'delivery', 'noteno', 'note', 'waybill', 'waybillno', 'docket', 'irsaliye', 'irsaliyeno', 'irsaliyenumarasi', 'sevkirsaliyesi', 'sevkirsaliyesino']],
    ['litres', 'litres billed', ['litresbilled', 'billedlitres', 'litersbilled', 'billedliters', 'litres', 'liters', 'quantity', 'billed', 'faturalitresi', 'faturalitre', 'faturalananlitre', 'litre', 'miktar'], 'number'],
    ['amount', 'amount', ['amount', 'invoiceamount', 'total', 'totalamount', 'value', 'tutar', 'faturatutari', 'toplam', 'toplamtutar'], 'number']] },
  payments: { label: 'Payments', fields: [
    ['invoice', 'invoice number', ['invoicenumber', 'invoiceno', 'invoice', 'invoiceid', 'invno', 'reference', 'faturano', 'faturanumarasi', 'fatura']],
    ['date', 'date', ['date', 'paymentdate', 'paidon', 'tarih', 'odemetarihi']],
    ['amount', 'amount paid', ['amountpaid', 'paidamount', 'paid', 'amount', 'payment', 'odenentutar', 'odenen', 'odemetutari', 'tutar'], 'number']] }
};
const slug = s => plain(s).replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/[^a-z0-9]/g, '');
const fits = (head, names) => { const s = slug(head); return names.includes(s) || names.includes(s.replace(/(usd|eur|gbp|try|tl|azn|kzt|lt)$/, '')); };
/* Which of the three files is this? Null when the headings do not say. */
function kindOf(rows) {
  const head = rows[0] || [], hit = k => FILES[k].fields.filter(f => head.some(x => fits(x, f[2]))).length, own = { deliveries: hit('deliveries') + (head.some(x => fits(x, FILES.deliveries.fields[1][2])) ? 1 : 0), invoices: hit('invoices'), payments: hit('payments') };
  const has = (k, i) => head.some(x => fits(x, FILES[k].fields[i][2]));
  const inv = has('invoices', 0), note = has('invoices', 1);
  if (inv && note) return 'invoices'; if (note && !inv && own.deliveries >= 3) return 'deliveries'; if (inv && !note && hit('payments') >= 2) return 'payments'; return null;
}
const isFault = t => /^PK\x03\x04/.test(t) || /^\xD0\xCF/.test(t) ? 'This is an Excel file. In Excel choose Save as, pick CSV, and add that file.' : /^%PDF/.test(t) ? 'This is a PDF. Export the same list as CSV and add that file.' : /\x00/.test(t.slice(0, 2000)) ? 'This is not a text file. Save the list as CSV and add that file.' : '';

/* Turns one file into records. Anything unclear comes back as a question with a few choices, never as a guess.
   answers: { 'col:deliveries:litres': '3', 'num:.': 'thousand', 'bad:invoices:amount': 'skip' } */
function readFile(kind, rows, answers = {}) {
  const F = FILES[kind], out = { kind, asks: [], notes: [], data: [], error: '', currency: '' }, head = rows[0] || [];
  if (rows.length < 2 || head.length < 2) { out.error = rows.length < 2 && head.length >= 2 ? 'This file has headings but no lines under them.' : 'This file has no table in it. It needs one heading for each column and one line for each record.'; return out; }
  const map = {}, used = new Set();
  for (const [f, , names] of F.fields) { const a = answers[`col:${kind}:${f}`]; if (a != null) { map[f] = +a; used.add(+a); continue; } const hits = head.map((x, i) => fits(x, names) ? i : -1).filter(i => i >= 0); if (hits.length === 1) { map[f] = hits[0]; used.add(hits[0]); } }
  for (const [f, label, names] of F.fields) {
    if (map[f] != null) continue; const hits = head.map((x, i) => fits(x, names) && !used.has(i) ? i : -1).filter(i => i >= 0), pool = hits.length > 1 ? hits : head.map((_, i) => i).filter(i => !used.has(i));
    if (!pool.length) { out.error = `This file has no column for the ${label}.`; return out; }
    out.asks.push({ id: `col:${kind}:${f}`, text: `Which column in the ${F.label.toLowerCase()} file is the ${label}?`, choices: pool.map(i => [String(i), head[i] || `Column ${i + 1}`, rows[1][i] ? `for example ${rows[1][i]}` : '']) });
  }
  if (out.asks.length) return out;
  const body = rows.slice(1), nums = {};
  for (const [f, label, , type] of F.fields) {
    if (type !== 'number') continue; const cells = body.map(r => r[map[f]] ?? ''), S = cells.map(numberShape), sure = new Set(S.filter(x => x?.style).map(x => x.style)), vague = S.find(x => x && x.style === null);
    if (f === 'amount' || !out.currency) { const all = f === 'amount' ? cells.join(' ') + ' ' + head[map[f]] : ''; out.currency ||= /\$|usd/i.test(all) ? '$' : /€|eur/i.test(all) ? '€' : /₺|\btl\b|try\b/i.test(all) ? 'TL ' : /₼|azn/i.test(all) ? 'AZN ' : /₸|kzt/i.test(all) ? 'KZT ' : ''; }
    let dec = sure.size === 1 ? [...sure][0] : null;
    if (vague && !dec) { const id = 'num:' + vague.mark, a = answers[id]; if (!a) { const raw = cells[S.indexOf(vague)], say = v => v.toLocaleString('en-GB', { maximumFractionDigits: 3 }); if (!out.asks.some(x => x.id === id)) out.asks.push({ id, text: `Your files write numbers like ${raw}. What does that mean?`, choices: [['thousand', say(vague.thousand), 'the mark separates thousands'], ['decimal', say(vague.decimal), 'the mark is a decimal point']] }); } }
    else if (vague) out.notes.push(`${F.label}: read ${cells[S.indexOf(vague)]} as ${(dec === vague.mark ? vague.decimal : vague.thousand).toLocaleString('en-GB', { maximumFractionDigits: 3 })}, like the other numbers in that column.`);
    nums[f] = S.map(x => !x ? null : x.style !== null ? x.value : dec ? (dec === x.mark ? x.decimal : x.thousand) : answers['num:' + x.mark] === 'decimal' ? x.decimal : x.thousand);
    const bad = cells.map((c, i) => S[i] ? -1 : i).filter(i => i >= 0), id = `bad:${kind}:${f}`;
    if (bad.length && !answers[id]) { const c = cells[bad[0]]; out.asks.push({ id, text: `${bad.length === 1 ? 'One line' : bad.length + ' lines'} in the ${F.label.toLowerCase()} file ${bad.length === 1 ? 'has' : 'have'} no clear ${label}. ${bad.length === 1 ? 'Line' : 'The first is line'} ${bad[0] + 2} and says ${c ? `“${c.slice(0, 40)}”` : 'nothing'}.`, choices: [['skip', bad.length === 1 ? 'Leave this line out' : 'Leave these lines out', ''], ['zero', 'Count it as 0', '']] }); }
  }
  if (out.asks.length) return out;
  let left = 0;
  body.forEach((r, i) => {
    const x = { line: i + 2 }; let drop = false;
    for (const [f, , , type] of F.fields) { if (type === 'number') { const v = nums[f][i]; if (v === null && answers[`bad:${kind}:${f}`] === 'skip') drop = true; x[f] = v ?? 0; } else x[f] = r[map[f]] ?? ''; }
    drop ? left++ : out.data.push(x);
  });
  if (left) out.notes.push(`${F.label}: ${left} ${left === 1 ? 'line was' : 'lines were'} left out, as you chose.`);
  if (!out.data.length) out.error = 'No lines are left to check in this file.';
  return out;
}

/* ---- the comparison ---- */
const TOLERANCE = 0.005, cents = n => Math.round(n * 100) / 100;
/* deliveries: {note, site, date, litres}  invoices: {invoice, note, litres, amount}  payments: {invoice, date, amount} */
function matchFuel({ deliveries, invoices, payments }, tolerance = TOLERANCE) {
  const D = new Map(), notes = [], issues = [], lines = [], add = (type, amount, x) => issues.push({ type, amount: cents(amount), ...x });
  for (const d of deliveries) {
    const k = keyOf(d.note), p = D.get(k); if (!p || !k) { D.set(k || 'blank' + d.line, { ...d, billed: 0, amount: 0, lines: [] }); continue; }
    if (p.litres === d.litres && p.date === d.date) notes.push(`Delivery note ${d.note} is in the file twice with the same litres. It was counted once.`);
    else { p.litres += d.litres; notes.push(`Delivery note ${d.note} has more than one reading. They were added together.`); }
  }
  /* An invoice line is a second copy when the same delivery was billed before and there is no fuel left to bill. */
  const seen = new Map();
  for (const v of invoices) {
    const k = keyOf(v.note), d = k && D.get(k), n = keyOf(v.invoice), before = (k ? seen.get(k) : null) || [], room = d ? before.reduce((s, x) => s + x.litres, 0) + v.litres <= d.litres * (1 + tolerance) : false;
    const twin = v.litres > 0 && !room && (before.find(x => keyOf(x.invoice) === n) || before.find(x => x.litres === v.litres && x.amount === v.amount)) || (!k && lines.find(x => n && keyOf(x.invoice) === n && x.litres === v.litres && x.amount === v.amount));
    const l = { ...v, delivery: d || null, copyOf: twin || null }; lines.push(l); if (l.copyOf) continue;
    if (k) { if (!seen.has(k)) seen.set(k, []); seen.get(k).push(l); }
    if (d) { d.billed += v.litres; d.amount += v.amount; d.lines.push(l); }
  }
  /* Payments belong to an invoice number, which can have several lines. A credit note belongs to the invoice it corrects. */
  const B = new Map(), paid = new Map(), fixes = new Map(), numOf = x => fixes.get(keyOf(x)) || keyOf(x);
  for (const l of lines) if (l.amount < 0 && l.delivery) { const o = l.delivery.lines.find(x => x.amount > 0 && keyOf(x.invoice) !== keyOf(l.invoice)); if (o) fixes.set(keyOf(l.invoice), keyOf(o.invoice)); }
  for (const l of [...lines].sort((a, b) => (a.amount < 0) - (b.amount < 0))) { const n = numOf(l.invoice), b = B.get(n) || { invoice: l.invoice, amount: 0, copy: 0 }; if (l.copyOf && numOf(l.copyOf.invoice) !== n) b.copy += l.amount; else if (!l.copyOf) b.amount += l.amount; B.set(n, b); }
  for (const p of payments) { const n = numOf(p.invoice); if (!paid.has(n)) paid.set(n, []); paid.get(n).push(p); }
  const paidOf = n => cents((paid.get(numOf(n)) || []).reduce((s, p) => s + p.amount, 0));

  for (const l of lines) {
    if (l.copyOf) add('copy', l.amount, { invoice: l.invoice, of: l.copyOf.invoice, note: l.note, site: l.delivery?.site, paid: keyOf(l.copyOf.invoice) !== keyOf(l.invoice) && paidOf(l.invoice) > 0 });
    else if (!l.delivery) add('nodelivery', l.amount, { invoice: l.invoice, note: l.note, litres: l.litres });
  }
  const price = (() => { let a = 0, q = 0; for (const l of lines) if (!l.copyOf && l.litres > 0) { a += l.amount; q += l.litres; } return q ? a / q : 0; })();
  for (const d of D.values()) {
    if (!d.lines.length) add('noinvoice', d.litres * price, { note: d.note, site: d.site, litres: d.litres });
    else if (d.billed - d.litres > d.billed * tolerance) add('short', (d.billed - d.litres) * (d.billed ? d.amount / d.billed : 0), { invoice: d.lines.map(l => l.invoice).join(' and '), note: d.note, site: d.site, billed: d.billed, received: d.litres, litres: d.billed - d.litres });
  }
  let due = 0;
  for (const [n, b] of B) {
    const P = paid.get(n) || [], got = cents(P.reduce((s, p) => s + p.amount, 0)), owed = cents(b.amount + b.copy); due += Math.max(0, cents(b.amount) - got);
    if (!P.length || got - owed <= 0.01) continue;
    const same = P.some((p, i) => P.some((q, j) => j > i && q.amount === p.amount)); add(same ? 'twice' : 'over', got - owed, { invoice: b.invoice, paid: got, billed: owed, times: P.length });
  }
  for (const [n, P] of paid) if (!B.has(n)) add('unknown', P.reduce((s, p) => s + p.amount, 0), { invoice: P[0].invoice || 'no number' });
  issues.sort((a, b) => b.amount - a.amount);

  const real = lines.filter(l => !l.copyOf), sum = (L, k) => L.reduce((s, x) => s + x[k], 0), sites = new Map();
  for (const d of D.values()) { const k = d.site || 'No site', s = sites.get(k) || { site: k, billed: 0, received: 0, invoiced: 0, paid: 0 }; s.received += d.litres; s.billed += d.billed; s.invoiced += d.amount; sites.set(k, s); }
  /* A payment is shared over the sites of its invoice, by amount. */
  for (const [n, b] of B) { const got = Math.min(paidOf(n), cents(b.amount)); if (b.amount) for (const l of real.filter(x => numOf(x.invoice) === n && x.delivery)) sites.get(l.delivery.site || 'No site').paid += got * l.amount / b.amount; }
  const billed = sum(real, 'litres'), received = sum([...D.values()], 'litres');
  return { issues, notes, lines, count: lines.length, billed, received, difference: billed - received, due: cents(due), invoiced: cents(sum(real, 'amount')), sites: [...sites.values()].map(s => ({ ...s, invoiced: cents(s.invoiced), paid: cents(s.paid) })) };
}
/* What is wrong, in one sentence. m formats money, q formats litres. */
function issueText(x, m, q) {
  const at = x.site ? `${x.site}: ` : '';
  return {
    short: () => `${at}invoice ${x.invoice} bills ${q(x.billed)}, but ${q(x.received)} were measured, so ${q(x.litres)} are missing.`,
    copy: () => `${at}${x.of === x.invoice ? `invoice ${x.invoice} is in the file twice for the same delivery` : `invoice ${x.invoice} bills the same delivery as ${x.of}`}${x.paid ? ', and it was paid' : ''}.`,
    nodelivery: () => `Invoice ${x.invoice} ${x.note ? `names delivery ${x.note}, which is not in the deliveries file` : 'names no delivery'}.`,
    noinvoice: () => `${at}delivery ${x.note} of ${q(x.litres)} has no invoice yet.`,
    over: () => `Invoice ${x.invoice} was billed at ${m(x.billed)}, but ${m(x.paid)} was paid.`,
    twice: () => `Invoice ${x.invoice} was paid ${x.times === 2 ? 'twice' : x.times + ' times'}: ${m(x.paid)} for a bill of ${m(x.billed)}.`,
    unknown: () => `A payment names invoice ${x.invoice}, which is not in the invoices file.`
  }[x.type]().replace(/^./, c => c.toUpperCase());
}
const ISSUES = { short: 'Short delivery', copy: 'Second copy of an invoice', nodelivery: 'Invoice with no delivery', noinvoice: 'Delivery with no invoice', over: 'Paid more than billed', twice: 'Paid twice', unknown: 'Payment with no invoice' };

/* ---- the sample data: one list of deliveries, invoices and payments behind every screen ---- */
const PRICE = 1.2;
const ACCOUNTS = [{ siteId: 'cey', site: 'Site A', bank: '••4417', budget: 120000 }, { siteId: 'der', site: 'Site B', bank: '••2086', budget: 90000 }, { siteId: 'bay', site: 'Site C', bank: '••7731', budget: 150000 }];
function sampleFuel(now = Date.now()) {
  const day = 864e5, L = { deliveries: [], invoices: [], payments: [] }, two = n => String(n).padStart(2, '0'), iso = t => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
  now = new Date(now).setHours(9, 10, 0, 0); /* deliveries arrive in the morning */
  /* site, letter, invoice litres, days ago of each delivery, measured litres where they differ, unpaid invoices */
  [['Site A', 'A', 21, [20000, 20000, 20000, 10000], [30, 23, 15, 8], {}, []], ['Site B', 'B', 32, [20000, 20000, 15000], [27, 17, 5], {}, [2]], ['Site C', 'C', 43, [20000, 20000, 20000, 20000], [33, 25, 18, 10], { 3: 17600 }, []]].forEach(([site, c, n, Q, ago, got, open]) => Q.forEach((q, i) => {
    const t = now - ago[i] * day, note = `DN-${c}-1${n % 10}0${i + 1}`, invoice = `INV-${c}-${n}0${i + 1}`;
    L.deliveries.push({ note, site, date: iso(t), time: t, litres: got[i] ?? q });
    L.invoices.push({ invoice, note, litres: q, amount: cents(q * PRICE), time: t + day });
    if (!open.includes(i)) L.payments.push({ invoice, date: iso(t + 5 * day), time: t + 5 * day, amount: cents(q * PRICE) });
  }));
  const twin = L.invoices.find(x => x.invoice === 'INV-A-2103'); L.invoices.push({ ...twin, time: now - 2 * day });
  return L;
}
const SAMPLE_HEADS = { deliveries: [['delivery_note', 'note'], ['site', 'site'], ['date', 'date'], ['litres_measured', 'litres']], invoices: [['invoice_number', 'invoice'], ['delivery_note', 'note'], ['litres_billed', 'litres'], ['amount_usd', 'amount']], payments: [['invoice_number', 'invoice'], ['date', 'date'], ['amount_paid_usd', 'amount']] };
const sampleRows = (kind, L = sampleFuel()) => [SAMPLE_HEADS[kind].map(x => x[0]), ...L[kind].map(r => SAMPLE_HEADS[kind].map(x => String(r[x[1]])))];

if (typeof module !== 'undefined') module.exports = { readText, parseCsv, numberShape, kindOf, isFault, readFile, matchFuel, issueText, sampleFuel, sampleRows, ACCOUNTS, FILES };
