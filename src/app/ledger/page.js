"use client";
import { useEffect, useState } from "react";

export default function LedgerPage() {
  const [workers, setWorkers] = useState([]);
  const [selectedWorker, setSelectedWorker] = useState("all"); 
  const [transactionType, setTransactionType] = useState("both"); 
  const [limit, setLimit] = useState(10);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🔹 New state for date filter
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Fetch workers
  useEffect(() => {
    fetch("/api/workers", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setWorkers(data.workers);
      });
  }, []);

  // Fetch transactions
  useEffect(() => {
    setLoading(true);
    const fetchLimit = limit === "all" ? "" : limit;

    const workerQuery =
      selectedWorker === "all" ? "" : `&workerId=${selectedWorker}`;
    const typeQuery =
      transactionType === "both" ? "" : `&category=${transactionType}`;
    const dateQuery =
      startDate || endDate
        ? `&startDate=${startDate || ""}&endDate=${endDate || ""}`
        : "";

    fetch(`/api/ledger?limit=${fetchLimit}${workerQuery}${typeQuery}${dateQuery}`, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setTransactions(data.transactions);
        else setTransactions([]);
      })
      .finally(() => setLoading(false));
  }, [selectedWorker, transactionType, limit, startDate, endDate]);

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6 text-black">Ledger</h1>

      {/* Filters */}
      {/* Filters */}
<div className="flex flex-col gap-4 mb-6">
  {/* Row 1: Worker + Transaction type */}
  <div className="flex flex-wrap gap-4">
    {/* Worker */}
    <select
      value={selectedWorker}
      onChange={(e) => setSelectedWorker(e.target.value)}
      className="border border-gray-400 p-2 rounded text-black"
    >
      <option value="all">All Workers</option>
      {workers.map((w) => (
        <option key={w._id} value={w._id}>
          {w.firstName} {w.lastName}
        </option>
      ))}
    </select>

    {/* Transaction type */}
    <select
      value={transactionType}
      onChange={(e) => setTransactionType(e.target.value)}
      className="border border-gray-400 p-2 rounded text-black"
    >
      <option value="both">Both</option>
      <option value="salary">Salary</option>
      <option value="borrow">Borrow</option>
    </select>
  </div>

  {/* Row 2: Date filters (left) + Limit filter (right) */}
  <div className="flex justify-between items-center gap-4">
    {/* Date filters */}
    <div className="flex gap-4">
      <div className="flex flex-col">
        <span className="text-sm text-gray-600 mb-1">From</span>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="border border-gray-400 p-2 rounded text-black"
        />
      </div>
      <div className="flex flex-col">
        <span className="text-sm text-gray-600 mb-1">Till</span>
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="border border-gray-400 p-2 rounded text-black"
        />
      </div>
    </div>

    {/* Limit filter */}
    <select
      value={limit}
      onChange={(e) =>
        setLimit(e.target.value === "all" ? "all" : Number(e.target.value))
      }
      className="border border-gray-400 p-2 rounded text-black"
    >
      {[5, 10, 20, 50, "all"].map((val) => (
        <option key={val} value={val}>
          {val === "all" ? "All" : val}
        </option>
      ))}
    </select>
  </div>
</div>


      {/* Transactions */}
      {loading ? (
        <p className="text-center text-black">Loading...</p>
      ) : transactions.length === 0 ? (
        <p className="text-center text-black">No transactions found.</p>
      ) : (
        <ul className="bg-white border border-black shadow rounded-lg divide-y">
          {transactions.map((t) => (
            <li key={t._id} className="p-4">
              <p className="text-black">
                {t.category === "borrow"
                  ? t.type === "credit"
                    ? `${t.workerId?.firstName || "Worker"} ${t.workerId?.lastName || ""} repaid ₹${t.amount}`
                    : `${t.workerId?.firstName || "Worker"} ${t.workerId?.lastName || ""} borrowed ₹${t.amount} (${t.note || ""})`
                  : t.type === "credit"
                  ? `${t.workerId?.firstName || "Worker"} ${t.workerId?.lastName || ""} earned ₹${t.amount} (${t.note || "Salary"}) (Pending Payout)`
                  : `Salary paid ₹${t.amount} to ${t.workerId?.firstName || "Worker"} ${t.workerId?.lastName || ""}`}
              </p>
              <div className="text-sm text-gray-500">
                {new Date(t.date).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
