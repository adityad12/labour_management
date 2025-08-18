// /app/api/workers/borrow/[id]/route.js
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import BorrowTransaction from "@/models/borrowTransaction";

export async function POST(req, { params }) {
  try {
    const { id } = params;
    await dbConnect();
    const { amount } = await req.json();

    if (!amount || amount <= 0) {
      return Response.json({ success: false, message: "Invalid amount" }, { status: 400 });
    }

    const worker = await Worker.findById(id);
    if (!worker) {
      return Response.json({ success: false, message: "Worker not found" }, { status: 404 });
    }

    worker.borrowedAmount += Number(amount);
    await worker.save();

    // ✅ Create transaction log
    await BorrowTransaction.create({
      workerId: id,
      amount: Number(amount),
      note: "Borrowed from owner",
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
