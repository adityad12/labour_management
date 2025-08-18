import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import ArchivedWorker from "@/models/archivedWorker";

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(request) {
  try {
    const token = await getToken({ req: request, secret });
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const archivedAttendances = await ArchivedAttendance.find().sort({ createdAt: -1 });
    const archivedWorkers = await ArchivedWorker.find().sort({ createdAt: -1 });

    return NextResponse.json({
      archivedAttendances,
      archivedWorkers,
    });
  } catch (error) {
    console.error("Error fetching archived data:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}