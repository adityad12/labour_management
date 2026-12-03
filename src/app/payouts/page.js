"use client";
// Pay salary, or repay a loan out of salary.

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  Button,
  Card,
  ConfirmDialog,
  Field,
  Input,
  List,
  ListItem,
  Loading,
  Notice,
  PageHeader,
  Segmented,
  Select,
  Stat,
} from "@/app/components/ui";
import ActivityIcon from "@/app/components/ActivityIcon";
import { formatDateTime, formatINR } from "@/lib/format";
import { maxRepayFromSalary } from "@/lib/wages";

function describeSalaryTx(a) {
  const name = a.workerId ? `${a.workerId.firstName} ${a.workerId.lastName}` : "Worker"; // worker may be deleted
  if (a.note?.startsWith("Attendance marked")) {
    const statusText = a.note.split(": ")[1] || "";
    const display = statusText.toLowerCase() === "half" ? "Half Day" : statusText;
    return { kind: "earned", text: `${name} earned (Attendance marked: ${display}) (Pending Payout)` };
  }
  if (a.type === "debit") return { kind: "paid", text: `Paid to ${name} (${a.note})` };
  return { kind: "earned", text: `${name} earned (${a.note})` };
}

export default function SalaryPage() {
  const [workers, setWorkers] = useState([]);
  const [selectedWorker, setSelectedWorker] = useState("");
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState({ tone: "info", text: "" });
  const [duePayment, setDuePayment] = useState(null);
  const [dueBorrow, setDueBorrow] = useState(null);
  const [activities, setActivities] = useState([]);
  const [limit, setLimit] = useState(5);
  const [refresh, setRefresh] = useState(false);
  const [todaysAttendance, setTodaysAttendance] = useState([]);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("salary"); // "salary" | "repay"
  const { t } = useTranslation();

  const [loadingWorkers, setLoadingWorkers] = useState(true);
  const [workersError, setWorkersError] = useState("");
  const [loadingDue, setLoadingDue] = useState(false);
  const [dueError, setDueError] = useState("");
  const [loadingActivities, setLoadingActivities] = useState(true);
  const [activitiesError, setActivitiesError] = useState("");

  const [showWarning, setShowWarning] = useState(false);
  const [pendingPaymentAmount, setPendingPaymentAmount] = useState(0);

  const router = useRouter();
  const { status } = useSession();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  // Reset the amount when mode or worker changes.
  useEffect(() => {
    setAmount("");
    setMessage({ tone: "info", text: "" });
  }, [mode, selectedWorker]);

  useEffect(() => {
    if (status !== "authenticated") return;
    setLoadingWorkers(true);
    fetch("/api/workers", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => (data.success ? setWorkers(data.workers) : setWorkersError("Failed to load workers")))
      .catch((err) => setWorkersError(err.message || "Something went wrong"))
      .finally(() => setLoadingWorkers(false));
  }, [status]);

  async function refreshWorkerDue(workerId) {
    try {
      setLoadingDue(true);
      setDueError("");
      const res = await fetch(`/api/workers/${workerId}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch worker");
      const data = await res.json();
      if (!data.success) throw new Error("Worker not found");
      setDuePayment(data.worker.dueSalary);
      setDueBorrow(data.worker.borrowedAmount);
      setWorkers((prev) => prev.map((w) => (w._id === workerId ? data.worker : w)));
    } catch (err) {
      setDueError(err.message || "Error fetching worker");
    } finally {
      setLoadingDue(false);
    }
  }

  useEffect(() => {
    if (!selectedWorker) {
      setDuePayment(null);
      setDueBorrow(null);
      return;
    }
    refreshWorkerDue(selectedWorker);
  }, [selectedWorker]);

  useEffect(() => {
    if (status !== "authenticated") return;
    setLoadingActivities(true);
    setActivitiesError("");
    fetch(`/api/salary/recent?limit=${limit}`, { credentials: "include" })
      .then((res) => res.json())
      .then((data) => (data.success ? setActivities(data.recent) : setActivitiesError("Failed to load recent activities")))
      .catch((err) => setActivitiesError(err.message || "Something went wrong"))
      .finally(() => setLoadingActivities(false));
  }, [limit, refresh, status]);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/attendance/today", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => setTodaysAttendance(data.success ? data.attendance : []))
      .catch(() => setTodaysAttendance([]));
  }, [refresh, status]);

  // ---- Pay salary
  async function handlePay(e) {
    e.preventDefault();
    setMessage({ tone: "info", text: "" });
    if (!selectedWorker || !amount) return;

    const paymentAmount = Number(amount);
    const worker = workers.find((w) => w._id === selectedWorker);
    if (!worker) return;

    const remainingDue = (duePayment || 0) - paymentAmount;
    const hasAttendanceToday = todaysAttendance.some((r) => r.workerId === selectedWorker);

    // Warn before leaving less than one day's wage unpaid (same rule as before).
    if (hasAttendanceToday && remainingDue > 0 && remainingDue < worker.wageAmount) {
      setPendingPaymentAmount(paymentAmount);
      setShowWarning(true);
      return;
    }
    await proceedPayment(paymentAmount);
  }

  async function proceedPayment(paymentAmount) {
    setMessage({ tone: "info", text: "" });
    setLoading(true);
    try {
      const res = await fetch("/api/salary/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ workerId: selectedWorker, amount: paymentAmount }),
      });
      const data = await res.json();
      if (data.success) {
        setAmount("");
        await refreshWorkerDue(selectedWorker);
        setMessage({ tone: "success", text: `✅ Paid ${formatINR(paymentAmount)} successfully` });
        setRefresh((p) => !p);
      } else {
        setMessage({ tone: "error", text: `❌ ${data.error}` });
      }
    } catch (err) {
      setMessage({ tone: "error", text: `❌ ${err.message || "Server error"}` });
    } finally {
      // Bug fix: on a network error `loading` was never reset, leaving the
      // pay button disabled until the page was reloaded.
      setLoading(false);
      setShowWarning(false);
    }
  }

  // ---- Repay a loan from salary
  const maxRepay = maxRepayFromSalary({ borrowedAmount: dueBorrow ?? 0, dueSalary: duePayment ?? 0 });

  const handleRepay = async (e) => {
    e.preventDefault();
    setMessage({ tone: "info", text: "" });
    // Bug fix: these errors used to go into workersError/dueError, which
    // replaced the worker dropdown / due box with the error text.
    if (!selectedWorker) return setMessage({ tone: "error", text: "Please select a worker" });
    if (!amount || Number(amount) <= 0) return setMessage({ tone: "error", text: "Please enter a valid amount" });
    // Bug fix: the limit only checked the loan; repaying from salary also
    // can't exceed the salary that's due.
    if (Number(amount) > maxRepay) {
      return setMessage({ tone: "error", text: `Amount cannot exceed ${formatINR(maxRepay)}` });
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/salary/repay/${selectedWorker}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(amount) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to repay");
      setAmount("");
      await refreshWorkerDue(selectedWorker);
      setMessage({ tone: "success", text: data.message });
      setRefresh((p) => !p);
    } catch (err) {
      console.error("Repay error:", err);
      setMessage({ tone: "error", text: err.message || "Something went wrong" });
    } finally {
      setLoading(false);
    }
  };

  if (status === "loading") return <Loading />;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageHeader title={t("payout.title")} />

      <Card className="p-5 sm:p-6">
        <Segmented
          className="mb-6 w-full"
          value={mode}
          onChange={setMode}
          options={[
            { value: "salary", label: t("payout.paySalary") },
            { value: "repay", label: t("payout.repayBorrowedMoney") },
          ]}
        />

        <form onSubmit={mode === "repay" ? handleRepay : handlePay} className="space-y-5">
          <Field label={t("borrow.selectWorker")} htmlFor="worker">
            {loadingWorkers ? (
              <Loading />
            ) : workersError ? (
              <Notice tone="error">{workersError}</Notice>
            ) : (
              <Select id="worker" value={selectedWorker} onChange={(e) => setSelectedWorker(e.target.value)} required>
                <option value="">{t("borrow.selectWorker")}</option>
                {workers.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.firstName} {w.lastName}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          {selectedWorker &&
            (loadingDue ? (
              <p className="text-muted">{t("payout.checkingDue")}…</p>
            ) : dueError ? (
              <Notice tone="error">{dueError}</Notice>
            ) : duePayment !== null ? (
              <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line">
                <Stat className="bg-surface p-3" label={t("payout.duePayment")} value={formatINR(duePayment)} tone="warn" />
                <Stat className="bg-surface p-3" label={t("payout.dueLoan")} value={formatINR(dueBorrow)} tone="bad" />
              </div>
            ) : null)}

          <Field label={t("payout.amount")} htmlFor="amount" hint={mode === "repay" && selectedWorker ? `Max ${formatINR(maxRepay)}` : undefined}>
            <div className="flex gap-2">
              <Input
                id="amount"
                type="number"
                inputMode="numeric"
                placeholder="₹"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                min="1"
                max={(mode === "repay" ? maxRepay : duePayment) ?? undefined}
                className="text-base font-medium"
              />
              <Button
                variant="secondary"
                className="h-11 shrink-0"
                disabled={!selectedWorker || duePayment === null}
                onClick={() => setAmount(String(mode === "repay" ? maxRepay : duePayment ?? 0))}
              >
                100%
              </Button>
            </div>
          </Field>

          <Notice tone={message.tone}>{message.text}</Notice>

          <Button type="submit" size="lg" block loading={loading}>
            {mode === "salary"
              ? loading ? t("payout.paying") : t("payout.paySalary")
              : loading ? t("payout.repaying") : t("payout.repayBorrowedMoney")}
          </Button>
        </form>
      </Card>

      {/* Recent salary transactions */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-muted">{t("payout.recentSalaryTransactions")}</h2>
          <Select className="!h-8 !w-20 !text-sm" value={limit} onChange={(e) => setLimit(e.target.value === "all" ? "all" : Number(e.target.value))} aria-label={t("workers.show")}>
            {[5, 10, 20, 50, "all"].map((v) => (
              <option key={v} value={v}>
                {v === "all" ? t("common.all") : v}
              </option>
            ))}
          </Select>
        </div>

        {loadingActivities ? (
          <Loading />
        ) : activitiesError ? (
          <Notice tone="error">{activitiesError}</Notice>
        ) : activities.length === 0 ? (
          <Card className="p-5 text-sm text-faint">{t("common.noActivity")}</Card>
        ) : (
          <List>
            {activities.map((a) => {
              const { kind, text } = describeSalaryTx(a);
              return (
                <ListItem key={a._id} className="flex items-center gap-3">
                  <ActivityIcon kind={kind} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-ink">{text}</p>
                    <p className="text-xs text-faint">{formatDateTime(a.date)}</p>
                  </div>
                  <p className={`shrink-0 text-sm font-medium tabular-nums ${a.type === "debit" ? "text-info" : "text-warn"}`}>
                    {formatINR(a.amount)}
                  </p>
                </ListItem>
              );
            })}
          </List>
        )}
      </section>

      <ConfirmDialog
        open={showWarning}
        title={t("payout.paySalary")}
        confirmLabel={t("common.yes")}
        cancelLabel={t("common.no")}
        loading={loading}
        onConfirm={() => proceedPayment(pendingPaymentAmount)}
        onCancel={() => setShowWarning(false)}
      >
        {t("payout.remainingDueWarning")}
      </ConfirmDialog>
    </div>
  );
}
