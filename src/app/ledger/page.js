"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

export default function LedgerPage() {
  const [workers, setWorkers] = useState([]);
  const [workersLoading, setWorkersLoading] = useState(true);
  const [workersError, setWorkersError] = useState("");

  const {t} = useTranslation();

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
    const fetchLimit = limit === "all" ? "all" : limit;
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

  return (
    <div className="max-w-3xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-black">{t("ledger.title")}</h1>
        <button
          onClick={handlePrint}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {t("common.print")}
        </button>
      </div>

      {/* 🔹 Filters */}
      <div className="mb-6 space-y-4">
        {/* First Row: Worker and Transaction Type */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Worker Filter */}
          <div>
            <label className="block text-sm font-medium text-black mb-1">
              {t("ledger.worker")}
            </label>

            {workersLoading ? (
              <p className="text-gray-500 text-sm">Loading workers...</p>
            ) : workersError ? (
              <p className="text-red-500 text-sm">{workersError}</p>
            ) : (
              <select
                value={selectedWorker}
                onChange={(e) => setSelectedWorker(e.target.value)}
                className="w-full border text-black px-3 py-2 rounded"
              >
                <option value="all">{t("common.all")}</option>
                {workers.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.firstName} {w.lastName}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Transaction Type Filter */}
          <div>
            <label className="block text-sm font-medium text-black mb-1">
              {t("ledger.transactionType")}
            </label>
            <select
              value={transactionType}
              onChange={(e) => setTransactionType(e.target.value)}
              className="w-full border px-3 text-black py-2 rounded"
            >
              <option value="both">{t("common.both")}</option>
              <option value="borrow">{t("common.borrow")}</option>
              <option value="salary">{t("common.salary")}</option>
            </select>
          </div>
        </div>

        {/* Second Row: Show Filter */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Limit Filter */}
          <div>
            <label className="block text-sm font-medium text-black mb-1">
              {t("ledger.show")}
            </label>
            <select
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              className="w-full border px-3 py-2 rounded text-black"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value="all">All</option>
            </select>
          </div>

          {/* Date Filters - Both on same line */}
          <div className="flex gap-6 sm:gap-8">
            {/* Start Date Filter */}
            <div className="w-1/4">
              <label className="block text-sm font-medium text-black mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border px-3 py-2 text-gray-500 rounded"
              />
            </div>

            {/* End Date Filter */}
            <div className="w-1/4 ml-2 ml-8 sm:ml-0">
              <label className="block text-sm font-medium text-black mb-1">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border px-3 py-2 text-gray-500 rounded"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 🔹 Transactions */}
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
              {t("ledger.recentTransactions")}
            </h2>
            <button
              onClick={() => setShowDetails((prev) => !prev)}
              className="text-sm px-3 text-black py-1 border rounded bg-gray-100 hover:bg-gray-200"
            >
              {showDetails ? t("ledger.hideDetails") : t("ledger.showDetails")}

            </button>
          </div>

          <ul className="divide-y">
            {transactions
              .sort((a, b) => new Date(b.date) - new Date(a.date)) // newest first
              .map((t) => (
                <li
                  key={t._id}
                  className="p-4 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 sm:gap-6"
                >
                  {/* Left side: main message */}
                  <div>
                    <p className="text-black">
                      {t.category === "borrow"
                        ? t.type === "credit"
                          ? `${t.workerId?.firstName || "Worker"} ${
                              t.workerId?.lastName || ""
                            } repaid ₹${t.amount} (${t.note})`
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
                          } ${t.workerId?.lastName || ""} (${t.note})`}
                    </p>
                    <div className="text-sm text-gray-500">
                      {new Date(t.date).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </div>

                    {/* On mobile, show details below */}
                    {showDetails && (
                      <div className="block sm:hidden mt-1 text-sm text-gray-700">
                        {t.category === "borrow" ? (
                          <div className="flex justify-between">
                            <p className="text-red-500">Old: ₹{t.oldAmount}</p>
                            <p className="text-green-500">New: ₹{t.newAmount}</p>
                          </div>
                        ) : (
                          <div className="flex justify-between">
                            <p className="text-blue-500">Old : ₹{t.oldBalance}</p>
                            <p className="text-purple-500">New : ₹{t.newBalance}</p>
                          </div>
                        )}
                      </div>
                    )}
                    </div>

                  {/* On desktop, show details on right */}
                  {showDetails && (
                    <div className="hidden sm:block text-sm text-gray-700 text-right">
                      {t.category === "borrow" ? (
                        <>
                          <p className="text-red-500">Old: ₹{t.oldAmount}</p>
                          <p className="text-green-500">New: ₹{t.newAmount}</p>
                        </>
                      ) : (
                        <>
                          <p className="text-blue-500">
                            Old : ₹{t.oldBalance}
                          </p>
                          <p className="text-purple-500">
                            New : ₹{t.newBalance}
                          </p>
                        </>
                      )}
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