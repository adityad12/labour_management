import { describe, it, expect, beforeAll } from "vitest";
import bcrypt from "bcryptjs";
import { connect, loginAs, req, makeOwner, makeWorker, json } from "../helpers";
import User from "@/models/user";
import Worker from "@/models/worker";
import { authOptions } from "@/lib/auth";

import * as changePassword from "@/app/api/auth/change-password/route";
import * as resetPassword from "@/app/api/auth/reset-password/route";
import * as forgotPassword from "@/app/api/auth/forgot-password/route";
import * as register from "@/app/api/owner/register/route";
import * as update from "@/app/api/owner/update/route";
import * as me from "@/app/api/owner/me/route";
import * as del from "@/app/api/owner/delete/route";

beforeAll(connect);

const STRONG = "CorrectHorse123";

async function ownerWithPassword(password = STRONG, extra = {}) {
  return makeOwner({ password: await bcrypt.hash(password, 10), ...extra });
}

describe("POST /api/auth/change-password", () => {
  it("changes the password when the current one is right", async () => {
    // Bug on main: the password field is `select: false` and wasn't
    // re-selected, so every user got "You logged in with Google".
    const owner = await ownerWithPassword();
    loginAs(owner._id);
    const { status } = await json(
      await changePassword.POST(
        req("/x", { method: "POST", body: { currentPassword: STRONG, newPassword: "NewPassword4567" } })
      )
    );
    expect(status).toBe(200);
    const saved = await User.findById(owner._id).select("+password");
    expect(await bcrypt.compare("NewPassword4567", saved.password)).toBe(true);
  });

  it("rejects a wrong current password", async () => {
    const owner = await ownerWithPassword();
    loginAs(owner._id);
    const res = await changePassword.POST(
      req("/x", { method: "POST", body: { currentPassword: "nope", newPassword: "NewPassword4567" } })
    );
    expect(res.status).toBe(400);
  });

  it("rejects a weak new password server-side", async () => {
    const owner = await ownerWithPassword();
    loginAs(owner._id);
    const res = await changePassword.POST(
      req("/x", { method: "POST", body: { currentPassword: STRONG, newPassword: "short" } })
    );
    expect(res.status).toBe(400);
  });
});

describe("POST /api/auth/reset-password", () => {
  it("sets the new password and clears the token AND its expiry", async () => {
    // Bug on main: it cleared `resetPasswordExpires` (typo) instead of
    // `resetPasswordExpiry`, and logged the new password to the console.
    const owner = await ownerWithPassword("OldPassword1234", {
      resetPasswordToken: "tok",
      resetPasswordExpiry: new Date(Date.now() + 60_000),
    });
    const res = await resetPassword.POST(req("/x", { method: "POST", body: { token: "tok", newPassword: STRONG } }));
    expect(res.status).toBe(200);
    const saved = await User.findById(owner._id).select("+password");
    expect(await bcrypt.compare(STRONG, saved.password)).toBe(true);
    expect(saved.resetPasswordToken).toBeNull();
    expect(saved.resetPasswordExpiry).toBeNull();
  });

  it("rejects an expired token", async () => {
    await ownerWithPassword("OldPassword1234", {
      resetPasswordToken: "old",
      resetPasswordExpiry: new Date(Date.now() - 1000),
    });
    const res = await resetPassword.POST(req("/x", { method: "POST", body: { token: "old", newPassword: STRONG } }));
    expect(res.status).toBe(400);
  });
});

describe("email addresses are case-insensitive", () => {
  // Regression guard (not a bug on main): Mongoose's `lowercase: true`
  // also lowercases query values, so these already worked. These tests make
  // sure it stays that way.
  it("login works with different capitalisation", async () => {
    await ownerWithPassword(STRONG, { email: "ravi@example.com" });
    // CredentialsProvider keeps our authorize() function on `.options`.
    const authorize = authOptions.providers[0].options.authorize;
    const user = await authorize({ email: "Ravi@Example.com", password: STRONG });
    expect(user?.email).toBe("ravi@example.com");
  });

  it("forgot-password finds the account", async () => {
    await ownerWithPassword(STRONG, { email: "ravi@example.com" });
    const res = await forgotPassword.POST(req("/x", { method: "POST", body: { email: "RAVI@example.com" } }));
    expect(res.status).toBe(200);
  });

  it("register reports a duplicate instead of crashing", async () => {
    await ownerWithPassword(STRONG, { email: "ravi@example.com" });
    const res = await register.POST(
      req("/x", {
        method: "POST",
        body: { firstName: "R", lastName: "K", phone: "9876543210", email: "Ravi@Example.com", password: STRONG },
      })
    );
    expect(res.status).toBe(409);
  });
});

describe("PUT /api/owner/update", () => {
  it("updates profile fields", async () => {
    const owner = await ownerWithPassword();
    loginAs(owner._id);
    const res = await update.PUT(req("/x", { method: "PUT", body: { firstName: "Ravi", organisation: "Green Farm" } }));
    expect(res.status).toBe(200);
    expect(await User.findById(owner._id)).toMatchObject({ firstName: "Ravi", organisation: "Green Farm" });
  });

  it("cannot overwrite an existing password (that needs change-password)", async () => {
    // Bug on main: the password wasn't selected, so `!user.password` was
    // always true and this route silently replaced the password.
    const owner = await ownerWithPassword();
    loginAs(owner._id);
    await update.PUT(req("/x", { method: "PUT", body: { password: "Hijacked12345" } }));
    const saved = await User.findById(owner._id).select("+password");
    expect(await bcrypt.compare(STRONG, saved.password)).toBe(true);
  });

  it("lets a Google user without a password set one, and never returns the hash", async () => {
    const owner = await makeOwner({ password: "" });
    loginAs(owner._id);
    const { status, body } = await json(await update.PUT(req("/x", { method: "PUT", body: { password: STRONG } })));
    expect(status).toBe(200);
    expect(JSON.stringify(body)).not.toMatch(/\$2[aby]\$/);
    const saved = await User.findById(owner._id).select("+password");
    expect(await bcrypt.compare(STRONG, saved.password)).toBe(true);
  });
});

describe("GET /api/owner/me and DELETE /api/owner/delete", () => {
  it("me reports hasPassword without leaking the hash", async () => {
    const owner = await ownerWithPassword();
    loginAs(owner._id);
    const { body } = await json(await me.GET(req("/api/owner/me")));
    expect(body.user.hasPassword).toBe(true);
    expect(body.user.password).toBeUndefined();
  });

  it("delete removes the owner and their workers only", async () => {
    const a = await ownerWithPassword();
    const b = await ownerWithPassword();
    await makeWorker(a);
    const keep = await makeWorker(b);
    loginAs(a._id);
    const res = await del.DELETE(req("/api/owner/delete", { method: "DELETE" }));
    expect(res.status).toBe(200);
    expect(await User.findById(a._id)).toBeNull();
    expect(await Worker.countDocuments()).toBe(1);
    expect(await Worker.findById(keep._id)).not.toBeNull();
  });
});
