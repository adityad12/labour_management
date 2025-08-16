'use client';
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { PencilIcon, TrashIcon, PlusIcon } from "@heroicons/react/24/solid";
import ActionButton from "@/app/components/ActionButton";

export default function Workers() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionMode, setActionMode] = useState(null); // "edit" or "delete"
  const router = useRouter();
  const { data: session, status } = useSession();

  // Redirect if not logged in
  useEffect(() => {
    if (status === "unauthenticated") router.push("/");
  }, [status, router]);

  // Fetch workers
  useEffect(() => {
    if (status === "authenticated") {
      async function fetchWorkers() {
        try {
          const res = await fetch("/api/workers", {
            method: "GET",
            credentials: "include",
          });
          if (!res.ok) throw new Error("Failed to fetch workers");
          const data = await res.json();
          if (data.success) setWorkers(data.workers);
        } catch (err) {
          setError(err.message || "Something went wrong");
        } finally {
          setLoading(false);
        }
      }
      fetchWorkers();
    }
  }, [status]);

  const handleEditWorker = (id) => router.push(`/workers/edit/${id}`);

  const handleDeleteWorker = async (id) => {
    if (!confirm("Are you sure you want to delete this worker?")) return;

    try {
      const res = await fetch(`/api/workers/archive-delete/${id}`, { method: "POST" });

      const data = await res.json(); // Safe because API always returns JSON

      if (res.ok && data.success) {
        setWorkers(workers.filter((w) => w._id !== id));
        setActionMode(null);
        alert("Worker archived and deleted successfully!");
      } else {
        alert(data.message || "Failed to archive and delete worker");
      }
    } catch (err) {
      alert("Something went wrong: " + err.message);
    }
  };


  if (status === "loading" || loading) return <p>Loading workers...</p>;
  if (error) return <p className="text-black">Error: {error}</p>;

  return (
    <div>
      {workers.length === 0 ? (
        <div className="bg-white text-black border-black shadow rounded-lg p-4 flex flex-col justify-center my-5 items-center h-32">
          <li className="text-black list-none mb-3">No workers found.</li>
          <ActionButton onClick={() => router.push("/workers/add")} label="Add Worker" />
        </div>
      ) : (
        <>
          {/* Heading with global buttons */}
          <div className="flex items-center justify-between mb-4 flex-wrap">
            <h1 className="text-2xl font-bold text-black flex-shrink">Workers List :</h1>
            <div className="flex gap-2 mt-2 sm:mt-0">
              <button
                onClick={() => router.push("/workers/add")}
                className="p-2 bg-green-600 rounded hover:bg-green-700"
                title="Add Worker"    
              >
                <PlusIcon className="w-6 h-6 text-white" />
              </button>
              <button
                onClick={() => setActionMode(actionMode === "edit" ? null : "edit")}
                className={`p-2 bg-gray-100 rounded hover:bg-gray-200 ${actionMode === "edit" ? "bg-gray-300" : ""}`}
                title="Edit Worker"
              >
                <PencilIcon className="w-6 h-6 text-blue-600" />
              </button>
              <button
                onClick={() => setActionMode(actionMode === "delete" ? null : "delete")}
                className={`p-2 bg-gray-100 rounded hover:bg-gray-200 ${actionMode === "delete" ? "bg-gray-300" : ""}`}
                title="Delete Worker"
              >
                <TrashIcon className="w-6 h-6 text-red-600" />
              </button>
            </div>
          </div>

          {actionMode && (
            <p className="mb-2 text-black">
              {actionMode === "edit" ? "Select a worker to edit" : "Select a worker to delete"}
            </p>
          )}

          {/* Workers Grid */}
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {workers.map((worker) => (
              <li
                key={worker._id}
                onClick={() => {
                  if (actionMode === "edit") handleEditWorker(worker._id);
                  else if (actionMode === "delete") handleDeleteWorker(worker._id);
                  else router.push(`/workers/${worker._id}`);
                }}
                className="bg-white p-4 border border-black rounded shadow text-black flex items-center justify-center h-28 cursor-pointer hover:bg-gray-100"
              >
                <div>
                  {worker.firstName} {worker.lastName}
                  <div>
                    {worker.wageType === 'daily'
                      ? `₹${worker.wageAmount}/day`
                      : `₹${worker.wageAmount}/month`}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
