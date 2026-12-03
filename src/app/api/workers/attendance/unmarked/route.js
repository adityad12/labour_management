// Which workers are marked / not yet marked on a given IST day.
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import { getOwnerId, unauthorized } from "@/lib/session";
import { isISODay, istDateString, istDayRange, istDayFilter } from "@/lib/dates";

export async function GET(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    // Default: today in IST. (The old version round-tripped through a
    // locale string, which only parses reliably in some environments.)
    const dateISO = new URL(req.url).searchParams.get("date") || istDateString();
    if (!isISODay(dateISO)) {
      return NextResponse.json(
        { success: false, message: "Invalid date format (expected YYYY-MM-DD)" },
        { status: 400 }
      );
    }

    // Only workers that already existed by the end of that IST day.
    const { end } = istDayRange(dateISO);
    const workers = await Worker.find({ OwnerId: ownerId, createdAt: { $lte: end } })
      .sort({ createdAt: 1 })
      .lean();

    const attendance = await Attendance.find({
      workerId: { $in: workers.map((w) => w._id) },
      date: istDayFilter(dateISO),
    }).lean();

    const statusByWorker = new Map(attendance.map((a) => [String(a.workerId), a.status]));

    const markedWorkers = workers
      .filter((w) => statusByWorker.has(String(w._id)))
      .map((w) => ({ ...w, attendanceStatus: statusByWorker.get(String(w._id)) }));
    const unmarkedWorkers = workers.filter((w) => !statusByWorker.has(String(w._id)));

    return NextResponse.json({ success: true, date: dateISO, unmarkedWorkers, markedWorkers });
  } catch (err) {
    console.error("unmarked workers error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
