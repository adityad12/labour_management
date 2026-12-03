"use client";
// Owner lends money to a worker (borrow) or receives it back in cash (repay).

import { useState, useEffect } from "react";
import { ArrowRightIcon, ArrowLeftIcon } from "@heroicons/react/24/solid";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Button, Card, Field, Input, List, ListItem, Loading, Notice, PageHeader, Segmented, Select } from "@/app/components/ui";
import ActivityIcon from "@/app/components/ActivityIcon";
import { formatDateTime, formatINR } from "@/lib/format";

export default function BorrowRepayForm() {
  const [workers, setWorkers] = useState([]);
  const [selectedWorker, setSelectedWorker] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [mode, setMode] = useState("borrow"); // "borrow" | "repay"
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ tone: "info", text: "" });
  const [currentBorrowed, setCurrentBorrowed] = useState(null);
  const { t } = useTranslation();

  const router = useRouter();
  const { status } = useSession();

  const [transactions, setTransactions] = useState([]);
  const [limit, setLimit] = useState(5);

  const [loadingWorkers, setLoadingWorkers] = useState(true);
  const [workersError, setWorkersError] = useState("");
  const [loadingBorrowed, setLoadingBorrowed] = useState(false);
  const [borrowedError, setBorrowedError] = useState("");
  const [loadingTransactions, setLoadingTransactions] = useState(true);
  const [transactionsError, setTransactionsError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    (async () => {
      setLoadingWorkers(true);
      setWorkersError("");
      try {
        const data = await fetch("/api/workers").then((r) => r.json());
        if (data.success) setWorkers(data.workers);
        else setWorkersError("Failed to load workers");
      } catch (e) {
        setWorkersError(e.message || "Error fetching workers");
      } finally {
        setLoadingWorkers(false);
      }
    })();
  }, [status]);

  useEffect(() => {
    (async () => {
      if (!selectedWorker) {
        setCurrentBorrowed(null);
        return;
      }
      setLoadingBorrowed(true);
      setBorrowedError("");
      try {
        const data = await fetch(`/api/workers/${selectedWorker}/borrowed`).then((r) => r.json());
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

  const fetchGlobalTransactions = async (lmt = limit) => {
    setLoadingTransactions(true);
    setTransactionsError("");
    try {
      // /api/borrow/transactions caps the list at 100 ("all" is treated as the cap).
      const data = await fetch(`/api/borrow/transactions?limit=${lmt === "all" ? 100 : lmt}`).then((r) => r.json());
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
    if (status === "authenticated") fetchGlobalTransactions(limit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [limit, status]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedWorker || !amount || (mode === "borrow" && !reason.trim())) {
      setMessage({
        tone: "error",
        text: "Please select a worker, enter an amount" + (mode === "borrow" ? ", and provide a reason" : ""),
      });
      return;
    }
    if (mode === "repay" && parseFloat(amount) > (currentBorrowed || 0)) {
      setMessage({ tone: "error", text: `Repay amount cannot exceed ${formatINR(currentBorrowed || 0)}` });
      return;
    }

    setLoading(true);
    setMessage({ tone: "info", text: "" });
    try {
      const res = await fetch(`/api/workers/${mode}/${selectedWorker}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, reason: mode === "borrow" ? reason : undefined }),
      });
      const data = await res.json();
      if (data.success) {
        setMessage({ tone: "success", text: `${mode === "borrow" ? "Borrow" : "Repay"} successful` });
        setAmount("");
        setReason("");
        setCurrentBorrowed(data.updatedBorrowedAmount ?? null);
        fetchGlobalTransactions();
      } else {
        setMessage({ tone: "error", text: data.message || "Something went wrong" });
      }
    } catch (error) {
      console.error(error);
      setMessage({ tone: "error", text: "Server error" });
    } finally {
      setLoading(false);
    }
  };

  if (status === "loading") return <Loading />;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageHeader title={`${t("borrow.borrow")} / ${t("borrow.repay")}`} />

      <Card className="p-5 sm:p-6">
        <Segmented
          className="mb-6 w-full"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setMessage({ tone: "info", text: "" });
          }}
          options={[
            { value: "borrow", label: t("borrow.title") },
            { value: "repay", label: t("borrow.repay") },
          ]}
        />

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Direction of money: owner -> worker (borrow) or worker -> owner (repay) */}
          <Field
            label={
              <span className="flex items-center gap-1.5">
                {t("borrow.owner")}
                {mode === "borrow" ? <ArrowRightIcon className="h-3.5 w-3.5 text-faint" /> : <ArrowLeftIcon className="h-3.5 w-3.5 text-faint" />}
                {t("borrow.selectWorker")}
              </span>
            }
            htmlFor="worker"
            hint={
              selectedWorker &&
              (loadingBorrowed
                ? `${t("payout.checkingBorrowedAmount")}…`
                : currentBorrowed !== null
                  ? `${t("payout.currentBorrowedAmount")}: ${formatINR(currentBorrowed)}`
                  : null)
            }
          >
            {loadingWorkers ? (
              <Loading />
            ) : workersError ? (
              <Notice tone="error">{workersError}</Notice>
            ) : (
              <Select id="worker" value={selectedWorker} onChange={(e) => setSelectedWorker(e.target.value)}>
                <option value="">{t("borrow.selectWorker")}</option>
                {workers.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.firstName} {w.lastName}
                  </option>
                ))}
              </Select>
            )}
          </Field>

          <Notice tone="error">{borrowedError}</Notice>

          <Field label={t("borrow.enterAmount")} htmlFor="amount">
            <Input id="amount" type="number" inputMode="numeric" min="1" placeholder="₹" value={amount} onChange={(e) => setAmount(e.target.value)} className="text-base font-medium" />
          </Field>

          {mode === "borrow" && (
            <Field label={t("borrow.reason")} htmlFor="reason">
              <Input id="reason" type="text" placeholder={t("borrow.enterReason")} value={reason} onChange={(e) => setReason(e.target.value)} required />
            </Field>
          )}

          <Notice tone={message.tone}>{message.text}</Notice>

          <Button type="submit" size="lg" block loading={loading}>
            {loading ? t("borrow.processing") : t("borrow.submit")}
          </Button>
        </form>
      </Card>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-muted">{t("borrow.recentBorrowTransactions")}</h2>
          <Select className="!h-8 !w-20 !text-sm" value={limit} onChange={(e) => setLimit(e.target.value === "all" ? "all" : Number(e.target.value))} aria-label={t("workers.show")}>
            {[5, 10, 20, 50, "all"].map((v) => (
              <option key={v} value={v}>
                {v === "all" ? t("common.all") : v}
              </option>
            ))}
          </Select>
        </div>

        {loadingTransactions ? (
          <Loading />
        ) : transactionsError ? (
          <Notice tone="error">{transactionsError}</Notice>
        ) : transactions.length === 0 ? (
          <Card className="p-5 text-sm text-faint">{t("common.noActivity")}</Card>
        ) : (
          <List>
            {transactions.map((tx) => {
              const isBorrow = (tx.type || "").toLowerCase().includes("borrow");
              const name = tx.worker ? `${tx.worker.firstName} ${tx.worker.lastName}` : "Unknown worker";
              return (
                <ListItem key={tx._id} className="flex items-center gap-3">
                  <ActivityIcon kind={isBorrow ? "borrowed" : "repaid"} />
                  <div className="min-w-0 flex-1">
                    <p className="text-ink">
                      {name} {isBorrow ? "borrowed" : "repaid"}
                      {tx.note ? ` (${tx.note})` : ""}
                    </p>
                    <p className="text-xs text-faint">{formatDateTime(tx.date)}</p>
                  </div>
                  <p className={`shrink-0 text-sm font-medium tabular-nums ${isBorrow ? "text-bad" : "text-good"}`}>{formatINR(tx.amount)}</p>
                </ListItem>
              );
            })}
          </List>
        )}
      </section>
    </div>
  );
}
