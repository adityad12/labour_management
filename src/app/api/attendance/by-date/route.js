// src/app/api/attendance/by-date/route.js — attendance for one IST day
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Attendance from "@/models/attendance";
import Worker from "@/models/worker";
import { getOwnerId, unauthorized } from "@/lib/session";
import { isISODay, istDayFilter } from "@/lib/dates";

export async function GET(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    const date = new URL(req.url).searchParams.get("date");
    // The page sends YYYY-MM-DD already. The old code re-parsed it through
    // new Date(...).toISOString(), which only worked by accident.
    if (!isISODay(date)) {
      return NextResponse.json({ success: false, message: "Date missing" }, { status: 400 });
    }

    const ownerWorkerIds = await Worker.find({ OwnerId: ownerId }).distinct("_id");
    const attendance = await Attendance.find({
      workerId: { $in: ownerWorkerIds },
      date: istDayFilter(date),
    }).populate("workerId");

    return NextResponse.json({
      success: true,
      attendance: attendance.map((a) => ({
        workerId: a.workerId?._id,
        status: a.status,
        dateUTC: a.date,
        worker: { firstName: a.workerId?.firstName, lastName: a.workerId?.lastName },
      })),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
