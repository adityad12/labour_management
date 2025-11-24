// src/app/api/workers/attendance/route.js
import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";

const secret = process.env.NEXTAUTH_SECRET;

// Helper: Get today's date in IST (YYYY-MM-DD)
function getTodayIST() {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().split("T")[0];
}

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

    const today = getTodayIST();

    // Fetch owner’s workers
    const workers = await Worker.find({ OwnerId: token.id })
      .sort({ createdAt: -1 })
      .lean();

    // Attendance for today (IST-based matching)
    const attendanceRecords = await Attendance.find({
      $expr: {
        $eq: [
          {
            $dateToString: {
              date: "$date",
              format: "%Y-%m-%d",
              timezone: "Asia/Kolkata",
            },
          },
          today,
        ],
      },
    }).lean();

    // Merge workers with today's attendance
    const workersWithAttendance = workers
      .map((worker) => {
        const attendance = attendanceRecords.find(
          (a) => a.workerId.toString() === worker._id.toString()
        );
        if (!attendance) return null;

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
      })
      .filter(Boolean);

    return NextResponse.json({ success: true, workers: workersWithAttendance });

  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, error: "Server error: " + err.message },
      { status: 500 }
    );
  }
}
