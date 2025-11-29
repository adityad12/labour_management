import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";

export async function POST(req) {
  const { userId, token } = await req.json();
  await dbConnect();

  await User.findByIdAndUpdate(userId, { fcmToken: token });
  return NextResponse.json({ success: true });
}
