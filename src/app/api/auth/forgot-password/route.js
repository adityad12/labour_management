import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { normalizeEmail } from "@/lib/validation";

export async function POST(req) {
  try {
    const { email: rawEmail } = await req.json();
    const email = normalizeEmail(rawEmail);
    await dbConnect();

    if (!email) {
      return Response.json({ success: false, message: "Email is required" }, { status: 400 });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return Response.json({ success: false, message: "No account found with this email" }, { status: 404 });
    }

    // Generate token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetTokenExpiry = Date.now() + 3600000; // 1 hour

    // Save token + expiry in DB
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpiry = resetTokenExpiry;
    await user.save();

    // Create reset link
    const resetLink = `${process.env.NEXTAUTH_URL}/owner/reset-password?token=${resetToken}`;

    // Send Email
    const transporter = nodemailer.createTransport({
      service: "Gmail",
      auth: {
        user: process.env.EMAIL_USER, // your email
        pass: process.env.EMAIL_PASS, // your password / app password
      },
    });

    await transporter.sendMail({
      from: `"Attendance App" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Password Reset Request",
      html: `
        <p>You requested to reset your password.</p>
        <p>Click below link to reset:</p>
        <a href="${resetLink}" target="_blank">${resetLink}</a>
        <p>This link is valid for 1 hour.</p>
      `,
    });

    return Response.json({
      success: true,
      message: "Password reset link sent to your email",
    });
  } catch (err) {
    console.error("Forgot password error:", err);
    return Response.json({ success: false, message: "Server error" }, { status: 500 });
  }
}
