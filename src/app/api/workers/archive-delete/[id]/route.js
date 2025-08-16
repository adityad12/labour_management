import { ObjectId } from "mongodb";
import clientPromise from "@/lib/db";

// POST /api/workers/archive-delete/[id]
export async function POST(req, context) {
  const { id } = await context.params;

  try {
    const client = await clientPromise;
    const db = client.db();

    // 1. Get worker
    const worker = await db.collection("workers").findOne({ _id: new ObjectId(id) });
    if (!worker) return new Response(JSON.stringify({ success: false, message: "Worker not found" }), { status: 404 });

    // 2. Get worker's attendance
    const attendance = await db.collection("attendances").find({ workerId: id }).toArray();

    // 3. Archive worker
    await db.collection("ArchivedWorker").insertOne({ ...worker, archivedAt: new Date() });

    // 4. Archive attendance
    if (attendance.length > 0) {
      const archivedAttendance = attendance.map(a => ({ ...a, archivedAt: new Date() }));
      await db.collection("ArchivedAttendance").insertMany(archivedAttendance);
    }

    // 5. Delete worker & attendance
    await db.collection("Workers").deleteOne({ _id: new ObjectId(id) });
    await db.collection("Attendance").deleteMany({ workerId: id });

    return new Response(JSON.stringify({ success: true, message: "Worker archived and deleted successfully" }), { status: 200 });

  } catch (err) {
    console.error(err);
    return new Response(JSON.stringify({ success: false, message: "Server error: " + err.message }), { status: 500 });
  }
}
