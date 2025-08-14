"use client";

import { useState, useEffect } from "react";
import StatCard from "@/app/components/StatCard";
import ActionButton from "@/app/components/ActionButton";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

export default function Dashboard() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [workersCount, setWorkersCount] = useState(0);
  const [markedCount, setMarkedCount] = useState(0);

  const router = useRouter();
  const { data: session, status } = useSession();

  // Redirect if not logged in
  useEffect(() => {
    if (status === "unauthenticated") router.push("/");
  }, [status, router]);

  // Fetch workers and today's attendance
  useEffect(() => {
    if (status !== "authenticated") return;

   async function fetchData() {
    try {
      const [workersRes, attendanceRes] = await Promise.all([
        fetch("/api/workers", { credentials: "include" }),
        fetch("/api/attendance/today", { credentials: "include" }),
      ]);

      const workersData = await workersRes.json();
      const attendanceData = await attendanceRes.json();

      if (workersData.success && workersData.workers) {
        setWorkers(workersData.workers);
        setWorkersCount(workersData.workers.length);
      }

      if (attendanceData.success && attendanceData.attendance) {
        // Only count Present or Half
        const attendedCount = attendanceData.attendance.filter(
          a => a.status === "present" || a.status === "half"
        ).length;
        setMarkedCount(attendedCount);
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

  const handleAddWorker = () => router.push("/workers/add");
  const handleMarkAttendance = () => router.push("/attendance");

  if (status === "loading" || loading) return <p className="text-center mt-10">Loading...</p>;
  if (error) return <p className="text-center mt-10 text-red-600">Error: {error}</p>;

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
              <h1 className="text-2xl font-bold mb-4 text-black">Workers List :</h1>
              <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {workers.map(worker => (
                  <li
                    key={worker._id}
                    className="bg-white p-4 border border-black rounded shadow flex flex-col justify-center items-center h-28 text-black"
                  >
                    <p className="font-semibold">{worker.firstName} {worker.lastName}</p>
                    <p>{worker.wageType === "daily" ? `₹${worker.wageAmount}/day` : `₹${worker.wageAmount}/month`}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Today's Attendance"
            value={`${markedCount} / ${workersCount}`}
            color={markedCount === workersCount ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}
          />
          <StatCard title="Pending Payouts" value="₹12,500" color="bg-yellow-100 text-yellow-800" />
          <StatCard title="Borrowed Money" value="₹4,200" color="bg-red-100 text-red-800" />
          <StatCard title="Amount to Collect" value="₹9,800" color="bg-blue-100 text-blue-800" />
        </div>

        {/* Quick Actions */}
        <h2 className="text-lg font-semibold text-black mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <ActionButton onClick={handleAddWorker} label="Add Worker" />
          <ActionButton onClick={handleMarkAttendance} label="Mark Attendance" />
          <ActionButton label="Record Borrow" />
          <ActionButton label="Make Payment" />
        </div>

        {/* Recent Activity */}
        <h2 className="text-lg font-semibold text-black mb-4">Recent Activity</h2>
        <ul className="bg-white text-black border border-black shadow rounded-lg divide-y">
          <li className="p-4">Ramesh borrowed ₹500</li>
          <li className="p-4">Anita marked present</li>
          <li className="p-4">Paid ₹2,000 to Suresh</li>
          <li className="p-4">Added new worker: Mohan</li>
          <li className="p-4">Ravi repaid ₹300</li>
        </ul>
      </main>
    </div>
  );
}
