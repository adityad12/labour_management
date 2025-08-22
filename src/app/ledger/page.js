"use client";
import { useEffect, useState, useMemo } from "react";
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

  // Expand/collapse all
  const [showDetails, setShowDetails] = useState(false);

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
    const workerQuery =
      selectedWorker === "all" ? "" : `&workerId=${selectedWorker}`;
    const typeQuery =
      transactionType === "both" ? "" : `&category=${transactionType}`;
    const dateQuery =
      startDate || endDate
        ? `&startDate=${startDate || ""}&endDate=${endDate || ""}`
        : "";

    fetch(
      `/api/ledger?limit=${fetchLimit}${workerQuery}${typeQuery}${dateQuery}`,
      {
        credentials: "include",
      }
    )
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

  // 🔹 Calculate oldBalance and newBalance for each transaction
  const transactionsWithBalance = useMemo(() => {
    let runningBorrow = 0;
    // Sort by date ascending to calculate correctly
    const sorted = [...transactions].sort(
      (a, b) => new Date(a.date) - new Date(b.date)
    );

    return sorted.map((t) => {
      const oldBalance = runningBorrow;

      if (t.category === "borrow") {
        if (t.type === "credit") {
          // repayment
          runningBorrow -= t.amount;
        } else {
          // borrowed
          runningBorrow += t.amount;
        }
      }
      const newBalance = runningBorrow;

      return { ...t, oldBalance, newBalance };
    });
  }, [transactions]);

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
      {/* (same filters as before) */}

      {/* Transactions */}
      {transactionsLoading ? (
        <p className="text-center text-black">Loading transactions...</p>
      ) : transactionsError ? (
        <p className="text-center text-red-600">{transactionsError}</p>
      ) : transactions.length === 0 ? (
        <p className="text-center text-black">No transactions found.</p>
      ) : (
        <div className="bg-white border border-black shadow rounded-lg">
          {/* Header row with toggle button */}
          <div className="flex justify-between items-center p-4 border-b">
            <h2 className="text-lg font-semibold text-black">
              Recent Transactions
            </h2>
            <button
              onClick={() => setShowDetails((prev) => !prev)}
              className="text-sm px-3 text-black py-1 border rounded bg-gray-100 hover:bg-gray-200"
            >
              {showDetails ? "Hide Details" : "Show Details"}
            </button>
          </div>

          <ul className="divide-y">
            {transactionsWithBalance
              .sort((a, b) => new Date(b.date) - new Date(a.date)) // back to newest first
              .map((t) => (
                <li
                  key={t._id}
                  className="p-4 flex justify-between items-center gap-6"
                >
                  {/* Left side: main message */}
                  <div>
                    <p className="text-black">
                      {t.category === "borrow"
                        ? t.type === "credit"
                          ? `${t.workerId?.firstName || "Worker"} ${
                              t.workerId?.lastName || ""
                            } repaid ₹${t.amount}`
                          : `${t.workerId?.firstName || "Worker"} ${
                              t.workerId?.lastName || ""
                            } borrowed ₹${t.amount} (${t.note || ""})`
                        : t.type === "credit"
                        ? `${t.workerId?.firstName || "Worker"} ${
                            t.workerId?.lastName || ""
                          } earned ₹${t.amount} (${
                            t.note || "Salary"
                          }) (Pending Payout)`
                        : `Salary paid ₹${t.amount} to ${
                            t.workerId?.firstName || "Worker"
                          } ${t.workerId?.lastName || ""}`}
                    </p>
                    <div className="text-sm text-gray-500">
                      {new Date(t.date).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </div>
                  </div>

                  {/* Right side: details (only when expanded & borrow type) */}
                  {showDetails && t.category === "borrow" && (
                    <div className="text-sm text-gray-700 text-right">
                      <p>Old Borrowed: ₹{t.oldBalance}</p>
                      <p>
                        Change: {t.type === "credit" ? "-" : "+"}₹{t.amount}
                      </p>
                      <p>New Borrowed: ₹{t.newBalance}</p>
                    </div>
                  )}
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}
