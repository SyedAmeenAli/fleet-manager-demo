// Checks for reading files and matching invoices: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import m from '../src/match.js';
const { readText, parseCsv, numberShape, kindOf, isFault, readFile, matchFuel, issueText, sampleFuel, sampleRows, ACCOUNTS } = m;

const val = s => numberShape(s)?.value;
const D = (note, litres, site = 'Site X', date = '2026-11-01') => ({ note, litres, site, date });
const I = (invoice, note, litres, amount = litres * 1.2) => ({ invoice, note, litres, amount });
const Y = (invoice, amount, date = '2026-11-09') => ({ invoice, amount, date });
const run = (deliveries, invoices, payments = invoices.map(x => Y(x.invoice, x.amount))) => matchFuel({ deliveries, invoices, payments });
const kinds = r => r.issues.map(x => x.type);

test('numbers that are clear', () => {
  assert.equal(val('20.000,50'), 20000.5); assert.equal(val('20,000.50'), 20000.5); assert.equal(val('20000'), 20000); assert.equal(val('1.234.567'), 1234567);
  assert.equal(val('24.000,00 TL'), 24000); assert.equal(val('$24,000.00'), 24000); assert.equal(val('₺ 1.250,5'), 1250.5); assert.equal(val('20 000'), 20000);
  assert.equal(val('17600.5'), 17600.5); assert.equal(val('17600,5'), 17600.5); assert.equal(val('0.500'), 0.5); assert.equal(val('-1.200,00'), -1200); assert.equal(val('20.000,50 L'), 20000.5);
});
test('numbers that can mean two things are not guessed', () => {
  for (const s of ['20.000', '20,000']) { const x = numberShape(s); assert.equal(x.style, null); assert.equal(x.value, undefined); assert.equal(x.thousand, 20000); assert.equal(x.decimal, 20); }
});
test('text that is not a number', () => { for (const s of ['', 'abc', '12.34.56', '1,2,3', '20.00.0,5', '#REF!', '12a', '5.']) assert.equal(numberShape(s), null, s); });

test('CSV with commas, semicolons, quotes and Turkish letters', () => {
  assert.deepEqual(parseCsv('a,b\r\n1,"x, y"\r\n\r\n'), [['a', 'b'], ['1', 'x, y']]);
  assert.deepEqual(parseCsv('\uFEFFşantiye;ölçülen litre\nBahçe İçi;20.000,50'), [['şantiye', 'ölçülen litre'], ['Bahçe İçi', '20.000,50']]);
  assert.deepEqual(parseCsv('sep=;\na;b\n1;2'), [['a', 'b'], ['1', '2']]); assert.deepEqual(parseCsv('"a; x",b,c\n1,2,3')[0], ['a; x', 'b', 'c']);
});
test('Turkish Excel text that is not UTF-8', () => {
  assert.equal(readText(Uint8Array.from([0xDE, 0x61, 0x6E, 0x74, 0x69, 0x79, 0x65, 0x20, 0xDD, 0xF0, 0xFD])), 'Şantiye İğı');
  assert.equal(readText(new TextEncoder().encode('Şantiye İğı')), 'Şantiye İğı');
});

test('knows which file is which, in English and Turkish', () => {
  for (const k of ['deliveries', 'invoices', 'payments']) assert.equal(kindOf(sampleRows(k)), k);
  assert.equal(kindOf([['İrsaliye No', 'Şantiye', 'Tarih', 'Ölçülen Litre']]), 'deliveries'); assert.equal(kindOf([['Fatura No', 'İrsaliye No', 'Litre', 'Tutar (TL)']]), 'invoices');
  assert.equal(kindOf([['Fatura No', 'Ödeme Tarihi', 'Ödenen Tutar']]), 'payments'); assert.equal(kindOf([['x', 'y', 'z']]), null);
});
test('a Turkish semicolon file gives the same litres', () => {
  const r = readFile('invoices', parseCsv('Fatura No;İrsaliye No;Litre;Tutar (TL)\nF-1;D-1;20.000,00;24.000,00\nF-2;D-2;15.000,50;18.000,60'));
  assert.deepEqual(r.asks, []); assert.deepEqual(r.data.map(x => [x.invoice, x.litres, x.amount]), [['F-1', 20000, 24000], ['F-2', 15000.5, 18000.6]]); assert.equal(r.currency, 'TL ');
});
test('asks about unclear numbers and uses the answer', () => {
  const rows = parseCsv('delivery_note;site;date;litres_measured\nD-1;A;1.11.2026;20.000\nD-2;A;2.11.2026;17.600');
  const q = readFile('deliveries', rows); assert.equal(q.data.length, 0); assert.deepEqual(q.asks.map(a => a.id), ['num:.']); assert.deepEqual(q.asks[0].choices.map(c => c[1]), ['20,000', '20']);
  assert.deepEqual(readFile('deliveries', rows, { 'num:.': 'thousand' }).data.map(x => x.litres), [20000, 17600]); assert.deepEqual(readFile('deliveries', rows, { 'num:.': 'decimal' }).data.map(x => x.litres), [20, 17.6]);
});
test('says so when other numbers in the column settle it', () => {
  const r = readFile('deliveries', parseCsv('delivery_note;site;date;litres_measured\nD-1;A;1.11.2026;20.000\nD-2;A;2.11.2026;17.600,5')); assert.deepEqual(r.data.map(x => x.litres), [20000, 17600.5]); assert.equal(r.notes.length, 1);
});
test('asks about unclear columns and unreadable cells', () => {
  const rows = parseCsv('ref,place,when,how much\nD-1,A,1 Nov,20000'); const q = readFile('deliveries', rows); assert.equal(q.asks.length, 4);
  assert.equal(readFile('deliveries', rows, { 'col:deliveries:note': '0', 'col:deliveries:site': '1', 'col:deliveries:date': '2', 'col:deliveries:litres': '3' }).data[0].litres, 20000);
  assert.deepEqual(readFile('deliveries', parseCsv('delivery_note,site,date,litres,litres_measured\nD-1,A,x,1,2')).asks.map(a => [a.id, a.choices.length]), [['col:deliveries:litres', 2]]);
  const bad = parseCsv('invoice_number,date,amount_paid\nI-1,x,24000\nI-2,x,pending'); assert.deepEqual(readFile('payments', bad).asks.map(a => a.id), ['bad:payments:amount']);
  assert.equal(readFile('payments', bad, { 'bad:payments:amount': 'skip' }).data.length, 1); assert.equal(readFile('payments', bad, { 'bad:payments:amount': 'zero' }).data[1].amount, 0);
});
test('broken files give a reason, not a result', () => {
  assert.ok(readFile('payments', parseCsv('')).error); assert.ok(readFile('payments', parseCsv('hello world')).error); assert.ok(readFile('payments', parseCsv('invoice_number,date,amount_paid')).error);
  assert.ok(isFault('PK\x03\x04abc')); assert.ok(isFault('%PDF-1.7')); assert.equal(isFault('a,b\n1,2'), '');
});

test('a clean set has nothing to check', () => { const r = run([D('1', 100)], [I('A', '1', 100)]); assert.deepEqual(r.issues, []); assert.equal(r.due, 0); });
test('short delivery, with 0.5% allowed', () => {
  assert.deepEqual(kinds(run([D('1', 19900)], [I('A', '1', 20000)])), []); const r = run([D('1', 19899)], [I('A', '1', 20000)]); assert.deepEqual(kinds(r), ['short']); assert.equal(r.issues[0].amount, 121.2);
});
test('second copy: same number, or another number for the same fuel', () => {
  for (const n of ['A', 'a ', 'B']) { const r = run([D('1', 100)], [I('A', '1', 100), I(n, '1', 100)], [Y('A', 120)]); assert.deepEqual(kinds(r), ['copy'], n); assert.equal(r.issues[0].amount, 120); assert.equal(r.billed, 100); assert.equal(r.due, 0); }
  const paid = run([D('1', 100)], [I('A', '1', 100), I('B', '1', 100)]); assert.deepEqual(kinds(paid), ['copy']); assert.equal(paid.issues[0].paid, true);
});
test('one delivery billed in two halves, and one invoice for two deliveries, are fine', () => {
  assert.deepEqual(kinds(run([D('1', 200)], [I('A', '1', 100), I('B', '1', 100)])), []);
  assert.deepEqual(kinds(run([D('1', 100), D('2', 100)], [I('A', '1', 100), I('A', '2', 100)], [Y('A', 240)])), []);
});
test('a credit note settles a short delivery', () => assert.deepEqual(kinds(run([D('1', 80)], [I('A', '1', 100), I('C', '1', -20)], [Y('A', 96)])), []));
test('paying in full after a credit note is paid too much, unless it was refunded', () => {
  const r = p => run([D('1', 80)], [I('C', '1', -20), I('A', '1', 100)], p); assert.deepEqual(r([Y('A', 120)]).issues.map(x => [x.type, x.amount]), [['over', 24]]); assert.deepEqual(kinds(r([Y('A', 120), Y('C', -24)])), []); assert.equal(r([]).due, 96); assert.deepEqual(kinds(r([])), []);
});
test('invoice with no delivery and delivery with no invoice', () => { const r = run([D('1', 100), D('2', 50)], [I('A', '1', 100), I('B', '9', 40), I('C', '', 10)]); assert.deepEqual(r.issues.map(x => [x.type, x.amount]), [['noinvoice', 60], ['nodelivery', 48], ['nodelivery', 12]]); });
test('paid more than billed, paid twice, and paid in two halves', () => {
  const one = p => run([D('1', 100)], [I('A', '1', 100)], p);
  assert.deepEqual(one([Y('A', 150)]).issues.map(x => [x.type, x.amount]), [['over', 30]]); assert.deepEqual(one([Y('A', 120), Y('A', 120)]).issues.map(x => [x.type, x.amount]), [['twice', 120]]);
  assert.deepEqual(kinds(one([Y('A', 60), Y('A', 60)])), []); assert.deepEqual(kinds(one([Y('A', 120), Y('Z', 5)])), ['unknown']); assert.equal(one([Y('A', 20)]).due, 100);
});
test('largest amount comes first and every case has a sentence', () => {
  const r = run([D('1', 90), D('2', 100), D('3', 10)], [I('A', '1', 100), I('B', '2', 100), I('B', '2', 100), I('C', '8', 500)], [Y('A', 120), Y('A', 120), Y('B', 125), Y('Q', 1)]);
  const a = r.issues.map(x => x.amount); assert.deepEqual(a, [...a].sort((x, y) => y - x)); assert.equal(new Set(kinds(r)).size, 7); for (const x of r.issues) assert.match(issueText(x, String, String), /^[A-Z].*\.$/);
});

test('the samples give exactly the figures on the Money screen', () => {
  const L = Object.fromEntries(['deliveries', 'invoices', 'payments'].map(k => { const r = readFile(k, sampleRows(k)); assert.deepEqual([r.asks, r.error, r.notes], [[], '', []]); return [k, r.data]; }));
  for (const r of [matchFuel(L), matchFuel(sampleFuel())]) {
    assert.deepEqual([r.billed, r.received, r.difference, r.due, r.invoiced], [205000, 202600, 2400, 18000, 246000]);
    assert.deepEqual(r.issues.map(x => [x.type, x.amount]), [['copy', 24000], ['short', 2880]]);
    assert.deepEqual(r.sites.map(s => [s.site, s.invoiced, s.paid, s.billed, s.received]), [['Site A', 84000, 84000, 70000, 70000], ['Site B', 66000, 48000, 55000, 55000], ['Site C', 96000, 96000, 80000, 77600]]);
    assert.deepEqual(ACCOUNTS.map((a, i) => a.budget - r.sites[i].invoiced), [36000, 24000, 54000]);
  }
});
