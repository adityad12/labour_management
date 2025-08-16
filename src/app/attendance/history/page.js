"use client";

import { useEffect, useState } from "react";
import { PencilIcon } from "@heroicons/react/24/outline"; // Heroicons Pencil
import { toast } from "react-hot-toast"; // optional for notification
import { useSession } from "next-auth/react";

export default function AttendancePage() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingWorker, setEditingWorker] = useState(null); // worker being edited
  const [selectingWorker, setSelectingWorker] = useState(false);
  const { data: session } = useSession();


  useEffect(() => {
    async function fetchWorkers() {
      try {
        const res = await fetch("/api/workers/attendance");
        const data = await res.json();
        if (data.success) setWorkers(data.workers || []);
        else setWorkers([]);
      } catch (err) {
        console.error(err);
        setWorkers([]);
      } finally {
        setLoading(false);
      }
    }
    fetchWorkers();
  }, []);

  const handleEditAttendance = async (workerId, status) => {
  try {
    const ownerId = session.user.id || session.user.sub;

    const res = await fetch("/api/attendance/today", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workerId, newStatus: status, ownerId }),
    });


    const data = await res.json();

    if (data.success) {
      toast.success(`${status.charAt(0).toUpperCase() + status.slice(1)} marked!`);
      setWorkers((prev) =>
        prev.map((w) =>
          w._id === workerId ? { ...w, attendanceStatus: status } : w
        )
      );
      setEditingWorker(null);
      setSelectingWorker(false);
    } else {
      toast.error(data.message || "Failed to update");
    }
  } catch (err) {
    console.error(err);
    toast.error("Server error");
  }
};


  if (loading) return <p className="text-center mt-10">Loading...</p>;
  if (!workers || workers.length === 0)
    return <p className="text-center mt-10">No workers found</p>;

  return (
    <div className="px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl text-black font-bold">Attendance History (Today)</h1>
        <button
            className="flex items-center gap-1 text-blue-500 hover:text-blue-700"
            onClick={() => {
                setSelectingWorker(prev => !prev); // toggle selecting mode
                setEditingWorker(null); // hide any active attendance buttons
            }}
            
            >
            <PencilIcon className="w-5 h-5" />
            Edit
        </button>

      </div>

      {/* Select worker message */}
      {selectingWorker && !editingWorker && (
        <p className="mb-4 text-black font-medium">
            Select the worker whose attendance you want to edit:
        </p>
        )}
      {/* Workers grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {workers.map((worker) => (
          <div
            key={worker._id}
            className="p-4 border rounded shadow hover:shadow-lg cursor-pointer"
            onClick={() => selectingWorker && setEditingWorker(worker)}
          >
            <p className="font-semibold text-black">{worker.firstName} {worker.lastName}</p>
            <p className="text-gray-700">
              Status: {worker.attendanceStatus.charAt(0).toUpperCase() + worker.attendanceStatus.slice(1)}
            </p>

            {/* Attendance buttons only if this worker is being edited */}
            {editingWorker?._id === worker._id && (
              <div className="mt-3 flex gap-2">
                {["present", "half", "absent"].map((status) => (
                  <button
                    key={status}
                    className={`px-4 py-2 rounded text-white ${
                      status === "present"
                        ? "bg-green-500 hover:bg-green-600"
                        : status === "half"
                        ? "bg-yellow-500 hover:bg-yellow-600"
                        : "bg-red-500 hover:bg-red-600"
                    }`}
                    onClick={() => handleEditAttendance(worker._id, status)}
                  >
                    {status === "half" ? "Half Day" : status.charAt(0).toUpperCase() + status.slice(1)}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
