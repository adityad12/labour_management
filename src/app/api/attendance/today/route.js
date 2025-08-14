import clientPromise from "@/lib/db";
import { NextResponse } from "next/server";
import Attendance from "@/models/attendance.model";

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db();

    const attendanceCollection = db.collection("attendances");

    // Get start and end of today
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // Fetch today's attendance
    const todayAttendance = await attendanceCollection
      .find({ date: { $gte: startOfDay, $lte: endOfDay } })
      .toArray();

    // Convert ObjectId to string for frontend
    const formattedAttendance = todayAttendance.map(a => ({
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
    const client = await clientPromise;
    const db = client.db(); // default DB

    const { workerId, newStatus, ownerId } = await req.json();

    if (!workerId || !newStatus || !ownerId) {
      return NextResponse.json(
        { success: false, message: "Missing fields" },
        { status: 400 }
      );
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    // Find today's attendance
    const record = await db.collection("attendances").findOne({
      workerId,
      date: { $gte: today, $lt: tomorrow },
    });

    if (!record) {
      return NextResponse.json(
        { success: false, message: "Attendance not found" },
        { status: 404 }
      );
    }

    // Update attendance and logs
    const updatedRecord = await db.collection("attendances").findOneAndUpdate(
      { _id: record._id },
      {
        $set: { status: newStatus.toLowerCase() },
        $push: {
          logs: { changedBy: ownerId, newStatus, timestamp: new Date() },
        },
      },
      { returnDocument: "after" }
    );

    return NextResponse.json({ success: true, attendance: updatedRecord.value });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}