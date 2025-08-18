"use client";
import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { RadialBarChart, RadialBar, PolarAngleAxis  } from "recharts";

export default function WorkerPage() {
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewType, setViewType] = useState("weekly"); 
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const id = pathname.split("/").pop();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/");
  }, [status, router]);

  useEffect(() => {
    if (status === "authenticated" && id) {
      async function fetchWorker() {
        try {
          const res = await fetch(`/api/workers/attendance/${id}`, {
            method: "GET",
            credentials: "include",
          });
          const data = await res.json();
          if (data.success) setWorker(data.worker);
          else setError("Worker not found");
        } catch (err) {
          setError(err.message || "Something went wrong");
        } finally {
          setLoading(false);
        }
      }
      fetchWorker();
    }
  }, [status, id]);

  console.log(worker)

  if (loading) return <p>Loading worker...</p>;
  if (error) return <p className="text-red-600">{error}</p>;
  if (!worker) return <p>No worker found.</p>;

  // Map attendance to calendar tiles
 const isSameDay = (d1, d2) =>
  d1.getFullYear() === d2.getFullYear() &&
  d1.getMonth() === d2.getMonth() &&
  d1.getDate() === d2.getDate();

const getTileClassName = ({ date, view }) => {
  if (view !== "month" || !worker?.attendance?.length) return "";

  const record = worker.attendance.find((a) =>
    isSameDay(new Date(a.date), date)
  );

  if (!record) return "";

  switch (record.status) {
    case "present": return "att-present";
    case "half":    return "att-half";
    case "absent":  return "att-absent";
    default:        return "";
  }
};


const getAttendanceData = () => {
  if (!worker?.attendance) return { score: 0, total: 0 };

  const today = new Date();
  let start, end;

  if (viewType === "weekly") {
    // Monday → Sunday
    start = new Date(today);
    start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    end = new Date(start);
    end.setDate(start.getDate() + 6);
  } 
  else if (viewType === "monthly") {
    // 1st → last day of current month
    start = new Date(today.getFullYear(), today.getMonth(), 1);
    end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  } 
  else {
    // fallback = weekly
    start = new Date(today);
    start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    end = new Date(start);
    end.setDate(start.getDate() + 6);
  }

  let score = 0;
  let total = 0;

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const record = worker.attendance.find((a) => isSameDay(new Date(a.date), d));
    if (!record) continue; // not marked → not counted

    total++;
    if (record.status === "present") score += 1;
    else if (record.status === "half") score += 0.5;
  }

  return { score, total };
};


const { score, total } = getAttendanceData();
const percentage = total > 0 ? (score / total) * 100 : 0;

const data = [
  {
    name: `${viewType} Progress`,
    value: percentage,
    fill: "#22c55e",
  },
];


   return (
    <div className="p-6">
      <h1 className="text-2xl text-black font-bold mb-4">
        {worker.firstName} {worker.lastName}
      </h1>
      <p className="text-black">Phone: {worker.phone}</p>
      <p className="text-black mb-4">
        Wage:{" "}
        {worker.wageType === "daily"
          ? `₹${worker.wageAmount}/day`
          : `₹${worker.wageAmount}/month`}
      </p>

      {/* Calendar + Progress Circle */}
      <div className="bg-white shadow-md p-4 rounded-lg flex flex-col md:flex-row gap-6">
        {/* Calendar */}
        <div className="flex-1">
          <h2 className="text-xl text-black font-semibold mb-2">
            Attendance Calendar
          </h2>
          <Calendar
            tileClassName={getTileClassName}
            className="border-none"
            showNeighboringMonth={false}
            minDetail="decade"
            maxDetail="month"
            defaultView="month"
          />
          <div className="mt-4 flex flex-wrap gap-4 text-black text-sm">
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 bg-green-500 rounded-full"></span>{" "}
              Present
            </span>
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 bg-yellow-500 rounded-full"></span> Half
            </span>
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 bg-red-500 rounded-full"></span> Absent
            </span>
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 bg-gray-300 rounded-full"></span> Not
              Marked
            </span>
          </div>
        </div>

        {/* Progress Circle */}
        <div className="flex-1 flex flex-col items-center justify-center">
          <h2 className="text-xl text-black font-semibold mb-2">
            {viewType === "weekly" ? "Weekly Attendance" : "Monthly Attendance"}
          </h2>

          {/* Toggle Buttons */}
          <div className="flex gap-2 mb-4">
            <button
              className={`px-3 py-1 rounded ${
                viewType === "weekly"
                  ? "bg-blue-500 text-white"
                  : "bg-gray-200 text-black"
              }`}
              onClick={() => setViewType("weekly")}
            >
              Weekly
            </button>
            <button
              className={`px-3 py-1 rounded ${
                viewType === "monthly"
                  ? "bg-blue-500 text-white"
                  : "bg-gray-200 text-black"
              }`}
              onClick={() => setViewType("monthly")}
            >
              Monthly
            </button>
          </div>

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
            />
          </RadialBarChart>
          <p className="text-black mt-2 font-semibold">
            {score}/{total} Days
          </p>
        </div>
      </div>
    </div>
  );
}