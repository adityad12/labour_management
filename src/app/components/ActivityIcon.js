"use client";
// Small tinted icon showing what kind of money movement an entry is,
// plus the matching amount colour (exported for lists).
//   borrowed = red · repaid = green · earned (pending) = amber · paid = blue
import { ArrowDownLeftIcon, ArrowUpRightIcon, PlusIcon, UserIcon, BanknotesIcon } from "@heroicons/react/20/solid";
import { cx } from "@/app/components/ui";

const KINDS = {
  paid: { icon: BanknotesIcon, chip: "bg-info-soft text-info", text: "text-info" },
  earned: { icon: PlusIcon, chip: "bg-warn-soft text-warn", text: "text-warn" },
  borrowed: { icon: ArrowUpRightIcon, chip: "bg-bad-soft text-bad", text: "text-bad" },
  repaid: { icon: ArrowDownLeftIcon, chip: "bg-good-soft text-good", text: "text-good" },
  worker: { icon: UserIcon, chip: "bg-subtle text-muted", text: "text-ink" },
};

/** Text colour for an amount of this kind, e.g. borrowed amounts in red. */
export const amountColor = (kind) => (KINDS[kind] || KINDS.worker).text;

export default function ActivityIcon({ kind }) {
  const { icon: Icon, chip } = KINDS[kind] || KINDS.worker;
  return (
    <span className={cx("grid h-8 w-8 shrink-0 place-items-center rounded-full", chip)}>
      <Icon className="h-4 w-4" aria-hidden />
    </span>
  );
}
