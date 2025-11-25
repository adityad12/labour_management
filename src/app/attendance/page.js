"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";
import WeeklyAttendanceChart from "@/app/components/weeklyRadialCharts";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

export default function AttendancePage() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState({}); // workerId -> status
  const [showCards, setShowCards] = useState(false);
  const [workersAttendance, setWorkersAttendance] = useState([]);
  const [loadingWorker, setLoadingWorker] = useState(null); // workerId being updated
  const { data: session, status } = useSession();
  const router = useRouter()
  const {t} = useTranslation();


  

  useEffect(() => {
      if (status === "unauthenticated") router.push("/owner/login");
    }, [status, router]);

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
    setLoadingWorker(id);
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
        setAttendance((prev) => ({ ...prev, [id]: "Not Marked Yet" }));
        return;
      }

      setAttendance((prev) => ({ ...prev, [id]: status }));
    } catch (err) {
      console.error(err);
      setAttendance((prev) => ({ ...prev, [id]: "Not Marked Yet" }));
    } finally {
      setLoadingWorker(null);
      fetchWorkersAttendance();
    }
  };
  

  if (loading)
    return <p className="text-center text-black mt-10">Loading workers...</p>;
  if (!workers || workers.length === 0)
    return <p className="text-center mt-10 text-black">No workers found.</p>;

  return (
    <div className="w-full flex flex-col items-center mt-10 px-4">
      {/* Header */}
      <div className="bg-blue-500 text-white rounded-xl p-4 shadow-lg w-full max-w-md text-center mb-6">
        <h1 className="text-lg sm:text-xl font-semibold">{t("attendance.title")}</h1>
        <p className="text-sm sm:text-base mt-1">{formattedDate}</p>
        <button
          onClick={() => setShowCards(!showCards)}
          className="mt-3 bg-white text-blue-500 px-4 py-2 rounded-lg shadow hover:bg-gray-100 transition"
        >
          {showCards ? t("attendance.hideAttendanceCards"): t("attendance.markAttendance")}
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
              <div className="bg-white border border-black my-10 shadow-2xl rounded-xl p-8 flex flex-col items-center max-w-md mx-auto relative">
                <h2 className="text-xl text-black font-semibold mb-1">
                  {worker.firstName} {worker.lastName}
                </h2>
                <p className="text-black mb-2">{worker.phone}</p>
                <p className="text-gray-700 font-medium mb-4">
                  {worker.wageType === "daily"
                    ? `₹${worker.wageAmount}/${t("common.perDay")}`
                    : `₹${worker.wageAmount}/month`}
                </p>

                {loadingWorker === worker._id ? (
                  <div className="flex justify-center items-center mt-4">
                    <svg
                      className="animate-spin h-6 w-6 text-blue-500"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                      ></path>
                    </svg>
                  </div>
                ) : attendance[worker._id] === "Not Marked Yet" ? (
                  <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
                    {["present", "half", "absent"].map((type) => {
                      let color =
                        type === "Present"
                          ? "green"
                          : type === "Red"
                          ? "red"
                          : "yellow";
                      return (
                        <button
                          key={type}
                          onClick={() => markAttendance(worker._id, type)}
                          className={`${
                            type === "present"
                              ? "bg-green-500 hover:bg-green-600"
                              : type === "absent"
                              ? "bg-red-500 hover:bg-red-600"
                              : "bg-yellow-500 hover:bg-yellow-600"
                          } text-white rounded-lg px-6 py-2 text-sm sm:text-base`}
                        >
                          {t(`attendance.${type}`)} 
                        </button>
                      );
                    })}
                  </div>
                ) : null}

                <p className="mt-4 text-gray-700 font-medium capitalize">
                  {t("attendance.status")}: {attendance[worker._id] || "Not Marked Yet"}
                </p>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      )}

      {/* Edit link */}
      <div className="mt-6 flex flex-col items-center gap-2 w-full max-w-xs">
      <Link
        href="/attendance/history"
        className="w-full text-center py-2 rounded-lg border border-blue-400 text-blue-600 hover:bg-blue-50 transition"
      >
         {t("attendance.editTodayAttendance")}
      </Link>

      <Link
        href="/attendance/past"
        className="w-full text-center py-2 rounded-lg border border-blue-400 text-blue-600 hover:bg-blue-50 transition"
      >
        {t("attendance.markPreviousDays")}
      </Link>

      <Link 
        href="/attendance/daily"
        className="w-full text-center py-2 rounded-lg border border-blue-400 text-blue-600 hover:bg-blue-50 transition"
      >
        📅 {t("attendance.viewByDate")}
      </Link>
    </div>


      <h2 className="text-xl font-semibold mb-4 text-black mt-10 text-center">
        {t("attendance.weeklyCharts")}
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-10">
        {workersAttendance?.workers?.map((worker) => (
          <WeeklyAttendanceChart key={worker._id} worker={worker} />
        ))}
      </div>
    </div>
  );
}
