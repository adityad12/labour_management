// src/lib/dates.js
// All "which day is it?" logic, pinned to India Standard Time.
// The app is used in India only, so a day always means an IST calendar day,
// no matter which timezone the server (e.g. Vercel = UTC) runs in.

export const IST = "Asia/Kolkata";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** "YYYY-MM-DD" for the IST calendar day containing `date` (default: now). */
export function istDateString(date = new Date()) {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(date));
}

export function isISODay(value) {
  return typeof value === "string" && ISO_DAY.test(value);
}

/**
 * Real UTC instants for the start and end of an IST day.
 * IST is a fixed UTC+05:30 (no daylight saving), so this is exact.
 */
export function istDayRange(dateISO) {
  const start = new Date(`${dateISO}T00:00:00.000+05:30`);
  const end = new Date(`${dateISO}T23:59:59.999+05:30`);
  return { start, end };
}

/** Midday IST on the given day: a safe timestamp for "attendance for that day". */
export function istNoon(dateISO) {
  return new Date(`${dateISO}T12:00:00.000+05:30`);
}

/**
 * Query filter for "this field falls on the IST day":
 *   Attendance.find({ workerId, date: istDayFilter("2026-12-03") })
 *
 * Why a range and not `$dateToString`: a range ($gte/$lte) on a plain field
 * can use an index, so MongoDB jumps straight to the matching documents.
 * The old `$expr: { $dateToString(...) }` form had to compute a string for
 * EVERY document first, so no index could help it. Same result, because
 * IST is a fixed +05:30 (no daylight saving).
 */
export function istDayFilter(dateISO) {
  const { start, end } = istDayRange(dateISO);
  return { $gte: start, $lte: end };
}
