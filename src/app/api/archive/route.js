import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import ArchivedWorker from "@/models/archivedWorker";
import { getOwnerId, unauthorized } from "@/lib/session";


export async function GET(req) {
  try {
    const ownerId = await getOwnerId(req);

    if (!ownerId) return unauthorized();

    await dbConnect();

    // Fetch only archived workers for this owner
    const archivedWorkers = await ArchivedWorker
      .find({ OwnerId: ownerId }) // filter by owner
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
