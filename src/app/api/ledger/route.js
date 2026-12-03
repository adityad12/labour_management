// /app/api/ledger/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";
import BorrowTransaction from "@/models/borrowTransaction";
import { getOwnerId, unauthorized } from "@/lib/session";
import { isISODay, istDayRange } from "@/lib/dates";

export async function GET(request) {
  const ownerId = await getOwnerId(request);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const workerId = searchParams.get("workerId");
    const category = searchParams.get("category") || "both"; // salary | borrow | both
    const limitParam = searchParams.get("limit") || "10";

    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // --- Limit Handling ---
    let limit = limitParam === "all" ? 0 : parseInt(limitParam, 10) || 10;

    // --- Date Filter (whole IST days, inclusive) ---
    // Bug fix: new Date("YYYY-MM-DD") is UTC midnight, i.e. 05:30 IST, so
    // entries between 00:00 and 05:30 IST fell outside the chosen range.
    let dateFilter = {};
    if (isISODay(startDate) || isISODay(endDate)) {
      dateFilter.date = {};
      if (isISODay(startDate)) dateFilter.date.$gte = istDayRange(startDate).start;
      if (isISODay(endDate)) dateFilter.date.$lte = istDayRange(endDate).end;
    }

    const query = { ownerId, ...dateFilter };
    if (workerId) query.workerId = workerId;

    const fetchTx = (Model) =>
      Model.find(query)
        .populate("workerId", "firstName lastName")
        .sort({ date: -1 })
        .limit(limit === 0 ? undefined : limit)
        .lean();

    // Salary and borrow lists are independent: fetch them at the same time
    // (before: one after the other).
    const [salaryTxns, borrowTxns] = await Promise.all([
      category === "salary" || category === "both" ? fetchTx(SalaryTransaction) : [],
      category === "borrow" || category === "both" ? fetchTx(BorrowTransaction) : [],
    ]);

    let transactions = [
      ...salaryTxns.map((t) => ({ ...t, category: "salary", type: t.type })), // "credit" | "debit"
      ...borrowTxns.map((t) => ({ ...t, category: "borrow", type: t.type === "borrow" ? "debit" : "credit" })), // normalize
    ];

    // --- Sort by date (latest first) ---
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    // --- Apply limit after merge ---
    if (limit > 0 && transactions.length > limit) {
      transactions = transactions.slice(0, limit);
    }

    return NextResponse.json({ success: true, transactions });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
