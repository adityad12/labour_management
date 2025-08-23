// /app/api/workers/repay/[id]/route.js
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import BorrowTransaction from "@/models/borrowTransaction";
import { getToken } from "next-auth/jwt";

const secret = process.env.NEXTAUTH_SECRET;

export async function POST(req, { params }) {
  try {
    const { id } =await params;
    await dbConnect();

    // ✅ Get owner from token
    const token = await getToken({ req, secret, secureCookie: process.env.NODE_ENV === "production", });
    if (!token) {
      return Response.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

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

    // ✅ Create transaction log with type + ownerId
    await BorrowTransaction.create({
      ownerId: token.id,         // owner reference
      workerId: id,
      type: "repay",              // mark as repayment
      amount: Number(amount),
      note: "Repaid to owner",
      oldAmount: Number(worker.borrowedAmount)+Number(amount),
      newAmount: Number(worker.borrowedAmount),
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
