import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import crypto from "crypto";
import nodemailer from "nodemailer";
import {
  normalizeEmail,
  cleanPhone,
  isStrongPassword,
  PASSWORD_HINT,
  EMAIL_REGEX,
  INDIAN_PHONE_REGEX,
} from "@/lib/validation";

export async function POST(req) {
  try {
    await dbConnect();

    const { firstName, lastName, organisation, phone, email, password } = await req.json();

    // ✅ Basic required fields (organisation is optional)
    if (!firstName || !lastName || !phone || !email || !password) {
      return NextResponse.json(
        { message: "Missing required fields" },
        { status: 400 }
      );
    }

    // ✅ Trim and clean values. (Mongoose's `lowercase: true` already
    // lowercases email in queries; normalizing here just makes it explicit.)
    // Server-side checks below mirror the register form's checks.
    const trimmedEmail = normalizeEmail(email);
    const trimmedPhone = cleanPhone(phone);
    const orgValue = organisation?.trim() || "";

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      return NextResponse.json({ message: "Please enter a valid email address." }, { status: 400 });
    }
    if (!INDIAN_PHONE_REGEX.test(trimmedPhone)) {
      return NextResponse.json({ message: "Enter a valid Indian Phone Number" }, { status: 400 });
    }
    if (!isStrongPassword(password)) {
      return NextResponse.json({ message: PASSWORD_HINT }, { status: 400 });
    }

    // ✅ Check if email already exists
    const existingEmail = await User.findOne({ email: trimmedEmail });
    if (existingEmail) {
      return NextResponse.json(
        { message: "User already exists" },
        { status: 409 }
      );
    }

    // ✅ Check if phone already exists
    const existingPhone = await User.findOne({ phone: trimmedPhone });
    if (existingPhone) {
      return NextResponse.json(
        { message: "Phone number already registered" },
        { status: 409 }
      );
    }

    // ✅ Hash password securely
    const hashedPassword = await hash(password, 10);

    // ✅ Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpiry = Date.now() + 3600000; // 1 hour

    // ✅ Create new user
    const newUser = await User.create({
      firstName,
      lastName,
      organisation: orgValue, // <-- optional field stored as null if empty
      phone: trimmedPhone,
      email: trimmedEmail,
      password: hashedPassword,
      isVerified: false,
      verificationToken,
      verificationExpiry,
    });

    // ✅ Email verification link
    const verifyLink = `${process.env.NEXTAUTH_URL}/owner/verify-email?token=${verificationToken}`;

    // ✅ Setup nodemailer transport
    const transporter = nodemailer.createTransport({
      service: "Gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // ✅ Send verification email
    await transporter.sendMail({
      from: `"Attendance App" <${process.env.EMAIL_USER}>`,
      to: trimmedEmail,
      subject: "Verify your email address",
      html: `
        <h2>Hello ${firstName},</h2>
        <p>Thanks for registering! Please verify your email by clicking the link below:</p>
        <p><a href="${verifyLink}" target="_blank" style="color:blue; text-decoration:underline;">Verify My Email</a></p>
        <p>This link will expire in 1 hour.</p>
      `,
    });

    return NextResponse.json(
      {
        message:
          "User registered successfully. Verification email sent!",
        userId: newUser._id.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json({ message: "Server error" }, { status: 500 });
  }
}
