"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import {
  UsersIcon,
  BanknotesIcon,
  ArrowUpRightIcon,
  ArrowsRightLeftIcon,
  ScaleIcon,
  UserPlusIcon,
} from "@heroicons/react/24/outline";
import {
  Avatar,
  IconChip,
  Button,
  Card,
  EmptyState,
  List,
  ListItem,
  Loading,
  Notice,
  Progress,
  SectionTitle,
  Stat,
  StatusPill,
} from "@/app/components/ui";
import ActivityIcon from "@/app/components/ActivityIcon";
import { formatDateTime, formatINR, formatLongDate } from "@/lib/format";
import { describeActivity } from "@/lib/activity";

export default function Dashboard() {
  const { t } = useTranslation();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalDue, setTotalDue] = useState(0);
  const [presentWorkers, setPresentWorkers] = useState([]); // [{ worker, status }]
  const [recentActivities, setRecentActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activitiesError, setActivitiesError] = useState("");

  const router = useRouter();
  const { data: session, status } = useSession();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  // One request for the whole dashboard (was three, one of which downloaded
  // every attendance record ever). "Today" is decided on the server in IST.
  useEffect(() => {
    if (status !== "authenticated") return;
    setActivitiesLoading(true);
    fetch("/api/dashboard", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load dashboard, Try Refreshing Page");
        return res.json();
      })
      .then((data) => {
        if (!data.success) throw new Error(data.error || "Something went wrong");
        setWorkers(data.workers);
        setTotalDue(data.totalDue);
        setPresentWorkers(
          data.workers
            .filter((w) => w.todayStatus === "present" || w.todayStatus === "half")
            .map((worker) => ({ worker, status: worker.todayStatus }))
        );
        setRecentActivities(data.recentActivities);
      })
      .catch((err) => {
        setError(err.message || "Something went wrong");
        setActivitiesError(err.message || "Failed to load activities");
      })
      .finally(() => {
        setLoading(false);
        setActivitiesLoading(false);
      });
  }, [status]);

  if (status === "loading" || loading) return <Loading />;
  if (error) return <Notice tone="error">Error: {error}</Notice>;

  const workersCount = workers.length;
  const markedCount = presentWorkers.length;
  const totalBorrowed = workers.reduce((sum, w) => sum + (w.borrowedAmount || 0), 0);
  const diff = totalBorrowed - totalDue;
  const firstName = session?.user?.name?.split(" ")[0];

  return (
    <div className="space-y-10">
      <header>
        <p className="text-sm text-muted">{formatLongDate()}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
          {t("dashboard.welcome")} {firstName}
        </h1>
      </header>

      {workersCount === 0 ? (
        <EmptyState
          icon={UsersIcon}
          title={t("common.noWorker")}
          action={<Button href="/workers/add">{t("dashboard.addWorker")}</Button>}
        />
      ) : (
        <>
          {/* Today's attendance: the thing owners do every day */}
          <Card className="border-brand-100 bg-gradient-to-br from-brand-50 to-surface p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-muted">{t("dashboard.todayAttendance")}</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums text-ink">
                  {markedCount}
                  <span className="text-faint"> / {workersCount}</span>
                </p>
              </div>
              <Button href="/attendance">{t("dashboard.markAttendance")}</Button>
            </div>
            <Progress className="mt-4" value={workersCount ? markedCount / workersCount : 0} tone={markedCount === workersCount ? "good" : "warn"} />
          </Card>

          {/* Money at a glance */}
          <Card className="grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <Stat className="p-5" icon={BanknotesIcon} label={t("dashboard.pendingPayout")} value={formatINR(totalDue)} tone="warn" />
            <Stat className="p-5" icon={ArrowUpRightIcon} label={t("dashboard.borrowMoney")} value={formatINR(totalBorrowed)} tone="bad" />
            <Stat
              className="p-5"
              icon={ScaleIcon}
              label={diff > 0 ? t("dashboard.balanceMoney2") : t("dashboard.balanceMoney1")}
              value={formatINR(Math.abs(diff))}
              tone={diff > 0 ? "bad" : "good"}
            />
          </Card>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              { href: "/payouts", label: t("dashboard.makePayment"), icon: BanknotesIcon, tone: "info" },
              { href: "/borrow", label: t("dashboard.recordBorrow"), icon: ArrowsRightLeftIcon, tone: "bad" },
              { href: "/workers/add", label: t("dashboard.addWorker"), icon: UserPlusIcon, tone: "brand" },
            ].map(({ href, label, icon, tone }) => (
              <Link key={href} href={href} className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 text-sm font-medium text-ink transition-colors hover:bg-subtle">
                <IconChip icon={icon} tone={tone} />
                {label}
              </Link>
            ))}
          </div>
        </>
      )}

      <div className="grid gap-10 lg:grid-cols-2">
        <section>
          <SectionTitle>{t("dashboard.presentHalf")}</SectionTitle>
          {presentWorkers.length === 0 ? (
            <p className="text-sm text-faint">{t("dashboard.noAttendanceMarked")}</p>
          ) : (
            <List>
              {presentWorkers.map(({ worker, status: s }) => (
                <ListItem key={worker._id} className="flex items-center gap-3">
                  <Avatar first={worker.firstName} last={worker.lastName} />
                  <span className="flex-1 truncate text-sm text-ink">
                    {worker.firstName} {worker.lastName}
                  </span>
                  <StatusPill status={s}>{s === "half" ? t("attendance.half") : t("attendance.present")}</StatusPill>
                </ListItem>
              ))}
            </List>
          )}
        </section>

        <section>
          <SectionTitle>{t("dashboard.recentActivity")}</SectionTitle>
          {activitiesLoading ? (
            <Loading />
          ) : activitiesError ? (
            <Notice tone="error">{activitiesError}</Notice>
          ) : recentActivities.length === 0 ? (
            <p className="text-sm text-faint">{t("dashboard.noRecentActivity")}</p>
          ) : (
            <List>
              {recentActivities.map((a) => {
                const { text, kind } = describeActivity(a);
                return (
                  <ListItem key={a._id} className="flex items-center gap-3">
                    <ActivityIcon kind={kind} />
                    <div className="min-w-0">
                      <p className="truncate text-sm text-ink">{text}</p>
                      <p className="text-xs text-faint">{formatDateTime(a.date)}</p>
                    </div>
                  </ListItem>
                );
              })}
            </List>
          )}
        </section>
      </div>

      {workersCount > 0 && (
        <section>
          <SectionTitle action={<Button variant="ghost" size="sm" href="/workers">{t("navlinks.workers")} →</Button>}>
            {t("dashboard.workerList")}
          </SectionTitle>
          <List>
            {workers.map((worker) => (
              <ListItem key={worker._id} className="flex items-center gap-3">
                <Avatar first={worker.firstName} last={worker.lastName} />
                <span className="flex-1 truncate text-sm text-ink">
                  {worker.firstName} {worker.lastName}
                </span>
                <span className="text-sm tabular-nums text-muted">
                  {formatINR(worker.wageAmount)}/{worker.wageType === "daily" ? t("common.perDay") : t("common.perMonth")}
                </span>
              </ListItem>
            ))}
          </List>
        </section>
      )}
    </div>
  );
}
