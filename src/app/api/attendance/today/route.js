// src/app/api/attendance/today/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Attendance from "@/models/attendance";
import Worker from "@/models/worker";
import SalaryTransaction from "@/models/salaryTransaction";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";
import { istDateString, istDayFilter } from "@/lib/dates";
import { creditFor, isValidStatus } from "@/lib/wages";

// Today's attendance records for the logged-in owner's workers.
export async function GET(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    // Bug fix: this had no auth and returned every owner's attendance.
    const workerIds = await Worker.find({ OwnerId: ownerId }).distinct("_id");
    const todayAttendance = await Attendance.find({
      workerId: { $in: workerIds },
      date: istDayFilter(istDateString()),
    }).lean();

    return NextResponse.json({
      success: true,
      attendance: todayAttendance.map((a) => ({
        ...a,
        _id: a._id.toString(),
        workerId: a.workerId.toString(),
      })),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, attendance: [] }, { status: 500 });
  }
}

// Change today's status for one worker (e.g. present -> half).
export async function PUT(req) {
  // Bug fix: there was no auth at all, and `ownerId` was read from the
  // request body, so anyone could edit anyone's attendance.
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();
    const { workerId, newStatus } = await req.json();
    const next = String(newStatus || "").toLowerCase();

    if (!workerId || !isValidStatus(next)) {
      return NextResponse.json({ success: false, message: "Missing fields" }, { status: 400 });
    }

    const worker = await findOwnedWorker(ownerId, workerId);
    if (!worker) return workerNotFound();

    const todayIST = istDateString();
    const record = await Attendance.findOne({
      workerId: worker._id,
      date: istDayFilter(todayIST),
    });

    if (!record) {
      return NextResponse.json({ success: false, message: "Attendance not found" }, { status: 404 });
    }

    // The UI already hides editing for locked days; enforce it here too.
    if (record.locked) {
      return NextResponse.json(
        { success: false, message: "Attendance is locked because salary was paid today" },
        { status: 409 }
      );
    }

    const oldStatus = record.status;
    record.status = next;
    record.history.push({ changedBy: ownerId, oldStatus, newStatus: next, changedAt: new Date() });
    await record.save();

    const oldCredit = creditFor(oldStatus, worker.wageAmount);
    const newCredit = creditFor(next, worker.wageAmount);
    worker.dueSalary = Math.max(0, worker.dueSalary - oldCredit + newCredit);
    await worker.save();

    // Replace today's attendance credit with one for the new status.
    await SalaryTransaction.deleteMany({
      workerId: worker._id,
      note: { $regex: /^Attendance marked/ },
      date: istDayFilter(todayIST),
    });

    if (newCredit > 0) {
      await SalaryTransaction.create({
        ownerId,
        workerId: worker._id,
        type: "credit",
        amount: newCredit,
        note: `Attendance marked: ${newStatus}`,
        oldBalance: worker.dueSalary - newCredit,
        newBalance: worker.dueSalary,
      });
    }

    return NextResponse.json({ success: true, attendance: record });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
