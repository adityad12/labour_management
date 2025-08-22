// /src/app/api/workers/total-due-salary/route.js
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth"; 
import dbConnect from "@/lib/dbConnect";
import Worker from "@/models/worker";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user?.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    await dbConnect();
    const ownerId = session.user.id;

    // Fetch all workers of this owner
    const workers = await Worker.find({ OwnerId: ownerId }).lean();

    // Sum the dueSalary field of all workers
    const totalDue = workers.reduce((sum, worker) => sum + (worker.dueSalary || 0), 0);

    return NextResponse.json({ success: true, totalDue });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
