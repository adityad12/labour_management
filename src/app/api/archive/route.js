import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import ArchivedWorker from "@/models/archivedWorker";

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(req) {
  try {
    const token = await getToken({
      req,
      secret,
      secureCookie: process.env.NODE_ENV === "production",
    });

    if (!token) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Fetch only archived workers for this owner
    const archivedWorkers = await ArchivedWorker
      .find({ OwnerId: token.sub }) // filter by owner
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      archivedWorkers,
    });
  } catch (error) {
    console.error("Error fetching archived data:", error);
    return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
  }
}
