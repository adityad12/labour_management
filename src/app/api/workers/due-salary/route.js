// /src/app/api/workers/due-salary/route.js
// Due salary per worker, computed from attendance minus payments.
// (Not called by the UI today; kept, but now owner-scoped.)
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import SalaryTransaction from "@/models/salaryTransaction";
import { getOwnerId, unauthorized } from "@/lib/session";

export async function GET(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    // Bug fix: this was Worker.find({}) — every owner's workers, with no login check.
    const workers = await Worker.find({ OwnerId: ownerId }).lean();
    const workerIds = workers.map((w) => w._id);

    // Two queries in total instead of two per worker.
    const [attendances, payments] = await Promise.all([
      Attendance.find({ workerId: { $in: workerIds } }).lean(),
      SalaryTransaction.find({ workerId: { $in: workerIds }, type: "debit" }).lean(),
    ]);

    const dueSalaries = {};
    for (const worker of workers) {
      const id = String(worker._id);
      const earned = attendances
        .filter((a) => String(a.workerId) === id)
        .reduce(
          (sum, a) =>
            sum + (a.status === "present" ? worker.wageAmount : a.status === "half" ? worker.wageAmount / 2 : 0),
          0
        );
      const paid = payments
        .filter((t) => String(t.workerId) === id)
        .reduce((sum, t) => sum + t.amount, 0);
      dueSalaries[id] = earned - paid;
    }

    return NextResponse.json({ success: true, salaries: dueSalaries });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Server error", salaries: {} }, { status: 500 });
  }
}
