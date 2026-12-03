// /app/api/salary/repay/[id]/route.js — repay a loan out of the worker's due salary
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";
import BorrowTransaction from "@/models/borrowTransaction";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";
import { maxRepayFromSalary } from "@/lib/wages";

export async function POST(req, { params }) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    const { id } = await params; // workerId
    await dbConnect();

    const { amount } = await req.json();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      return Response.json({ success: false, message: "Invalid amount" }, { status: 400 });
    }

    const worker = await findOwnedWorker(ownerId, id);
    if (!worker) return workerNotFound();

    // Bug fix: both balances used to be clamped to 0 independently, so
    // repaying ₹500 with only ₹100 of salary cleared ₹500 of debt.
    const max = maxRepayFromSalary(worker);
    if (value > max) {
      return Response.json(
        { success: false, message: `Amount cannot exceed ₹${max} (the smaller of due salary and borrowed amount)` },
        { status: 400 }
      );
    }

    const oldBalance = worker.dueSalary;
    const oldAmount = worker.borrowedAmount;
    worker.dueSalary = oldBalance - value;
    worker.borrowedAmount = oldAmount - value;
    await worker.save();

    const now = new Date();
    await SalaryTransaction.create({
      ownerId,
      workerId: worker._id,
      type: "debit",
      amount: value,
      note: "Repayment salary deduction",
      oldBalance,
      newBalance: worker.dueSalary,
      date: now,
    });
    await BorrowTransaction.create({
      ownerId,
      workerId: worker._id,
      type: "repay",
      amount: value,
      note: "Repaid from salary",
      oldAmount,
      newAmount: worker.borrowedAmount,
      date: now,
    });

    return Response.json({
      success: true,
      message: "Repayment processed (salary deducted + borrow reduced)",
      salaryBalance: worker.dueSalary, // was `worker.salaryBalance`, always undefined
      updatedBorrowedAmount: worker.borrowedAmount,
    });
  } catch (error) {
    console.error("Error processing repayment:", error);
    return Response.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
