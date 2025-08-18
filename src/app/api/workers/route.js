// src/app/api/workers/route.js
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import BorrowTransaction from "@/models/borrowTransaction";

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(req) {
  try {
    await dbConnect();

    const token = await getToken({
      req,
      secret,
      secureCookie: process.env.NODE_ENV === "production",
    });

    if (!token?.sub) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const workers = await Worker.find({ OwnerId: token.sub })
      .sort({ createdAt: -1 })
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

    const token = await getToken({
      req,
      secret,
      secureCookie: process.env.NODE_ENV === "production",
    });

    if (!token?.sub) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { firstName, lastName, phone, wageType, wageAmount, borrowedAmount } = await req.json();

    if (!firstName || !lastName || !phone || !wageType || !wageAmount) {
      return NextResponse.json(
        { success: false, error: "All fields are required" },
        { status: 400 }
      );
    }

    const existingWorker = await Worker.findOne({ phone });
    if (existingWorker) {
      return NextResponse.json(
        { success: false, error: "Phone number already exists" },
        { status: 400 }
      );
    }

    // Ensure borrowedAmount is a valid number, default to 0
    const borrowed = Number(borrowedAmount ?? 0);

    // Create the worker
    const newWorker = await Worker.create({
      OwnerId: token.sub,
      firstName,
      lastName,
      phone,
      wageType,
      wageAmount: Number(wageAmount),
      borrowedAmount: borrowed,
    });

    // If borrowedAmount > 0, create a borrow transaction
    if (borrowed > 0) {
      await BorrowTransaction.create({
        workerId: newWorker._id,
        amount: borrowed,
        note: "Initial borrowed amount",
        date: new Date(),
      });
    }

    return NextResponse.json({ success: true, workerId: newWorker._id.toString() });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, error: "Server error: " + err.message },
      { status: 500 }
    );
  }
}