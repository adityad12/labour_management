import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";

const secret = process.env.NEXTAUTH_SECRET;

// Convert YYYY-MM-DD string into Date object (local)
function toLocalRange(dateISO) {
  const d = new Date(dateISO);

  const start = new Date(d);
  start.setHours(0, 0, 0, 0);

  const end = new Date(d);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

export async function GET(req) {
  try {
    await dbConnect();

    const token = await getToken({ req, secret });
    if (!token) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const ownerId = token.id || token.sub;

    const { searchParams } = new URL(req.url);
    let dateISO = searchParams.get("date");

    // If not passed → use today in IST
    if (!dateISO) {
      const nowIST = new Date().toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
      });
      const dt = new Date(nowIST);
      const yyyy = dt.getFullYear();
      const mm = String(dt.getMonth() + 1).padStart(2, "0");
      const dd = String(dt.getDate()).padStart(2, "0");
      dateISO = `${yyyy}-${mm}-${dd}`;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
      return NextResponse.json({
        success: false,
        message: "Invalid date format (expected YYYY-MM-DD)",
      });
    }

    // Local range for worker creation filtering
    const { start: localStart, end: localEnd } = toLocalRange(dateISO);

    // Fetch workers for that owner existing at that date
    let workers = await Worker.find({ OwnerId: ownerId })
      .sort({ createdAt: -1 })
      .lean();

    workers = workers.filter((w) => new Date(w.createdAt) <= localEnd);

    // IMPORTANT: Compare attendance using IST, not local JS
    const attendance = await Attendance.find({
      workerId: { $in: workers.map((w) => w._id) },
      $expr: {
        $eq: [
          {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$date",
              timezone: "Asia/Kolkata",
            },
          },
          dateISO,
        ],
      },
    }).lean();

    const markedSet = new Set(attendance.map((a) => String(a.workerId)));

    const markedWorkers = workers
      .filter((w) => markedSet.has(String(w._id)))
      .map((w) => {
        const a = attendance.find(
          (x) => String(x.workerId) === String(w._id)
        );
        return {
          ...w,
          attendanceStatus: a?.status || null,
        };
      });

    const unmarkedWorkers = workers.filter(
      (w) => !markedSet.has(String(w._id))
    );

    return NextResponse.json({
      success: true,
      date: dateISO,
      unmarkedWorkers,
      markedWorkers,
    });
  } catch (err) {
    console.error("unmarked workers error:", err);
    return NextResponse.json({
      success: false,
      message: "Server error: " + err.message,
    });
  }
}
