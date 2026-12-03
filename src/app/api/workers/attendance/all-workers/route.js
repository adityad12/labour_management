// src/app/api/workers/attendance/all-workers/route.js
// The owner's workers, each with their attendance records.
//
// Optional ?from=YYYY-MM-DD returns only records from that IST day onward.
// The attendance page passes this week's Monday, so it no longer downloads
// every attendance record ever (that list grows by one row per worker per
// day, forever). Without `from` it behaves exactly as before.
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import { getOwnerId, unauthorized } from "@/lib/session";
import { isISODay, istDayRange } from "@/lib/dates";

export async function GET(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    const from = new URL(req.url).searchParams.get("from");
    if (from && !isISODay(from)) {
      return NextResponse.json({ success: false, error: "Invalid from (expected YYYY-MM-DD)" }, { status: 400 });
    }

    const workers = await Worker.find({ OwnerId: ownerId }).sort({ createdAt: 1 }).lean();

    const query = { workerId: { $in: workers.map((w) => w._id) } };
    if (from) query.date = { $gte: istDayRange(from).start };

    const attendanceRecords = await Attendance.find(query).select("workerId date status locked").sort({ date: -1 }).lean();

    // Group once (Map) instead of filtering the whole list per worker.
    const byWorker = new Map();
    for (const a of attendanceRecords) {
      const key = String(a.workerId);
      if (!byWorker.has(key)) byWorker.set(key, []);
      byWorker.get(key).push(a);
    }

    return NextResponse.json({
      success: true,
      workers: workers.map((w) => ({ ...w, attendance: byWorker.get(String(w._id)) || [] })),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
