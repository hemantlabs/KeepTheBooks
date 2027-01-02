// Turns the state into the README and the dashboard picture.
const {ACCOUNTS, STEPS, inr, voucher, when} = require('./books.cjs');
const REPO = 'hemantlabs/KeepTheBooks';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const user = l => /^[A-Za-z0-9-]{1,39}$/.test(l) ? `[${l}](https://github.com/${l})` : 'a bookkeeper';

function entryLink(v) {
  const body = ['> Replace the zeros, fix the accounts, add or delete lines, then press Create.', '> Debits must equal credits.', '', 'Dr Bank 0', 'Cr Sales 0'].join('\n');
  return `https://github.com/${REPO}/issues/new?title=${encodeURIComponent('Entry ' + v.n)}&body=${encodeURIComponent(body)}`;
}
function wrap(text, max) { const out = ['']; for (const w of text.split(' ')) { if ((out.at(-1) + ' ' + w).trim().length > max) out.push(w); else out[out.length - 1] = (out.at(-1) + ' ' + w).trim(); } return out; }

function dashboard(s) {
  const v = voucher(s), step = when(s.next).step, keepers = Object.keys(s.keepers).length;
  const tile = (x, label, value, tone) => `<rect x="${x}" y="300" width="238" height="96" rx="14" fill="#174645"/><text x="${x + 20}" y="332" class="s" fill="#b6cdc4">${label}</text><text x="${x + 20}" y="374" class="n" fill="${tone}">${value}</text>`;
  const story = wrap(v.story, 74).slice(0, 4);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 470" role="img" aria-label="${esc(`Entry ${v.n} is open: ${v.title}. Bank ${inr(s.balances.Bank)}.`)}">
<style>.s{font:15px Arial,sans-serif}.m{font:600 15px monospace;letter-spacing:2px}.n{font:32px Georgia,serif}.h{font:44px Georgia,serif}.b{font:20px Arial,sans-serif}</style>
<rect width="1080" height="470" rx="22" fill="#0b3332"/>
<text x="40" y="52" class="m" fill="#adf7ce">PAPER LANTERN TEA CO. / ${esc(v.month.toUpperCase())} ${v.year}</text>
<text x="1040" y="52" text-anchor="end" class="m" fill="#ffbe83">ENTRY ${v.n} IS OPEN</text>
<text x="40" y="118" class="h" fill="#faf7ec">${esc(v.title)}</text>
${story.map((l, i) => `<text x="40" y="${158 + i * 30}" class="b" fill="#dfeae4">${esc(l)}</text>`).join('\n')}
${tile(40, 'Bank', inr(s.balances.Bank), '#faf7ec')}${tile(294, 'Sales this month', inr(s.sales), '#faf7ec')}${tile(548, 'Profit so far', inr(s.profit), s.profit < 0 ? '#ffbe83' : '#adf7ce')}${tile(802, keepers === 1 ? 'Bookkeeper' : 'Bookkeepers', String(keepers), '#faf7ec')}
${STEPS.map((_, i) => `<rect x="${40 + i * 55.7}" y="426" width="49" height="8" rx="4" fill="${i < step ? '#adf7ce' : i === step ? '#ffbe83' : '#2b5a57'}"/>`).join('')}
</svg>
`;
}

function readme(s) {
  const v = voucher(s), show = Object.entries(s.balances).filter(([, x]) => x);
  const top = Object.entries(s.keepers).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
  return `# KeepTheBooks

**A tea company whose books are kept by strangers.** Something happens in the business. You record it with a journal entry. If the entry is right, the accounts change for everyone and your name goes in the ledger.

[![The company today. Entry ${v.n} is waiting for a bookkeeper.](./books.svg)](${entryLink(v)})

## Entry ${v.n} needs you

> **${v.title}.** ${v.story}
>
> *This entry needs ${v.entry.length} lines.*

### [Write the journal entry →](${entryLink(v)})

A GitHub issue opens with two sample lines. Change them, press **Create**, and a reply usually arrives within a minute. A wrong entry gets a hint and costs nothing.

<details><summary>How to write an entry, with the list of accounts</summary>

One line for each account. \`Dr\` for debit, \`Cr\` for credit, whole rupees. This records ₹500 of tea bought for cash without GST:

\`\`\`text
Dr Inventory 500
Cr Bank 500
\`\`\`

Debit what the company receives or spends. Credit where it came from.

| Type | Accounts |
| --- | --- |
${[['Owned', ['asset','contra']], ['Owed', ['liability']], ['Owner', ['equity']], ['Income', ['income']], ['Expenses', ['expense']]].map(([t, k]) => `| ${t} | ${Object.keys(ACCOUNTS).filter(a => k.includes(ACCOUNTS[a])).join(', ')} |`).join('\n')}

</details>

## The ledger

${s.recent.length ? '| Entry | What happened | Amount | Recorded by |\n| ---: | --- | ---: | --- |\n' + s.recent.map(r => `| [${r.n}](https://github.com/${REPO}/issues/${r.issue}) | ${r.title} | ${inr(r.amount)} | ${user(r.login)} |`).join('\n') : '*Nothing yet. The first line in the ledger could be yours.*'}

Every entry since the start is in [journal.csv](./journal.csv).

## Trial balance

| Account | Debit | Credit |
| --- | ---: | ---: |
${show.map(([a, x]) => `| ${a} | ${x > 0 ? inr(x) : ''} | ${x < 0 ? inr(-x) : ''} |`).join('\n')}
| **Total** | **${inr(show.reduce((t, [, x]) => t + Math.max(x, 0), 0))}** | **${inr(show.reduce((t, [, x]) => t + Math.max(-x, 0), 0))}** |

## Bookkeepers

${top.length ? top.map(([l, c]) => `${user(l)} · ${c} ${c === 1 ? 'entry' : 'entries'}`).join('<br>\n') : '*The company is hiring.*'}

## Months closed

${s.months.length ? '| Month | Sales | Profit | Bank | Closed by |\n| --- | ---: | ---: | ---: | --- |\n' + s.months.map(m => `| ${m.name} | ${inr(m.sales)} | ${inr(m.profit)} | ${inr(m.bank)} | ${m.by.map(user).join(', ')}${m.count > m.by.length ? ` and ${m.count - m.by.length} more` : ''} |`).join('\n') : `*A month takes ${STEPS.length} entries. January 2027 is open.*`}

## How it works

- Each event is worked out from the entry number and the current balances, so nobody, including the owner, picks what comes next.
- A GitHub Action reads the issue, compares it with the correct entry and updates the state, journal, picture and this page in one commit.
- Issue text is only ever read as data. It is never run or copied into this page.
- One person can post up to 5 entries a day, so that others get a turn.
- [The tests](./test.cjs) keep the books for 100 simulated months. The trial balance must be zero after every entry and the bank must never go below zero.

The company, its customers and its money are fictional. GST and month-end steps are simplified for learning and are not tax advice.

Made by [Hemant Raut](https://github.com/hemantlabs), with AI assistance. The format is inspired by community chess on GitHub. More finance cases: [Audit Duel](https://hemantlabs.github.io/hemantlabs/audit-duel.html) · [ControlCrashTest](https://hemantlabs.github.io/ControlCrashTest/ControlCrashTest.html)
`;
}
module.exports = {dashboard, readme, entryLink, REPO};
