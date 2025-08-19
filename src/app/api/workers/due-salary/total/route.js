// /src/app/api/workers/total-due-salary/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth"; 
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";
import mongoose from "mongoose";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    await dbConnect();

    const ownerId = new mongoose.Types.ObjectId(session.user.id);

    // Aggregate credits
    const creditsAgg = await SalaryTransaction.aggregate([
      { $match: { type: "credit", ownerId } },
      { $group: { _id: null, totalCredits: { $sum: "$amount" } } },
    ]);

    // Aggregate debits
    const debitsAgg = await SalaryTransaction.aggregate([
      { $match: { type: "debit", ownerId } },
      { $group: { _id: null, totalDebits: { $sum: "$amount" } } },
    ]);

    const totalCredits = creditsAgg[0]?.totalCredits || 0;
    const totalDebits = debitsAgg[0]?.totalDebits || 0;
    const totalDue = totalCredits - totalDebits;

    return NextResponse.json({ success: true, totalDue });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
