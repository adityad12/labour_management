'use client';

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { RadialBarChart, RadialBar, PolarAngleAxis } from "recharts";
import { useTranslation } from "react-i18next";

export default function WorkerPage() {
  const [worker, setWorker] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewType, setViewType] = useState("weekly");
  const [transactionFilter, setTransactionFilter] = useState(5);
  const [transactionType, setTransactionType] = useState("all");
  const {t} = useTranslation()

  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const id = pathname.split("/").pop();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated" || !id) return;

    async function fetchWorkerAndTransactions() {
      try {
        const res = await fetch(`/api/workers/attendance/${id}`, {
          method: "GET",
          credentials: "include",
        });
        const data = await res.json();
        if (data.success) setWorker(data.worker);
        else return setError("Worker not found");

        const salaryRes = await fetch(`/api/workers/due-salary/${id}`, {
          method: "GET",
          credentials: "include",
        });
        const salaryData = await salaryRes.json();

        const borrowRes = await fetch(`/api/workers/borrow-transactions/${id}`, {
          method: "GET",
          credentials: "include",
        });
        const borrowData = await borrowRes.json();

        const combined = [
          ...(salaryData.success ? salaryData.transactions : []),
          ...(borrowData.success ? borrowData.transactions : []),
        ].sort((a, b) => new Date(b.date) - new Date(a.date));

        setTransactions(combined);
      } catch (err) {
        console.error("Failed to fetch worker or transactions:", err);
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    }

    fetchWorkerAndTransactions();
  }, [status, id]);

  if (loading) return <p className="text-black mt-20 text-center">Loading worker...</p>;
  if (error) return <p className="text-red-600 mt-20 text-center">{error}</p>;
  if (!worker) return <p className="text-black mt-20 text-center">No worker found.</p>;

  // --- Attendance helpers ---
  const isSameDay = (d1, d2) =>
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  const getTileClassName = ({ date, view }) => {
    if (view !== "month" || !worker?.attendance?.length) return "";
    const record = worker.attendance.find((a) => isSameDay(new Date(a.date), date));
    if (!record) return "";
    switch (record.status) {
      case "present": return "att-present";
      case "half": return "att-half";
      case "absent": return "att-absent";
      default: return "";
    }
  };

  const getAttendanceData = () => {
    if (!worker?.attendance) return { score: 0, total: 0 };
    const today = new Date();
    let start, end;

    if (viewType === "weekly") {
      start = new Date(today);
      start.setDate(today.getDate() - ((today.getDay() + 6) % 7)); // start of week
      end = new Date(start);
      end.setDate(start.getDate() + 6);
    } else {
      start = new Date(today.getFullYear(), today.getMonth(), 1);
      end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    }

    let score = 0, total = 0;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const record = worker.attendance.find((a) => isSameDay(new Date(a.date), d));
      if (!record) continue;
      total++;
      if (record.status === "present") score += 1;
      else if (record.status === "half") score += 0.5;
    }
    return { score, total };
  };

  const { score, total } = getAttendanceData();
  const percentage = total > 0 ? (score / total) * 100 : 0;
  const chartData = [{ name: `${viewType} Progress`, value: percentage, fill: "#22c55e" }];

  const filteredTransactions = transactions
    .filter(tx => {
      if (transactionType === "all") return true;
      if (transactionType === "salary") return tx.type === "credit" || tx.type === "debit";
      if (transactionType === "borrow") return tx.type === "borrow" || tx.type === "repay";
      return true;
    })
    .slice(0, transactionFilter === "all" ? undefined : transactionFilter);

  const borrowed = worker.borrowedAmount || 0;
  const due = worker.dueSalary || 0;

  const rawDiff = borrowed - due;      // can be +, -, or 0
  const absDiff = Math.abs(rawDiff);   // always positive for display

  let colorClass = "text-black";       // default for zero

  if (rawDiff > 0) {
    colorClass = "text-red-600";       // borrowed > due
  } else if (rawDiff < 0) {
    colorClass = "text-green-600";     // due > borrowed
  }

  // --- Print handler ---
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="p-6">
  {/* Worker name + Print button */}
  <div className="flex justify-between items-center mb-2">
    <h1 className="text-2xl text-black font-bold">
      {worker.firstName} {worker.lastName}
    </h1>
    <button
      onClick={handlePrint}
      className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
    >
      {t("common.print")}
    </button>
  </div>

  <p className="text-black mb-1">{t("common.phone")}: {worker.phone}</p>
  <p className="text-black mb-4">
    {t("workers.wage")}: {worker.wageType === "daily" ? `₹${worker.wageAmount}/${t("common.perDay")}` : `₹${worker.wageAmount}/month`}
  </p>

      {/* Attendance + Chart */}
      <div className="bg-white shadow-md p-4 rounded-lg flex flex-col md:flex-row gap-6">
        <div className="flex-1">
          <h2 className="text-xl text-black font-semibold mb-2">{t("workers.attendanceCalendar")}</h2>
          <Calendar tileClassName={getTileClassName} className="border-none" showNeighboringMonth={false} />
          <div className="mt-4 flex flex-wrap gap-4 text-black text-sm">
            <span className="flex items-center gap-1"><span className="w-4 h-4 bg-green-500 rounded-full"></span> {t("workers.present")}</span>
            <span className="flex items-center gap-1"><span className="w-4 h-4 bg-yellow-500 rounded-full"></span> {t("workers.half")}</span>
            <span className="flex items-center gap-1"><span className="w-4 h-4 bg-red-500 rounded-full"></span> {t("workers.absent")}</span>
            <span className="flex items-center gap-1"><span className="w-4 h-4 bg-gray-300 rounded-full"></span> {t("workers.notMarked")}</span>
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center">
         <h2 className="text-xl text-black font-semibold mb-2">
          {viewType === "weekly"
            ? t("workers.weeklyAttendance")
            : t("workers.monthlyAttendance")}
        </h2>

          <div className="flex gap-2 mb-4">
            <button className={`px-3 py-1 rounded ${viewType === "weekly" ? "bg-blue-500 text-white" : "bg-gray-200 text-black"}`} onClick={() => setViewType("weekly")}>{t("workers.weekly")}</button>
            <button className={`px-3 py-1 rounded ${viewType === "monthly" ? "bg-blue-500 text-white" : "bg-gray-200 text-black"}`} onClick={() => setViewType("monthly")}>{t("workers.monthly")}</button>
          </div>
          <RadialBarChart width={200} height={200} cx="50%" cy="50%" innerRadius="80%" outerRadius="100%" barSize={20} data={chartData} startAngle={90} endAngle={-270}>
            <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
            <RadialBar background clockWise dataKey="value" cornerRadius={10} />
          </RadialBarChart>
          <p className="text-black mt-2 font-semibold">{score}/{total} Days</p>
        </div>
      </div>

      {/* Salary + Borrow */}
      <div className="bg-white shadow-md p-4 rounded-lg mt-6">
        <h2 className="text-xl text-black font-semibold mb-2">{t("workers.salaryBorrowInfo")}</h2>
        <p className="text-black font-medium mb-2">{t("workers.dueSalary")}: ₹{worker.dueSalary?.toLocaleString()}</p>
        <p className="text-black font-medium mb-4">{t("workers.currentBorrowed")}: ₹{worker.borrowedAmount?.toLocaleString()}</p>
          <p className={`font-medium mb-4 ${colorClass}`}>
            {t("workers.currentBalance")}: ₹{absDiff.toLocaleString()}
          </p>

        <div className="flex items-center gap-2 mb-2">
          <label className="text-black font-medium">{t("workers.type")}:</label>
          <select className="border text-black px-2 py-1 rounded" value={transactionType} onChange={(e) => setTransactionType(e.target.value)}>
            <option value="all">{t("common.all")}</option>
            <option value="salary">{t("common.salary")}</option>
            <option value="borrow">{t("common.borrow")}</option>
          </select>
        </div>

        <div className="flex items-center gap-2 mb-2">
          <label className="text-black font-medium">{t("workers.show")}:</label>
          <select className="border text-black px-2 py-1 rounded" value={transactionFilter} onChange={(e) => setTransactionFilter(e.target.value === "all" ? "all" : parseInt(e.target.value))}>
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value="all">{t("common.all")}</option>
          </select>
        </div>

        <h3 className="text-lg text-black font-semibold mt-2 mb-2">{t("workers.recentTransactions")}</h3>
        {filteredTransactions.length === 0 ? <p className="text-black">{t("workers.noTransactionsYet")}</p> :
          <ul className="space-y-2">
            {filteredTransactions.map(a => (
              <li key={a._id} className="p-2 border rounded bg-gray-50">
                <p className="text-black">
                  {a.type === "borrow" ? <>Borrowed ₹{a.amount} for {a.note}</> :
                  a.type === "repay" ? <>Repaid Loan ₹{a.amount} ({a.note})</> :
                  a.type === "credit" ? <>Worker earned (Pending Payout) ({a.note}) ₹{a.amount}</> :
                  a.type === "debit" ? <>Salary paid ₹{a.amount} ({a.note})</> :
                  <>₹{a.amount}</>}
                </p>
                <div className="text-sm text-gray-500">{new Date(a.date).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</div>
              </li>
            ))}
          </ul>
        }
      </div>
    </div>
  );
}
