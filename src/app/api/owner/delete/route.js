// src/app/api/owner/delete/route.js

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbConnect from "@/lib/dbConnect";

import User from "@/models/user";
import Worker from "@/models/worker";
import ArchivedWorker from "@/models/archivedWorker";
import Attendance from "@/models/attendance";
import BorrowTransaction from "@/models/borrowTransaction";
import SalaryTransaction from "@/models/salaryTransaction";
import RecentActivity from "@/models/recentActivity";

export async function DELETE() {
  try {
    await dbConnect();

    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ownerId = session.user.id;

    // 1. Find all workers of this owner
    const workers = await Worker.find({ OwnerId: ownerId }).select("_id");
    const workerIds = workers.map((w) => w._id);

    // 2. Delete Attendance linked to workers
    if (workerIds.length > 0) {
      await Attendance.deleteMany({ workerId: { $in: workerIds } });
    }

    // 3. Delete other collections
    await Promise.all([
      Worker.deleteMany({ OwnerId: ownerId }),
      ArchivedWorker.deleteMany({ OwnerId: ownerId }),
      BorrowTransaction.deleteMany({ ownerId }),
      SalaryTransaction.deleteMany({ ownerId }),
      RecentActivity.deleteMany({ ownerId }),
    ]);

    // 4. Finally delete the owner (User)
    await User.findByIdAndDelete(ownerId);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error deleting account:", err);
    return NextResponse.json(
      { error: "Failed to delete account" },
      { status: 500 }
    );
  }
}
