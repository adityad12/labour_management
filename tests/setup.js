// Runs before every test file.
import { vi, beforeEach, afterAll } from "vitest";
import mongoose from "mongoose";

// --- 1. Point the app at a throwaway LOCAL database -------------------------
// Must happen before anything imports src/lib/dbConnect.js, which reads
// MONGODB_URI when it is first loaded.
process.env.MONGODB_URI =
  process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017/farmeasy_test";
process.env.NEXTAUTH_SECRET = "test-secret";
process.env.NEXTAUTH_URL = "http://localhost:3000";

// Safety guard: the real .env points at MongoDB Atlas. Tests wipe the
// database, so refuse to run against anything that isn't on this machine.
if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(process.env.MONGODB_URI)) {
  throw new Error(
    `Refusing to run tests against a non-local database: ${process.env.MONGODB_URI}`
  );
}

// --- 2. Fake login --------------------------------------------------------
// Routes ask `getOwnerId(req)` who is calling. Tests decide the answer with
// `loginAs(id)` / `logout()` from tests/helpers.js.
vi.mock("@/lib/session", async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    getOwnerId: async () => globalThis.__testOwnerId ?? null,
  };
});

// No real emails from tests.
vi.mock("nodemailer", () => {
  const sendMail = vi.fn(async () => ({ messageId: "test" }));
  return { default: { createTransport: () => ({ sendMail }) }, __sendMail: sendMail };
});

// --- 3. Clean slate before each test ---------------------------------------
beforeEach(async () => {
  globalThis.__testOwnerId = null;
  if (mongoose.connection.readyState === 1) {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState === 1) await mongoose.disconnect();
  if (global.mongoose) global.mongoose = { conn: null, promise: null };
});
