// src/app/api/workers/attendance/route.js — the owner's workers marked today
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import { getOwnerId, unauthorized } from "@/lib/session";
import { istDateString, istDayFilter } from "@/lib/dates";

export async function GET(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    const workers = await Worker.find({ OwnerId: ownerId }).sort({ createdAt: 1 }).lean();

    // Only this owner's records (the old query scanned every owner's attendance).
    const attendanceRecords = await Attendance.find({
      workerId: { $in: workers.map((w) => w._id) },
      date: istDayFilter(istDateString()),
    }).lean();

    const byWorker = new Map(attendanceRecords.map((a) => [String(a.workerId), a]));

    const workersWithAttendance = workers
      .filter((w) => byWorker.has(String(w._id)))
      .map((worker) => {
        const attendance = byWorker.get(String(worker._id));
        return {
          _id: worker._id.toString(),
          firstName: worker.firstName,
          lastName: worker.lastName,
          phone: worker.phone,
          wageType: worker.wageType,
          wageAmount: worker.wageAmount,
          attendanceStatus: attendance.status,
          locked: attendance.locked || false,
        };
      });

    return NextResponse.json({ success: true, workers: workersWithAttendance });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
