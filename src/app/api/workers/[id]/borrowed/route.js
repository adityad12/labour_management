import dbConnect from "@/lib/dbConnect";
import { getOwnerId, unauthorized, workerNotFound, findOwnedWorker } from "@/lib/session";

export async function GET(req, { params }) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    const { id } = await params;
    await dbConnect();
    const worker = await findOwnedWorker(ownerId, id);
    if (!worker) return workerNotFound();

    return Response.json({ success: true, borrowedAmount: worker.borrowedAmount });
  } catch (error) {
    console.error("Error fetching borrowed amount:", error);
    return Response.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
