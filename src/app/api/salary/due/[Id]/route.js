// Due amount for one worker, computed from salary transactions.
// (Not called by the UI today; kept, but now owner-scoped.)
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";

export async function GET(req, { params }) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();
    const { Id } = await params;

    const worker = await findOwnedWorker(ownerId, Id);
    if (!worker) return workerNotFound();

    const totals = await SalaryTransaction.aggregate([
      { $match: { workerId: worker._id } },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]);
    const sum = (type) => totals.find((t) => t._id === type)?.total || 0;

    return NextResponse.json({ success: true, dueAmount: sum("credit") - sum("debit") });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
