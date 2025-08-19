"use client";
import { useEffect, useState } from "react";

export default function LedgerPage() {
  const [workers, setWorkers] = useState([]);
  const [selectedWorker, setSelectedWorker] = useState("all"); // default all workers
  const [transactionType, setTransactionType] = useState("both"); // "salary" | "borrow" | "both"
  const [limit, setLimit] = useState(10);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch workers
  useEffect(() => {
    fetch("/api/workers", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setWorkers(data.workers);
      });
  }, []);

  // Fetch transactions based on filters
  useEffect(() => {
    setLoading(true);
    const fetchLimit = limit === "all" ? "" : limit;

    const workerQuery =
      selectedWorker === "all" ? "" : `&workerId=${selectedWorker}`;
    const typeQuery =
      transactionType === "both" ? "" : `&category=${transactionType}`;

    fetch(`/api/ledger?limit=${fetchLimit}${workerQuery}${typeQuery}`, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setTransactions(data.transactions);
        else setTransactions([]);
      })
      .finally(() => setLoading(false));
  }, [selectedWorker, transactionType, limit]);

  return (
    <div className="max-w-3xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6 text-black">Ledger</h1>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Worker dropdown */}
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

        {/* Limit */}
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
                    : `${t.workerId?.firstName || "Worker"} ${t.workerId?.lastName || ""} borrowed ₹${
                        t.amount
                      } (${t.note || ""})`
                  : t.type === "credit"
                  ? `${t.workerId?.firstName || "Worker"} ${t.workerId?.lastName || ""} earned ₹${t.amount} (${
                      t.note || "Salary"
                    }) (Pending Payout)`
                  : `Salary paid ₹${t.amount} to ${
                      t.workerId?.firstName || "Worker"
                    } ${t.workerId?.lastName || ""}` }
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
