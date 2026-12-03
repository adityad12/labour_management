// /app/api/workers/borrow-transactions/[id]/route.js
import dbConnect from "@/lib/dbConnect";
import BorrowTransaction from "@/models/borrowTransaction";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";

export async function GET(req, { params }) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    const { id } = await params; // worker ID from URL
    await dbConnect();

    const worker = await findOwnedWorker(ownerId, id);
    if (!worker) return workerNotFound();

    const transactions = await BorrowTransaction.find({ workerId: worker._id }).sort({ date: -1 });
    return Response.json({ success: true, transactions });
  } catch (error) {
    console.error("Error fetching borrowed transactions:", error);
    return Response.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
