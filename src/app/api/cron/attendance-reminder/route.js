import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import User from "@/models/user";

export const dynamic = "force-dynamic";

export async function GET() {
  await dbConnect();

  // Set today's boundaries
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  // Fetch ALL owners (every user is an owner)
  const owners = await User.find();

  const results = [];

  for (const owner of owners) {
    const ownerId = owner._id.toString();

    // 1️⃣ Get ALL workers belonging to this owner
    const workers = await Worker.find({ OwnerId: ownerId });
    const totalWorkers = workers.length;

    // No workers → skip notification
    if (totalWorkers === 0) {
      results.push({
        owner: ownerId,
        message: "No workers for this owner",
      });
      continue;
    }

    // 2️⃣ Extract worker IDs
    const workerIds = workers.map((w) => w._id);

    // 3️⃣ Count only today's attendance for this owner's workers
    const attendanceToday = await Attendance.countDocuments({
      workerId: { $in: workerIds },
      date: { $gte: today, $lt: tomorrow },
    });

    const missing = totalWorkers - attendanceToday;

    console.log(
      `Owner ${owner.firstName} ${owner.lastName}: Workers=${totalWorkers}, Attendance=${attendanceToday}, Missing=${missing}`
    );

    // If no missing attendance → skip
    if (missing <= 0) {
      results.push({
        owner: ownerId,
        message: "All workers marked. No notification sent.",
      });
      continue;
    }

    // 4️⃣ Send notification ONLY to this owner
    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_BASE_URL}/api/send-notification`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: ownerId,
            title: "Attendance Alert",
            body: `${missing} workers have not been marked today.`,
            url: "/attendance",
          }),
        }
      );

      const json = await res.json();

      results.push({
        owner: ownerId,
        notification: json,
      });
    } catch (err) {
      results.push({
        owner: ownerId,
        error: err.message,
      });
    }
  }

  return NextResponse.json({
    success: true,
    results,
  });
}
