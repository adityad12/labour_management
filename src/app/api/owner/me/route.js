import { NextResponse } from "next/server";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import { getOwnerId, unauthorized } from "@/lib/session";

export async function GET(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    // Password is selected only to compute hasPassword; it is never returned.
    const user = await User.findById(ownerId).select("+password");
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    return NextResponse.json({
      user: {
        firstName: user.firstName,
        lastName: user.lastName,
        organisation: user.organisation,
        phone: user.phone,
        email: user.email,
        hasPassword: !!user.password,
      },
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
