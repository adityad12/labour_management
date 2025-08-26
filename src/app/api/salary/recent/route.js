import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import SalaryTransaction from "@/models/salaryTransaction";
import Worker from "@/models/worker"

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(req) {
  try {
    await dbConnect();

    // ✅ Authenticate owner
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

    // ✅ Get limit from query params
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "10", 10);

    // ✅ Fetch recent transactions for this owner
    const recent = await SalaryTransaction.find({ ownerId: token.id })
      .populate("workerId", "firstName lastName") // show worker details
      .sort({ date: -1 }) // latest first
      .limit(limit)
      .lean();

    return NextResponse.json({ success: true, recent });
  } catch (err) {
    console.error("Error fetching recent salary transactions:", err);
    return NextResponse.json(
      { success: false, error: "Server error: " + err.message },
      { status: 500 }
    );
  }
}
