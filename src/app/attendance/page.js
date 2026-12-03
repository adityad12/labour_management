"use client";
// Mark today's attendance: every worker in one list, one tap each.
// (Replaces the old one-card-at-a-time swiper; same API calls.)

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { UsersIcon } from "@heroicons/react/24/outline";
import AttendanceTabs from "@/app/components/AttendanceTabs";
import StatusButtons from "@/app/components/StatusButtons";
import WeeklyAttendanceChart from "@/app/components/weeklyRadialCharts";
import { Avatar, Button, Card, EmptyState, Loading, PageHeader, Progress, SectionTitle, Spinner, StatusPill } from "@/app/components/ui";
import { formatINR, formatLongDate } from "@/lib/format";
import { mondayISO } from "@/lib/attendanceStats";

const NOT_MARKED = "Not Marked Yet";

export default function AttendancePage() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [attendance, setAttendance] = useState({}); // workerId -> status
  const [workersAttendance, setWorkersAttendance] = useState([]);
  const [loadingWorker, setLoadingWorker] = useState(null);
  const { status } = useSession();
  const router = useRouter();
  const { t } = useTranslation();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    Promise.all([
      fetch("/api/workers", { credentials: "include" }).then((r) => r.json()),
      fetch("/api/attendance/today", { credentials: "include" }).then((r) => r.json()),
    ])
      .then(([dataWorkers, dataAttendance]) => {
        if (!dataWorkers.success) return;
        const map = {};
        dataWorkers.workers.forEach((w) => (map[w._id] = NOT_MARKED));
        if (dataAttendance.success) dataAttendance.attendance.forEach((a) => (map[a.workerId] = a.status));
        setWorkers(dataWorkers.workers);
        setAttendance(map);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [status]);

  const fetchWorkersAttendance = () =>
    // Only this week's records: that's all the weekly bars need.
    fetch(`/api/workers/attendance/all-workers?from=${mondayISO()}`, { credentials: "include" })
      .then((r) => r.json())
      .then(setWorkersAttendance)
      .catch((err) => console.error("Error fetching attendance:", err));

  useEffect(() => {
    if (status === "authenticated") fetchWorkersAttendance();
  }, [status]);

  const markAttendance = async (id, newStatus) => {
    setLoadingWorker(id);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerId: id, status: newStatus, remarks: "" }),
        credentials: "include",
      });
      const data = await res.json();
      if (!data.success) {
        // Bug fix: failures used to be silent.
        toast.error(data.message || data.error || "Failed to mark attendance");
        return;
      }
      setAttendance((prev) => ({ ...prev, [id]: newStatus }));
    } catch (err) {
      console.error(err);
      toast.error("Server error");
    } finally {
      setLoadingWorker(null);
      fetchWorkersAttendance();
    }
  };

  if (status === "loading" || loading) return <Loading />;

  const markedCount = workers.filter((w) => attendance[w._id] !== NOT_MARKED).length;

  return (
    <div>
      <PageHeader title={t("attendance.title")} description={formatLongDate()} />
      <AttendanceTabs />

      {!workers.length ? (
        <EmptyState icon={UsersIcon} title={t("common.noWorker")} action={<Button href="/workers/add">{t("workers.addWorker")}</Button>} />
      ) : (
        <div className="space-y-10">
          <section>
            <div className="mb-3 flex items-center justify-between gap-4">
              <p className="text-sm text-muted">
                <span className="font-medium text-ink tabular-nums">{markedCount}</span> / {workers.length}
              </p>
              <Progress className="w-40" value={markedCount / workers.length} tone={markedCount === workers.length ? "good" : "warn"} />
            </div>

            <Card as="ul" className="divide-y divide-line">
              {workers.map((worker) => {
                const s = attendance[worker._id];
                return (
                  <li key={worker._id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <Avatar first={worker.firstName} last={worker.lastName} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {worker.firstName} {worker.lastName}
                        </p>
                        <p className="text-xs text-faint">
                          {formatINR(worker.wageAmount)}/{worker.wageType === "daily" ? t("common.perDay") : t("common.perMonth")}
                        </p>
                      </div>
                    </div>
                    {loadingWorker === worker._id ? (
                      <Spinner className="h-5 w-5 self-center" />
                    ) : s === NOT_MARKED ? (
                      <StatusButtons className="w-full sm:w-auto" onPick={(st) => markAttendance(worker._id, st)} />
                    ) : (
                      <StatusPill status={s}>{t(`attendance.${s}`)}</StatusPill>
                    )}
                  </li>
                );
              })}
            </Card>
          </section>

          <section>
            <SectionTitle>{t("attendance.weeklyCharts")}</SectionTitle>
            <Card as="ul" className="divide-y divide-line">
              {workersAttendance?.workers?.map((worker) => (
                <WeeklyAttendanceChart key={worker._id} worker={worker} />
              ))}
            </Card>
          </section>
        </div>
      )}
    </div>
  );
}
