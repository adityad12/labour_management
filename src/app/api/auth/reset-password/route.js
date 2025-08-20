import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import User from "@/models/user";
import dbConnect from "@/lib/dbConnect";
import crypto from "crypto";

export async function POST(req) {
  try {
    await dbConnect();

    const { token, newPassword } = await req.json();
    console.log("API received:", { token, newPassword });

    if (!token || !newPassword) {
      return NextResponse.json(
        { success: false, message: "Invalid request" },
        { status: 400 }
      );
    }

    // Find user with valid reset token
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpiry: { $gt: Date.now() }, // not expired
    });

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired token" },
        { status: 400 }
      );
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update user password and clear reset fields
    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    return NextResponse.json({ success: true, message: "Password reset successful" });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}
