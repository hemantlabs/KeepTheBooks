// Run by the Action. "decide" reads open issues and writes files. "reply" answers after the commit is pushed.
const fs = require('node:fs');
const {voucher, parseEntry, judge, post, opening, inr} = require('./books.cjs');
const {readme, dashboard, entryLink, REPO} = require('./render.cjs');
const DAILY = 5, PER_RUN = 25;

// Pure: takes the state and issues, oldest first, and returns the new state, journal rows and replies.
function process_(state, issues, today) {
  let s = structuredClone(state); const rows = [], replies = [];
  if (s.day !== today) { s.day = today; s.today = {}; }
  for (const i of issues.slice(0, PER_RUN)) {
    const m = /^entry (\d{1,7})$/i.exec(String(i.title || '').trim());
    if (!m || s.done.includes(i.number)) continue;
    const v = voucher(s), login = i.user.login, say = (text, label) => replies.push({number:i.number, text, label});
    s.done = [...s.done, i.number].slice(-300);
    if (Number(m[1]) !== v.n) { say(Number(m[1]) < v.n ? `Someone recorded entry ${m[1]} before you. **Entry ${v.n}** is open now: ${v.title}.\n\n[Write it →](${entryLink(v)})` : `Entry ${m[1]} is not open yet. The company is on **entry ${v.n}**.\n\n[Write it →](${entryLink(v)})`, 'too late'); continue; }
    if ((s.today[login] || 0) >= DAILY) { say(`You have posted ${DAILY} entries today, thank you. Leave this one for someone else and come back tomorrow (UTC).`, 'limit'); continue; }
    const {lines, problems} = parseEntry(i.body), verdict = problems.length ? {ok:false, why:problems.join(' ')} : judge(v, lines);
    if (!verdict.ok) { say(`Not yet. ${verdict.why}\n\nThe books have not changed. [Try entry ${v.n} again →](${entryLink(v)})`, 'try again'); continue; }
    const before = s.balances.Bank; s = post(s, v, login, i.number); s.today[login] = (s.today[login] || 0) + 1;
    for (const [side, a, x] of v.entry) rows.push([v.n, `${v.month} ${v.year}`, side, a, x, login, i.number].join(','));
    const n = voucher(s), change = v.entry.some(l => l[1] === 'Bank') ? ` The bank went from ${inr(before)} to ${inr(s.balances.Bank)}.` : '';
    say(`**Posted.** Entry ${v.n} is in the books under your name.${change}\n\n${v.lesson}${v.last ? `\n\nThat closes ${v.month} ${v.year} with a profit of ${inr(s.months[0].profit)}.` : ''}\n\n[See the company](https://github.com/${REPO}) · Next is entry ${n.n}: ${n.title}. [Record it →](${entryLink(n)})`, 'posted');
  }
  return {state:s, rows, replies};
}
function write(s, rows) {
  fs.writeFileSync('state.json', JSON.stringify(s, null, 1) + '\n');
  if (!fs.existsSync('journal.csv')) fs.writeFileSync('journal.csv', 'entry,month,side,account,amount_inr,recorded_by,issue\n');
  if (rows.length) fs.appendFileSync('journal.csv', rows.join('\n') + '\n');
  fs.writeFileSync('books.svg', dashboard(s)); fs.writeFileSync('README.md', readme(s));
}
async function api(path, method = 'GET', body) {
  const r = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}${path}`, {method, headers:{authorization:`Bearer ${process.env.GH_TOKEN}`, accept:'application/vnd.github+json', 'x-github-api-version':'2022-11-28'}, body:body && JSON.stringify(body)});
  if (!r.ok) throw new Error(`${method} ${path} returned ${r.status}`);
  return r.json();
}
async function main(step) {
  if (step === 'init') return write(opening(), []);
  if (step === 'render') return write(JSON.parse(fs.readFileSync('state.json', 'utf8')), []);
  if (step === 'decide') {
    const issues = (await api('/issues?state=open&sort=created&direction=asc&per_page=100')).filter(i => !i.pull_request);
    const out = process_(JSON.parse(fs.readFileSync('state.json', 'utf8')), issues, new Date().toISOString().slice(0, 10));
    if (out.replies.length) write(out.state, out.rows);
    fs.writeFileSync(process.env.REPLIES, JSON.stringify(out.replies));
    console.log(`${out.replies.length} answered, ${new Set(out.rows.map(r => r.split(',')[0])).size} posted`);
  }
  if (step === 'reply') for (const r of JSON.parse(fs.readFileSync(process.env.REPLIES, 'utf8'))) {
    await api(`/issues/${r.number}/comments`, 'POST', {body:r.text});
    await api(`/issues/${r.number}`, 'PATCH', {state:'closed', state_reason:r.label === 'posted' ? 'completed' : 'not_planned', labels:[r.label]});
  }
}
if (require.main === module) main(process.argv[2]).catch(e => { console.error(e.message); process.exit(1); });
module.exports = {process_};
