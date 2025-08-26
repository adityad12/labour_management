import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import BorrowTransaction from "@/models/borrowTransaction"; // uses model name "BorrowTransaction"
import Worker from "@/models/worker";

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(req) {
  try {
    const token = await getToken({ 
      req, 
      secret, 
      secureCookie: process.env.NODE_ENV === "production",
    });

    if (!token?.sub) {
      return new Response(
        JSON.stringify({ success: false, message: "Unauthorized" }), 
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "10", 10), 100); // default 10, cap 100

    await dbConnect();

    // Use token.id directly, since ownerId is now a string
    const transactions = await BorrowTransaction.find({ ownerId: token.id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate("workerId", "firstName lastName"); // get worker name

    return new Response(
      JSON.stringify({
        success: true,
        transactions: transactions.map(t => ({
          _id: t._id,
          amount: t.amount,
          type: t.type,
          note: t.note,
          date: t.date || t.createdAt,
          worker: t.workerId ? {
            _id: t.workerId._id,
            firstName: t.workerId.firstName,
            lastName: t.workerId.lastName,
          } : null,
        })),
      }),
      { status: 200 }
    );

  } catch (err) {
    console.error("Error fetching borrow transactions:", err);
    return new Response(
      JSON.stringify({ success: false, message: "Server error" }), 
      { status: 500 }
    );
  }
}
