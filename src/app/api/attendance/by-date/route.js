import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Attendance from "@/models/attendance";
import Worker from "@/models/worker";

export async function GET(req) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");

    if (!date) {
      return NextResponse.json({
        success: false,
        message: "Date missing",
      });
    }

    // Convert into a LOCAL date object
    const selected = new Date(date);

    // Local day start
    const start = new Date(selected);
    start.setHours(0, 0, 0, 0);

    // Local day end
    const end = new Date(selected);
    end.setHours(23, 59, 59, 999);

    // Fetch attendance within that LOCAL date range
    const attendance = await Attendance.find({
      date: { $gte: start, $lte: end },
    }).populate("workerId");

    return NextResponse.json({
      success: true,
      attendance: attendance.map((a) => ({
        workerId: a.workerId?._id,
        status: a.status,
        worker: {
          firstName: a.workerId?.firstName,
          lastName: a.workerId?.lastName,
        },
      })),
    });

  } catch (err) {
    return NextResponse.json({
      success: false,
      message: err.message,
    });
  }
}
    