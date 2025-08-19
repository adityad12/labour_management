// /app/api/ledger/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";
import BorrowTransaction from "@/models/borrowTransaction";

export async function GET(request) {
  await dbConnect();

  try {
    const { searchParams } = new URL(request.url);
    const workerId = searchParams.get("workerId");
    const category = searchParams.get("category") || "both"; // salary, borrow, both
    const limitParam = searchParams.get("limit") || "10";

    let limit = limitParam === "all" ? 0 : parseInt(limitParam, 10);

    let transactions = [];

    // --- Salary Transactions ---
    if (category === "salary" || category === "both") {
      const salaryQuery = workerId ? { workerId } : {};
      const salaryTxns = await SalaryTransaction.find(salaryQuery)
        .populate("workerId", "firstName lastName")
        .sort({ date: -1 })
        .limit(limit === 0 ? undefined : limit)
        .lean();

      transactions = transactions.concat(
        salaryTxns.map((t) => ({
          ...t,
          category: "salary",   // identify category
          type: t.type,         // already "credit" | "debit"
        }))
      );
    }

    // --- Borrow Transactions ---
    if (category === "borrow" || category === "both") {
      const borrowQuery = workerId ? { workerId } : {};
      const borrowTxns = await BorrowTransaction.find(borrowQuery)
        .populate("workerId", "firstName lastName")
        .sort({ date: -1 })
        .limit(limit === 0 ? undefined : limit)
        .lean();

      transactions = transactions.concat(
        borrowTxns.map((t) => ({
          ...t,
          category: "borrow",
          // normalize:
          // borrow -> debit (money going out)
          // repay -> credit (money coming in)
          type: t.type === "borrow" ? "debit" : "credit",
        }))
      );
    }

    // --- Sort by date (latest first) ---
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    // --- Apply limit after merge ---
    if (limit > 0 && transactions.length > limit) {
      transactions = transactions.slice(0, limit);
    }

    return NextResponse.json({ success: true, transactions });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: err.message });
  }
}
