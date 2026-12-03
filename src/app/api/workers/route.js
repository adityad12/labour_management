// src/app/api/workers/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import BorrowTransaction from "@/models/borrowTransaction";

import RecentActivity from "@/models/recentActivity"; // ✅ import
import { getOwnerId, unauthorized } from "@/lib/session";


export async function GET(req) {
  try {
    await dbConnect();

    const ownerId = await getOwnerId(req);

    if (!ownerId) return unauthorized();

    const workers = await Worker.find({ OwnerId: ownerId })
      .sort({ createdAt: 1 })
      .lean();

    return NextResponse.json({ success: true, workers });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, error: "Server error: " + err.message },
      { status: 500 }
    );
  }
}



export async function POST(req) {
  try {
    await dbConnect();

    const ownerId = await getOwnerId(req);
    if (!ownerId) return unauthorized();

    const { firstName, lastName, phone: rawPhone, wageType, wageAmount, borrowedAmount } =
      await req.json();
    const phone = rawPhone ? String(rawPhone).replace(/\s+/g, "") : null;

    if (!firstName || !lastName || !wageType || !wageAmount) {
      return NextResponse.json(
        { success: false, error: "All fields are required" },
        { status: 400 }
      );
    }

    let existingWorker = null;
    if (phone && phone.trim() !== "") {
      existingWorker = await Worker.findOne({ phone });
    }

    if (existingWorker) {
      return NextResponse.json(
        { success: false, error: "Phone number already exists" },
        { status: 400 }
      );
    }

    const borrowed = Number(borrowedAmount ?? 0);

    // ✅ Create Worker
    const newWorker = await Worker.create({
      OwnerId: ownerId,
      firstName,
      lastName,
      phone,
      wageType,
      wageAmount: Number(wageAmount),
      borrowedAmount: borrowed,
    });

        // ✅ Log activity
    await RecentActivity.create({
      ownerId: ownerId,
      workerId: newWorker._id,
      type: "worker_added",
      note: `Added ${firstName} ${lastName}`,
    });

    // ✅ If borrowedAmount > 0, create a borrow transaction
    if (borrowed > 0) {
      await BorrowTransaction.create({
        ownerId: ownerId,
        workerId: newWorker._id,
        type: "borrow",
        amount: borrowed,
        oldAmount: 0,
        newAmount: borrowed,
        note: "Initial borrowed amount",
        date: new Date(),
      });
    }

    return NextResponse.json({
      success: true,
      workerId: newWorker._id.toString(),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, error: "Server error: " + err.message },
      { status: 500 }
    );
  }
}
