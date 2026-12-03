import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";
import { getOwnerId, unauthorized } from "@/lib/session";

export async function GET(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    const limitParam = new URL(req.url).searchParams.get("limit");

    let query = SalaryTransaction.find({ ownerId })
      .populate("workerId", "firstName lastName")
      .sort({ date: -1 });

    // limit=all -> no limit
    if (limitParam !== "all") {
      query = query.limit(Number(limitParam) || 10);
    }

    const recent = await query.lean();
    return NextResponse.json({ success: true, recent });
  } catch (err) {
    console.error("Error fetching recent salary transactions:", err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
