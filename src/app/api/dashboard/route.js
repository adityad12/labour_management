// GET /api/dashboard — everything the dashboard shows, in ONE request.
// Before, the dashboard made three separate calls (workers + full attendance
// history, total due, recent activity), and the attendance part sent every
// attendance record ever. Now: one call, today's attendance only, and the
// database queries run in parallel.
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import { getOwnerId, unauthorized } from "@/lib/session";
import { istDateString, istDayFilter } from "@/lib/dates";
import { getRecentActivities } from "@/lib/recentActivities";

export async function GET(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    const workers = await Worker.find({ OwnerId: ownerId })
      .select("firstName lastName wageType wageAmount borrowedAmount dueSalary createdAt")
      .sort({ createdAt: 1 })
      .lean();

    const [todayRecords, recentActivities] = await Promise.all([
      Attendance.find({ workerId: { $in: workers.map((w) => w._id) }, date: istDayFilter(istDateString()) })
        .select("workerId status")
        .lean(),
      getRecentActivities(ownerId, 5),
    ]);

    const todayStatus = new Map(todayRecords.map((a) => [String(a.workerId), a.status]));

    return NextResponse.json({
      success: true,
      workers: workers.map((w) => ({ ...w, todayStatus: todayStatus.get(String(w._id)) ?? null })),
      totalDue: workers.reduce((sum, w) => sum + (w.dueSalary || 0), 0),
      totalBorrowed: workers.reduce((sum, w) => sum + (w.borrowedAmount || 0), 0),
      recentActivities,
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
