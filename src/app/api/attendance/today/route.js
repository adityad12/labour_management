// src/app/api/attendance/today/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Attendance from "@/models/attendance";
import Worker from "@/models/worker";
import SalaryTransaction from "@/models/salaryTransaction";

function getTodayIST() {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().split("T")[0]; // YYYY-MM-DD
}

export async function GET() {
  try {
    await dbConnect();

    const today = getTodayIST();

    const todayAttendance = await Attendance.find({
      $expr: {
        $eq: [
          {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$date",
              timezone: "Asia/Kolkata",
            },
          },
          today,
        ],
      },
    }).lean();

    return NextResponse.json({
      success: true,
      attendance: todayAttendance.map(a => ({
        ...a,
        _id: a._id.toString(),
        workerId: a.workerId.toString(),
      })),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, attendance: [] });
  }
}

export async function PUT(req) {
  try {
    await dbConnect();
    const { workerId, newStatus, ownerId } = await req.json();

    if (!workerId || !newStatus || !ownerId) {
      return NextResponse.json(
        { success: false, message: "Missing fields" },
        { status: 400 }
      );
    }

    // Define today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    // Find today's attendance
    const record = await Attendance.findOne({
      workerId,
      date: { $gte: today, $lt: tomorrow },
    });

    if (!record) {
      return NextResponse.json(
        { success: false, message: "Attendance not found" },
        { status: 404 }
      );
    }

    // Save old status for history
    const oldStatus = record.status;
    record.status = newStatus.toLowerCase();
    record.history.push({
      changedBy: ownerId,
      oldStatus,
      newStatus: newStatus.toLowerCase(),
      changedAt: new Date(),
    });

    await record.save();

    // ----- Salary update -----
    const worker = await Worker.findById(workerId);
    if (!worker) {
      return NextResponse.json(
        { success: false, message: "Worker not found" },
        { status: 404 }
      );
    }

    // Calculate old and new credit amounts
    let oldCredit = 0;
    if (oldStatus === "present") oldCredit = worker.wageAmount;
    else if (oldStatus === "half") oldCredit = worker.wageAmount / 2;

    let newCredit = 0;
    if (newStatus.toLowerCase() === "present") newCredit = worker.wageAmount;
    else if (newStatus.toLowerCase() === "half") newCredit = worker.wageAmount / 2;

    // Update dueSalary
    worker.dueSalary = worker.dueSalary - oldCredit + newCredit;
    await worker.save();

    // Delete only today's salary transaction for this attendance
    await SalaryTransaction.deleteMany({
      workerId,
      note: { $regex: /^Attendance marked/ },
      date: { $gte: today, $lt: tomorrow },
    });

    // Create new salary transaction if amount > 0
    if (newCredit > 0) {
      await SalaryTransaction.create({
        ownerId,
        workerId,
        type: "credit",
        amount: newCredit,
        note: `Attendance marked: ${newStatus}`,
        oldBalance: Number(worker.dueSalary)-Number(newCredit),
        newBalance: Number(worker.dueSalary)
      });
    }

    return NextResponse.json({ success: true, attendance: record });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}
