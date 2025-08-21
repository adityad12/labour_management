"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import WeeklyAttendanceChart from "@/app/components/weeklyRadialCharts";

export default function AttendancePage() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState({}); // workerId -> status
  const [showCards, setShowCards] = useState(false);
  const [workersAttendance, setWorkersAttendance] = useState([]);

  const today = new Date();
  const formattedDate = today.toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // --- Fetch all workers + today's attendance
  useEffect(() => {
    async function fetchData() {
      try {
        const [workersRes, attendanceRes] = await Promise.all([
          fetch("/api/workers", { credentials: "include" }),
          fetch("/api/attendance/today", { credentials: "include" }),
        ]);

        const dataWorkers = await workersRes.json();
        const dataAttendance = await attendanceRes.json();

        if (dataWorkers.success && dataWorkers.workers) {
          const attendanceMap = {};

          // Init all as "Not Marked Yet"
          dataWorkers.workers.forEach((worker) => {
            attendanceMap[worker._id] = "Not Marked Yet";
          });

          // Override with today's attendance if available
          if (dataAttendance.success && dataAttendance.attendance) {
            dataAttendance.attendance.forEach((a) => {
              attendanceMap[a.workerId] = a.status;
            });
          }

          setWorkers(dataWorkers.workers);
          setAttendance(attendanceMap);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [formattedDate]);

  // --- Fetch weekly attendance for all workers (charts)
  const fetchWorkersAttendance = async () => {
    try {
      const res = await fetch("/api/workers/attendance/all-workers", {
        credentials: "include",
      });
      const data = await res.json();
      setWorkersAttendance(data);
    } catch (err) {
      console.error("Error fetching attendance:", err);
    }
  };

  useEffect(() => {
    fetchWorkersAttendance();
  }, []);

  // --- Mark attendance
  const markAttendance = async (id, status) => {
    setAttendance((prev) => ({ ...prev, [id]: "Updating..." }));

    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerId: id, status, remarks: "" }),
        credentials: "include",
      });

      const data = await res.json();

      if (!data.success) {
        console.error("Failed:", data.message);
        setAttendance((prev) => {
          const copy = { ...prev };
          copy[id] = "Not Marked Yet";
          return copy;
        });
        return;
      }

      // ✅ Update UI for that worker
      setAttendance((prev) => ({
        ...prev,
        [id]: status,
      }));

      // ✅ Re-fetch weekly attendance (update radial chart)
      fetchWorkersAttendance();
    } catch (err) {
      console.error(err);
      setAttendance((prev) => {
        const copy = { ...prev };
        copy[id] = "Not Marked Yet";
        return copy;
      });
    }
  };

  if (loading) return <p className="text-center text-black mt-10">Loading workers...</p>;
  if (!workers || workers.length === 0)
    return <p className="text-center mt-10 text-black">No workers found.</p>;

  return (
    <div className="w-full flex flex-col items-center mt-10 px-4">
      {/* Header */}
      <div className="bg-blue-500 text-white rounded-xl p-4 shadow-lg w-full max-w-md text-center mb-6">
        <h1 className="text-lg sm:text-xl font-semibold">Mark Attendance</h1>
        <p className="text-sm sm:text-base mt-1">{formattedDate}</p>
        <button
          onClick={() => setShowCards(!showCards)}
          className="mt-3 bg-white text-blue-500 px-4 py-2 rounded-lg shadow hover:bg-gray-100 transition"
        >
          {showCards ? "Hide Attendance Cards" : "Mark Attendance"}
        </button>
      </div>

      {/* Toggleable Swiper cards */}
      {showCards && (
        <Swiper
          modules={[Navigation, Pagination]}
          spaceBetween={50}
          slidesPerView={1}
          navigation={workers.length > 1}
          pagination={{
            clickable: true,
            renderBullet: (index, className) => {
              if (workers.length <= 3) {
                return `<span class="${className} h-3 w-3 rounded-full inline-block mx-1 transition-transform duration-300"></span>`;
              } else {
                return index < 3
                  ? `<span class="${className} h-3 w-3 rounded-full inline-block mx-1 transition-transform duration-300"></span>`
                  : "";
              }
            },
          }}
          centeredSlides
          className="w-full max-w-md"
        >
          {workers.map((worker) => (
            <SwiperSlide key={worker._id}>
              <div className="bg-white border border-black my-10 shadow-2xl rounded-xl p-8 flex flex-col items-center max-w-md mx-auto">
                <h2 className="text-xl text-black font-semibold mb-1">
                  {worker.firstName} {worker.lastName}
                </h2>
                <p className="text-black mb-2">{worker.phone}</p>
                <p className="text-gray-700 font-medium mb-4">
                  {worker.wageType === "daily"
                    ? `₹${worker.wageAmount}/day`
                    : `₹${worker.wageAmount}/month`}
                </p>

                {attendance[worker._id] === "Not Marked Yet" ||
                attendance[worker._id] === "Updating..." ? (
                  <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
                    {["Present", "Half", "Absent"].map((type) => {
                      let color =
                        type === "Present"
                          ? "green"
                          : type === "Half"
                          ? "yellow"
                          : "red";
                      return (
                        <button
                          key={type}
                          onClick={() => markAttendance(worker._id, type)}
                          disabled={attendance[worker._id] === "Updating..."}
                          className={`${
                            color === "green"
                              ? "bg-green-500 hover:bg-green-600"
                              : color === "red"
                              ? "bg-red-500 hover:bg-red-600"
                              : "bg-yellow-500 hover:bg-yellow-600"
                          } text-white rounded-lg px-6 py-2 text-sm sm:text-base`}
                        >
                          {type === "Present"
                            ? "Present"
                            : type === "Absent"
                            ? "Absent"
                            : "Half Day"}
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                <p className="mt-4 text-gray-700 font-medium capitalize">
                  Status: {attendance[worker._id] || "Not Marked Yet"}
                </p>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      )}
      {/* Edit link */}
      <div className="mt-6">
        <Link href="/attendance/history" className="text-blue-500 underline">
          Edit Today&apos;s Attendance
        </Link>
      </div>

      <h2 className="text-xl font-semibold mb-4 text-black mt-10 text-center">
        Weekly Attendance Charts
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-10">
        {/* Render weekly attendance charts for each worker */}
        {workersAttendance?.workers?.map((worker) => (
          <WeeklyAttendanceChart key={worker._id} worker={worker} />
        ))}
      </div>

    </div>
  );
}
