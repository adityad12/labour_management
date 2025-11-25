"use client";

import { useState, useEffect } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";

export default function DailyAttendancePage() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(false);

  const [presentWorkers, setPresentWorkers] = useState([]);
  const [halfWorkers, setHalfWorkers] = useState([]);
  const [absentWorkers, setAbsentWorkers] = useState([]);
  const { data: session, status } = useSession();
  const router = useRouter();
  const{t} = useTranslation();

  // Redirect if not logged in
  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  // Format YYYY-MM-DD for API
  const formatDate = (date) => {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  // Fetch attendance for selected date
  const fetchAttendance = async (date) => {
    try {
      setLoading(true);

      const formatted = formatDate(date);

      const res = await fetch(`/api/attendance/by-date?date=${formatted}`, {
        credentials: "include",
      });

      const data = await res.json();

      if (!data.success) {
        setPresentWorkers([]);
        setHalfWorkers([]);
        setAbsentWorkers([]);
        return;
      }

      // Convert UTC → IST properly
      const attendance = data.attendance.map((a) => ({
        ...a,
        // Use dateUTC if backend sends it, else fallback to a.date
        localDate: new Date(a.dateUTC ?? a.date).toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
        }),
      }));

      setPresentWorkers(attendance.filter((w) => w.status?.toLowerCase() === "present"));
      setHalfWorkers(attendance.filter((w) => w.status?.toLowerCase() === "half"));
      setAbsentWorkers(attendance.filter((w) => w.status?.toLowerCase() === "absent"));

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Load attendance on page load
  useEffect(() => {
    fetchAttendance(selectedDate);
  }, []);

  return (
    <div className="w-full flex flex-col items-center mt-10 px-4 mb-20">
      <h1 className="text-2xl font-semibold text-black mb-6 text-center">
        {t("attendance.dailyTracker")}
      </h1>
      
      <div className="w-full flex justify-end">
        <button
          onClick={() => router.push("/attendance")}
          className="text-sm text-gray-600 hover:text-gray-800 underline"
        >
          {t("common.back")}
        </button>
      </div>

      <p className="text-black text-sm mt-4">
        {t("attendance.selectDate")}
      </p>

      {/* Calendar */}
      <div className="bg-white shadow-lg p-4 rounded-lg mt-3">
        <Calendar
          onChange={(date) => {
            setSelectedDate(date);
            fetchAttendance(date);
          }}
          value={selectedDate}
          maxDate={new Date()}
          tileClassName={({ date, view, activeStartDate }) => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            if (date.toDateString() === selectedDate.toDateString()) {
              return "react-calendar__tile--selected";
            }

            if (
              view === "month" &&
              date.getMonth() !== activeStartDate.getMonth()
            ) {
              return "text-gray-400 opacity-40 cursor-not-allowed";
            }

            return null;
          }}
        />
      </div>

      <p className="mt-6 text-lg font-medium text-gray-700">
        {t("attendance.attendanceFor")}:{" "}
        <span className="text-blue-600 font-semibold">
          {selectedDate.toLocaleDateString("en-IN", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </span>
      </p>

      {loading && <p className="mt-4 text-black">Loading attendance...</p>}

      <div className="w-full max-w-4xl mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Present */}
        <div className="bg-white shadow-md rounded-lg border border-green-300 p-4">
          <h2 className="text-lg font-semibold text-center text-green-600 mb-3">
            {t("attendance.present")} ({presentWorkers.length})
          </h2>

          {presentWorkers.length === 0 ? (
            <p className="text-black text-center">{t("attendance.noWorkersPresent")}
</p>
          ) : (
            <ul className="space-y-2 text-center">
              {presentWorkers.map((w) => (
                <li key={w.workerId} className="border-b pb-1 text-gray-800 font-medium">
                  {w.worker?.firstName} {w.worker?.lastName}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Half Day */}
        <div className="bg-white shadow-md rounded-lg border border-yellow-300 p-4">
          <h2 className="text-lg font-semibold text-center text-yellow-600 mb-3">
            {t("attendance.half")} ({halfWorkers.length})
          </h2>

          {halfWorkers.length === 0 ? (
            <p className="text-black text-center">{t("attendance.noHalfDayWorkers")}
</p>
          ) : (
            <ul className="space-y-2 text-center">
              {halfWorkers.map((w) => (
                <li key={w.workerId} className="border-b pb-1 text-gray-800 font-medium">
                  {w.worker?.firstName} {w.worker?.lastName}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Absent */}
        <div className="bg-white shadow-md rounded-lg border border-red-300 p-4">
          <h2 className="text-lg font-semibold text-center text-red-600 mb-3">
            {t("attendance.absent")} ({absentWorkers.length})
          </h2>

          {absentWorkers.length === 0 ? (
            <p className="text-black text-center">{t("attendance.noAbsentWorkers")}
</p>
          ) : (
            <ul className="space-y-2 text-center">
              {absentWorkers.map((w) => (
                <li key={w.workerId} className="border-b pb-1 text-gray-800 font-medium">
                  {w.worker?.firstName} {w.worker?.lastName}
                </li>
              ))}
            </ul>
          )}
        </div>

      </div>
    </div>
  );
}
