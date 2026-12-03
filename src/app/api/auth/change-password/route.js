// src/app/api/auth/change-password/route.js
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import { getOwnerId, unauthorized } from "@/lib/session";
import { isStrongPassword, PASSWORD_HINT } from "@/lib/validation";

export async function POST(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    const { currentPassword, newPassword } = await req.json();
    if (!currentPassword || !newPassword) {
      return NextResponse.json({ success: false, message: "Missing fields" }, { status: 400 });
    }
    if (!isStrongPassword(newPassword)) {
      return NextResponse.json({ success: false, message: PASSWORD_HINT }, { status: 400 });
    }

    // Bug fix: `password` has `select: false` in the schema, so without
    // "+password" it was always undefined and every user was told
    // "You logged in with Google".
    const user = await User.findById(ownerId).select("+password");
    if (!user) {
      return NextResponse.json({ success: false, message: "User not found" }, { status: 404 });
    }

    if (!user.password) {
      return NextResponse.json(
        { success: false, message: "You logged in with Google. Please set a password first." },
        { status: 400 }
      );
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return NextResponse.json({ success: false, message: "Incorrect current password" }, { status: 400 });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return NextResponse.json({ success: true, message: "Password updated successfully" });
  } catch (err) {
    console.error("Change password error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
