"use client";
// Edit TODAY's attendance. Tap "Change" on a row to pick a new status.
// (Before: a global "Edit" mode, then pick a card. Now it's per row.)

import { useEffect, useState } from "react";
import { LockClosedIcon, CalendarDaysIcon } from "@heroicons/react/24/outline";
import { toast } from "react-hot-toast";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import AttendanceTabs from "@/app/components/AttendanceTabs";
import StatusButtons from "@/app/components/StatusButtons";
import { Avatar, Button, Card, EmptyState, Loading, PageHeader, StatusPill } from "@/app/components/ui";
import { formatLongDate } from "@/lib/format";

export default function AttendanceHistoryPage() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const { status } = useSession();
  const router = useRouter();
  const { t } = useTranslation();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/workers/attendance")
      .then((res) => res.json())
      .then((data) => setWorkers(data.success ? data.workers || [] : []))
      .catch(() => setWorkers([]))
      .finally(() => setLoading(false));
  }, [status]);

  const handleEditAttendance = async (workerId, newStatus) => {
    setSaving(true);
    try {
      // The owner comes from the login session on the server.
      const res = await fetch("/api/attendance/today", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerId, newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(t(`attendance.${newStatus}`));
        setWorkers((prev) => prev.map((w) => (w._id === workerId ? { ...w, attendanceStatus: newStatus } : w)));
        setEditingId(null);
      } else {
        toast.error(data.message || "Failed to update");
      }
    } catch {
      toast.error("Server error");
    } finally {
      setSaving(false);
    }
  };

  if (status === "loading" || loading) return <Loading />;

  return (
    <div>
      <PageHeader title={t("attendance.title")} description={formatLongDate()} />
      <AttendanceTabs />

      {workers.length === 0 ? (
        <EmptyState icon={CalendarDaysIcon} title={t("attendance.noRecords")} />
      ) : (
        <Card as="ul" className="divide-y divide-line">
          {workers.map((w) => (
            <li key={w._id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar first={w.firstName} last={w.lastName} />
                <span className="truncate text-sm font-medium text-ink">
                  {w.firstName} {w.lastName}
                </span>
              </div>

              {editingId === w._id ? (
                <div className="flex items-center gap-2">
                  <StatusButtons className="flex-1" disabled={saving} onPick={(s) => handleEditAttendance(w._id, s)} />
                  <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                    {t("common.cancel")}
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <StatusPill status={w.attendanceStatus}>{t(`attendance.${w.attendanceStatus}`)}</StatusPill>
                  {w.locked ? (
                    <span className="flex items-center gap-1 text-xs text-faint" title={t("attendance.lockedPayoutDone")}>
                      <LockClosedIcon className="h-3.5 w-3.5" aria-hidden /> {t("attendance.lockedPayoutDone")}
                    </span>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={() => setEditingId(w._id)}>
                      {t("common.edit")}
                    </Button>
                  )}
                </div>
              )}
            </li>
          ))}
        </Card>
      )}
    </div>
  );
}
