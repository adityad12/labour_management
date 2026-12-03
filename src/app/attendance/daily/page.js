"use client";
// Who was present / half day / absent on a chosen date.

import { useState, useEffect } from "react";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import AttendanceTabs from "@/app/components/AttendanceTabs";
import { Card, PageHeader, Spinner, StatusPill } from "@/app/components/ui";
import { formatLongDate } from "@/lib/format";

const formatDate = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const GROUPS = [
  { key: "present", title: "attendance.present", empty: "attendance.noWorkersPresent" },
  { key: "half", title: "attendance.half", empty: "attendance.noHalfDayWorkers" },
  { key: "absent", title: "attendance.absent", empty: "attendance.noAbsentWorkers" },
];

export default function DailyAttendancePage() {
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState({ present: [], half: [], absent: [] });
  const { status } = useSession();
  const router = useRouter();
  const { t } = useTranslation();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  const fetchAttendance = async (date) => {
    setLoading(true);
    try {
      const data = await fetch(`/api/attendance/by-date?date=${formatDate(date)}`, { credentials: "include" }).then((r) => r.json());
      const list = data.success ? data.attendance : [];
      const by = (s) => list.filter((w) => w.status?.toLowerCase() === s);
      setGroups({ present: by("present"), half: by("half"), absent: by("absent") });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "authenticated") fetchAttendance(selectedDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <div>
      <PageHeader title={t("attendance.title")} description={t("attendance.selectDate")} />
      <AttendanceTabs />

      <div className="grid gap-8 md:grid-cols-[20rem_1fr]">
        <Card className="h-fit p-3">
          <Calendar
            onChange={(date) => {
              setSelectedDate(date);
              fetchAttendance(date);
            }}
            value={selectedDate}
            maxDate={new Date()}
          />
        </Card>

        <div>
          <p className="mb-4 text-sm text-muted">
            {t("attendance.attendanceFor")} <span className="font-medium text-ink">{formatLongDate(selectedDate)}</span>
          </p>

          {loading ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : (
            <div className="space-y-6">
              {GROUPS.map(({ key, title, empty }) => (
                <section key={key}>
                  <div className="mb-2 flex items-center gap-2">
                    <StatusPill status={key}>{t(title)}</StatusPill>
                    <span className="text-xs tabular-nums text-faint">{groups[key].length}</span>
                  </div>
                  {groups[key].length === 0 ? (
                    <p className="text-sm text-faint">{t(empty)}</p>
                  ) : (
                    <p className="text-sm leading-relaxed text-ink">
                      {groups[key].map((w) => `${w.worker?.firstName ?? ""} ${w.worker?.lastName ?? ""}`.trim()).join(", ")}
                    </p>
                  )}
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
