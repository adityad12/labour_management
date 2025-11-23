// /app/api/attendance/past/route.js
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import SalaryTransaction from "@/models/salaryTransaction";

const secret = process.env.NEXTAUTH_SECRET;

// Convert "YYYY-MM-DD" into start & end of that day
function toRange(dateISO) {
  const start = new Date(dateISO + "T00:00:00.000Z");
  const end = new Date(dateISO + "T23:59:59.999Z");
  return { start, end };
}

export async function POST(req) {
  try {
    await dbConnect();

    const token = await getToken({ req, secret });
    if (!token)
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });

    const { workerId, status, date } = await req.json();

    if (!workerId || !status || !date) {
      return NextResponse.json(
        { success: false, message: "Missing fields (workerId, status, date)" },
        { status: 400 }
      );
    }

    const worker = await Worker.findById(workerId);
    if (!worker)
      return NextResponse.json({ success: false, message: "Worker not found" }, { status: 404 });

    const { start, end } = toRange(date);

    // Check if attendance already marked for this date
    const existing = await Attendance.findOne({
      workerId,
      date: { $gte: start, $lte: end },
    });

    if (existing) {
      return NextResponse.json({
        success: false,
        message: "Attendance already marked for this date",
      });
    }

    // ---- CREATE ATTENDANCE ----
    const newAttendance = await Attendance.create({
      workerId,
      status: status.toLowerCase(),
      remarks: "",
      date: new Date(date), // exact date
    });

    // ---- CALCULATE SALARY CREDIT ----
    let creditAmount = 0;
    if (status.toLowerCase() === "present") {
      creditAmount = worker.wageAmount;
    } else if (status.toLowerCase() === "half") {
      creditAmount = worker.wageAmount / 2;
    }

    // ---- CREDIT SALARY IF > 0 ----
    if (creditAmount > 0) {
      await SalaryTransaction.create({
        ownerId: token.id,
        workerId,
        type: "credit",
        amount: creditAmount,
        note: `Attendance marked: ${status}`,
        oldBalance: Number(worker.dueSalary),
        newBalance: Number(worker.dueSalary) + Number(creditAmount),
        date: new Date(date)
      });

      // Update dueSalary
      worker.dueSalary += creditAmount;
      await worker.save();
    }

    return NextResponse.json({
      success: true,
      attendance: newAttendance,
      credited: creditAmount,
    });

  } catch (err) {
    console.error("past attendance error:", err);
    return NextResponse.json(
      { success: false, message: "Server error: " + err.message },
      { status: 500 }
    );
  }
}
