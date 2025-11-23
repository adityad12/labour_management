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

    // Local date
    const selected = new Date(date);

    const start = new Date(selected);
    start.setHours(0, 0, 0, 0);

    const end = new Date(selected);
    end.setHours(23, 59, 59, 999);

    // Fetch only this owner's workers
    const ownerWorkers = await Worker.find({ OwnerId: ownerId }).lean();
    const ownerWorkerIds = ownerWorkers.map((w) => w._id);

    // Fetch attendance for only those workers
    const attendance = await Attendance.find({
      workerId: { $in: ownerWorkerIds },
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
