// src/lib/wages.js — pure money rules, shared by API routes and pages.

export const STATUSES = ["present", "half", "absent"];

export function isValidStatus(status) {
  return STATUSES.includes(String(status || "").toLowerCase());
}

/** How much one day of attendance earns. */
export function creditFor(status, wageAmount) {
  const s = String(status || "").toLowerCase();
  if (s === "present") return Number(wageAmount) || 0;
  if (s === "half") return (Number(wageAmount) || 0) / 2;
  return 0;
}

/**
 * The "current balance" shown on worker cards and the dashboard.
 * Positive  -> the worker owes the owner (borrowed more than earned).
 * Negative  -> the owner owes the worker.
 */
export function netBalance({ borrowedAmount = 0, dueSalary = 0 }) {
  const diff = (borrowedAmount || 0) - (dueSalary || 0);
  return { diff, abs: Math.abs(diff), workerOwes: diff > 0 };
}

/**
 * Repaying a loan *from salary* moves money from due salary to the loan,
 * so it can't exceed either balance.
 */
export function maxRepayFromSalary({ borrowedAmount = 0, dueSalary = 0 }) {
  return Math.max(0, Math.min(borrowedAmount || 0, dueSalary || 0));
}
