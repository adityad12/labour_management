import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import SalaryTransaction from "@/models/salaryTransaction";

export async function GET(req) {
  try {
    await dbConnect();

    // Extract workerId from the URL
    const { pathname } = new URL(req.url);
    const segments = pathname.split("/");
    const workerId = segments[segments.length - 1]; // last segment is [Id]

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

    // Calculate total credits
    const credits = await SalaryTransaction.aggregate([
      { $match: { workerId: new mongoose.Types.ObjectId(workerId), type: "credit" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    // Calculate total debits
    const debits = await SalaryTransaction.aggregate([
      { $match: { workerId: new mongoose.Types.ObjectId(workerId), type: "debit" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    const totalCredits = credits[0]?.total || 0;
    const totalDebits = debits[0]?.total || 0;
    const balance = totalCredits - totalDebits;

    return NextResponse.json({ success: true, dueAmount: balance });
  } catch (err) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
