"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

export default function SalaryPage() {
  const [workers, setWorkers] = useState([]);
  const [selectedWorker, setSelectedWorker] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [duePayment, setDuePayment] = useState(null);
  const [dueBorrow, setDueBorrow] = useState(null);
  const [activities, setActivities] = useState([]);
  const [limit, setLimit] = useState(5);
  const [refresh, setRefresh] = useState(false);
  const [todaysAttendance, setTodaysAttendance] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("salary")

  const{t} = useTranslation();

  const [loadingWorkers, setLoadingWorkers] = useState(true);
  const [workersError, setWorkersError] = useState("");

  const [loadingDue, setLoadingDue] = useState(false);
  const [dueError, setDueError] = useState("");

  const [loadingActivities, setLoadingActivities] = useState(true);
  const [activitiesError, setActivitiesError] = useState("");

  const [showWarning, setShowWarning] = useState(false);
  const [pendingPaymentAmount, setPendingPaymentAmount] = useState(0);

  const router = useRouter();
  const { data: session, status } = useSession(); 

  // Redirect unauthenticated users
  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

useEffect(() => {
  // reset when mode OR worker changes
  setAmount("");
}, [mode, selectedWorker]);
  
  const toggleMode = () => {
    setMode((prev) => (prev === "salary" ? "repay" : "salary"));
  };

  // Fetch all workers
  useEffect(() => {
    setLoadingWorkers(true);
    setWorkersError("");
    fetch("/api/workers", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setWorkers(data.workers);
        else setWorkersError("Failed to load workers");
      })
      .catch((err) => setWorkersError(err.message || "Something went wrong"))
      .finally(() => setLoadingWorkers(false));
  }, []);

  // Fetch single worker’s latest due payment
  async function refreshWorkerDue(workerId) {
    try {
      setLoadingDue(true);
      const res = await fetch(`/api/workers/${workerId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch worker");
      const data = await res.json();
      if (data.success) {
        setDuePayment(data.worker.dueSalary);
        setDueBorrow(data.worker.borrowedAmount)
        setWorkers(prev =>
          prev.map(w => (w._id === workerId ? data.worker : w))
        );
      } else {
        setDueError("Worker not found");
      }
    } catch (err) {
      setDueError(err.message || "Error fetching worker");
    } finally {
      setLoadingDue(false);
    }
  }

  // Update due payment whenever a worker is selected
  useEffect(() => {
    if (!selectedWorker) {
      setDuePayment(null);
      return;
    }
    refreshWorkerDue(selectedWorker);
  }, [selectedWorker]);

  // Fetch recent activities
  useEffect(() => {
    setLoadingActivities(true);
    setActivitiesError("");
    const fetchLimit = limit === "all" ? "all" : limit;
    fetch(`/api/salary/recent?limit=${fetchLimit}`, { credentials: "include" })

      .then((res) => res.json())
      .then((data) => {
        if (data.success) setActivities(data.recent);
        else setActivitiesError("Failed to load recent activities");
      })
      .catch((err) => setActivitiesError(err.message || "Something went wrong"))
      .finally(() => setLoadingActivities(false));
  }, [limit, refresh]);

  // Fetch today's attendance
  useEffect(() => {
    fetch("/api/attendance/today", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setTodaysAttendance(data.attendance);
        else setTodaysAttendance([]);
      })
      .catch(() => setTodaysAttendance([]));
  }, [refresh]);

  // Handle salary payment
  async function handlePay(e) {
    e.preventDefault();
    setMessage("");

    if (!selectedWorker || !amount) return;

    const paymentAmount = Number(amount);
    const worker = workers.find((w) => w._id === selectedWorker);
    if (!worker) return;

    const remainingDue = (duePayment || 0) - paymentAmount;

    const hasAttendanceToday = todaysAttendance.some(
      (record) => record.workerId === selectedWorker
    );

    if (hasAttendanceToday && remainingDue > 0 && remainingDue < worker.wageAmount) {
      setPendingPaymentAmount(paymentAmount);
      setShowWarning(true);
      return;
    }

    await proceedPayment(paymentAmount);
  }

  // Execute salary payment
  async function proceedPayment(paymentAmount) {
    setMessage("");
    setLoading(true);
    try {
      const res = await fetch("/api/salary/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          workerId: selectedWorker,
          amount: paymentAmount,
          lockAttendance: true
        }),
      });
      const data = await res.json();
      setLoading(false);
      if (data.success) {
        setMessage(`✅ Paid ₹${paymentAmount} successfully`);
        setAmount("");

        // 🔹 Refresh due payment for selected worker
        await refreshWorkerDue(selectedWorker);

        setRefresh(prev => !prev);
      } else {
        setMessage(`❌ ${data.error}`);
      }
    } catch (err) {
      setMessage(`❌ ${err.message || "Server error"}`);
    } finally {
      setShowWarning(false);
    }
  }

  const handleRepay = async (e) => {
  e.preventDefault();
  if (!selectedWorker) {
    setWorkersError("Please select a worker");
    return;
  }

  if (!amount || Number(amount) <= 0) {
    setDueError("Please enter a valid amount");
    return;
  }

  // ✅ Check: Cannot repay more than borrowed
  if (Number(amount) > (dueBorrow ?? 0)) {
    setMessage("Amount cannot exceed Borrowed Amount");
    return;
  }

  setLoading(true);
  setDueError(null);
  try {
    const res = await fetch(`/api/salary/repay/${selectedWorker}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(amount) }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "Failed to repay");
    }

    // ✅ Update UI after repayment
    setMessage(data.message);
    setDuePayment(null); // force refresh
    setAmount("");    
    
    await refreshWorkerDue(selectedWorker)
    setRefresh(prev => !prev);
  } catch (err) {
    console.error("Repay error:", err);
    setDueError(err.message || "Something went wrong");
  } finally {
    setLoading(false);
  }
};



  return (
    <div className="max-w-2xl mx-auto p-6">
      {/* Pay Salary */}
      <div className="p-6 bg-white shadow rounded-lg mb-8">
        <h1 className="text-xl font-bold mb-4 text-black">{t("payout.title")}</h1>
        <form onSubmit={mode === "repay" ? handleRepay : handlePay} className="space-y-4">
          {loadingWorkers ? (
            <p className="text-black">Loading workers...</p>
          ) : workersError ? (
            <p className="text-red-600">{workersError}</p>
          ) : (
            <select
              value={selectedWorker}
              onChange={(e) => setSelectedWorker(e.target.value)}
              className="w-full border border-gray-400 p-2 rounded text-black"
              required
            >
              <option value="">{t("borrow.selectWorker")}</option>
              {workers.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.firstName} {w.lastName}
                </option>
              ))}
            </select>
          )}

          {loadingDue ? (
            <p className="text-black">{t("payout.checkingDue")}...</p>
          ) : dueError ? (
            <p className="text-red-600">{dueError}</p>
          ) : duePayment !== null ? (
            <div className="w-full p-2 border border-gray-300 rounded bg-gray-100 text-black">
              <span className="font-semibold">{t("payout.duePayment")}: </span>₹{duePayment}
            </div>
          ) : null}

          {mode === "repay" && (
            loadingDue ? (
              <p className="text-black">{t("payout.currentBorrowedAmount")}...</p>
            ) : dueError ? (
              <p className="text-red-600">{dueError}</p>
            ) : duePayment !== null ? (
              <div className="w-full p-2 border border-gray-300 rounded bg-gray-100 text-black">
                <span className="font-semibold">{t("payout.dueLoan")}: </span>₹{dueBorrow}
              </div>
            ) : null
          )}

          {mode === "repay" ? (
            <div className="flex space-x-2">
              <input
                type="number"
                placeholder={t("payout.amount")}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="flex-1 border border-gray-400 p-2 rounded text-black"
                required
                min="1"
                max={duePayment ?? undefined}
              />
              <button
                type="button"
                onClick={() => setAmount(duePayment ?? 0)}
                className="px-3 py-2 bg-gray-200 text-black rounded hover:bg-gray-300"
              >
                100%
              </button>
            </div>
          ) : (
            <input
              type="number"
              placeholder={t("common.amount")}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full border border-gray-400 p-2 rounded text-black"
              required
              min="1"
              max={duePayment ?? undefined}
            />
          )}

          <button
            type="submit"
            disabled={loading}
            className={`w-full  text-white p-2 rounded-lg transition 
                       disabled:opacity-50 disabled:cursor-not-allowed
                       ${mode === "repay" ? "bg-blue-600 hover:bg-blue-700" : "bg-green-600 hover:bg-green-700"}`}
          >{mode === "salary"
          ? loading
            ? t("payout.paying")
            : t("payout.paySalary")
          : loading
            ? t("payout.repaying")
            : t("payout.repayBorrowedMoney")}

            
          </button>
        </form>

        {message && <p className="mt-4 text-center text-black">{message}</p>}

      </div>
        <div className="w-full flex justify-end mb-8">
  <button
    type="button"
    onClick={toggleMode}
    className={`text-white px-4 py-2 rounded-lg transition 
      disabled:opacity-50 disabled:cursor-not-allowed
      ${mode === "salary" ? "bg-blue-600 hover:bg-blue-700" : "bg-green-600 hover:bg-green-700"}`}
  >
    {mode === "salary" ? t("payout.repay") : t("payout.paySalary")}

  </button>
</div>




      {/* Recent Activity */}
      <div className="p-6 bg-white shadow rounded-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-black">{t("payout.recentSalaryTransactions")}</h2>
          <select
            value={limit}
            onChange={(e) =>
              setLimit(e.target.value === "all" ? "all" : Number(e.target.value))
            }
            className="border border-gray-400 rounded p-1 text-black"
          >
            {[5, 10, 20, 50, "all"].map((val) => (
              <option key={val} value={val}>
                {val === "all" ? "All" : val}
              </option>
            ))}
          </select>
        </div>

        {loadingActivities ? (
          <p className="text-center text-black">Loading activities...</p>
        ) : activitiesError ? (
          <p className="text-center text-red-600">{activitiesError}</p>
        ) : activities.length === 0 ? (
          <p className="text-center text-gray-500">{t("common.noActivity")}</p>
        ) : (
          <ul className="bg-white text-black border border-black shadow rounded-lg divide-y">
            {activities.map((a) => (
              <li key={a._id} className="p-4">
                <p>
                  {a.note && a.note.startsWith("Attendance marked")
                    ? (() => {
                        const statusText = a.note.split(": ")[1];
                        const displayStatus =
                          statusText.toLowerCase() === "half" ? "Half Day" : statusText;
                        return `${a.workerId.firstName} ${a.workerId.lastName} earned ₹${a.amount} (Attendance marked: ${displayStatus}) (Pending Payout)`;
                      })()
                    : a.type === "debit"
                    ? `Paid ₹${a.amount} to ${a.workerId.firstName} ${a.workerId.lastName} (${a.note})`
                    : `${a.workerId.firstName} ${a.workerId.lastName} earned ₹${a.amount} (${a.note})`}
                </p>
                <div className="text-sm text-gray-500">
                  {new Date(a.date).toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ⚠️ Warning Modal */}
      {showWarning && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-sm text-center">
            <p className="mb-4 text-black">
              {t("payout.remainingDueWarning")}
            </p>
            <div className="flex justify-around">
              <button
                className="bg-green-600 text-white px-4 py-2 rounded"
                onClick={() => proceedPayment(pendingPaymentAmount)}
              >
                {t("common.yes")}
              </button>
              <button
                className="bg-red-600 text-white px-4 py-2 rounded"
                onClick={() => setShowWarning(false)}
              >
                {t("common.no")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
