"use client";
import { use, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function SalaryPage() {
  const [workers, setWorkers] = useState([]);
  const [selectedWorker, setSelectedWorker] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [duePayment, setDuePayment] = useState(null);
  const [activities, setActivities] = useState([]);
  const [limit, setLimit] = useState(5); // can be number or "all"
  const [refresh, setRefresh] = useState(false);

  const router = useRouter();
  const { data: session, status } = useSession(); 

    useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  // Fetch workers
  useEffect(() => {
    fetch("/api/workers", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setWorkers(data.workers);
      });
  }, []);

  // Fetch due salary when worker changes
  useEffect(() => {
    if (!selectedWorker) {
      setDuePayment(null);
      return;
    }
    fetch(`/api/salary/due/${selectedWorker}`, { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setDuePayment(data.dueAmount);
      });
  }, [selectedWorker]);

  // Fetch recent activities
  useEffect(() => {
    const fetchLimit = limit === "all" ? "" : limit; // send empty to fetch all
    fetch(`/api/salary/recent?limit=${fetchLimit}`, { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) setActivities(data.recent);
      });
  }, [limit, refresh]);

  // Handle salary payment
  async function handlePay(e) {
    e.preventDefault();
    setMessage("");

    const res = await fetch("/api/salary/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        workerId: selectedWorker,
        amount: Number(amount),
      }),
    });

    const data = await res.json();
    if (data.success) {
      setMessage(`✅ Paid ₹${amount} successfully`);
      setAmount("");
      setSelectedWorker("");
      setDuePayment(null);
      setRefresh((prev) => !prev); // refresh activity list
    } else {
      setMessage(`❌ ${data.error}`);
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      {/* Pay Salary */}
      <div className="p-6 bg-white shadow rounded-lg">
        <h1 className="text-xl font-bold mb-4 text-black">Pay Salary</h1>
        <form onSubmit={handlePay} className="space-y-4">
          <select
            value={selectedWorker}
            onChange={(e) => setSelectedWorker(e.target.value)}
            className="w-full border border-gray-400 p-2 rounded text-black"
            required
          >
            <option value="">Select Worker</option>
            {workers.map((w) => (
              <option key={w._id} value={w._id}>
                {w.firstName} {w.lastName}
              </option>
            ))}
          </select>

          {duePayment !== null && (
            <div className="w-full p-2 border border-gray-300 rounded bg-gray-100 text-black">
              <span className="font-semibold">Due Payment: </span>₹{duePayment}
            </div>
          )}

          <input
            type="number"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full border border-gray-400 p-2 rounded text-black"
            required
            min="1"
            max={duePayment ?? undefined}
          />

          <button
            type="submit"
            className="w-full bg-green-600 text-white p-2 rounded-lg hover:bg-green-700"
          >
            Pay Salary
          </button>
        </form>

        {message && <p className="mt-4 text-center text-black">{message}</p>}
      </div>

      {/* Recent Activity */}
      <div className="mt-8 p-6 bg-white shadow rounded-lg">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-black">Recent Salary Transactions</h2>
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
                  ? `Paid ₹${a.amount} to ${a.workerId.firstName} ${a.workerId.lastName}`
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
      </div>
    </div>
  );
}
