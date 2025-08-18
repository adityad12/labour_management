// /src/app/api/workers/due-salary/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import SalaryTransaction from "@/models/salaryTransaction";

export async function GET() {
  try {
    await dbConnect();

    const workers = await Worker.find({}).lean();
    const dueSalaries = {};

    for (const worker of workers) {
      // Calculate total earned from attendance
      const attendances = await Attendance.find({ workerId: worker._id }).lean();
      let totalEarned = 0;
      attendances.forEach(a => {
        if (a.status === "present") totalEarned += worker.wageAmount;
        else if (a.status === "half") totalEarned += worker.wageAmount / 2;
      });

      // Calculate total paid from salary transactions
      const transactions = await SalaryTransaction.find({ workerId: worker._id }).lean();
      let totalPaid = 0;
      transactions.forEach(t => {
        if (t.type === "debit") totalPaid += t.amount; // amount actually paid
        // Do NOT include credit here, because it's already counted in attendance
      });

      // Calculate due salary
      dueSalaries[worker._id] = totalEarned - totalPaid;
    }

    return NextResponse.json({ success: true, salaries: dueSalaries });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: "Server error", salaries: {} },
      { status: 500 }
    );
  }
}
