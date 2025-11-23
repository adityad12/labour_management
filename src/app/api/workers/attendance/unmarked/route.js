import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";

const secret = process.env.NEXTAUTH_SECRET;

// LOCAL TIME RANGE
function toRange(dateISO) {
  const d = new Date(dateISO);

  const start = new Date(d);
  start.setHours(0, 0, 0, 0); // Local midnight

  const end = new Date(d);
  end.setHours(23, 59, 59, 999); // Local end of day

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

    // Local TODAY (no UTC)
    if (!dateISO) {
      const d = new Date(); // local time
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      dateISO = `${yyyy}-${mm}-${dd}`;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
      return NextResponse.json(
        { success: false, message: "Invalid date format." },
        { status: 400 }
      );
    }

    // LOCAL range
    const { start, end } = toRange(dateISO);

    // Fetch all workers of the owner
    let workers = await Worker.find({ OwnerId: ownerId })
      .sort({ createdAt: -1 })
      .lean();

    // Filter: worker must exist BEFORE or ON that date (LOCAL)
    const selectedDateEnd = new Date(dateISO);
    selectedDateEnd.setHours(23, 59, 59, 999);

    workers = workers.filter(
      (w) => new Date(w.createdAt) <= selectedDateEnd
    );

    // Fetch attendance for that specific date (LOCAL)
    const attendance = await Attendance.find({
      workerId: { $in: workers.map((w) => w._id) },
      date: { $gte: start, $lte: end },
    }).lean();

    const markedSet = new Set(attendance.map((a) => String(a.workerId)));

    // Marked workers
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

    // Unmarked workers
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
    return NextResponse.json(
      { success: false, message: "Server error: " + err.message },
      { status: 500 }
    );
  }
}
