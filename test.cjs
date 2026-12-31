// node --test test.cjs
const test = require('node:test'), assert = require('node:assert/strict');
const {ACCOUNTS, STEPS, opening, voucher, parseEntry, judge, post, total} = require('./books.cjs');
const {readme, dashboard, entryLink} = require('./render.cjs');
const {process_} = require('./play.cjs');
const text = e => e.map(l => l.join(' ')).join('\n');
const issue = (number, title, body, login = 'asha') => ({number, title, body, user:{login}});

test('100 months of books balance, stay solvent and accept the correct entry every time', () => {
  let s = opening(), low = Infinity; assert.equal(total(s.balances), 0);
  for (let i = 0; i < STEPS.length * 100; i++) {
    const v = voucher(s), d = v.entry.filter(l => l[0] === 'Dr').reduce((t, l) => t + l[2], 0), c = v.entry.filter(l => l[0] === 'Cr').reduce((t, l) => t + l[2], 0);
    assert.equal(d, c, v.title); assert.ok(v.entry.every(([, a, x]) => a in ACCOUNTS && Number.isInteger(x) && x > 0), `${v.n} ${v.title}`);
    assert.deepEqual(voucher(s), v);
    assert.ok(judge(v, parseEntry(text(v.entry)).lines).ok, v.title);
    s = post(s, v, 'asha', i + 1);
    assert.equal(total(s.balances), 0); low = Math.min(low, s.balances.Bank);
    assert.ok(s.balances.Bank >= 0 && s.balances.Inventory >= 0 && s.balances['Accounts receivable'] >= 0 && s.balances['Accounts payable'] <= 0, `${v.n} ${JSON.stringify(s.balances)}`);
    assert.ok(voucher(s).story.length < 290);
  }
  assert.equal(s.months.length, 12); console.log('lowest bank balance', low, 'final', s.balances.Bank);
});
test('every figure a player needs appears in the story', () => {
  let s = opening();
  for (let i = 0; i < STEPS.length * 12; i++) {
    const v = voucher(s), seen = [...v.story.matchAll(/₹([\d,]+)/g)].map(m => Number(m[1].replace(/,/g, '')));
    for (const [, , x] of v.entry) assert.ok(seen.includes(x) || seen.some(a => seen.includes(x - a)), `${v.title} ${x}`);
    s = post(s, v, 'asha', 1);
  }
});
test('reads ordinary ways of writing an entry', () => {
  assert.deepEqual(parseEntry('> note\nDr Bank 5,000\ncredit: sales ₹5,000.00').lines, [['Dr','Bank',5000],['Cr','Sales',5000]]);
  assert.deepEqual(parseEntry('**Dr AR 10**\r\nCr. Output GST Rs. 10').lines, [['Dr','Accounts receivable',10],['Cr','GST payable',10]]);
  assert.match(parseEntry('Dr Magic 5').problems[0], /chart of accounts/);
  assert.match(parseEntry('Dr Bank 0').problems[0], /zero/);
  assert.match(parseEntry('Dr Bank 1.50').problems[0], /could not be read/);
  assert.match(parseEntry('hello').problems[0], /No entry lines/);
  assert.match(parseEntry(null).problems[0], /No entry lines/);
  const t = Date.now(); parseEntry('Dr ' + 'a '.repeat(50000)); parseEntry(('Dr ' + 'a'.repeat(200) + '\n').repeat(500)); assert.ok(Date.now() - t < 500);
});
test('hints say what kind of mistake it is without giving the answer', () => {
  const v = voucher(opening());
  assert.match(judge(v, [['Dr','Inventory',10],['Cr','Bank',9]]).why, /does not balance.*gap of ₹1\./);
  assert.match(judge(v, v.entry.map(([s, a, x]) => [s === 'Dr' ? 'Cr' : 'Dr', a, x])).why, /0 of the 3.*wrong side/);
  const extra = [...v.entry, ['Dr','Rent',5], ['Cr','Rent',5]]; assert.equal(judge(v, extra).ok, false);
  const split = [['Dr','Inventory',v.entry[0][2] - 100],['Dr','Inventory',100],...v.entry.slice(1)]; assert.equal(judge(v, split).ok, true);
});
test('issues are handled once, in order, and unrelated issues are left alone', () => {
  const s = opening(), a = text(voucher(s).entry);
  const out = process_(s, [issue(1, 'A bug', 'x'), issue(2, 'Entry 1', 'Dr Bank 1\nCr Sales 1'), issue(3, 'Entry 1', a, 'ravi'), issue(4, 'entry 1', a), issue(5, 'Entry 9', a)], '2027-01-01');
  assert.deepEqual(out.replies.map(r => [r.number, r.label]), [[2,'try again'],[3,'posted'],[4,'too late'],[5,'too late']]);
  assert.equal(out.state.next, 2); assert.deepEqual(out.state.keepers, {ravi:1}); assert.equal(out.rows.length, 3); assert.equal(s.next, 1);
  assert.equal(process_(out.state, [issue(3, 'Entry 2', a)], '2027-01-01').replies.length, 0);
});
test('one person posts at most five entries a day', () => {
  let s = opening(), labels = [];
  for (let i = 1; i <= 7; i++) { const o = process_(s, [issue(i, 'Entry ' + s.next, text(voucher(s).entry))], '2027-01-01'); s = o.state; labels.push(o.replies[0].label); }
  assert.deepEqual(labels, ['posted','posted','posted','posted','posted','limit','limit']);
  assert.equal(process_(s, [issue(9, 'Entry 6', text(voucher(s).entry))], '2027-01-02').replies[0].label, 'posted');
});
test('nothing typed by a player reaches the page, journal or reply', () => {
  const s = opening(), bad = '<img src=x onerror=1> @everyone $(id) `x`';
  const o = process_(s, [issue(1, 'Entry 1', text(voucher(s).entry) + '\n' + bad), issue(2, 'Entry 2', 'Dr ' + bad + ' 5'), issue(3, 'Entry 1 ' + bad, 'x')], '2027-01-01');
  assert.equal(o.replies.length, 2);
  for (const out of [readme(o.state), dashboard(o.state), o.rows.join(), JSON.stringify(o.replies)]) assert.doesNotMatch(out, /onerror|@everyone|\$\(id/);
  assert.match(readme(post(s, voucher(s), 'bad](x)', 1)), /a bookkeeper/);
});
test('the page shows the open entry and a balanced trial balance', () => {
  let s = opening(); for (let i = 0; i < 20; i++) s = post(s, voucher(s), 'asha', i + 1);
  const md = readme(s), t = /\*\*Total\*\* \| \*\*(.+?)\*\* \| \*\*(.+?)\*\*/.exec(md);
  assert.equal(t[1], t[2]); assert.match(md, /## Entry 21 needs you/); assert.match(md, /January 2027 \|/);
  assert.ok(new URL(entryLink(voucher(s))).searchParams.get('body').includes('Dr Bank 0')); assert.match(dashboard(s), /^<svg[\s\S]*<\/svg>\n$/);
});
