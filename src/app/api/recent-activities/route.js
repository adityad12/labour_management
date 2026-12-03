import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import { getOwnerId, unauthorized } from "@/lib/session";
import { getRecentActivities } from "@/lib/recentActivities";

// Same response as before; the logic now lives in src/lib/recentActivities.js
// (shared with /api/dashboard) and runs its three queries in parallel.
export async function GET(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();
    const limit = parseInt(new URL(req.url).searchParams.get("limit")) || 5;
    return NextResponse.json(await getRecentActivities(ownerId, limit));
  } catch (err) {
    console.error("Error fetching recent activities:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
