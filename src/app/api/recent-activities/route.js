import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";
import BorrowTransaction from "@/models/borrowTransaction";
import RecentActivity from "@/models/recentActivity";
import Worker from "@/models/worker"; 

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(req) {
  try {
    const token = await getToken({ req, secret, secureCookie: process.env.NODE_ENV === "production", });
    
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit")) || 5;

    // --- Salary transactions
    const salaryTx = await SalaryTransaction.find({ ownerId: token.id })
      .populate("workerId")
      .sort({ date: -1 })
      .limit(limit);

    // --- Borrow transactions
    const borrowTx = await BorrowTransaction.find({ ownerId: token.id })
      .populate("workerId")
      .sort({ date: -1 })
      .limit(limit);

    // --- Worker activities (added/deleted)
    const workerTx = await RecentActivity.find({ ownerId: token.id })
      .populate("workerId")
      .sort({ date: -1 })
      .limit(limit);

    // --- Normalize into common format
    const salaryMapped = salaryTx.map(tx => ({
      _id: tx._id,
      type: "salary",
      transactionType: tx.type, // debit | credit
      amount: tx.amount,
      note: tx.note,
      date: tx.date,
      worker: tx.workerId ? {
        _id: tx.workerId._id,
        firstName: tx.workerId.firstName,
        lastName: tx.workerId.lastName,
      } : null,
    }));

    const borrowMapped = borrowTx.map(tx => ({
      _id: tx._id,
      type: "borrow",
      transactionType: tx.type, // borrow | repay
      amount: tx.amount,
      note: tx.note,
      date: tx.date,
      worker: tx.workerId ? {
        _id: tx.workerId._id,
        firstName: tx.workerId.firstName,
        lastName: tx.workerId.lastName,
      } : null,
    }));

    const workerMapped = workerTx.map(tx => ({
      _id: tx._id,
      type: tx.type, // worker_added | worker_deleted
      transactionType: null,
      amount: null,
      note: tx.note,
      date: tx.date,
      worker: tx.workerId ? {
        _id: tx.workerId._id,
        firstName: tx.workerId.firstName,
        lastName: tx.workerId.lastName,
      } : null,
    }));

    // --- Merge and sort by date
    const allTx = [...salaryMapped, ...borrowMapped, ...workerMapped]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, limit);

    return NextResponse.json(allTx);
  } catch (err) {
    console.error("Error fetching recent activities:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
