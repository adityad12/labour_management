// src/lib/attendanceStats.js — pure helpers for attendance charts.

// Monday 00:00 of the week containing d (local time).
function getMonday(d) {
  const date = new Date(d);
  const day = date.getDay();
  date.setDate(date.getDate() + (day === 0 ? -6 : 1 - day));
  date.setHours(0, 0, 0, 0);
  return date;
}

/** "YYYY-MM-DD" of this week's Monday (local time), for ?from= queries. */
export function mondayISO(now = new Date()) {
  const m = getMonday(now);
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}-${String(m.getDate()).padStart(2, "0")}`;
}

/** Count this week's (Mon -> Sun) attendance records. */
export function getWeeklyAttendance(attendance = [], now = new Date()) {
  const monday = getMonday(now);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  let present = 0, half = 0, absent = 0;
  for (const a of attendance) {
    const date = new Date(a.date);
    if (date < monday || date > sunday) continue;
    if (a.status === "present") present++;
    else if (a.status === "half") half++;
    else if (a.status === "absent") absent++;
  }
  return { present, half, absent, total: present + half + absent };
}
