// The rules of the company and its books. Pure functions, whole rupees, no dependencies.
const ACCOUNTS = {
  'Bank':'asset','Accounts receivable':'asset','Inventory':'asset','Input GST':'asset','Equipment':'asset','Accumulated depreciation':'contra',
  'Accounts payable':'liability','Customer advances':'liability','GST payable':'liability','Loan':'liability','Capital':'equity',
  'Sales':'income','Cost of goods sold':'expense','Rent':'expense','Salaries':'expense','Marketing':'expense','Freight':'expense',
  'Interest':'expense','Bank charges':'expense','Bad debts':'expense','Depreciation':'expense'
};
const ALIASES = {ar:'Accounts receivable',receivables:'Accounts receivable',debtors:'Accounts receivable',ap:'Accounts payable',payables:'Accounts payable',creditors:'Accounts payable',cogs:'Cost of goods sold','cost of sales':'Cost of goods sold','output gst':'GST payable',salary:'Salaries',stock:'Inventory',cash:'Bank'};
const NAMES = new Map([...Object.keys(ACCOUNTS).map(a => [a.toLowerCase(), a]), ...Object.entries(ALIASES)]);
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const CUSTOMERS = ['Juniper Café','Harbour Books','Moss & Maple','Blue Door Hotel','Fern Street Deli'];
const inr = n => (n < 0 ? '−' : '') + '₹' + Math.abs(n).toLocaleString('en-IN');

function rng(a) { return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function opening() {
  const balances = Object.fromEntries(Object.keys(ACCOUNTS).map(a => [a, 0]));
  Object.assign(balances, {'Bank':400000,'Inventory':120000,'Equipment':180000,'Loan':-200000,'Capital':-500000});
  return {next:1, balances, sales:0, profit:0, recent:[], keepers:{}, months:[], monthKeepers:{}, done:[]};
}

const STEPS = ['purchase','cashSale','creditSale','rent','collect','marketing','paySupplier','advance','freight','creditSale','deliver','salaries','badDebt','interest','charges','gst','depreciation','cost'];
const when = n => { const m = Math.floor((n - 1) / STEPS.length); return {month:MONTHS[m % 12], year:2027 + Math.floor(m / 12), step:(n - 1) % STEPS.length}; };

// What happened in the business. The answer depends only on the entry number and the balances.
function voucher(state) {
  const n = state.next, r = rng(n * 7919), b = state.balances, {month, year, step} = when(n);
  const hundred = (lo, hi) => 100 * Math.round((lo + r() * (hi - lo)) / 100), who = CUSTOMERS[Math.floor(r() * CUSTOMERS.length)];
  const dr = (a, x) => ['Dr', a, x], cr = (a, x) => ['Cr', a, x];
  const kinds = {
    purchase() { const x = hundred(60000, 90000), g = x * 5 / 100; return ['Tea arrives from the estate', `Darjeeling worth ${inr(x)} arrives, plus 5% GST of ${inr(g)}. The estate gives 30 days to pay.`, [dr('Inventory', x), dr('Input GST', g), cr('Accounts payable', x + g)], 'The GST paid on a purchase can be claimed back, so it is not part of the stock cost.']; },
    cashSale() { const x = hundred(60000, 90000), g = x * 5 / 100; return ['A good week at the counter', `The shop sells tea for ${inr(x)} plus 5% GST of ${inr(g)}. Every customer pays at once, straight into the bank. Stock cost is recorded at month end.`, [dr('Bank', x + g), cr('Sales', x), cr('GST payable', g)], 'GST collected belongs to the government. It never counts as sales.']; },
    creditSale() { const x = hundred(50000, 85000), g = x * 5 / 100; return [`${who} orders in bulk`, `Tea worth ${inr(x)} plus 5% GST of ${inr(g)} goes to ${who} on 30 days' credit. Stock cost is recorded at month end.`, [dr('Accounts receivable', x + g), cr('Sales', x), cr('GST payable', g)], 'The sale counts now. The money comes later.']; },
    rent() { return ['Rent is due', `The shop pays this month's rent of ${inr(28000)} by bank transfer. The landlord does not charge GST.`, [dr('Rent', 28000), cr('Bank', 28000)], 'The month being paid for is this one, so it is an expense now.']; },
    collect() { const x = Math.max(100, Math.floor(b['Accounts receivable'] * (.6 + r() * .25) / 100) * 100); return ['Money comes in', `Customers pay ${inr(x)} against their old bills. It lands in the bank.`, [dr('Bank', x), cr('Accounts receivable', x)], 'The sale was recorded when the tea left. This only swaps one asset for another.']; },
    marketing() { const x = hundred(4000, 12000), g = x * 18 / 100; return ['A tasting evening', `The company pays ${inr(x)} plus 18% GST of ${inr(g)} from the bank for posters and an event.`, [dr('Marketing', x), dr('Input GST', g), cr('Bank', x + g)], 'The expense is the price before GST, because the GST can be claimed.']; },
    paySupplier() { const x = Math.max(100, Math.floor(-b['Accounts payable'] * (.75 + r() * .2) / 100) * 100); return ['The estate wants its money', `The company transfers ${inr(x)} to its tea supplier for earlier deliveries.`, [dr('Accounts payable', x), cr('Bank', x)], 'Paying an old bill reduces what is owed. It is not a new expense.']; },
    advance() { const x = hundred(8000, 20000); return ['Paid before delivery', `${who} pays ${inr(x)} in advance for a gift order. Nothing has been delivered yet. Ignore GST on this one.`, [dr('Bank', x), cr('Customer advances', x)], 'Until the tea is delivered, this money is an obligation, not income.']; },
    freight() { const x = hundred(3000, 8000); return ['The courier bill', `The company pays ${inr(x)} from the bank to deliver customer orders. No GST on this bill.`, [dr('Freight', x), cr('Bank', x)], 'Sending goods to customers is an expense of the month.']; },
    deliver() { const x = -b['Customer advances']; return ['The gift order ships', `The gift order paid for in advance is delivered in full. Its price was ${inr(x)}. Ignore GST on this one.`, [dr('Customer advances', x), cr('Sales', x)], 'Delivery is the moment the advance becomes income.']; },
    salaries() { return ['Payday', `Salaries of ${inr(46000)} leave the bank.`, [dr('Salaries', 46000), cr('Bank', 46000)], 'Work done this month is an expense of this month.']; },
    badDebt() { const x = Math.max(100, Math.floor(b['Accounts receivable'] * .03 / 100) * 100); return ['A customer disappears', `A small café has closed and will never pay its ${inr(x)}. Write the balance off. Ignore any GST relief.`, [dr('Bad debts', x), cr('Accounts receivable', x)], 'The sale stays. The loss is a separate expense.']; },
    interest() { return ['Interest on the loan', `The bank takes ${inr(1500)} in loan interest from the account.`, [dr('Interest', 1500), cr('Bank', 1500)], 'Interest is the cost of borrowing. The loan itself does not shrink.']; },
    charges() { const x = 10 * (20 + Math.floor(r() * 40)); return ['A line on the statement', `The bank statement shows ${inr(x)} of bank charges that nobody had recorded.`, [dr('Bank charges', x), cr('Bank', x)], 'Finding this line is why people reconcile bank statements.']; },
    gst() { const out = -b['GST payable'], inp = b['Input GST'], use = Math.min(out, inp), pay = out - use; const e = [dr('GST payable', out)]; if (use) e.push(cr('Input GST', use)); if (pay) e.push(cr('Bank', pay)); return ['GST day', `GST collected from customers stands at ${inr(out)}. The company sets off ${inr(use)} of input GST and pays the remaining ${inr(pay)} from the bank.`, e, 'Only the difference between GST collected and GST paid goes to the government.']; },
    depreciation() { return ['The roaster gets older', `Record ${inr(3000)} of depreciation on the equipment for the month.`, [dr('Depreciation', 3000), cr('Accumulated depreciation', 3000)], 'No money moves. The cost of the machine is spread over the months it works.']; },
    cost() { const x = Math.min(b['Inventory'], Math.round(state.sales * .4 / 100) * 100); return [`Close ${month}`, `A stock count shows that tea costing ${inr(x)} was sold this month. Move it out of stock.`, [dr('Cost of goods sold', x), cr('Inventory', x)], 'Matching the cost with the sales is what makes the profit figure mean something.']; }
  };
  const [title, story, entry, lesson] = kinds[STEPS[step]]();
  return {n, month, year, title, story, entry, lesson, last:step === STEPS.length - 1};
}

// Reads lines such as "Dr Bank 5,000". Lines starting with > or # are ignored.
function parseEntry(text) {
  const lines = [], problems = [];
  for (const raw of String(text || '').slice(0, 4000).split(/\r?\n/)) {
    const s = raw.replace(/[*`]/g, '').trim();
    if (!s || /^[>#<]/.test(s)) continue;
    const m = /^(dr|cr|debit|credit)\b[.:]?\s+([a-z][a-z ]{0,40}?)\s*[:=-]?\s*(?:₹|rs\.?|inr)?\s*(\d[\d,]{0,14})(?:\.0{1,2})?$/i.exec(s);
    if (!m) { if (/^(dr|cr|debit|credit)\b/i.test(s)) problems.push('One line could not be read. Write it like this: `Dr Bank 5000`.'); continue; }
    const name = NAMES.get(m[2].trim().toLowerCase().replace(/\s+/g, ' ')), amount = Number(m[3].replace(/,/g, ''));
    if (!name) problems.push('One account name is not in the chart of accounts.');
    else if (!amount) problems.push('An amount is zero. Replace every 0 with a figure.');
    else lines.push([/^d/i.test(m[1]) ? 'Dr' : 'Cr', name, amount]);
  }
  if (!lines.length && !problems.length) problems.push('No entry lines were found. Start each line with `Dr` or `Cr`.');
  return {lines:lines.slice(0, 12), problems:[...new Set(problems)]};
}

function judge(v, lines) {
  const merge = e => { const m = new Map(); for (const [s, a, x] of e) m.set(s + '|' + a, (m.get(s + '|' + a) || 0) + x); return m; };
  const want = merge(v.entry), got = merge(lines), sum = s => lines.filter(l => l[0] === s).reduce((t, l) => t + l[2], 0);
  const d = sum('Dr'), c = sum('Cr');
  if (d !== c) return {ok:false, why:`It does not balance. Debits are ${inr(d)} and credits are ${inr(c)}, a gap of ${inr(Math.abs(d - c))}.`};
  let right = 0; for (const [k, x] of got) if (want.get(k) === x) right++;
  if (right === want.size && got.size === want.size) return {ok:true};
  const flipped = [...want].some(([k]) => got.has((k[0] === 'D' ? 'Cr' : 'Dr') + k.slice(2)));
  return {ok:false, why:`It balances, but ${right} of the ${want.size} lines needed ${right === 1 ? 'is' : 'are'} right.` + (flipped ? ' At least one account is on the wrong side.' : '')};
}

function post(state, v, login, issue) {
  const s = structuredClone(state);
  for (const [side, a, x] of v.entry) {
    s.balances[a] += side === 'Dr' ? x : -x;
    if (a === 'Sales') s.sales += side === 'Cr' ? x : -x;
    if (['income','expense'].includes(ACCOUNTS[a])) s.profit += side === 'Cr' ? x : -x;
  }
  s.keepers[login] = (s.keepers[login] || 0) + 1;
  s.monthKeepers[login] = (s.monthKeepers[login] || 0) + 1;
  s.recent = [{n:v.n, title:v.title, login, issue, amount:v.entry.filter(l => l[0] === 'Dr').reduce((t, l) => t + l[2], 0)}, ...s.recent].slice(0, 8);
  if (v.last) {
    s.months = [{name:`${v.month} ${v.year}`, sales:s.sales, profit:s.profit, bank:s.balances.Bank, by:Object.keys(s.monthKeepers).slice(0, 12), count:Object.keys(s.monthKeepers).length}, ...s.months].slice(0, 12);
    // Close income and expenses into capital so the next month starts at zero.
    for (const [a, t] of Object.entries(ACCOUNTS)) if (t === 'income' || t === 'expense') { s.balances.Capital += s.balances[a]; s.balances[a] = 0; }
    s.sales = 0; s.profit = 0; s.monthKeepers = {};
  }
  s.next++;
  return s;
}
const total = b => Object.values(b).reduce((t, x) => t + x, 0);
module.exports = {ACCOUNTS, STEPS, inr, opening, voucher, when, parseEntry, judge, post, total};
