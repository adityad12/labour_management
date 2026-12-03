// src/app/api/owner/resend-verification/route.js
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import { NextResponse } from "next/server";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { normalizeEmail } from "@/lib/validation";

export async function POST(req) {
  try {
    await dbConnect();

    const { email: rawEmail } = await req.json();
    const email = normalizeEmail(rawEmail);

    if (!email) {
      return NextResponse.json(
        { success: false, message: "Email is required" },
        { status: 400 }
      );
    }

    const user = await User.findOne({ email });

    if (!user) {
      return NextResponse.json(
        { success: false, message: "No account found with this email" },
        { status: 404 }
      );
    }

    if (user.isVerified) {
      return NextResponse.json(
        { success: false, message: "Email is already verified" },
        { status: 400 }
      );
    }

    // Generate new token + expiry
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpiry = Date.now() + 3600000; // 1 hour

    user.verificationToken = verificationToken;
    user.verificationExpiry = verificationExpiry;
    await user.save();

    // Send verification email
    const verificationLink = `${process.env.NEXTAUTH_URL}/owner/verify-email?token=${verificationToken}`;

    const transporter = nodemailer.createTransport({
      service: "Gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: `"Attendance App" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Email Verification",
      html: `
        <p>Please verify your email by clicking the link below:</p>
        <a href="${verificationLink}" target="_blank">${verificationLink}</a>
        <p>This link is valid for 1 hour.</p>
      `,
    });

    return NextResponse.json({
      success: true,
      message: "Verification email sent. Please check your inbox.",
    });
  } catch (err) {
    console.error("Resend verification error:", err);
    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}
