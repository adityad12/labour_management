// src/lib/recentActivities.js — the dashboard's "recent activity" feed.
// Used by GET /api/recent-activities and GET /api/dashboard.
import SalaryTransaction from "@/models/salaryTransaction";
import BorrowTransaction from "@/models/borrowTransaction";
import RecentActivity from "@/models/recentActivity";
import "@/models/worker"; // registers the Worker model for populate()

const worker = (w) => (w ? { _id: w._id, firstName: w.firstName, lastName: w.lastName } : null);

export async function getRecentActivities(ownerId, limit = 5) {
  // The three queries don't depend on each other, so run them at the same
  // time (before: one after another, i.e. three database round trips in a row).
  // populate() now fetches only the two name fields, and lean() skips
  // building full Mongoose documents we never use.
  const [salaryTx, borrowTx, workerTx] = await Promise.all([
    SalaryTransaction.find({ ownerId }).sort({ date: -1 }).limit(limit).populate("workerId", "firstName lastName").lean(),
    BorrowTransaction.find({ ownerId }).sort({ date: -1 }).limit(limit).populate("workerId", "firstName lastName").lean(),
    RecentActivity.find({ ownerId }).sort({ date: -1 }).limit(limit).populate("workerId", "firstName lastName").lean(),
  ]);

  return [
    ...salaryTx.map((tx) => ({
      _id: tx._id,
      type: "salary",
      transactionType: tx.type, // debit | credit
      amount: tx.amount,
      note: tx.note,
      date: tx.date,
      worker: worker(tx.workerId),
    })),
    ...borrowTx.map((tx) => ({
      _id: tx._id,
      type: "borrow",
      transactionType: tx.type, // borrow | repay
      amount: tx.amount,
      note: tx.note,
      date: tx.date,
      worker: worker(tx.workerId),
    })),
    ...workerTx.map((tx) => ({
      _id: tx._id,
      type: tx.type, // worker_added | worker_deleted | worker_archived
      transactionType: null,
      amount: null,
      note: tx.note,
      date: tx.date,
      worker: worker(tx.workerId),
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, limit);
}
