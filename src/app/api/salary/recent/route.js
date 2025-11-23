import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(req) {
  try {
    await dbConnect();

    const token = await getToken({ req, secret });
    if (!token?.sub) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const limitParam = searchParams.get("limit");

    let query = SalaryTransaction.find({ ownerId: token.id })
      .populate("workerId", "firstName lastName")
      .sort({ date: -1 });

    // ✅ If limit = all → DO NOT APPLY LIMIT
    if (limitParam !== "all") {
      const limit = Number(limitParam) || 10;
      query = query.limit(limit);
    }

    const recent = await query.lean();

    return NextResponse.json({ success: true, recent });

  } catch (err) {
    console.error("Error fetching recent salary transactions:", err);
    return NextResponse.json(
      { success: false, error: "Server error: " + err.message },
      { status: 500 }
    );
  }
}
