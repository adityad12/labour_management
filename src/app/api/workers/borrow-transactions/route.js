// /app/api/workers/borrow-transactions/route.js
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";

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
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    // Fetch all workers for this owner
    const workers = await Worker.find({ OwnerId: token.sub }).lean();

    // Build an object { workerId: borrowedAmount }
    const borrowed = {};
    workers.forEach((w) => {
      borrowed[w._id] = w.borrowedAmount ?? 0;
    });

    return NextResponse.json({ success: true, borrowed });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, error: "Server error: " + err.message },
      { status: 500 }
    );
  }
}
