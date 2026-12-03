// src/lib/validation.js — input rules shared by forms (client) and API routes (server).

// At least 12 characters, with one lowercase, one uppercase and one digit.
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,}$/;
export const PASSWORD_HINT =
  "Password must be at least 12 characters, include 1 uppercase, 1 lowercase, and 1 number";

// Indian mobile numbers: 10 digits starting with 6-9.
export const INDIAN_PHONE_REGEX = /^[6-9]\d{9}$/;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isStrongPassword(pw) {
  return typeof pw === "string" && PASSWORD_REGEX.test(pw);
}

/** Emails are stored lowercase (see models/user.js), so always look them up that way. */
export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

/** Strip spaces from a phone number the user typed. */
export function cleanPhone(phone) {
  return String(phone || "").replace(/\s+/g, "");
}
