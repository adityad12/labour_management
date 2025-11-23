"use client";

import { useEffect } from "react";
import toast from "react-hot-toast";

function toISODate(d) {
  const date = new Date(d);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default function AttendanceCheck() {
  useEffect(() => {
    async function check() {
      // Last 5 days (excluding today)
      const lastFive = [...Array(5)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (i + 1));
        return toISODate(d);
      });

      const oldest = lastFive[4];

      // Fetch summary for the oldest day
      const res = await fetch(
        `/api/workers/attendance/unmarked?date=${oldest}`,
        { credentials: "include" }
      );

      const data = await res.json();
      if (!data.success) return;

      const marked = data.markedWorkers.length;
      const unmarked = data.unmarkedWorkers.length;
      const total = marked + unmarked;

      if (total > 0 && marked < total) {
        toast.error(`⚠️ Pending attendance for ${oldest}`);
      }
    }

    check();
  }, []);

  return null;
}
