// /src/app/api/workers/due-salary/total/route.js — sum of all workers' due salary
import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";
import { getOwnerId, unauthorized } from "@/lib/session";

export async function GET(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();
    const workers = await Worker.find({ OwnerId: ownerId }, "dueSalary").lean();
    const totalDue = workers.reduce((sum, worker) => sum + (worker.dueSalary || 0), 0);
    return NextResponse.json({ success: true, totalDue });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: "Server error" }, { status: 500 });
  }
}
