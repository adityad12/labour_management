"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { useTranslation } from "react-i18next";
import { Button, Card, List, ListItem, Loading, Notice, PageHeader, Progress, Segmented, Select, Stat, cx } from "@/app/components/ui";
import ActivityIcon, { amountColor } from "@/app/components/ActivityIcon";
import { BanknotesIcon, ArrowUpRightIcon, ScaleIcon } from "@heroicons/react/24/outline";
import { istDateString } from "@/lib/dates";
import { formatDateTime, formatINR } from "@/lib/format";
import { netBalance } from "@/lib/wages";

// A calendar tile's local day as YYYY-MM-DD.
const tileDay = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const TX_KIND = { borrow: "borrowed", repay: "repaid", credit: "earned", debit: "paid" };

export default function WorkerPage() {
  const [worker, setWorker] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewType, setViewType] = useState("weekly");
  const [transactionFilter, setTransactionFilter] = useState(5);
  const [transactionType, setTransactionType] = useState("all");
  const { t } = useTranslation();

  const { status } = useSession();
  const router = useRouter();
  const id = usePathname().split("/").pop();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/");
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated" || !id) return;
    (async () => {
      try {
        const data = await fetch(`/api/workers/attendance/${id}`, { credentials: "include" }).then((r) => r.json());
        if (!data.success) return setError("Worker not found");
        setWorker(data.worker);
        const [salaryData, borrowData] = await Promise.all([
          fetch(`/api/workers/due-salary/${id}`, { credentials: "include" }).then((r) => r.json()),
          fetch(`/api/workers/borrow-transactions/${id}`, { credentials: "include" }).then((r) => r.json()),
        ]);
        setTransactions(
          [...(salaryData.success ? salaryData.transactions : []), ...(borrowData.success ? borrowData.transactions : [])].sort(
            (a, b) => new Date(b.date) - new Date(a.date)
          )
        );
      } catch (err) {
        setError(err.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    })();
  }, [status, id]);

  if (loading) return <Loading />;
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!worker) return <Notice>{t("common.noWorker")}</Notice>;

  const statusByDay = new Map((worker.attendance || []).map((a) => [istDateString(a.date), a.status]));

  const getTileClassName = ({ date, view }) => {
    if (view !== "month") return "";
    const s = statusByDay.get(tileDay(date));
    return s === "present" ? "att-present" : s === "half" ? "att-half" : s === "absent" ? "att-absent" : "";
  };

  // Weekly / monthly score: present = 1, half = 0.5, over marked days.
  const counts = (() => {
    const today = new Date();
    let start, end;
    if (viewType === "weekly") {
      start = new Date(today);
      start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
      end = new Date(start);
      end.setDate(start.getDate() + 6);
    } else {
      start = new Date(today.getFullYear(), today.getMonth(), 1);
      end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    }
    const c = { present: 0, half: 0, absent: 0 };
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const s = statusByDay.get(tileDay(d));
      if (s) c[s]++;
    }
    return c;
  })();
  const total = counts.present + counts.half + counts.absent;
  const score = counts.present + counts.half * 0.5;
  const ratio = total ? score / total : 0;

  const filteredTransactions = transactions
    .filter((tx) => {
      if (transactionType === "salary") return tx.type === "credit" || tx.type === "debit";
      if (transactionType === "borrow") return tx.type === "borrow" || tx.type === "repay";
      return true;
    })
    .slice(0, transactionFilter === "all" ? undefined : transactionFilter);

  const { abs, diff } = netBalance(worker);

  return (
    <div className="space-y-10">
      <PageHeader
        back={{ href: "/workers", label: t("navlinks.workers") }}
        title={`${worker.firstName} ${worker.lastName}`}
        description={
          <span className="flex flex-wrap gap-x-3">
            {worker.phone && (
              <a href={`tel:${worker.phone}`} className="hover:text-ink">
                {worker.phone}
              </a>
            )}
            <span>
              {formatINR(worker.wageAmount)}/{worker.wageType === "daily" ? t("common.perDay") : t("common.perMonth")}
            </span>
          </span>
        }
        actions={
          <>
            <Button variant="secondary" size="sm" href={`/workers/edit/${worker._id}`}>
              {t("common.edit")}
            </Button>
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              {t("common.print")}
            </Button>
          </>
        }
      />

      <Card className="grid grid-cols-1 divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Stat className="p-5" icon={BanknotesIcon} label={t("workers.dueSalary")} value={formatINR(worker.dueSalary)} tone="warn" />
        <Stat className="p-5" icon={ArrowUpRightIcon} label={t("workers.currentBorrowed")} value={formatINR(worker.borrowedAmount)} tone="bad" />
        <Stat className="p-5" icon={ScaleIcon} label={t("workers.currentBalance")} value={formatINR(abs)} tone={diff > 0 ? "bad" : "good"} />
      </Card>

      <section className="grid gap-6 md:grid-cols-[20rem_1fr]">
        <Card className="p-3">
          <Calendar tileClassName={getTileClassName} showNeighboringMonth={false} />
        </Card>

        <div>
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-sm font-medium text-muted">
              {viewType === "weekly" ? t("workers.weeklyAttendance") : t("workers.monthlyAttendance")}
            </h2>
            <Segmented
              size="sm"
              value={viewType}
              onChange={setViewType}
              options={[
                { value: "weekly", label: t("workers.weekly") },
                { value: "monthly", label: t("workers.monthly") },
              ]}
            />
          </div>
          <p className="text-3xl font-semibold tracking-tight tabular-nums text-ink">
            {Math.round(ratio * 100)}%<span className="ml-2 text-sm font-normal text-muted">{score}/{total} Days</span>
          </p>
          <Progress className="mt-3" value={ratio} tone="good" />
          <dl className="mt-6 grid grid-cols-3 gap-4 text-sm">
            {[
              ["present", "workers.present", "text-good"],
              ["half", "workers.half", "text-warn"],
              ["absent", "workers.absent", "text-bad"],
            ].map(([k, label, cls]) => (
              <div key={k}>
                <dt className="text-muted">{t(label)}</dt>
                <dd className={cx("mt-0.5 text-lg font-semibold tabular-nums", cls)}>{counts[k]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-muted">{t("workers.recentTransactions")}</h2>
          <div className="flex gap-2 print:hidden">
            <Select className="!h-8 !w-auto !text-sm" value={transactionType} onChange={(e) => setTransactionType(e.target.value)} aria-label={t("workers.type")}>
              <option value="all">{t("common.all")}</option>
              <option value="salary">{t("common.salary")}</option>
              <option value="borrow">{t("common.borrow")}</option>
            </Select>
            <Select
              className="!h-8 !w-auto !text-sm"
              value={transactionFilter}
              onChange={(e) => setTransactionFilter(e.target.value === "all" ? "all" : parseInt(e.target.value))}
              aria-label={t("workers.show")}
            >
              {[5, 10, 20, 50].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
              <option value="all">{t("common.all")}</option>
            </Select>
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <p className="text-sm text-faint">{t("workers.noTransactionsYet")}</p>
        ) : (
          <List>
            {filteredTransactions.map((a) => (
              <ListItem key={a._id} className="flex items-center gap-3">
                <ActivityIcon kind={TX_KIND[a.type]} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink">
                    {a.type === "borrow" ? <>Borrowed for {a.note}</>
                      : a.type === "repay" ? <>Repaid Loan ({a.note})</>
                      : a.type === "credit" ? <>Worker earned (Pending Payout) ({a.note})</>
                      : a.type === "debit" ? <>Salary paid ({a.note})</>
                      : null}
                  </p>
                  <p className="text-xs text-faint">{formatDateTime(a.date)}</p>
                </div>
                <p className={cx("shrink-0 text-sm font-medium tabular-nums", amountColor(TX_KIND[a.type]))}>{formatINR(a.amount)}</p>
              </ListItem>
            ))}
          </List>
        )}
      </section>
    </div>
  );
}
