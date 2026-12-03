import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import { getOwnerId, unauthorized } from "@/lib/session";
import { isStrongPassword, PASSWORD_HINT } from "@/lib/validation";

export async function PUT(req) {
  const ownerId = await getOwnerId(req);
  if (!ownerId) return unauthorized();

  try {
    await dbConnect();

    // "+password" so we can tell whether one is already set (bug fix: without
    // it this route would overwrite an existing password, no questions asked).
    const user = await User.findById(ownerId).select("+password");
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const { firstName, lastName, organisation, phone, password } = await req.json();

    if (firstName) user.firstName = firstName.trim();
    if (lastName) user.lastName = lastName.trim();
    if (phone) user.phone = phone.trim();
    if (organisation !== undefined) user.organisation = organisation?.trim() || "";

    // Setting a password is only for accounts that don't have one yet
    // (Google sign-ups). Changing one goes through /api/auth/change-password.
    if (!user.password && password && password.trim().length > 0) {
      if (!isStrongPassword(password)) {
        return NextResponse.json({ error: PASSWORD_HINT }, { status: 400 });
      }
      user.password = await bcrypt.hash(password, 10);
    }

    await user.save();

    // Don't send the user document back: it could include the password hash.
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Update error:", err);
    const status = err.name === "ValidationError" ? 400 : 500;
    return NextResponse.json({ error: status === 400 ? err.message : "Server error" }, { status });
  }
}
