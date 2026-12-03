"use client";
// Every salary and borrow transaction, filterable and printable.

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { PrinterIcon } from "@heroicons/react/24/outline";
import { Button, Card, Field, Input, List, ListItem, Loading, Notice, PageHeader, Select } from "@/app/components/ui";
import ActivityIcon, { amountColor } from "@/app/components/ActivityIcon";
import { describeLedgerEntry } from "@/lib/activity";
import { formatDateTime, formatINR } from "@/lib/format";

export default function LedgerPage() {
  const [workers, setWorkers] = useState([]);
  const [workersLoading, setWorkersLoading] = useState(true);
  const [workersError, setWorkersError] = useState("");
  const { t } = useTranslation();

  const [selectedWorker, setSelectedWorker] = useState("all");
  const [transactionType, setTransactionType] = useState("both");
  const [limit, setLimit] = useState(10);
  const [transactions, setTransactions] = useState([]);
  const [transactionsLoading, setTransactionsLoading] = useState(true);
  const [transactionsError, setTransactionsError] = useState("");
  const [showDetails, setShowDetails] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;
    setWorkersLoading(true);
    fetch("/api/workers", { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch workers");
        return res.json();
      })
      .then((data) => (data.success ? setWorkers(data.workers) : setWorkersError("Failed to load workers")))
      .catch((err) => setWorkersError(err.message))
      .finally(() => setWorkersLoading(false));
  }, [status]);

  useEffect(() => {
    if (status !== "authenticated") return;
    setTransactionsLoading(true);
    setTransactionsError("");
    const params = new URLSearchParams({ limit: String(limit) });
    if (selectedWorker !== "all") params.set("workerId", selectedWorker);
    if (transactionType !== "both") params.set("category", transactionType);
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);

    fetch(`/api/ledger?${params}`, { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch transactions");
        return res.json();
      })
      .then((data) => (data.success ? setTransactions(data.transactions) : setTransactionsError("No transactions found")))
      .catch((err) => setTransactionsError(err.message))
      .finally(() => setTransactionsLoading(false));
  }, [selectedWorker, transactionType, limit, startDate, endDate, status]);

  // Newest first. (Copy before sorting: the old code sorted React state in place.)
  const sorted = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={t("ledger.title")}
        actions={
          <Button variant="secondary" onClick={() => window.print()}>
            <PrinterIcon className="h-5 w-5" aria-hidden /> {t("common.print")}
          </Button>
        }
      />

      {/* Filters */}
      <Card className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-5 print:hidden">
        <Field label={t("ledger.worker")} htmlFor="worker">
          {workersLoading ? (
            <Loading />
          ) : workersError ? (
            <Notice tone="error">{workersError}</Notice>
          ) : (
            <Select id="worker" value={selectedWorker} onChange={(e) => setSelectedWorker(e.target.value)}>
              <option value="all">{t("common.all")}</option>
              {workers.map((w) => (
                <option key={w._id} value={w._id}>
                  {w.firstName} {w.lastName}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t("ledger.transactionType")} htmlFor="type">
          <Select id="type" value={transactionType} onChange={(e) => setTransactionType(e.target.value)}>
            <option value="both">{t("common.both")}</option>
            <option value="borrow">{t("common.borrow")}</option>
            <option value="salary">{t("common.salary")}</option>
          </Select>
        </Field>
        <Field label={t("ledger.show")} htmlFor="limit">
          <Select id="limit" value={limit} onChange={(e) => setLimit(e.target.value)}>
            {[10, 20, 50].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
            <option value="all">{t("common.all")}</option>
          </Select>
        </Field>
        <Field label={t("ledger.startDate")} htmlFor="start">
          <Input id="start" type="date" value={startDate} max={endDate || undefined} onChange={(e) => setStartDate(e.target.value)} />
        </Field>
        <Field label={t("ledger.endDate")} htmlFor="end">
          <Input id="end" type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} />
        </Field>
      </Card>

      {/* Transactions */}
      {transactionsLoading ? (
        <Loading />
      ) : transactionsError ? (
        <Notice tone="error">{transactionsError}</Notice>
      ) : sorted.length === 0 ? (
        <Card className="p-5 text-sm text-faint">{t("workers.noTransactionsYet")}</Card>
      ) : (
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-medium text-muted">{t("ledger.recentTransactions")}</h2>
            <Button variant="ghost" size="sm" onClick={() => setShowDetails((p) => !p)} className="print:hidden">
              {showDetails ? t("ledger.hideDetails") : t("ledger.showDetails")}
            </Button>
          </div>
          <List>
            {sorted.map((tx) => {
              const { kind, text } = describeLedgerEntry(tx);
              const isBorrow = tx.category === "borrow";
              return (
                <ListItem key={tx._id} className="flex items-start gap-3">
                  <ActivityIcon kind={kind} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-ink">{text}</p>
                    <p className="text-xs text-faint">{formatDateTime(tx.date)}</p>
                    {showDetails && (
                      <p className="mt-1 text-sm text-muted tabular-nums">
                        {formatINR(isBorrow ? tx.oldAmount : tx.oldBalance)} → <span className="font-semibold text-ink">{formatINR(isBorrow ? tx.newAmount : tx.newBalance)}</span>
                      </p>
                    )}
                  </div>
                  <p className={`shrink-0 text-sm font-medium tabular-nums ${amountColor(kind)}`}>{formatINR(tx.amount)}</p>
                </ListItem>
              );
            })}
          </List>
        </section>
      )}
    </div>
  );
}
