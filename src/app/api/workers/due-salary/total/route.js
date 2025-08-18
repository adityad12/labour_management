// /src/app/api/workers/total-due-salary/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";

export async function GET() {
  try {
    await dbConnect();

    // Aggregate all credits and debits for all workers
    const creditsAgg = await SalaryTransaction.aggregate([
      { $match: { type: "credit" } },
      { $group: { _id: null, totalCredits: { $sum: "$amount" } } },
    ]);

    const debitsAgg = await SalaryTransaction.aggregate([
      { $match: { type: "debit" } },
      { $group: { _id: null, totalDebits: { $sum: "$amount" } } },
    ]);

    const totalCredits = creditsAgg[0]?.totalCredits || 0;
    const totalDebits = debitsAgg[0]?.totalDebits || 0;
    const totalDue = totalCredits - totalDebits;

    return NextResponse.json({ success: true, totalDue });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
