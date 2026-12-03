// /app/api/attendance/past/route.js — mark attendance for an earlier day
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Attendance from "@/models/attendance";
import SalaryTransaction from "@/models/salaryTransaction";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";
import { isISODay, istNoon, istDayFilter } from "@/lib/dates";
import { creditFor, isValidStatus } from "@/lib/wages";

export async function POST(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    const { workerId, status, date } = await req.json();
    const normalized = String(status || "").toLowerCase();

    if (!workerId || !isValidStatus(normalized) || !isISODay(date)) {
      return NextResponse.json(
        { success: false, message: "Missing fields (workerId, status, date)" },
        { status: 400 }
      );
    }

    // Ownership check (missing before).
    const worker = await findOwnedWorker(ownerId, workerId);
    if (!worker) return workerNotFound();

    const existing = await Attendance.findOne({
      workerId: worker._id,
      date: istDayFilter(date),
    });
    if (existing) {
      return NextResponse.json(
        { success: false, message: "Attendance already marked for this date" },
        { status: 400 }
      );
    }

    // Noon IST on that day: always the right IST date, whatever the server timezone.
    const attendanceDate = istNoon(date);

    const newAttendance = await Attendance.create({
      workerId: worker._id,
      status: normalized,
      date: attendanceDate,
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
        date: attendanceDate,
      });
      worker.dueSalary += creditAmount;
      await worker.save();
    }

    return NextResponse.json({ success: true, attendance: newAttendance, credited: creditAmount });
  } catch (err) {
    console.error("past attendance error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
