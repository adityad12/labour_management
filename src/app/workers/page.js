"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { UsersIcon } from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { Avatar, Button, Card, ConfirmDialog, EmptyState, Loading, Notice, PageHeader, RowMenu, cx } from "@/app/components/ui";
import { formatINR } from "@/lib/format";
import { netBalance } from "@/lib/wages";

export default function Workers() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toArchive, setToArchive] = useState(null); // worker awaiting confirmation
  const [archiving, setArchiving] = useState(false);
  const router = useRouter();
  const { status } = useSession();
  const { t } = useTranslation();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/workers", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch workers");
        return res.json();
      })
      .then((data) => data.success && setWorkers(data.workers))
      .catch((err) => setError(err.message || "Something went wrong"))
      .finally(() => setLoading(false));
  }, [status]);

  // Archive = the old "delete" action (moves the worker to Archive).
  const archiveWorker = async () => {
    const id = toArchive._id;
    setArchiving(true);
    try {
      const res = await fetch(`/api/workers/archive-delete/${id}`, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success) {
        setWorkers((prev) => prev.filter((w) => w._id !== id));
        toast.success(t("workers.archivedAndDeleted"));
      } else {
        toast.error(data.message || "Failed to archive and delete worker");
      }
    } catch (err) {
      toast.error("Something went wrong: " + err.message);
    } finally {
      setArchiving(false);
      setToArchive(null);
    }
  };

  if (status === "loading" || loading) return <Loading />;
  if (error) return <Notice tone="error">Error: {error}</Notice>;

  return (
    <div>
      <PageHeader
        title={t("workers.workerList")}
        description={workers.length > 0 ? `${workers.length} · ${t("workers.clickToViewDetails")}` : undefined}
        actions={<Button href="/workers/add">+ {t("workers.addWorker")}</Button>}
      />

      {workers.length === 0 ? (
        <EmptyState icon={UsersIcon} title={t("common.noWorker")} action={<Button href="/workers/add">{t("workers.addWorker")}</Button>} />
      ) : (
        <Card className="overflow-hidden">
          {/* Column headings (desktop) */}
          <div className="hidden grid-cols-[1fr_7rem_7rem_7rem_2.5rem] gap-4 border-b border-line px-4 py-2.5 text-xs font-medium text-faint sm:grid">
            <span>{t("workers.workerName")}</span>
            <span className="text-right">{t("workers.dueSalary")}</span>
            <span className="text-right">{t("workers.borrowed")}</span>
            <span className="text-right">{t("workers.currentBalance")}</span>
            <span />
          </div>
          <ul className="divide-y divide-line">
            {workers.map((worker) => {
              const { abs, workerOwes } = netBalance(worker);
              return (
                <li
                  key={worker._id}
                  onClick={() => router.push(`/workers/${worker._id}`)}
                  className="grid cursor-pointer grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-subtle sm:grid-cols-[1fr_7rem_7rem_7rem_2.5rem]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar first={worker.firstName} last={worker.lastName} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {worker.firstName} {worker.lastName}
                      </p>
                      <p className="truncate text-xs text-faint">{worker.phone || "—"}</p>
                    </div>
                  </div>

                  {/* Mobile: one compact line under the name */}
                  <div className="col-start-1 row-start-2 pl-12 text-xs text-muted sm:hidden">
                    {t("workers.dueSalary")} <span className="text-warn">{formatINR(worker.dueSalary)}</span> · {t("workers.borrowed")} <span className="text-bad">{formatINR(worker.borrowedAmount)}</span>
                  </div>

                  <span className="hidden text-right text-sm tabular-nums text-warn sm:block">{formatINR(worker.dueSalary)}</span>
                  <span className="hidden text-right text-sm tabular-nums text-bad sm:block">{formatINR(worker.borrowedAmount)}</span>
                  <span className={cx("hidden text-right text-sm font-medium tabular-nums sm:block", workerOwes ? "text-bad" : "text-good")}>
                    {formatINR(abs)}
                  </span>

                  <div className="col-start-2 row-span-2 row-start-1 flex justify-end sm:col-start-auto sm:row-span-1 sm:row-start-auto">
                    <RowMenu
                      items={[
                        { label: t("common.edit"), onClick: () => router.push(`/workers/edit/${worker._id}`) },
                        { label: t("archive.title"), onClick: () => setToArchive(worker), danger: true },
                      ]}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <ConfirmDialog
        open={!!toArchive}
        danger
        loading={archiving}
        title={toArchive ? `${toArchive.firstName} ${toArchive.lastName}` : ""}
        confirmLabel={t("archive.title")}
        cancelLabel={t("common.cancel")}
        onConfirm={archiveWorker}
        onCancel={() => setToArchive(null)}
      >
        {t("workers.deleteConfirm")}
      </ConfirmDialog>
    </div>
  );
}
