"use client";

import { useState, useEffect } from "react";
import StatCard from "@/app/components/StatCard";
import ActionButton from "@/app/components/ActionButton";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";

export default function Dashboard() {
  const { t } = useTranslation();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [workersCount, setWorkersCount] = useState(0);
  const [markedCount, setMarkedCount] = useState(0);
  const [totalDue, setTotalDue] = useState(0);
  const [totalBorrowed, setTotalBorrowed] = useState(0);
  const [presentWorkers, setPresentWorkers] = useState([]); // ✅ new state

  const [recentActivities, setRecentActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activitiesError, setActivitiesError] = useState("");

  const router = useRouter();
  const { data: session, status } = useSession();
  

  // Redirect if not logged in
  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  // Fetch total due salary
  useEffect(() => {
    async function fetchTotalDue() {
      try {
        const res = await fetch("/api/workers/due-salary/total");
        const data = await res.json();
        if (data.success) setTotalDue(data.totalDue);
      } catch (err) {
        console.error(err);
      }
    }
    fetchTotalDue();
  }, []);

  // Fetch workers and today's attendance
  useEffect(() => {
    if (status !== "authenticated") return;

    async function fetchData() {
      try {
        const res = await fetch("/api/workers/attendance/all-workers", {
          credentials: "include",
        });

        const data = await res.json();

        if (data.success && data.workers) {
          setWorkers(data.workers);
          setWorkersCount(data.workers.length);

          // Today's date
          const today = new Date().toISOString().split("T")[0];

          // Workers present/half today
          const todayPresentWorkers = data.workers.filter((worker) =>
            worker.attendance.some(
              (a) =>
                a.date.startsWith(today) &&
                (a.status === "present" || a.status === "half")
            )
          );

          setMarkedCount(todayPresentWorkers.length);
          setPresentWorkers(todayPresentWorkers); // ✅ save them

          // Calculate total borrowed money
          const borrowedTotal = data.workers.reduce(
            (sum, worker) => sum + (worker.borrowedAmount || 0),
            0
          );
          setTotalBorrowed(borrowedTotal);
        }
      } catch (err) {
        console.error(err);
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [status]);

  // Fetch recent activity (salary + borrow)
  useEffect(() => {
    async function fetchRecentActivities() {
      setActivitiesLoading(true);
      setActivitiesError("");
      try {
        const res = await fetch("/api/recent-activities?limit=5", {
          credentials: "include",
        });
        if (!res.ok) throw new Error("Failed to fetch activities, Try Refreshing Page");
        const data = await res.json();

        if (Array.isArray(data)) {
          setRecentActivities(data);
        } else {
          throw new Error("Unexpected response format");
        }
      } catch (err) {
        console.error(err);
        setActivitiesError(err.message || "Failed to load activities");
      } finally {
        setActivitiesLoading(false);
      }
    }

    fetchRecentActivities();
  }, []);

  const handleAddWorker = () => router.push("/workers/add");
  const handleMarkAttendance = () => router.push("/attendance");
  const handleBorrow = () => router.push("/borrow");
  const handlePayment = () => router.push("/payouts");
  const diff = totalBorrowed - totalDue;
  const absDiff = Math.abs(diff);
  const colorClass =
  diff > 0
    ? "bg-red-100 text-red-800"      // owes money
    : "bg-green-100 text-green-800"; // will receive or zero

  const title =
  diff > 0
    ? t("dashboard.balanceMoney2")
    : t("dashboard.balanceMoney1");

  if (status === "loading" || loading)
    return <p className="text-center text-black mt-10">Loading...</p>;
  if (error)
    return <p className="text-center mt-10 text-red-600">Error: {error}</p>;

  return (
    <div className="min-h-screen bg-gray-50">
      <main className="p-6">
        {/* Workers List */}
        <div className="mb-8">
          {workers.length === 0 ? (
            <div className="bg-white text-black border border-black shadow rounded-lg p-4 flex flex-col justify-center items-center h-32">
              <p className="mb-3">No workers found.</p>
              <ActionButton onClick={handleAddWorker} label="Add Worker" />
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold mb-4 text-black">
                {t("dashboard.workerList")}
              </h1>
              <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {workers.map((worker) => (
                  <li
                    key={worker._id}
                    className="bg-white p-4 border border-black rounded shadow flex flex-col justify-center items-center h-28 text-black"
                  >
                    <p className="font-semibold">
                      {worker.firstName} {worker.lastName}
                    </p>
                    <p>
                      {worker.wageType === "daily"
                        ? `₹${worker.wageAmount}/${t("common.perDay")}`
                        : `₹${worker.wageAmount}/${t("common.perMonth")}`}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title={t("dashboard.todayAttendance")}
            value={`${markedCount} / ${workersCount}`}
            color={
              markedCount === workersCount
                ? "bg-green-100 text-green-800"
                : "bg-yellow-100 text-yellow-800"
            }
          />
          <StatCard
            title={t("dashboard.pendingPayout")}
            value={`₹${totalDue.toLocaleString()}`}
            color={totalDue === 0 ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}
          />
          <StatCard
            title={t("dashboard.borrowMoney")}
            value={`₹${totalBorrowed.toLocaleString()}`}
            color={totalBorrowed === 0 ? "bg-green-100 text-green-800" :"bg-red-100 text-red-800"}
          />
          <StatCard
            title={title}
            value={`₹${absDiff.toLocaleString()}`}
            color={colorClass}
          />

        </div>

        {/* ✅ Present Workers Section */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-black mb-4">
              {t("dashboard.presentHalf")}
            </h2>
            {presentWorkers.length === 0 ? (
              <p className="text-gray-500">{t("dashboard.noAttendanceMarked")}</p>
            ) : (
              <ul className="bg-white border border-black rounded shadow divide-y text-black">
                {presentWorkers.map((w) => {
                  const todayStatus = w.attendance.find((a) =>
                    a.date.startsWith(new Date().toISOString().split("T")[0])
                  )?.status;

                  const capitalizedStatus =
                    todayStatus?.charAt(0).toUpperCase() + todayStatus?.slice(1);

                  return (
                    <li key={w._id} className="p-3">
                      {w.firstName} {w.lastName}{" "}
                      <span className="text-sm text-gray-500">
                        ({capitalizedStatus})
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>


        {/* Quick Actions */}
        <h2 className="text-lg font-semibold text-black mb-4">{t("dashboard.quickActions")}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <ActionButton onClick={handleAddWorker} label={t("dashboard.addWorker")} />
          <ActionButton onClick={handleMarkAttendance} label={t("dashboard.markAttendance")} />
          <ActionButton onClick={handleBorrow} label={t("dashboard.recordBorrow")}/>
          <ActionButton onClick={handlePayment} label={t("dashboard.makePayment")} />
        </div>
        



        {/* Recent Activity */}
        <h2 className="text-lg font-semibold text-black mb-4">
          {t("dashboard.recentActivity")}
        </h2>
        {activitiesLoading ? (
          <p className="text-center text-black">Loading activities...</p>
        ) : activitiesError ? (
          <p className="text-center text-red-600">{activitiesError}</p>
        ) : (
          <ul className="bg-white text-black border border-black shadow rounded-lg divide-y">
            {recentActivities.length === 0 ? (
              <li className="p-4 text-gray-500">{t("dashboard.noRecentActivity")}</li>
            ) : (
              recentActivities.map((a) => {
                let text = "";

                if (a.type === "salary") {
                  if (a.transactionType === "debit") {
                    text = `Paid ₹${a.amount.toLocaleString(
                      "en-IN"
                    )} to ${a.worker?.firstName || "Worker"}`;
                  } else {
                    text = `${
                      a.worker?.firstName || "Worker"
                    } earned ₹${a.amount.toLocaleString("en-IN")} (${
                      a.note || "Salary"
                    }) (Pending Payout)`;
                  }
                } else if (a.type === "borrow") {
                  if (a.transactionType === "repay") {
                    text = `${a.worker?.firstName || "Worker"} ${
                      a.worker?.lastName || ""
                    } repaid ₹${a.amount.toLocaleString("en-IN")}`;
                  } else {
                    text = `${a.worker?.firstName || "Worker"} ${
                      a.worker?.lastName || ""
                    } borrowed ₹${a.amount.toLocaleString("en-IN")}`;
                    if (a.note?.startsWith("Initial")) {
                      text += " (Initial)";
                    }
                  }
                } else if (
                  ["worker_archived", "worker_deleted", "worker_added"].includes(
                    a.type
                  )
                ) {
                  text = `${a.note}`;
                }

                return (
                  <li key={a._id} className="p-4">
                    <div className="text-black">{text}</div>
                    <div className="text-xs text-gray-500">
                      {new Date(a.date).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </div>
                  </li>
                );
              })
            )}
          </ul>
        )}
      </main>
    </div>
  );
}
