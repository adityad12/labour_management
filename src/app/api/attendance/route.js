//src/app/api/attendance/route.js
import clientPromise from "@/lib/db"; // MongoDB client promise
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const client = await clientPromise;
    const db = client.db(); // default DB from your connection string

    const { workerId, status, remarks } = await req.json();

    if (!workerId || !status) {
      return NextResponse.json({ success: false, message: "Missing fields" }, { status: 400 });
    }

    const attendanceCollection = db.collection("attendances");

    const newAttendance = await attendanceCollection.insertOne({
      workerId,
      status: status.toLowerCase(), // must match enum: "present", "absent", "half"
      remarks: remarks || "",
      date: new Date(), // today
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return NextResponse.json({ success: true, attendance: newAttendance });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
