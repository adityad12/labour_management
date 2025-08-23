import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import SalaryTransaction from "@/models/salaryTransaction";
import Attendance from "@/models/attendance";

const secret = process.env.NEXTAUTH_SECRET;

export async function POST(req) {
  try {
    await dbConnect();
    const token = await getToken({
      req,
      secret,
      secureCookie: process.env.NODE_ENV === "production",
    });

    if (!token?.sub) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { workerId, amount, forceProceed } = await req.json();

    if (!workerId || !amount || amount <= 0) {
      return NextResponse.json(
        { success: false, error: "Invalid input" },
        { status: 400 }
      );
    }

    // Validate worker
    const worker = await Worker.findOne({ _id: workerId, OwnerId: token.id });
    if (!worker) {
      return NextResponse.json(
        { success: false, error: "Worker not found" },
        { status: 404 }
      );
    }

    // Get worker balance
    const credits = await SalaryTransaction.aggregate([
      { $match: { workerId: worker._id, type: "credit" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    const debits = await SalaryTransaction.aggregate([
      { $match: { workerId: worker._id, type: "debit" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    const totalCredits = credits[0]?.total || 0;
    const totalDebits = debits[0]?.total || 0;
    const balance = totalCredits - totalDebits;

    if (amount > balance) {
      return NextResponse.json(
        { success: false, error: "Payment exceeds balance" },
        { status: 400 }
      );
    }

    // Edge case check
    if (balance - amount < worker.dailyWage && !forceProceed) {
      return NextResponse.json(
        {
          success: false,
          warning: true,
          message:
            "Payment will reduce balance below daily wage. Do you want to proceed?",
        },
        { status: 409 }
      );
    }

    // Create debit transaction
    const transaction = await SalaryTransaction.create({
      ownerId: token.id,
      workerId: worker._id,
      amount,
      type: "debit",
      date: new Date(),
      note: "Salary paid to worker",
    });

    // Update dueSalary
    worker.dueSalary = Math.max(0, worker.dueSalary - amount);
    await worker.save();

    // Lock attendance for today (only for this worker)
    await Attendance.updateOne(
      {
        workerId: worker._id,
        date: { 
          $gte: new Date(new Date().setHours(0, 0, 0, 0)), 
          $lte: new Date(new Date().setHours(23, 59, 59, 999)) 
        },
      },
      { $set: { locked: true } }
    );

    return NextResponse.json({ success: true, transaction });
  } catch (err) {
    console.error("Payment error:", err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
