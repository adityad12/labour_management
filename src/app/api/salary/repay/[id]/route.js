// /app/api/salary/repay/[id]/route.js
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import SalaryTransaction from "@/models/salaryTransaction";
import BorrowTransaction from "@/models/borrowTransaction";
import { getToken } from "next-auth/jwt";

const secret = process.env.NEXTAUTH_SECRET;

export async function POST(req, { params }) {
  try {
    const { id } =await params; // workerId
    await dbConnect();

    // ✅ Auth check
    const token = await getToken({
      req,
      secret,
      secureCookie: process.env.NODE_ENV === "production",
    });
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

    // ✅ 1. Deduct salary
    worker.dueSalary = (worker.dueSalary || 0) - Number(amount);
    if (worker.dueSalary < 0) worker.dueSalary = 0;
    await worker.save();

    await SalaryTransaction.create({
    ownerId: token.id,
    workerId: id,
    type: "debit", // ✅ instead of "deduction"
    amount: Number(amount),
    note:"Repayment salary deduction",
    oldBalance: Number(worker.dueSalary)+Number(amount),
    newBalance: Number(worker.dueSalary),
    date: new Date(),
    });


    // ✅ 2. Reduce borrowed amount
    worker.borrowedAmount = Math.max(0, worker.borrowedAmount - Number(amount));
    await worker.save();

    await BorrowTransaction.create({
      ownerId: token.id,
      workerId: id,
      type: "repay",
      amount: Number(amount),
      note: "Repaid from salary",
      oldAmount: Number(worker.borrowedAmount)+Number(amount),
      newAmount: Number(worker.borrowedAmount),
      date: new Date(),
    });

    return Response.json({
      success: true,
      message: "Repayment processed (salary deducted + borrow reduced)",
      salaryBalance: worker.salaryBalance,
      updatedBorrowedAmount: worker.borrowedAmount,
    });
  } catch (error) {
    console.error("Error processing repayment:", error);
    return Response.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
