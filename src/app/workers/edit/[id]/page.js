"use client";
import React, { useEffect, useState, use } from "react";
import EditWorkerForm from "@/app/components/EditWorkerForm";

export default function EditWorkerPage({ params }) {
  const { id } = use(params); 
  const [worker, setWorker] = useState(null);

  useEffect(() => {
    async function fetchWorker() {
      const res = await fetch(`/api/workers/${id}`, { credentials: "include" });
      const data = await res.json();
      setWorker(data.worker);
    }
    fetchWorker();
  }, [id]);

  if (!worker) return <p className="text-black">Loading...</p>;
  return <EditWorkerForm worker={worker} />;
}
