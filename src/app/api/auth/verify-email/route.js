import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    await dbConnect();

    const { token } = await req.json();

    if (!token) {
      return NextResponse.json({ success: false, message: "Invalid verification link" }, { status: 400 });
    }

    const user = await User.findOne({ verificationToken: token });

    if (!user) {
      return NextResponse.json({ success: false, message: "Invalid token" }, { status: 400 });
    }

    if (Date.now() > user.verificationExpiry) {
      return NextResponse.json({ 
        success: false, 
        message: "Verification link expired. Please request a new link.",
        email: user.email
      }, { status: 400 });
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationExpiry = undefined;
    await user.save();

    return NextResponse.json({ success: true, message: "Email verified successfully" });

  } catch (err) {
    console.error("Verify email error:", err);
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
  