// src/app/api/attendance/today/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Attendance from "@/models/attendance";

export async function GET() {
  try {
    await dbConnect();

    // Get start and end of today
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // Fetch today's attendance using Mongoose
    const todayAttendance = await Attendance.find({
      date: { $gte: startOfDay, $lte: endOfDay },
    }).lean();

    // Convert ObjectId to string for frontend
    const formattedAttendance = todayAttendance.map((a) => ({
      ...a,
      _id: a._id.toString(),
      workerId: a.workerId.toString(),
    }));

    return NextResponse.json({ success: true, attendance: formattedAttendance });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: "Server error", attendance: [] },
      { status: 500 }
    );
  }
}

export async function PUT(req) {
  try {
    await dbConnect();
    const { workerId, newStatus, ownerId } = await req.json();

    if (!workerId || !newStatus || !ownerId) {
      return NextResponse.json(
        { success: false, message: "Missing fields" },
        { status: 400 }
      );
    }

    // Define today's date range
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    // Find today's attendance
    const record = await Attendance.findOne({
      workerId,
      date: { $gte: today, $lt: tomorrow },
    });

    if (!record) {
      return NextResponse.json(
        { success: false, message: "Attendance not found" },
        { status: 404 }
      );
    }

    // Update attendance and push to history
    const oldStatus = record.status;
    record.status = newStatus.toLowerCase();
    record.history.push({
      changedBy: ownerId,
      oldStatus,
      newStatus: newStatus.toLowerCase(),
      changedAt: new Date(),
    });

    await record.save();

    return NextResponse.json({ success: true, attendance: record });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}
