// src/app/api/workers/attendance/route.js
import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import clientPromise from "@/lib/db";

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(req) {
  try {
    // Get logged-in user token
    const token = await getToken({ req, secret, secureCookie: process.env.NODE_ENV === "production" });
    if (!token?.sub) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const client = await clientPromise;
    const db = client.db();

    // Fetch all workers for this owner
    const workers = await db
      .collection("workers")
      .find({ ownerId: token.sub })
      .sort({ createdAt: -1 })
      .toArray();

    // Fetch all attendance records for today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const attendanceRecords = await db
      .collection("attendances")
      .find({ date: { $gte: todayStart, $lte: todayEnd } })
      .toArray();

    // Merge workers + today’s attendance, keep only those with attendance
    const workersWithAttendance = workers
      .map((worker) => {
        const attendance = attendanceRecords.find(
          (a) => a.workerId.toString() === worker._id.toString()
        );

        if (!attendance) return null; // skip workers without attendance

        return {
          _id: worker._id,
          firstName: worker.firstName,
          lastName: worker.lastName,
          phone: worker.phone,
          wageType: worker.wageType,
          wageAmount: worker.wageAmount,
          attendanceStatus: attendance.status,
        };
      })
      .filter(Boolean); // remove nulls


    return NextResponse.json({ success: true, workers: workersWithAttendance });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
