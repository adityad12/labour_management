// Shared helpers for API integration tests.
import mongoose from "mongoose";
import dbConnect from "@/lib/dbConnect";
import User from "@/models/user";
import Worker from "@/models/worker";

export async function connect() {
  await dbConnect();
  // Wipe once on connect too (the beforeEach wipe only runs once connected).
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
}

export function loginAs(ownerId) {
  globalThis.__testOwnerId = ownerId ? String(ownerId) : null;
}

export function logout() {
  globalThis.__testOwnerId = null;
}

/** Build a Request like the one Next.js hands to a route handler. */
export function req(path, { method = "GET", body } = {}) {
  return new Request(`http://localhost:3000${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
}

/** Next 15+ passes dynamic route params as a Promise. */
export function params(obj) {
  return { params: Promise.resolve(obj) };
}

let counter = 0;
export async function makeOwner(overrides = {}) {
  counter += 1;
  return User.create({
    firstName: "Owner",
    lastName: String(counter),
    email: `owner${counter}_${Date.now()}@example.com`,
    isVerified: true,
    ...overrides,
  });
}

export async function makeWorker(owner, overrides = {}) {
  return Worker.create({
    OwnerId: String(owner._id),
    firstName: "Ramesh",
    lastName: "Kumar",
    wageType: "daily",
    wageAmount: 500,
    ...overrides,
  });
}

export async function json(res) {
  return { status: res.status, body: await res.json() };
}
