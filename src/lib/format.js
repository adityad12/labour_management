// src/lib/format.js — display formatting shared by pages.
import { IST } from "@/lib/dates";

/** ₹1,23,456 — Indian digit grouping. Rounds to at most 2 decimals. */
export function formatINR(amount) {
  const n = Number(amount) || 0;
  return `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

/** "3 Dec 2026, 2:15 pm" in IST. */
export function formatDateTime(date) {
  return new Date(date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: IST });
}

/** "Thursday, 3 December 2026" in IST. */
export function formatLongDate(date = new Date()) {
  return new Date(date).toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: IST,
  });
}

/** "YYYY-MM-DD" -> "DD-MM-YYYY" */
export function isoToDisplay(iso) {
  const [yyyy, mm, dd] = String(iso).split("-");
  return `${dd}-${mm}-${yyyy}`;
}
