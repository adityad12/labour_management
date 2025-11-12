"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { TrashIcon } from "@heroicons/react/24/outline";

export default function ArchivePage() {
  const { status } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [archivedData, setArchivedData] = useState({
    archivedAttendances: [],
    archivedWorkers: [],
  });
  const [deleteMode, setDeleteMode] = useState(false);
  const [deletingWorker, setDeletingWorker] = useState(null); // 🔥 track current delete operation
  const [globalDeleting, setGlobalDeleting] = useState(false); // 🔥 show full-screen overlay

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;

    async function fetchData() {
      try {
        const response = await fetch("/api/archive", {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });

        if (!response.ok) throw new Error("Failed to fetch archived data");

        const data = await response.json();
        setArchivedData(data);
      } catch (err) {
        console.error(err);
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [status]);

  async function handleDelete(workerId) {
    if (!confirm("Are you sure you want to permanently delete this worker?")) return;

    try {
      setDeletingWorker(workerId);
      setGlobalDeleting(true); // 🔥 Show overlay

      const res = await fetch(`/api/archive/worker/${workerId}`, {
        method: "DELETE",
      });

      if (!res.ok) throw new Error("Failed to delete worker");

      // Update UI instantly
      setArchivedData((prev) => ({
        ...prev,
        archivedWorkers: prev.archivedWorkers.filter((w) => w._id !== workerId),
      }));

      alert("Worker deleted successfully!");
    } catch (err) {
      console.error(err);
      alert("Error deleting worker: " + err.message);
    } finally {
      setDeletingWorker(null);
      setGlobalDeleting(false);
    }
  }

  // Hide delete mode if no workers
  useEffect(() => {
    if (archivedData.archivedWorkers.length === 0 && deleteMode) {
      setDeleteMode(false);
    }
  }, [archivedData.archivedWorkers.length, deleteMode]);

  if (loading)
    return <p className="text-center text-black mt-6">Loading...</p>;
  if (error)
    return <p className="text-center text-red-500 mt-6">Error: {error}</p>;

  return (
    <div className="relative min-h-screen bg-gray-50 p-6">
      {/* 🔥 Global overlay when deleting */}
      {globalDeleting && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center z-50">
          <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-white font-semibold text-lg">
            Deleting worker...
          </p>
        </div>
      )}

      <div className="flex items-center justify-between mb-4 flex-wrap">
        <h1 className="text-2xl font-bold text-black">Workers List :</h1>

        {/* Toggle delete mode */}
        {archivedData.archivedWorkers.length > 0 && (
          <button
            onClick={() => setDeleteMode((prev) => !prev)}
            className={`p-2 rounded ${
              deleteMode
                ? "bg-red-200 hover:bg-red-300"
                : "bg-gray-100 hover:bg-gray-200"
            }`}
            title="Toggle Delete Mode"
          >
            <TrashIcon className="w-6 h-6 text-red-600" />
          </button>
        )}
      </div>

      {archivedData.archivedWorkers.length === 0 ? (
        <p className="text-black text-center">No archived workers found.</p>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {archivedData.archivedWorkers.map((worker) => (
            <li
              key={worker._id}
              className={`bg-white p-4 border border-black rounded shadow flex flex-col justify-center items-center h-28 text-black relative ${
                deletingWorker === worker._id ? "opacity-70 pointer-events-none" : ""
              }`}
            >
              <p className="font-semibold">
                {worker.firstName} {worker.lastName}
              </p>
              <p>
                {worker.wageType === "daily"
                  ? `₹${worker.wageAmount}/day`
                  : `₹${worker.wageAmount}/month`}
              </p>

              {deleteMode && (
                <button
                  onClick={() => handleDelete(worker._id)}
                  className="absolute top-2 right-2 p-1 bg-red-100 rounded hover:bg-red-200"
                  title="Delete Worker"
                >
                  <TrashIcon className="w-5 h-5 text-red-600" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
