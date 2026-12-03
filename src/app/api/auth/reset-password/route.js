import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import User from "@/models/user";
import dbConnect from "@/lib/dbConnect";
import { isStrongPassword, PASSWORD_HINT } from "@/lib/validation";

export async function POST(req) {
  try {
    await dbConnect();

    // Bug fix: removed a console.log that printed the new password.
    const { token, newPassword } = await req.json();

    if (!token || !newPassword) {
      return NextResponse.json({ success: false, message: "Invalid request" }, { status: 400 });
    }
    if (!isStrongPassword(newPassword)) {
      return NextResponse.json({ success: false, message: PASSWORD_HINT }, { status: 400 });
    }

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpiry: { $gt: Date.now() }, // not expired
    });

    if (!user) {
      return NextResponse.json({ success: false, message: "Invalid or expired token" }, { status: 400 });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    // Bug fix: this cleared `resetPasswordExpires` (not a schema field), so
    // the real expiry was never cleared.
    user.resetPasswordToken = null;
    user.resetPasswordExpiry = null;
    await user.save();

    return NextResponse.json({ success: true, message: "Password reset successful" });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
