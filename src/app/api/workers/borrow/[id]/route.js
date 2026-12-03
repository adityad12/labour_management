import dbConnect from "@/lib/dbConnect";
import BorrowTransaction from "@/models/borrowTransaction";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";

export async function POST(req, { params }) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    const { id } = await params;
    await dbConnect();

    const { amount, reason } = await req.json();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      return Response.json({ success: false, message: "Invalid amount" }, { status: 400 });
    }

    // Ownership check: previously any logged-in owner could add debt to any worker.
    const worker = await findOwnedWorker(ownerId, id);
    if (!worker) return workerNotFound();

    const oldAmount = worker.borrowedAmount;
    worker.borrowedAmount = oldAmount + value;
    await worker.save();

    await BorrowTransaction.create({
      ownerId,
      workerId: worker._id,
      type: "borrow",
      amount: value,
      note: reason?.trim() ? reason.trim() : "Borrowed from owner",
      oldAmount,
      newAmount: worker.borrowedAmount,
    });

    return Response.json({
      success: true,
      message: "Borrow successful",
      updatedBorrowedAmount: worker.borrowedAmount,
    });
  } catch (error) {
    console.error("Error borrowing money:", error);
    return Response.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
