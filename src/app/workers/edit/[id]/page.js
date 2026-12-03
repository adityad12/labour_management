"use client";
import { useEffect, useState, use } from "react";
import { useTranslation } from "react-i18next";
import EditWorkerForm from "@/app/components/EditWorkerForm";
import { Loading, Notice } from "@/app/components/ui";

export default function EditWorkerPage({ params }) {
  const { id } = use(params); // params is a Promise in Next 15+; use() unwraps it
  const [worker, setWorker] = useState(null);
  const [error, setError] = useState("");
  const { t } = useTranslation();

  useEffect(() => {
    async function fetchWorker() {
      const res = await fetch(`/api/workers/${id}`, { credentials: "include" });
      const data = await res.json();
      // Bug fix: a missing worker used to leave the page on "Loading..." forever.
      if (data.success) setWorker(data.worker);
      else setError(data.message || "Worker not found");
    }
    fetchWorker().catch(() => setError("Something went wrong"));
  }, [id]);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!worker) return <Loading label={t("common.loading")} />;
  return <EditWorkerForm worker={worker} />;
}
