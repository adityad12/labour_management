import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";

const secret = process.env.NEXTAUTH_SECRET;

export async function GET(req) {
  try {
    const token = await getToken({ req, secret });
    if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await dbConnect();

    // Fetch user WITHOUT sending password to frontend
    const user = await User.findById(token.id).select("+password"); // include password for virtual
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Return user fields + hasPassword only
    const userResponse = {
      firstName: user.firstName,
      lastName: user.lastName,
      organisation: user.organisation,
      phone: user.phone,
      email: user.email,
      hasPassword: !!user.password, // true if password exists
    };

    return NextResponse.json({ user: userResponse });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
