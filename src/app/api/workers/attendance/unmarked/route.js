import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";

const secret = process.env.NEXTAUTH_SECRET;

function toRange(dateISO) {
  const start = new Date(dateISO + "T00:00:00.000Z");
  const end = new Date(dateISO + "T23:59:59.999Z");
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

    // Default to today
    if (!dateISO) {
      const d = new Date();
      const yyyy = d.getUTCFullYear();
      const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
      const dd = String(d.getUTCDate()).padStart(2, "0");
      dateISO = `${yyyy}-${mm}-${dd}`;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) {
      return NextResponse.json(
        { success: false, message: "Invalid date format." },
        { status: 400 }
      );
    }

    const { start, end } = toRange(dateISO);

    // Fetch all workers of the owner
    let workers = await Worker.find({ OwnerId: ownerId })
      .sort({ createdAt: -1 })
      .lean();

    // ⚠️ Filter: keep ONLY workers created BEFORE or ON the selected date
    const selectedDateEnd = new Date(dateISO + "T23:59:59.999Z");
    workers = workers.filter(
      (w) => new Date(w.createdAt) <= selectedDateEnd
    );

    // Fetch attendance for that specific date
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
