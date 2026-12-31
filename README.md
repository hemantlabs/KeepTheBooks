# KeepTheBooks

**A tea company whose books are kept by strangers.** Something happens in the business. You record it with a journal entry. If the entry is right, the accounts change for everyone and your name goes in the ledger.

[![The company today. Entry 2 is waiting for a bookkeeper.](./books.svg)](https://github.com/hemantlabs/KeepTheBooks/issues/new?title=Entry%202&body=%3E%20Replace%20the%20zeros%2C%20fix%20the%20accounts%2C%20add%20or%20delete%20lines%2C%20then%20press%20Create.%0A%3E%20Debits%20must%20equal%20credits.%0A%0ADr%20Bank%200%0ACr%20Sales%200)

## Entry 2 needs you

> **A good week at the counter.** The shop sells tea for ₹88,100 plus 5% GST of ₹4,405. Every customer pays at once, straight into the bank. Stock cost is recorded at month end.
>
> *This entry needs 3 lines.*

### [Write the journal entry →](https://github.com/hemantlabs/KeepTheBooks/issues/new?title=Entry%202&body=%3E%20Replace%20the%20zeros%2C%20fix%20the%20accounts%2C%20add%20or%20delete%20lines%2C%20then%20press%20Create.%0A%3E%20Debits%20must%20equal%20credits.%0A%0ADr%20Bank%200%0ACr%20Sales%200)

A GitHub issue opens with two sample lines. Change them, press **Create**, and a reply usually arrives within a minute. A wrong entry gets a hint and costs nothing.

<details><summary>How to write an entry, with the list of accounts</summary>

One line for each account. `Dr` for debit, `Cr` for credit, whole rupees. This records ₹500 of tea bought for cash without GST:

```text
Dr Inventory 500
Cr Bank 500
```

Debit what the company receives or spends. Credit where it came from.

| Type | Accounts |
| --- | --- |
| Owned | Bank, Accounts receivable, Inventory, Input GST, Equipment, Accumulated depreciation |
| Owed | Accounts payable, Customer advances, GST payable, Loan |
| Owner | Capital |
| Income | Sales |
| Expenses | Cost of goods sold, Rent, Salaries, Marketing, Freight, Interest, Bank charges, Bad debts, Depreciation |

</details>

## The ledger

| Entry | What happened | Amount | Recorded by |
| ---: | --- | ---: | --- |
| [1](https://github.com/hemantlabs/KeepTheBooks/issues/2) | Tea arrives from the estate | ₹86,310 | [hemantlabs](https://github.com/hemantlabs) |

Every entry since the start is in [journal.csv](./journal.csv).

## Trial balance

| Account | Debit | Credit |
| --- | ---: | ---: |
| Bank | ₹4,00,000 |  |
| Inventory | ₹2,02,200 |  |
| Input GST | ₹4,110 |  |
| Equipment | ₹1,80,000 |  |
| Accounts payable |  | ₹86,310 |
| Loan |  | ₹2,00,000 |
| Capital |  | ₹5,00,000 |
| **Total** | **₹7,86,310** | **₹7,86,310** |

## Bookkeepers

[hemantlabs](https://github.com/hemantlabs) · 1 entry

## Months closed

*A month takes 18 entries. January 2027 is open.*

## How it works

- Each event is worked out from the entry number and the current balances, so nobody, including the owner, picks what comes next.
- A GitHub Action reads the issue, compares it with the correct entry and updates the state, journal, picture and this page in one commit.
- Issue text is only ever read as data. It is never run or copied into this page.
- One person can post up to 5 entries a day, so that others get a turn.
- [The tests](./test.cjs) keep the books for 100 simulated months. The trial balance must be zero after every entry and the bank must never go below zero.

The company, its customers and its money are fictional. GST and month-end steps are simplified for learning and are not tax advice.

Made by [Hemant Raut](https://github.com/hemantlabs), with AI assistance. The format is inspired by community chess on GitHub. More finance cases: [Audit Duel](https://hemantlabs.github.io/hemantlabs/audit-duel.html) · [ControlCrashTest](https://hemantlabs.github.io/ControlCrashTest/ControlCrashTest.html)
