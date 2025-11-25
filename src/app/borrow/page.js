"use client";

import { useState, useEffect } from "react";
import { ArrowRightIcon, ArrowLeftIcon } from "@heroicons/react/24/solid";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

export default function BorrowRepayForm() {
  const [workers, setWorkers] = useState([]);
  const [selectedWorker, setSelectedWorker] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState(""); // New state for borrow reason
  const [mode, setMode] = useState("borrow"); // "borrow" | "repay"
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [currentBorrowed, setCurrentBorrowed] = useState(null);
  const{t} = useTranslation();  

  const router = useRouter();
  const { data: session, status } = useSession();

  // GLOBAL recent activities
  const [transactions, setTransactions] = useState([]);
  const [limit, setLimit] = useState(5); // 5,10,20,50 or "all"

  // Loading and error states
  const [loadingWorkers, setLoadingWorkers] = useState(true);
  const [workersError, setWorkersError] = useState("");
  const [loadingBorrowed, setLoadingBorrowed] = useState(false);
  const [borrowedError, setBorrowedError] = useState("");
  const [loadingTransactions, setLoadingTransactions] = useState(true);
  const [transactionsError, setTransactionsError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  // Fetch workers
  useEffect(() => {
    (async () => {
      setLoadingWorkers(true);
      setWorkersError("");
      try {
        const res = await fetch("/api/workers");
        const data = await res.json();
        if (data.success) setWorkers(data.workers);
        else setWorkersError("Failed to load workers");
      } catch (e) {
        setWorkersError(e.message || "Error fetching workers");
      } finally {
        setLoadingWorkers(false);
      }
    })();
  }, []);

  // Fetch selected worker's borrowed amount
  useEffect(() => {
    (async () => {
      if (!selectedWorker) {
        setCurrentBorrowed(null);
        return;
      }
      setLoadingBorrowed(true);
      setBorrowedError("");
      try {
        const res = await fetch(`/api/workers/${selectedWorker}/borrowed`);
        const data = await res.json();
        if (data.success) setCurrentBorrowed(data.borrowedAmount);
        else setBorrowedError("Failed to fetch borrowed amount");
      } catch (e) {
        setBorrowedError(e.message || "Error fetching borrowed amount");
        setCurrentBorrowed(null);
      } finally {
        setLoadingBorrowed(false);
      }
    })();
  }, [selectedWorker]);

  // Fetch GLOBAL recent borrow/repay transactions
  const fetchGlobalTransactions = async (lmt = limit) => {
    setLoadingTransactions(true);
    setTransactionsError("");
    try {
      const fetchLimit = lmt === "all" ? "all" : lmt;
      const res = await fetch(`/api/borrow/transactions?limit=${fetchLimit}`);
      const data = await res.json();
      if (data.success) setTransactions(data.transactions);
      else setTransactionsError("Failed to load transactions");
    } catch (e) {
      setTransactionsError(e.message || "Error fetching transactions");
      setTransactions([]);
    } finally {
      setLoadingTransactions(false);
    }
  };

  useEffect(() => {
    fetchGlobalTransactions(limit);
  }, [limit]);

  // Handle submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedWorker || !amount || (mode === "borrow" && !reason.trim())) {
      setMessage(
        "Please select a worker, enter an amount" +
          (mode === "borrow" ? ", and provide a reason" : "")
      );
      return;
    }

    if (mode === "repay" && parseFloat(amount) > (currentBorrowed || 0)) {
      setMessage(
        `Repay amount cannot exceed ₹${(currentBorrowed || 0).toLocaleString(
          "en-IN"
        )}`
      );
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const res = await fetch(`/api/workers/${mode}/${selectedWorker}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, reason: mode === "borrow" ? reason : undefined }),
      });
      const data = await res.json();

      if (data.success) {
        setMessage(`${mode === "borrow" ? "Borrow" : "Repay"} successful`);
        setAmount("");
        setReason(""); // Reset reason after borrow
        setCurrentBorrowed(data.updatedBorrowedAmount ?? null);
        fetchGlobalTransactions(); // refresh activity feed
      } else {
        setMessage(data.message || "Something went wrong");
      }
    } catch (error) {
      setMessage("Server error");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="max-w-xl mx-auto mt-10 border rounded-xl border-black shadow-lg p-6">
        {/* Tabs */}
        <div className="flex border-b mb-4">
          <button
            onClick={() => setMode("borrow")}
            className={`flex-1 py-2 text-black text-center ${
              mode === "borrow" ? "border-b-2 border-blue-500 font-semibold" : ""
            }`}
          >
            {t("borrow.title")}
          </button>
          <button
            onClick={() => setMode("repay")}
            className={`flex-1 py-2 text-black text-center ${
              mode === "repay" ? "border-b-2 border-blue-500 font-semibold" : ""
            }`}
          >
            {t("borrow.repay")}
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-row items-center space-x-2">
            <h1 className="w-1/2 border text-black border-black px-3 py-1.5 rounded-lg flex items-center justify-center">
              {t("borrow.owner")}
            </h1>
            {mode === "borrow" ? (
              <ArrowRightIcon className="w-6 h-6 text-black" />
            ) : (
              <ArrowLeftIcon className="w-6 h-6 text-gray-600" />
            )}

            {loadingWorkers ? (
              <div className="w-1/2 text-center text-black">Loading workers...</div>
            ) : workersError ? (
              <div className="w-1/2 text-center text-red-600">{workersError}</div>
            ) : (
              <select
                className="w-1/2 border text-black rounded-lg px-3 py-2"
                value={selectedWorker}
                onChange={(e) => setSelectedWorker(e.target.value)}
              >
                <option value="">{t("borrow.selectWorker")}</option>
                {workers.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.firstName} {w.lastName}
                  </option>
                ))}
              </select>
            )}
          </div>

          {selectedWorker && (
            <>
              {loadingBorrowed ? (
                <p className="text-sm text-gray-700 text-center">{t("payout.checkingBorrowedAmount")}...</p>
              ) : borrowedError ? (
                <p className="text-sm text-red-600 text-center">{borrowedError}</p>
              ) : currentBorrowed !== null ? (
                <p className="text-sm text-gray-700 text-center">
                  {t("payout.currentBorrowedAmount")}:{" "}
                  <span className="font-semibold">
                    ₹{currentBorrowed.toLocaleString("en-IN")}
                  </span>
                </p>
              ) : null}
            </>
          )}

          {/* Amount Input */}
          <input
            type="number"
            placeholder={t("borrow.enterAmount")}
            className="w-full border text-black rounded-lg px-3 py-2"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          {/* Reason Input only for borrow */}
          {mode === "borrow" && (
            <input
              type="text"
              placeholder={t("borrow.enterReason")}
              className="w-full border text-black rounded-lg px-3 py-2"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
            />
          )}

          <button
            type="submit"
            className="w-full bg-blue-500 text-white py-2 rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={loading}
          >
            {loading ? t("borrow.processing") : t("borrow.submit")}
          </button>
        </form>

        {message && <p className="mt-4 text-center text-sm text-gray-700">{message}</p>}
      </div>

      {/* GLOBAL Recent Activity */}
      <div className="max-w-xl mx-auto mt-10 border rounded-xl border-black shadow-lg p-6">
        <div className="flex justify-between items-center mb-2">
          <h2 className="text-lg text-black font-semibold">{t("borrow.recentBorrowTransactions")}</h2>
          <select
            value={limit}
            onChange={(e) =>
              setLimit(e.target.value === "all" ? "all" : Number(e.target.value))
            }
            className="border rounded text-black px-2 py-1 text-sm"
          >
            {[5, 10, 20, 50, "all"].map((val) => (
              <option key={val} value={val}>
                {val === "all" ? "All" : val}
              </option>
            ))}
          </select>
        </div>

        {loadingTransactions ? (
          <p className="text-sm text-black text-center">Loading transactions...</p>
        ) : transactionsError ? (
          <p className="text-sm text-red-600 text-center">{transactionsError}</p>
        ) : transactions.length === 0 ? (
          <p className="text-sm text-gray-600 text-center">{t("common.noActivity")}</p>
        ) : (
          <ul className="divide-y border rounded-lg">
            {transactions.map((t) => {
              const isBorrow = (t.type || "").toLowerCase().includes("borrow");
              const name = t.worker
                ? `${t.worker.firstName} ${t.worker.lastName}`
                : "Unknown worker";
              const when = new Date(t.date).toLocaleString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
              });
              return (
                <li key={t._id} className="px-3 py-2">
                  <div className="text-sm text-black">
                    {isBorrow ? (
                      <span>
                        {name} borrowed{" "}
                        <span className="font-semibold">
                          ₹{t.amount.toLocaleString("en-IN")}
                        </span>
                        {t.note ? ` (${t.note})` : ""}
                      </span>
                    ) : (
                      <span>
                        {name} repaid{" "}
                        <span className="font-semibold">
                          ₹{t.amount.toLocaleString("en-IN")}
                        </span> ({t.note})
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500">{when}</div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
