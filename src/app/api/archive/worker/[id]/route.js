// src/app/api/archive/worker/[id]/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import ArchivedWorker from "@/models/archivedWorker";
import RecentActivity from "@/models/recentActivity"; // ✅ import
import { getOwnerId, unauthorized } from "@/lib/session";


export async function DELETE(req, { params }) {
  try {
    await dbConnect();

    const ownerId = await getOwnerId(req);

    if (!ownerId) return unauthorized();

    const { id } =await params;

    // Ensure the archived worker belongs to the logged-in owner
    const worker = await ArchivedWorker.findOne({
      _id: id,
      OwnerId: ownerId,
    });

    if (!worker) {
      return NextResponse.json(
        { success: false, error: "Archived worker not found" },
        { status: 404 }
      );
    }

    // Store worker details before deleting
    const { firstName, lastName, _id } = worker;

    // Delete permanently
    await ArchivedWorker.deleteOne({ _id: id });

    // ✅ Add entry in RecentActivity
    await RecentActivity.create({
      ownerId: ownerId,
      workerId: _id,
      type: "worker_deleted",
      note: `Permanently deleted ${firstName} ${lastName}`,
      date: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: "Worker permanently deleted",
    });
  } catch (err) {
    console.error("DELETE ArchivedWorker Error:", err);
    return NextResponse.json(
      { success: false, error: "Server error: " + err.message },
      { status: 500 }
    );
  }
}
