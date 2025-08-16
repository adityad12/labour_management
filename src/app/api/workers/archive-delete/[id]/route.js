// src/app/api/workers/archive-delete/[id]/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import ArchivedWorker from "@/models/archivedWorker";
import ArchivedAttendance from "@/models/archivedAttendance";
import { getToken } from "next-auth/jwt";

const secret = process.env.NEXTAUTH_SECRET;

export async function POST(req, context) {
  try {
    await dbConnect();

    const token = await getToken({
      req,
      secret,
      secureCookie: process.env.NODE_ENV === "production",
    });
    if (!token?.sub) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = context.params;

    // 1. Find the worker
    const worker = await Worker.findOne({ _id: id, OwnerId: token.sub });
    if (!worker) {
      return NextResponse.json({ success: false, message: "Worker not found" }, { status: 404 });
    }

    // 2. Find worker's attendance
    const attendanceRecords = await Attendance.find({ workerId: id });

    // 3. Archive worker
    await ArchivedWorker.create({
      originalId: worker._id,
      firstName: worker.firstName,
      lastName: worker.lastName,
      phone: worker.phone,
      wageType: worker.wageType,
      wageAmount: worker.wageAmount,
      OwnerId: worker.OwnerId,
      archivedAt: new Date(),
    });

    // 4. Archive attendance
    if (attendanceRecords.length > 0) {
      const archivedAttendance = attendanceRecords.map((a) => ({
        originalId: a._id,
        workerId: a.workerId,
        date: a.date,
        status: a.status,
        remarks: a.remarks,
        history: a.history || [],
        archivedAt: new Date(),
      }));
      await ArchivedAttendance.insertMany(archivedAttendance);
    }

    // 5. Delete worker & attendance
    await Worker.deleteOne({ _id: id });
    await Attendance.deleteMany({ workerId: id });

    return NextResponse.json({
      success: true,
      message: "Worker and their attendance archived & deleted successfully",
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Server error: " + err.message }, { status: 500 });
  }
}
