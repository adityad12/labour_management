"use client";
import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";

export default function WorkerPage() {
  const [worker, setWorker] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  // Extract ID from URL
  const id = pathname.split("/").pop();

  // Redirect if not authenticated
  useEffect(() => {
    if (status === "unauthenticated") router.push("/");
  }, [status, router]);

  // Fetch single worker
  useEffect(() => {
    if (status === "authenticated" && id) {
      async function fetchWorker() {
        try {
          const res = await fetch(`/api/workers/${id}`, {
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

  if (loading) return <p>Loading worker...</p>;
  if (error) return <p className="text-red-600">{error}</p>;
  if (!worker) return <p>No worker found.</p>;

  return (
    <div className="p-6">
      <h1 className="text-2xl text-black font-bold mb-4">
        {worker.firstName} {worker.lastName}
      </h1>
      <p className="text-black">Phone: {worker.phone}</p>
      <p className="text-black">
        Wage: {worker.wageType === "daily" ? `₹${worker.wageAmount}/day` : `₹${worker.wageAmount}/month`}
      </p>
      {/* Add more details like attendance, salary, borrowed money */}
    </div>
  );
}
