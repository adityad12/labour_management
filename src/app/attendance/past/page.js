"use client";
// Mark attendance for the previous 5 days.

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import AttendanceTabs from "@/app/components/AttendanceTabs";
import StatusButtons from "@/app/components/StatusButtons";
import { Card, Modal, PageHeader, Progress, Spinner, StatusPill } from "@/app/components/ui";
import { isoToDisplay } from "@/lib/format";

function toISODate(d) {
  const date = new Date(d);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function weekdayName(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "long" });
}

export default function AttendanceLastFiveDaysPage() {
  const router = useRouter();
  const { status } = useSession();
  const { t } = useTranslation();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  // Last 5 days, excluding today.
  const lastFiveDays = useMemo(
    () =>
      [...Array(5)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (i + 1));
        return toISODate(d);
      }),
    []
  );

  const [openDateISO, setOpenDateISO] = useState(null);
  const [workersForDay, setWorkersForDay] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [loadingMap, setLoadingMap] = useState({});
  const [dayStatus, setDayStatus] = useState({}); // iso -> { marked, total }

  useEffect(() => {
    if (status !== "authenticated") return;
    Promise.all(
      lastFiveDays.map((day) =>
        fetch(`/api/workers/attendance/unmarked?date=${day}`, { credentials: "include" })
          .then((r) => r.json())
          .then((data) =>
            data.success ? [day, { marked: data.markedWorkers.length, total: data.markedWorkers.length + data.unmarkedWorkers.length }] : null
          )
          .catch(() => null)
      )
    ).then((entries) => setDayStatus(Object.fromEntries(entries.filter(Boolean))));
  }, [status, lastFiveDays]);

  const openDate = async (iso) => {
    setOpenDateISO(iso);
    setModalLoading(true);
    try {
      const res = await fetch(`/api/workers/attendance/unmarked?date=${iso}`, { credentials: "include" });
      const data = await res.json();
      if (!data.success) throw new Error("Failed to load workers");
      setWorkersForDay([...data.unmarkedWorkers.map((w) => ({ ...w, attendanceStatus: null })), ...data.markedWorkers]);
    } catch {
      toast.error("Error loading workers");
      setOpenDateISO(null);
    } finally {
      setModalLoading(false);
    }
  };

  const markWorker = async (workerId, newStatus) => {
    setLoadingMap((prev) => ({ ...prev, [workerId]: true }));
    try {
      const res = await fetch("/api/attendance/past", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerId, status: newStatus, date: openDateISO }),
      });
      const data = await res.json();
      // Bug fix: a failed save used to show as "marked".
      if (!data.success) {
        toast.error(data.message || "Failed to mark attendance");
        return;
      }
      setWorkersForDay((prev) => prev.map((w) => (w._id === workerId ? { ...w, attendanceStatus: newStatus } : w)));
      setDayStatus((prev) => {
        const s = prev[openDateISO] || { marked: 0, total: workersForDay.length };
        return { ...prev, [openDateISO]: { marked: s.marked + 1, total: s.total } };
      });
    } catch {
      toast.error("Server error");
    } finally {
      setLoadingMap((prev) => ({ ...prev, [workerId]: false }));
    }
  };

  return (
    <div>
      <PageHeader title={t("attendance.title")} description={t("attendance.last5Days")} />
      <AttendanceTabs />

      <Card as="ul" className="divide-y divide-line">
        {lastFiveDays.map((d) => {
          const { marked = 0, total = 0 } = dayStatus[d] || {};
          const done = total > 0 && marked === total;
          return (
            <li key={d}>
              <button onClick={() => openDate(d)} className="flex w-full items-center gap-4 px-4 py-3.5 text-left transition-colors hover:bg-subtle">
                <div className="w-32 sm:w-44">
                  <p className="text-sm font-medium text-ink">{weekdayName(d)}</p>
                  <p className="text-xs text-faint">{isoToDisplay(d)}</p>
                </div>
                <Progress className="flex-1" value={total ? marked / total : 0} tone={done ? "good" : "warn"} />
                <span className={`w-14 text-right text-sm tabular-nums ${done ? "text-good" : marked === 0 && total > 0 ? "text-bad" : "text-muted"}`}>
                  {marked}/{total}
                </span>
                <span className="text-faint" aria-hidden>›</span>
              </button>
            </li>
          );
        })}
      </Card>

      <Modal
        open={!!openDateISO}
        onClose={() => {
          setOpenDateISO(null);
          setWorkersForDay([]);
          setLoadingMap({});
        }}
        title={openDateISO && `${weekdayName(openDateISO)}, ${isoToDisplay(openDateISO)}`}
      >
        {modalLoading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : workersForDay.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">{t("common.noWorker")}</p>
        ) : (
          <ul className="-mx-5 divide-y divide-line">
            {workersForDay.map((w) => (
              <li key={w._id} className="space-y-2 px-5 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-ink">
                    {w.firstName} {w.lastName}
                  </p>
                  {w.attendanceStatus ? (
                    <StatusPill status={w.attendanceStatus}>{t(`attendance.${String(w.attendanceStatus).toLowerCase()}`)}</StatusPill>
                  ) : loadingMap[w._id] ? (
                    <Spinner className="h-4 w-4" />
                  ) : null}
                </div>
                {!w.attendanceStatus && (
                  <StatusButtons className="w-full" disabled={loadingMap[w._id]} onPick={(s) => markWorker(w._id, s)} />
                )}
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  );
}
