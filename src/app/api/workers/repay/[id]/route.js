// /app/api/workers/repay/[id]//route.js
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import BorrowTransaction from "@/models/borrowTransaction";

export async function POST(req, { params }) {
  try {
    const { id } =  await params;
    console.log("Worker ID:", id);
    await dbConnect();
    const { amount } = await req.json();

    if (!amount || amount <= 0) {
      return Response.json({ success: false, message: "Invalid amount" }, { status: 400 });
    }

    const worker = await Worker.findById(id);
    if (!worker) {
      return Response.json({ success: false, message: "Worker not found" }, { status: 404 });
    }

    worker.borrowedAmount -= Number(amount);
    if (worker.borrowedAmount < 0) worker.borrowedAmount = 0;

    await worker.save();

    // ✅ Create transaction log
    await BorrowTransaction.create({
      workerId: id,
      amount: Number(amount),
      note: "Repaid to owner",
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
