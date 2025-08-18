// src/app/api/archive/worker/[id]/route.js
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import ArchivedWorker from "@/models/archivedWorker"; // ✅ use archivedWorker

const secret = process.env.NEXTAUTH_SECRET;

export async function DELETE(req, { params }) {
  try {
    await dbConnect();

    const token = await getToken({
      req,
      secret,
      secureCookie: process.env.NODE_ENV === "production",
    });

    if (!token?.sub) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    // Ensure the archived worker belongs to the logged-in owner
    const worker = await ArchivedWorker.findOne({
      _id: id,
      OwnerId: token.sub,
    });

    if (!worker) {
      return NextResponse.json(
        { success: false, error: "Archived worker not found" },
        { status: 404 }
      );
    }

    await ArchivedWorker.deleteOne({ _id: id });

    return NextResponse.json({ success: true, message: "Worker deleted" });
  } catch (err) {
    console.error("DELETE ArchivedWorker Error:", err);
    return NextResponse.json(
      { success: false, error: "Server error: " + err.message },
      { status: 500 }
    );
  }
}
