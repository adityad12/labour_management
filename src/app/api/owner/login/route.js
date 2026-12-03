// src/app/api/owner/login/route.js
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import { normalizeEmail } from "@/lib/validation";

export async function POST(req) {
  try {
    await dbConnect();

    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Missing email or password" },
        { status: 400 }
      );
    }

    // Not used by the app (login goes through next-auth); see docs/TICKETS.md.
    // Bug fix: select the hidden password field and match email lowercase;
    // without "+password" bcrypt.compare threw and this always returned 500.
    const owner = await User.findOne({ email: normalizeEmail(email) }).select("+password");

    if (!owner || !owner.password) {
      return NextResponse.json(
        { success: false, error: "Owner not found" },
        { status: 404 }
      );
    }

    const isMatch = await bcrypt.compare(password, owner.password);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, error: "Incorrect password" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      ownerId: owner._id.toString(),
      name: `${owner.firstName} ${owner.lastName}`,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Server error: " + error.message },
      { status: 500 }
    );
  }
}
