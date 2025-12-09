"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";

// Convert to YYYY-MM-DD
function toISODate(d) {
  const date = new Date(d);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function getWeekdayName(isoDate) {
  const date = new Date(isoDate);
  return date.toLocaleDateString("en-US", { weekday: "long" });
}


export default function AttendanceLastFiveDaysPage() {
  const today = new Date();
  const router = useRouter();
  const { data: session, status } = useSession();
  const {t} = useTranslation();
  useEffect(() => {
      if (status === "unauthenticated") router.push("/owner/login");
    }, [status, router]);
  // Generate last 5 days EXCLUDING today
  
  const lastFiveDays = [...Array(5)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (i + 1));
    return toISODate(d);
  });

  function toDisplayDate(iso) {
    const [yyyy, mm, dd] = iso.split("-");
    return `${dd}-${mm}-${yyyy}`;
  }


  const [openDateISO, setOpenDateISO] = useState(null);
  const [workersForDay, setWorkersForDay] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [loadingMap, setLoadingMap] = useState({});

  // NEW: day summary for colored tiles
  const [dayStatus, setDayStatus] = useState({});

  // Load summary for all 5 days (using existing unmarked API)
  useEffect(() => {
    async function load() {
      const map = {};

      for (const day of lastFiveDays) {
        const res = await fetch(`/api/workers/attendance/unmarked?date=${day}`, {
          credentials: "include",
        });

        const data = await res.json();
        if (!data.success) continue;

        const marked = data.markedWorkers.length;
        const unmarked = data.unmarkedWorkers.length;
        const total = marked + unmarked;

        map[day] = { marked, total };
      }

      setDayStatus(map);
    }

    load();
  }, []);

  // Load workers when clicking a specific date
  const openDate = async (iso) => {
    setOpenDateISO(iso);
    setModalLoading(true);

    try {
      const res = await fetch(`/api/workers/attendance/unmarked?date=${iso}`, {
        credentials: "include",
      });

      const data = await res.json();

      if (!data.success) throw new Error("Failed to load workers");

      const combined = [...data.unmarkedWorkers, ...data.markedWorkers];

      const final = combined.map((w) => {
        const markedEntry = data.markedWorkers.find(
          (mw) => String(mw._id) === String(w._id)
        );

        return {
          ...w,
          attendanceStatus: markedEntry?.attendanceStatus || null,
        };
      });

      setWorkersForDay(final);
    } catch (e) {
      alert("Error loading workers");
      setOpenDateISO(null);
    } finally {
      setModalLoading(false);
    }
  };

  const markWorker = async (workerId, status) => {
    setLoadingMap((prev) => ({ ...prev, [workerId]: true }));

    try {
      await fetch("/api/attendance/past", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerId, status, date: openDateISO }),
      });

      setWorkersForDay((prev) =>
        prev.map((w) => (w._id === workerId ? { ...w, attendanceStatus: status } : w))
      );

      // 🔥 Update day summaries immediately
      setDayStatus((prev) => {
        const summary = prev[openDateISO] || { marked: 0, total: workersForDay.length };

        return {  
          ...prev,
          [openDateISO]: {
            marked: summary.marked + 1,   // because this worker is now marked
            total: summary.total,
          }
        };
      });

    } finally {
      setLoadingMap((prev) => ({ ...prev, [workerId]: false }));
    }
  };

  const closeModal = () => {
    setOpenDateISO(null);
    setWorkersForDay([]);
    setLoadingMap({});
  };

  return (
    <div className="max-w-3xl mx-auto p-4">
      {/* Header */}
      <div className="flex justify-between mb-6">
        <h1 className="text-2xl font-semibold text-black">{t("attendance.last5Days")}</h1>
        <button
            className="flex items-center gap-1 text-gray-600 hover:text-gray-800"
            onClick={() => router.push("/attendance")}
          >
            <span className="text-sm">{t("common.back")}</span>
          </button>
      </div>

      {/* Day Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-10">
        {lastFiveDays.map((d) => {
          const summary = dayStatus[d];
          const marked = summary?.marked || 0;
          const total = summary?.total || 0;

          let colorClass = "bg-red-200"; // none
          if (total > 0 && marked === total) colorClass = "bg-green-300";
          else if (marked > 0 && marked < total) colorClass = "bg-yellow-300";

          return (
            <button
              key={d}
              onClick={() => openDate(d)}
              className={`p-3 text-black border rounded-lg ${colorClass}`}
            >
              {toDisplayDate(d)}
              <div className="text-xs text-gray-700">{marked}/{total}</div>
            </button>
          );
        })}
      </div>

      {/* Modal */}
      {openDateISO && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-xl relative">
            <button
              className="absolute top-3 right-3 text-gray-600"
              onClick={closeModal}
            >
              ✕
            </button>

            <h2 className="text-lg font-semibold text-black mb-4">
              {t("attendance.markAttendance")} — {toDisplayDate(openDateISO)}

              <span className="text-gray-600 text-sm ml-2">
                ({getWeekdayName(openDateISO)})
              </span>
            </h2>


            {modalLoading ? (
              <p className="text-center py-6 text-black">Loading...</p>
            ) : workersForDay.length === 0 ? (
              <p className="text-center py-6 text-black">
                No workers existed or all were already marked.
              </p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-auto">
                {workersForDay.map((w) => (
                  <div key={w._id} className="flex justify-between border p-3 rounded">
                    <div>
                      <p className="font-medium text-black">
                        {w.firstName} {w.lastName}
                      </p>

                      {w.attendanceStatus ? (
                        <p className="text-sm text-green-600">
                          Already marked: {w.attendanceStatus}
                        </p>
                      ) : (
                        <p className="text-sm text-red-500">Not marked</p>
                      )}
                    </div>

                    {w.attendanceStatus ? (
                      <div className="text-gray-500 text-sm">Marked</div>
                    ) : (
                      <div className="flex gap-2">
                        {['Present', 'Half', 'Absent'].map((type) => (
                          <button
                            key={type}
                            onClick={() => markWorker(w._id, type)}
                            disabled={loadingMap[w._id]}
                            className={`px-3 py-1 rounded text-sm text-white ${
                              type === 'Present'
                                ? 'bg-green-600'
                                : type === 'Half'
                                ? 'bg-yellow-400 text-black'
                                : 'bg-red-600'
                            } ${
                              loadingMap[w._id]
                                ? 'opacity-50 cursor-not-allowed'
                                : 'hover:opacity-90'
                            }`}
                          >
                            {loadingMap[w._id] ? '...' : type}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}