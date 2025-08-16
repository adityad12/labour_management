// src/app/api/attendance/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Attendance from "@/models/attendance";

export async function POST(req) {
  try {
    await dbConnect();

    const { workerId, status, remarks } = await req.json();

    if (!workerId || !status) {
      return NextResponse.json({ success: false, message: "Missing fields" }, { status: 400 });
    }

    // Create attendance document using Mongoose
    const newAttendance = await Attendance.create({
      workerId,
      status: status.toLowerCase(), // "present", "absent", "half"
      remarks: remarks || "",
      date: new Date(),
    });

    return NextResponse.json({ success: true, attendance: newAttendance });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Server error: " + err.message }, { status: 500 });
  }
}
