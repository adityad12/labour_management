// /app/api/workers/borrow-transactions/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import { getOwnerId, unauthorized } from "@/lib/session";


export async function GET(req) {
  try {
    await dbConnect();

    const ownerId = await getOwnerId(req);

    if (!ownerId) return unauthorized();

    // Fetch all workers for this owner
    const workers = await Worker.find({ OwnerId: ownerId }).lean();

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
