"use client";

import { RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";

// Updated util inside this file (or import from utils)
function getWeeklyAttendance(attendance = []) {
  let present = 0,
    half = 0,
    absent = 0;

  attendance.forEach((a) => {
    if (a.status === "present") present++;
    else if (a.status === "half") half++;
    else if (a.status === "absent") absent++;
  });

  return { present, half, absent, total: attendance.length };
}

export default function WeeklyAttendanceChart({ worker }) {
  const { present, half, absent, total } = getWeeklyAttendance(
    worker.attendance || []
  );

  // Score: present = 1, half = 0.5
  const score = present + half * 0.5;

  // Prevent divide by zero
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  const data = [
    {
      name: "Attendance",
      value: percentage,
      fill: "#22c55e", // green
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
