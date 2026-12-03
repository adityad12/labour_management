// /app/api/salary/pay/route.js — owner pays salary to a worker
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";
import Attendance from "@/models/attendance";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";
import { istDateString, istDayFilter } from "@/lib/dates";

export async function POST(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    const { workerId, amount } = await req.json();
    const value = Number(amount);
    if (!workerId || !Number.isFinite(value) || value <= 0) {
      return NextResponse.json({ success: false, error: "Invalid input" }, { status: 400 });
    }

    const worker = await findOwnedWorker(ownerId, workerId);
    if (!worker) return workerNotFound();

    if (value > worker.dueSalary) {
      return NextResponse.json({ success: false, error: "Payment exceeds balance" }, { status: 400 });
    }

    // Note: an unreachable server-side "below daily wage" check (it read a
    // non-existent `worker.dailyWage`) was removed. The payouts page shows
    // that warning itself, before calling this route. See docs/TICKETS.md.

    const oldBalance = worker.dueSalary;
    worker.dueSalary = oldBalance - value;
    await worker.save();

    const transaction = await SalaryTransaction.create({
      ownerId,
      workerId: worker._id,
      amount: value,
      type: "debit",
      date: new Date(),
      note: "Salary paid to worker",
      oldBalance,
      newBalance: worker.dueSalary,
    });

    // Lock today's attendance so it can't be edited after being paid.
    // Bug fix: used the server's local midnight; on a UTC server that's
    // 05:30 IST, so early-morning payments locked the wrong day.
    await Attendance.updateOne(
      { workerId: worker._id, date: istDayFilter(istDateString()) },
      { $set: { locked: true } }
    );

    return NextResponse.json({ success: true, transaction });
  } catch (err) {
    console.error("Payment error:", err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
