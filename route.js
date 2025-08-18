// /app/api/workers/borrowed/[id]/route.js
import dbConnect from "@/lib/dbConnect";
import BorrowTransaction from "@/models/borrowTransaction";

export async function GET(req, { params }) {
  try {
    const { id } = params; // worker ID from URL
    await dbConnect();

    if (!id) {
      return new Response(
        JSON.stringify({ success: false, message: "Worker ID is required" }),
        { status: 400 }
      );
    }

    const transactions = await BorrowTransaction.find({ workerId: id })
      .sort({ date: -1 }); // newest first

    return new Response(
      JSON.stringify({ success: true, transactions }),
      { status: 200 }
    );
  } catch (error) {
    console.error("Error fetching borrowed transactions:", error);
    return new Response(
      JSON.stringify({ success: false, message: "Server error" }),
      { status: 500 }
    );
  }
}
