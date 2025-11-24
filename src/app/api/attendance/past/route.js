// /app/api/attendance/past/route.js
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import SalaryTransaction from "@/models/salaryTransaction";

const secret = process.env.NEXTAUTH_SECRET;

// Convert YYYY-MM-DD into a LOCAL DATE range (safe on Vercel)
function toLocalDayRange(dateISO) {
  const [yyyy, mm, dd] = dateISO.split("-");
  const d = new Date(yyyy, mm - 1, dd); // safe local creation

  const start = new Date(d);
  start.setHours(0, 0, 0, 0);

  const end = new Date(d);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

export async function POST(req) {
  try {
    await dbConnect();

    const token = await getToken({ req, secret });
    if (!token)
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );

    const { workerId, status, date } = await req.json();

    if (!workerId || !status || !date) {
      return NextResponse.json(
        { success: false, message: "Missing fields (workerId, status, date)" },
        { status: 400 }
      );
    }

    const worker = await Worker.findById(workerId);
    if (!worker)
      return NextResponse.json(
        { success: false, message: "Worker not found" },
        { status: 404 }
      );

    // Safe local range
    const { start, end } = toLocalDayRange(date);

    const existing = await Attendance.findOne({
      workerId,
      $expr: {
        $eq: [
          {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$date",
              timezone: "Asia/Kolkata",
            }
          },
          date
        ]
      }
    });


    if (existing) {
      return NextResponse.json({
        success: false,
        message: "Attendance already marked for this date",
      });
    }

    // Create attendance at LOCAL noon (safe)
    const [yyyy, mm, dd] = date.split("-");
    const attendanceDate = new Date(yyyy, mm - 1, dd);
    attendanceDate.setHours(12, 0, 0, 0);

    const newAttendance = await Attendance.create({
      workerId,
      status: status.toLowerCase(),
      remarks: "",
      date: attendanceDate,
    });

    // Salary credit
    let creditAmount = 0;
    if (status.toLowerCase() === "present") {
      creditAmount = worker.wageAmount;
    } else if (status.toLowerCase() === "half") {
      creditAmount = worker.wageAmount / 2;
    }

    if (creditAmount > 0) {
      await SalaryTransaction.create({
        ownerId: token.id,
        workerId,
        type: "credit",
        amount: creditAmount,
        note: `Attendance marked: ${status}`,
        oldBalance: Number(worker.dueSalary),
        newBalance: Number(worker.dueSalary) + Number(creditAmount),
        date: attendanceDate,
      });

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
