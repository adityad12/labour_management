'use client';
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { PencilIcon, TrashIcon, PlusIcon } from "@heroicons/react/24/solid";
import ActionButton from "@/app/components/ActionButton";
import { useTranslation } from "react-i18next";

export default function Workers() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionMode, setActionMode] = useState("detail"); // "edit" | "delete" | "detail"
  const [loadingWorker, setLoadingWorker] = useState(null); // currently loading worker
  const [globalDeleting, setGlobalDeleting] = useState(false); // 🔥 new state for delete overlay
  const router = useRouter();
  const { data: session, status } = useSession();
  const {t} = useTranslation();

  // Redirect if unauthenticated
  useEffect(() => {
    if (status === "unauthenticated") router.push("/");
  }, [status, router]);

  // Fetch workers
  useEffect(() => {
    if (status === "authenticated") {
      async function fetchWorkers() {
        try {
          const res = await fetch("/api/workers", { method: "GET", credentials: "include" });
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


  const handleEditWorker = (id) => {
    setLoadingWorker(id);
    router.push(`/workers/edit/${id}`);
  };

  const handleDeleteWorker = async (id) => {  
    if (!confirm(t("workers.deleteConfirm"))) return;

    try {
      setGlobalDeleting(true); // 🔥 show overlay
      setLoadingWorker(id);

      const res = await fetch(`/api/workers/archive-delete/${id}`, { method: "POST" });
      const data = await res.json();

      if (res.ok && data.success) {
        setWorkers(workers.filter((w) => w._id !== id));
        alert(t("workers.archivedAndDeleted"));
      } else {
        alert(data.message || "Failed to archive and delete worker");
      }
    } catch (err) {
      alert("Something went wrong: " + err.message);
    } finally {
      setGlobalDeleting(false); // 🔥 hide overlay
      setLoadingWorker(null);
    }
  };

  if (status === "loading" || loading) return <p className="text-black">Loading workers...</p>;
  if (error) return <p className="text-black">Error: {error}</p>;

  return (
    <div className="relative">
      {/* 🔥 Global overlay when deleting */}
      {globalDeleting && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center z-50">
          <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin mb-4"></div>
          <p className="text-white font-semibold text-lg">Deleting worker...</p>
        </div>
      )}

      {workers.length === 0 ? (
        <div className="bg-white text-black border-black shadow rounded-lg p-4 flex flex-col justify-center my-5 items-center h-32">
          <li className="text-black list-none mb-3">No workers found.</li>
          <ActionButton onClick={() => router.push("/workers/add")} label="Add Worker" />
        </div>
      ) : (
        <>
          {/* Heading with global buttons */}
          <div className="flex items-center justify-between mb-4 flex-wrap">
            <h1 className="text-2xl font-bold text-black flex-shrink">{t("workers.workerList")}</h1>
            <div className="flex gap-2 mt-2 sm:mt-0">
              <button
                onClick={() => router.push("/workers/add")}
                className="p-2 bg-green-600 rounded hover:bg-green-700 flex items-center gap-1"
                title="Add Worker"
              >
                <PlusIcon className="w-6 h-6 text-white" /> 
              </button>
              <button
                onClick={() => setActionMode(actionMode === "edit" ? "detail" : "edit")}
                className={`p-2 bg-gray-100 rounded hover:bg-gray-200 ${actionMode === "edit" ? "bg-gray-300" : ""}`}
                title="Edit Worker"
              >
                <PencilIcon className="w-6 h-6 text-blue-600" />
              </button>
              <button
                onClick={() => setActionMode(actionMode === "delete" ? "detail" : "delete")}
                className={`p-2 bg-gray-100 rounded hover:bg-gray-200 ${actionMode === "delete" ? "bg-gray-300" : ""}`}
                title="Delete Worker"
              >
                <TrashIcon className="w-6 h-6 text-red-600" />
              </button>
            </div>
          </div>

          {actionMode !== "detail" && (
            <p
              className={`mb-2 font-semibold ${
                actionMode === "edit"
                  ? "text-blue-600"
                  : actionMode === "delete"
                  ? "text-red-600"
                  : "text-green-600"
              }`}
            >
              {actionMode === "edit"
                ? t("workers.clickToEdit")
                : t("workers.clickToDelete")}
            </p>
          )}

          {/* Workers Grid */}
          <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {workers.map((worker) => (
              <li
                key={worker._id}
                className={`bg-white p-4 border border-black rounded shadow text-black flex flex-col justify-between h-32 relative cursor-pointer hover:bg-gray-100 ${
                  loadingWorker === worker._id ? "opacity-70 pointer-events-none" : ""
                }`}
                onClick={() => {
                  if (globalDeleting) return; // block clicks while deleting
                  if (actionMode === "edit") handleEditWorker(worker._id);
                  else if (actionMode === "delete") handleDeleteWorker(worker._id);
                  else {
                    setLoadingWorker(worker._id);
                    router.push(`/workers/${worker._id}`);
                  }
                }}
              >
                <div>
                  <div className="font-semibold">{worker.firstName} {worker.lastName}</div>
                  <div>
                    {worker.wageType === 'daily'
                      ? `₹${worker.wageAmount}/day`
                      : `₹${worker.wageAmount}/month`}
                  </div>
                  <div className="text-l text-black">
                    {t("workers.dueSalary")}: ₹{worker.dueSalary ?? 0}
                  </div>
                  <div className="text-l text-black">
                    {t("workers.borrowed")}: ₹{worker.borrowedAmount ?? 0}
                  </div>
                </div>

                {/* Spinner overlay for individual card */}
                {loadingWorker === worker._id && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/70 rounded">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}

                {/* Show action icon on top-right only if global actionMode is active */}
                {actionMode !== "detail" && (
                  <div className="absolute top-2 right-2">
                    {actionMode === "edit" ? (
                      <button
                        className="p-1 bg-blue-100 rounded hover:bg-blue-200"
                        title="Edit Worker"
                      >
                        <PencilIcon className="w-5 h-5 text-blue-600" />
                      </button>
                    ) : (
                      <button
                        className="p-1 bg-red-100 rounded hover:bg-red-200"
                        title="Delete Worker"
                      >
                        <TrashIcon className="w-5 h-5 text-red-600" />
                      </button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
