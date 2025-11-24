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

    const todayIST = getTodayIST();

    // 🔥 Find today's attendance using IST
    const record = await Attendance.findOne({
      workerId,
      $expr: {
        $eq: [
          {
            $dateToString: {
              date: "$date",
              format: "%Y-%m-%d",
              timezone: "Asia/Kolkata",
            },
          },
          todayIST,
        ],
      },
    });

    if (!record) {
      return NextResponse.json(
        { success: false, message: "Attendance not found" },
        { status: 404 }
      );
    }

    // Save old status
    const oldStatus = record.status;
    record.status = newStatus.toLowerCase();
    record.history.push({
      changedBy: ownerId,
      oldStatus,
      newStatus: newStatus.toLowerCase(),
      changedAt: new Date(),
    });

    await record.save();

    const worker = await Worker.findById(workerId);

    let oldCredit = oldStatus === "present" ? worker.wageAmount :
                    oldStatus === "half"    ? worker.wageAmount / 2 : 0;

    let newCredit = newStatus.toLowerCase() === "present" ? worker.wageAmount :
                    newStatus.toLowerCase() === "half"    ? worker.wageAmount / 2 : 0;

    worker.dueSalary = worker.dueSalary - oldCredit + newCredit;
    await worker.save();

    // Delete any salary txn created today (IST)
    await SalaryTransaction.deleteMany({
      workerId,
      note: { $regex: /^Attendance marked/ },
      $expr: {
        $eq: [
          {
            $dateToString: {
              date: "$date",
              format: "%Y-%m-%d",
              timezone: "Asia/Kolkata",
            },
          },
          todayIST,
        ],
      },
    });

    if (newCredit > 0) {
      await SalaryTransaction.create({
        ownerId,
        workerId,
        type: "credit",
        amount: newCredit,
        note: `Attendance marked: ${newStatus}`,
        oldBalance: Number(worker.dueSalary) - Number(newCredit),
        newBalance: Number(worker.dueSalary),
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
