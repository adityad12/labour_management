import  dbConnect  from "@/lib/dbConnect";
import Worker from "@/models/worker";

export async function GET(req, { params }) {
  try {
    const { id } = await params; 
    await dbConnect();
    const worker = await Worker.findById(id);

    if (!worker) {
      return Response.json({ success: false, message: "Worker not found" }, { status: 404 });
    }

    return Response.json({
      success: true,
      borrowedAmount: worker.borrowedAmount,
    });
  } catch (error) {
    console.error("Error fetching borrowed amount:", error);
    return Response.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
