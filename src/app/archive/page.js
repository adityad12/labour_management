"use client";
// Archived workers. Each row has a "⋯" menu to delete permanently.
// (Before: a global delete mode toggle. Now it's per row, with a confirm.)

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { ArchiveBoxIcon } from "@heroicons/react/24/outline";
import { Avatar, ConfirmDialog, EmptyState, List, ListItem, Loading, Notice, PageHeader, RowMenu } from "@/app/components/ui";
import { formatINR } from "@/lib/format";

export default function ArchivePage() {
  const { status } = useSession();
  const router = useRouter();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [archivedWorkers, setArchivedWorkers] = useState([]);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/archive", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch archived data");
        return res.json();
      })
      .then((data) => setArchivedWorkers(data.archivedWorkers || []))
      .catch((err) => setError(err.message || "Something went wrong"))
      .finally(() => setLoading(false));
  }, [status]);

  async function handleDelete() {
    const id = toDelete._id;
    setDeleting(true);
    try {
      const res = await fetch(`/api/archive/worker/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete worker");
      setArchivedWorkers((prev) => prev.filter((w) => w._id !== id));
      toast.success(t("archive.permanentlyDeleted"));
    } catch (err) {
      toast.error("Error deleting worker: " + err.message);
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  if (loading) return <Loading />;
  if (error) return <Notice tone="error">Error: {error}</Notice>;

  return (
    <div>
      <PageHeader title={t("archive.archivedWorkers")} />

      {archivedWorkers.length === 0 ? (
        <EmptyState icon={ArchiveBoxIcon} title={t("archive.noArchived")} />
      ) : (
        <List>
          {archivedWorkers.map((worker) => (
            <ListItem key={worker._id} className="flex items-center gap-3">
              <Avatar first={worker.firstName} last={worker.lastName} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">
                  {worker.firstName} {worker.lastName}
                </p>
                <p className="text-xs text-faint">
                  {formatINR(worker.wageAmount)}/{worker.wageType === "daily" ? t("common.perDay") : t("common.perMonth")}
                </p>
              </div>
              <RowMenu items={[{ label: t("archive.permanentlyDelete"), onClick: () => setToDelete(worker), danger: true }]} />
            </ListItem>
          ))}
        </List>
      )}

      <ConfirmDialog
        open={!!toDelete}
        danger
        loading={deleting}
        title={toDelete ? `${toDelete.firstName} ${toDelete.lastName}` : ""}
        confirmLabel={t("archive.permanentlyDelete")}
        cancelLabel={t("common.cancel")}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      >
        Are you sure you want to permanently delete this worker? {t("auth.irreversible")}
      </ConfirmDialog>
    </div>
  );
}
