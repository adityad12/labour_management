"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LedgerPage() {
  const [workers, setWorkers] = useState([]);
  const [workersLoading, setWorkersLoading] = useState(true);
  const [workersError, setWorkersError] = useState("");

  const [selectedWorker, setSelectedWorker] = useState("all"); 
  const [transactionType, setTransactionType] = useState("both"); 
  const [limit, setLimit] = useState(10);
  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsError, setTransactionsError] = useState("");

  // Date filter
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: session, status } = useSession();
  const router = useRouter();

  // Redirect if not authenticated
  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  // Fetch workers
  useEffect(() => {
    setWorkersLoading(true);
    setWorkersError("");
    fetch("/api/workers", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch workers");
        return res.json();
      })
      .then((data) => {
        if (data.success) setWorkers(data.workers);
        else setWorkersError("Failed to load workers");
      })
      .catch((err) => setWorkersError(err.message))
      .finally(() => setWorkersLoading(false));
  }, []);

  // Fetch transactions
  useEffect(() => {
    setTransactionsLoading(true);
    setTransactionsError("");
    const fetchLimit = limit === "all" ? "" : limit;
    const workerQuery = selectedWorker === "all" ? "" : `&workerId=${selectedWorker}`;
    const typeQuery = transactionType === "both" ? "" : `&category=${transactionType}`;
    const dateQuery = startDate || endDate ? `&startDate=${startDate || ""}&endDate=${endDate || ""}` : "";

    fetch(`/api/ledger?limit=${fetchLimit}${workerQuery}${typeQuery}${dateQuery}`, {
      credentials: "include",
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch transactions");
        return res.json();
      })
      .then((data) => {
        if (data.success) setTransactions(data.transactions);
        else setTransactionsError("No transactions found");
      })
      .catch((err) => setTransactionsError(err.message))
      .finally(() => setTransactionsLoading(false));
  }, [selectedWorker, transactionType, limit, startDate, endDate]);

  const handlePrint = () => {
    window.print();
  };


  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-black">Ledger</h1>
        <button
          onClick={handlePrint}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          Print
        </button>
      </div>
      {/* Filters */}
      <div className="flex flex-col gap-4 mb-6">
        {/* Row 1: Worker + Transaction type */}
        <div className="flex flex-wrap gap-4">
          {workersLoading ? (
            <p className="text-black">Loading workers...</p>
          ) : workersError ? (
            <p className="text-red-600">{workersError}</p>
          ) : (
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
          )}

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

        {/* Row 2: Date filters + Limit */}
        <div className="flex justify-between items-center gap-4">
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
      {transactionsLoading ? (
        <p className="text-center text-black">Loading transactions...</p>
      ) : transactionsError ? (
        <p className="text-center text-red-600">{transactionsError}</p>
      ) : transactions.length === 0 ? (
        <p className="text-center text-black">No transactions found.</p>
      ) : (
        <ul className="bg-white border border-black shadow rounded-lg divide-y">
          {transactions.map((t) => (
            <li key={t._id} className="p-4">
              <p className="text-black">
                {t.category === "borrow"
                  ? t.type === "credit"
                    ? `${t.workerId?.firstName || "Worker"} ${t.workerId?.lastName || ""} repaid ₹${t.amount} (${t.note})`
                    : `${t.workerId?.firstName || "Worker"} ${t.workerId?.lastName || ""} borrowed ₹${t.amount} (${t.note || ""})`
                  : t.type === "credit"
                  ? `${t.workerId?.firstName || "Worker"} ${t.workerId?.lastName || ""} earned ₹${t.amount} (${t.note || "Salary"}) (Pending Payout)`
                  : `Salary paid ₹${t.amount} to ${t.workerId?.firstName || "Worker"} ${t.workerId?.lastName || ""} (${t.note})`}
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
