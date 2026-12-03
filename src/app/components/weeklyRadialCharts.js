"use client";
// One row of the weekly attendance summary: name, a thin bar, "x/y days".
// (Was a large radial chart per worker; same numbers, less visual weight.)

import { Progress } from "@/app/components/ui";
import { getWeeklyAttendance } from "@/lib/attendanceStats";

export default function WeeklyAttendanceChart({ worker }) {
  const { present, half, total } = getWeeklyAttendance(worker.attendance || []);
  const score = present + half * 0.5;
  const ratio = total > 0 ? score / total : 0;

  return (
    <li className="flex items-center gap-4 px-4 py-3">
      <span className="w-40 truncate text-sm text-ink sm:w-56">
        {worker.firstName} {worker.lastName}
      </span>
      <Progress className="flex-1" value={ratio} tone="good" />
      <span className="w-24 text-right text-xs tabular-nums text-muted">
        {score}/{total} Days · {Math.round(ratio * 100)}%
      </span>
    </li>
  );
}
