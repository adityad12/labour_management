import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import bcrypt from "bcryptjs";

const secret = process.env.NEXTAUTH_SECRET;

export async function PUT(req) {
  try {
    const token = await getToken({ req, secret });
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();
    const user = await User.findById(token.id);
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const body = await req.json();
    const { firstName, lastName, organisation, phone, password } = body;

    // update allowed fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (organisation) user.organisation = organisation;
    if (phone) user.phone = phone;

    // password: only allow if not set yet
    if (!user.password || user.password === "") {
      if (password && password.trim().length > 0) {
        const hashed = await bcrypt.hash(password, 10);
        user.password = hashed;
      }
    }

    await user.save();
    return NextResponse.json({ success: true, user });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
