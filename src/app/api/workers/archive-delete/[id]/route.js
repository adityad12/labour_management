// src/app/api/workers/archive-delete/[id]/route.js
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import Attendance from "@/models/attendance";
import ArchivedWorker from "@/models/archivedWorker";
import { getToken } from "next-auth/jwt";
import borrowTransaction from "@/models/borrowTransaction";
import salaryTransaction from "@/models/salaryTransaction";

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

    await Worker.deleteOne({ _id: id });
    await Attendance.deleteMany({ workerId: id });
    await borrowTransaction.deleteMany({ workerId: id });
    await salaryTransaction.deleteMany({ workerId: id });

    return NextResponse.json({
      success: true,
      message: "Worker and their attendance archived & deleted successfully",
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Server error: " + err.message }, { status: 500 });
  }
}
