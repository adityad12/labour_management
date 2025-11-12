import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import bcrypt from "bcryptjs";

const secret = process.env.NEXTAUTH_SECRET;

export async function PUT(req) {
  try {
    // ✅ Verify token
    const token = await getToken({ req, secret });
    if (!token)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // ✅ Connect to database
    await dbConnect();

    // ✅ Find user by token ID
    const user = await User.findById(token.id);
    if (!user)
      return NextResponse.json({ error: "User not found" }, { status: 404 });

    // ✅ Parse incoming data
    const body = await req.json();
    const { firstName, lastName, organisation, phone, password } = body;

    // ✅ Update allowed fields
    if (firstName) user.firstName = firstName.trim();
    if (lastName) user.lastName = lastName.trim();
    if (phone) user.phone = phone.trim();

    // ✅ Make organisation optional (can be cleared)
    if (organisation !== undefined) {
      user.organisation = organisation?.trim() || null;
    }

    // ✅ Handle password only if not set yet
    if (!user.password || user.password === "") {
      if (password && password.trim().length > 0) {
        const hashed = await bcrypt.hash(password, 10);
        user.password = hashed;
      }
    }

    // ✅ Save updated user
    await user.save();

    return NextResponse.json({ success: true, user });
  } catch (err) {
    console.error("Update error:", err);
    return NextResponse.json(
      { error: "Server error: " + err.message },
      { status: 500 }
    );
  }
}
