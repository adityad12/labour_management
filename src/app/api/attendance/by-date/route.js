// src/app/api/attendance/by-date/route.js  (or your route path)
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Attendance from "@/models/attendance";
import Worker from "@/models/worker";

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(req) {
  try {
    await dbConnect();

    // Authenticate
    const token = await getToken({ req, secret });
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const ownerId = token.id || token.sub;

    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");

    if (!date) {
      return NextResponse.json({
        success: false,
        message: "Date missing",
      });
    }

    // Convert selected local date → format: YYYY-MM-DD
    const selectedDateStr = new Date(date).toISOString().split("T")[0];

    // Fetch all owner’s workers
    const ownerWorkers = await Worker.find({ OwnerId: ownerId }).lean();
    const ownerWorkerIds = ownerWorkers.map((w) => w._id);

    // Fetch attendance for only those workers using IST date comparison
    const attendance = await Attendance.find({
      workerId: { $in: ownerWorkerIds },

      // MATCH BY DATE IN IST (IMPORTANT!)
      $expr: {
        $eq: [
          {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$date",
              timezone: "Asia/Kolkata"
            }
          },
          selectedDateStr
        ]
      }
    }).populate("workerId");

    return NextResponse.json({
      success: true,
      attendance: attendance.map((a) => ({
        workerId: a.workerId?._id,
        status: a.status,
        dateUTC: a.date,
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
