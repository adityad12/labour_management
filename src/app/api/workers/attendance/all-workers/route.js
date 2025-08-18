// src/app/api/workers/attendance/all-workers/route.js
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(req) {
  try {
    await dbConnect();

    const token = await getToken({
      req,
      secret,
      secureCookie: process.env.NODE_ENV === "production",
    });

    if (!token?.sub) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Fetch all workers for this owner
    const workers = await Worker.find({ OwnerId: token.sub })
      .sort({ createdAt: -1 })
      .lean();

    // Fetch all attendance records for these workers
    const workerIds = workers.map((w) => w._id);
    const attendanceRecords = await Attendance.find({
      workerId: { $in: workerIds },
    })
      .sort({ date: -1 }) // most recent first
      .lean();

    // Merge workers + their attendance history
    const workersWithAttendance = workers.map((worker) => {
      const workerAttendance = attendanceRecords.filter(
        (a) => a.workerId.toString() === worker._id.toString()
      );

      return {
        ...worker,
        attendance: workerAttendance, // 👈 full array, not just today
      };
    });

    return NextResponse.json({ success: true, workers: workersWithAttendance });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, error: "Server error: " + err.message },
      { status: 500 }
    );
  }
}
