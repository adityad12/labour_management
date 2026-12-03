// src/lib/session.js
// The single place API routes find out *who* is calling.
import { getToken } from "next-auth/jwt";
import { NextResponse } from "next/server";
import mongoose from "mongoose";
import Worker from "@/models/worker";
/**
 * Returns the logged-in owner's database id, or null if not logged in.
 *
 * `token.id` is our own User._id, set in the jwt callback in lib/auth.js.
 * We deliberately do NOT fall back to `token.sub`: for Google logins `sub`
 * is Google's account id, which would match nothing in our collections.
 */
export async function getOwnerId(req) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return token?.id ?? null;
}

export function unauthorized() {
  return NextResponse.json(
    { success: false, error: "Unauthorized", message: "Unauthorized" },
    { status: 401 }
  );
}

export function workerNotFound() {
  return NextResponse.json(
    { success: false, error: "Worker not found", message: "Worker not found" },
    { status: 404 }
  );
}

/**
 * Loads a worker only if it belongs to this owner.
 * Returns null for malformed ids, missing workers and other owners' workers
 * alike, so callers can't tell the difference (no data leak).
 */
export async function findOwnedWorker(ownerId, workerId) {
  if (!ownerId || !mongoose.Types.ObjectId.isValid(workerId)) return null;
  return Worker.findOne({ _id: workerId, OwnerId: ownerId });
}
