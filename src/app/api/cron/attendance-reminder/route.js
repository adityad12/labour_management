import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import User from "@/models/user";

export const dynamic = "force-dynamic";

export async function GET() {
  await dbConnect();

  // Define today's date range
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  // Fetch ALL users (every user is an owner)
  const owners = await User.find();

  if (!owners.length) {
    return NextResponse.json({
      success: true,
      message: "No users found.",
    });
  }

  const results = [];

  for (const owner of owners) {
    const ownerId = owner._id;

    // 1️⃣ Count workers owned by this owner
    const totalWorkers = await Worker.countDocuments({ owner: ownerId });

    // 2️⃣ Count today's attendance for this owner's workers
    const attendanceToday = await Attendance.countDocuments({
      owner: ownerId,
      createdAt: { $gte: today, $lt: tomorrow },
    });

    // 3️⃣ Calculate missing count
    const missing = totalWorkers - attendanceToday;

    console.log(
      `Owner ${owner.name}: Workers=${totalWorkers}, Attendance=${attendanceToday}, Missing=${missing}`
    );

    // If no workers or no missing attendance → no notification
    if (totalWorkers === 0 || missing <= 0) {
      results.push({
        owner: ownerId,
        message: "No missing attendance. No notification sent.",
      });
      continue;
    }

    // 4️⃣ Send notification ONLY to this owner
    try {
      const res = await fetch(
        `${process.env.NEXTAUTH_URL}/api/send-notification`,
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
