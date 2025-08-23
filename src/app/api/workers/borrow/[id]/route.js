import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import BorrowTransaction from "@/models/borrowTransaction";
import { getToken } from "next-auth/jwt";

const secret = process.env.NEXTAUTH_SECRET;

export async function POST(req, { params }) {
  try {
    const { id } =await params;
    await dbConnect();

    const token = await getToken({ req, secret, secureCookie: process.env.NODE_ENV === "production", });
    if (!token) {
      return Response.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { amount, reason } = await req.json(); // ✅ get reason from client

    if (!amount || amount <= 0) {
      return Response.json({ success: false, message: "Invalid amount" }, { status: 400 });
    }

    const worker = await Worker.findById(id);
    if (!worker) {
      return Response.json({ success: false, message: "Worker not found" }, { status: 404 });
    }

    worker.borrowedAmount += Number(amount);
    await worker.save();

    // ✅ Create transaction log using reason
    await BorrowTransaction.create({
    ownerId: token.id,
    workerId: id,
    type: "borrow",
    amount: Number(amount),
    note: reason ? reason : "Borrowed from owner",
    oldAmount: Number(worker.borrowedAmount)-Number(amount),
    newAmount: Number(worker.borrowedAmount)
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
