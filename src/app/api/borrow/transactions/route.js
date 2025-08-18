import dbConnect from "@/lib/dbConnect";
import BorrowTransaction from "@/models/borrowTransaction"; // uses model name "BorrowTransaction"

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "10", 10), 100); // default 10, cap 100

    await dbConnect();

    const transactions = await BorrowTransaction.find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("workerId", "firstName lastName"); // get worker name

    return Response.json({
      success: true,
      transactions: transactions.map(t => ({
        _id: t._id,
        amount: t.amount,
        note: t.note,
        date: t.date || t.createdAt,
        worker: t.workerId ? {
          _id: t.workerId._id,
          firstName: t.workerId.firstName,
          lastName: t.workerId.lastName,
        } : null,
      })),
    });
  } catch (err) {
    console.error("Error fetching borrow transactions:", err);
    return Response.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
