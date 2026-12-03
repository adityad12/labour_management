// src/lib/activity.js — one sentence per activity-feed entry (dashboard).
// Kept out of the page so it can be unit-tested. Wording is unchanged from main.

const amt = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

/**
 * a = one item from GET /api/recent-activities:
 *   { type: "salary" | "borrow" | "worker_added" | ..., transactionType, amount, note, worker }
 * Returns { text, kind } where kind is "paid" | "earned" | "borrowed" | "repaid" | "worker".
 */
export function describeActivity(a) {
  const first = a.worker?.firstName || "Worker";
  const full = `${first} ${a.worker?.lastName || ""}`.trim();

  if (a.type === "salary") {
    if (a.transactionType === "debit") return { kind: "paid", text: `Paid ${amt(a.amount)} to ${first}` };
    return { kind: "earned", text: `${first} earned ${amt(a.amount)} (${a.note || "Salary"}) (Pending Payout)` };
  }
  if (a.type === "borrow") {
    if (a.transactionType === "repay") return { kind: "repaid", text: `${full} repaid ${amt(a.amount)}` };
    const initial = a.note?.startsWith("Initial") ? " (Initial)" : "";
    return { kind: "borrowed", text: `${full} borrowed ${amt(a.amount)}${initial}` };
  }
  return { kind: "worker", text: a.note || "" };
}

/**
 * One line for a ledger / payouts / worker-history entry.
 * category "borrow": type credit = repaid, debit = borrowed (as normalized by /api/ledger)
 * category "salary": type credit = earned, debit = paid
 */
export function describeLedgerEntry(tx) {
  const name = `${tx.workerId?.firstName || "Worker"} ${tx.workerId?.lastName || ""}`.trim();
  if (tx.category === "borrow") {
    return tx.type === "credit"
      ? { kind: "repaid", text: `${name} repaid ${amt(tx.amount)} (${tx.note || ""})` }
      : { kind: "borrowed", text: `${name} borrowed ${amt(tx.amount)} (${tx.note || ""})` };
  }
  return tx.type === "credit"
    ? { kind: "earned", text: `${name} earned ${amt(tx.amount)} (${tx.note || "Salary"}) (Pending Payout)` }
    : { kind: "paid", text: `Salary paid ${amt(tx.amount)} to ${name} (${tx.note || ""})` };
}
