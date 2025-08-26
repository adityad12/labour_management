// /app/api/ledger/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth"; // adjust if path is different
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";
import BorrowTransaction from "@/models/borrowTransaction";
import Worker from "@/models/worker";

export async function GET(request) {
  await dbConnect();

  try {
    // 🔐 Get logged in user
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const ownerId = session.user.id; // matches your schema field

    const { searchParams } = new URL(request.url);
    const workerId = searchParams.get("workerId");
    const category = searchParams.get("category") || "both"; // salary | borrow | both
    const limitParam = searchParams.get("limit") || "10";

    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // --- Limit Handling ---
    let limit = limitParam === "all" ? 0 : parseInt(limitParam, 10);

    // --- Date Filter ---
    let dateFilter = {};
    if (startDate || endDate) {
      dateFilter.date = {};
      if (startDate) dateFilter.date.$gte = new Date(startDate);
      if (endDate) {
        let end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // include full endDate
        dateFilter.date.$lte = end;
      }
    }

    let transactions = [];

    // --- Salary Transactions ---
    if (category === "salary" || category === "both") {
      const salaryQuery = { ownerId, ...dateFilter };
      if (workerId) salaryQuery.workerId = workerId;

      const salaryTxns = await SalaryTransaction.find(salaryQuery)
        .populate("workerId", "firstName lastName")
        .sort({ date: -1 })
        .limit(limit === 0 ? undefined : limit)
        .lean();

      transactions = transactions.concat(
        salaryTxns.map((t) => ({
          ...t,
          category: "salary",
          type: t.type, // already "credit" | "debit"
        }))
      );
    }

    // --- Borrow Transactions ---
    if (category === "borrow" || category === "both") {
      const borrowQuery = { ownerId, ...dateFilter };
      if (workerId) borrowQuery.workerId = workerId;

      const borrowTxns = await BorrowTransaction.find(borrowQuery)
        .populate("workerId", "firstName lastName")
        .sort({ date: -1 })
        .limit(limit === 0 ? undefined : limit)
        .lean();

      transactions = transactions.concat(
        borrowTxns.map((t) => ({
          ...t,
          category: "borrow",
          type: t.type === "borrow" ? "debit" : "credit", // normalize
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
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
