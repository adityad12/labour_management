// /app/api/workers/repay/[id]/route.js — worker pays back cash they borrowed
import dbConnect from "@/lib/dbConnect";
import BorrowTransaction from "@/models/borrowTransaction";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";

export async function POST(req, { params }) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    const { id } = await params;
    await dbConnect();

    const { amount } = await req.json();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      return Response.json({ success: false, message: "Invalid amount" }, { status: 400 });
    }

    const worker = await findOwnedWorker(ownerId, id);
    if (!worker) return workerNotFound();

    // Bug fix: the balance used to be clamped to 0 while the log still said
    // oldAmount = 0 + amount, so the ledger showed money that never existed.
    // The repay form already blocks this; now the server enforces it too.
    if (value > worker.borrowedAmount) {
      return Response.json(
        { success: false, message: `Repay amount cannot exceed ₹${worker.borrowedAmount}` },
        { status: 400 }
      );
    }

    const oldAmount = worker.borrowedAmount;
    worker.borrowedAmount = oldAmount - value;
    await worker.save();

    await BorrowTransaction.create({
      ownerId,
      workerId: worker._id,
      type: "repay",
      amount: value,
      note: "Repaid to owner",
      oldAmount,
      newAmount: worker.borrowedAmount,
      date: new Date(),
    });

    return Response.json({
      success: true,
      message: "Repay successful",
      updatedBorrowedAmount: worker.borrowedAmount,
    });
  } catch (error) {
    console.error("Error repaying money:", error);
    return Response.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
