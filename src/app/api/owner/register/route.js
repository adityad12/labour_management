import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import crypto from "crypto";
import nodemailer from "nodemailer";

export async function POST(req) {
  try {
    await dbConnect();

    const { firstName, lastName, organisation, phone, email, password } = await req.json();

    if (!firstName || !lastName || !phone || !email || !password) {
      return NextResponse.json(
        { message: "Missing required fields" },
        { status: 400 }
      );
    }

    // Check email
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return NextResponse.json(
        { message: "User already exists" },
        { status: 409 }
      );
    }

    // Check phone
    const existingPhone = await User.findOne({ phone });
    if (existingPhone) {
      return NextResponse.json(
        { message: "Phone number already registered" },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await hash(password, 10);

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpiry = Date.now() + 3600000; // 1 hour

    // Create user
    const newUser = await User.create({
      firstName,
      lastName,
      organisation,
      phone,
      email,
      password: hashedPassword,
      isVerified: false,
      verificationToken,
      verificationExpiry,
    });

    // Verification link
    const verifyLink = `${process.env.NEXTAUTH_URL}/owner/verify-email?token=${verificationToken}`;

    // Setup email transport
    const transporter = nodemailer.createTransport({
      service: "Gmail", // or "SMTP" if using custom
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // Send email
    await transporter.sendMail({
      from: `"Attendance App" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: "Verify your email",
      html: `
        <h2>Hello ${firstName},</h2>
        <p>Thanks for registering! Please verify your email by clicking the link below:</p>
        <a href="${verifyLink}" target="_blank">${verifyLink}</a>
        <p>This link will expire in 1 hour.</p>
      `,
    });

    return NextResponse.json(
      { message: "User registered successfully. Verification email sent!", userId: newUser._id.toString() },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { message: "Server error: " + error.message },
      { status: 500 }
    );
  }
}
