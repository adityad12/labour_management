// /src/app/api/workers/due-salary/[id]/route.js — a worker's salary transactions
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";

export async function GET(req, { params }) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();
    const { id } = await params;

    const worker = await findOwnedWorker(ownerId, id);
    if (!worker) return workerNotFound();

    const transactions = await SalaryTransaction.find({ workerId: worker._id })
      .sort({ date: -1 })
      .lean();

    return NextResponse.json({ success: true, transactions });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
