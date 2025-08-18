"use client";

import { RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";

// Helper to get Monday of the current week
function getMonday(d) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day; // Sunday = 0, Monday = 1
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

// Filter attendance for the current week (Monday → Sunday)
function getWeeklyAttendance(attendance = []) {
  const today = new Date();
  const monday = getMonday(today);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  let present = 0,
    half = 0,
    absent = 0;

  attendance.forEach((a) => {
    const date = new Date(a.date); // assuming attendance has a `date` field
    if (date >= monday && date <= sunday) {
      if (a.status === "present") present++;
      else if (a.status === "half") half++;
      else if (a.status === "absent") absent++;
    }
  });

  const total = present + half + absent;
  return { present, half, absent, total };
}

export default function WeeklyAttendanceChart({ worker }) {
  const { present, half, absent, total } = getWeeklyAttendance(
    worker.attendance || []
  );

  const score = present + half * 0.5;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  const data = [
    {
      name: "Attendance",
      value: percentage,
      fill: "#22c55e",
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center">
      <h2 className="text-lg text-black font-semibold mb-2">
        {worker.firstName} {worker.lastName}
      </h2>

      <RadialBarChart
        width={200}
        height={200}
        cx="50%"
        cy="50%"
        innerRadius="80%"
        outerRadius="100%"
        barSize={20}
        data={data}
        startAngle={90}
        endAngle={-270}
      >
        <PolarAngleAxis
          type="number"
          domain={[0, 100]}
          angleAxisId={0}
          tick={false}
        />
        <RadialBar
          background
          clockWise
          dataKey="value"
          cornerRadius={10}
          fill="#22c55e"
        />
      </RadialBarChart>

      <p className="text-black mt-2 font-semibold">
        {score}/{total} Days
      </p>
    </div>
  );
}
