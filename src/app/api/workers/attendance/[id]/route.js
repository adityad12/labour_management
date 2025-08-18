import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";

export async function GET(req, { params }) {
  await dbConnect();
  const { id } = await params;
  if (!id) return NextResponse.json({ success: false, message: "Worker ID missing" }, { status: 400 });

  try {
    // Fetch worker info
    const worker = await Worker.findById(id).lean();
    if (!worker) return NextResponse.json({ success: false, message: "Worker not found" }, { status: 404 });

    // Fetch all attendance for this worker
    const allAttendance = await Attendance.find({ workerId: id }).lean();

    return NextResponse.json({
      success: true,
      worker: { ...worker, attendance: allAttendance },
    });
  } catch (err) {
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
