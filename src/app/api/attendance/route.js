// /app/api/attendance/route.js — mark TODAY's attendance for one worker
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Attendance from "@/models/attendance";
import SalaryTransaction from "@/models/salaryTransaction";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";
import { istDateString, istDayFilter } from "@/lib/dates";
import { creditFor, isValidStatus } from "@/lib/wages";

export async function POST(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    const { workerId, status } = await req.json();
    const normalized = String(status || "").toLowerCase();
    if (!workerId || !isValidStatus(normalized)) {
      return NextResponse.json({ success: false, message: "Missing fields" }, { status: 400 });
    }

    const worker = await findOwnedWorker(ownerId, workerId);
    if (!worker) return workerNotFound();

    // Bug fix: this used to be `findOne({ workerId, date: "YYYY-MM-DD" })`,
    // comparing a Date to a string, which never matches. A double tap
    // created two records and paid the worker twice.
    const existing = await Attendance.findOne({
      workerId: worker._id,
      date: istDayFilter(istDateString()),
    });
    if (existing) {
      return NextResponse.json(
        { success: false, error: "Attendance already marked", message: "Attendance already marked" },
        { status: 400 }
      );
    }

    const newAttendance = await Attendance.create({
      workerId: worker._id,
      status: normalized,
      date: new Date(),
    });

    const creditAmount = creditFor(normalized, worker.wageAmount);
    if (creditAmount > 0) {
      await SalaryTransaction.create({
        ownerId,
        workerId: worker._id,
        type: "credit",
        amount: creditAmount,
        note: `Attendance marked: ${status}`,
        oldBalance: worker.dueSalary,
        newBalance: worker.dueSalary + creditAmount,
      });
      worker.dueSalary += creditAmount;
      await worker.save();
    }

    return NextResponse.json({ success: true, attendance: newAttendance });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
