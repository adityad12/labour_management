// /src/app/api/workers/salary/[id]/route.js
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import SalaryTransaction from "@/models/salaryTransaction";

export async function GET(req) {
  try {
    await dbConnect();

    const { pathname } = new URL(req.url);
    const segments = pathname.split("/");
    const workerId = segments[segments.length - 1];

    if (!workerId || !mongoose.Types.ObjectId.isValid(workerId)) {
      return NextResponse.json(
        { success: false, error: "Invalid worker ID" },
        { status: 400 }
      );
    }

    const worker = await Worker.findById(workerId);
    if (!worker) {
      return NextResponse.json(
        { success: false, error: "Worker not found" },
        { status: 404 }
      );
    }

    // Fetch all salary transactions for this worker, newest first
    const transactions = await SalaryTransaction.find({ workerId: worker._id })
      .sort({ date: -1 })
      .lean();

    // Calculate due amount
    const totalCredits = transactions
      .filter((t) => t.type === "credit")
      .reduce((sum, t) => sum + t.amount, 0);
    const totalDebits = transactions
      .filter((t) => t.type === "debit")
      .reduce((sum, t) => sum + t.amount, 0);
    const balance = totalCredits - totalDebits;

    return NextResponse.json({
      success: true,
      due: balance,
      transactions,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
