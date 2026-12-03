import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Attendance from "@/models/attendance";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";

export async function GET(req, { params }) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();
    const { id } = await params;

    const worker = await findOwnedWorker(ownerId, id);
    if (!worker) return workerNotFound();

    const allAttendance = await Attendance.find({ workerId: worker._id }).lean();
    return NextResponse.json({
      success: true,
      worker: { ...worker.toObject(), attendance: allAttendance },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
