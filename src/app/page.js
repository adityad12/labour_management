"use client";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import { CalendarDaysIcon, BanknotesIcon, ArrowsRightLeftIcon } from "@heroicons/react/24/outline";
import GetStartedButton from "@/app/components/GetStartedButton";
import { IconChip } from "@/app/components/ui";

const FEATURES = [
  // Bug fix: the loans card linked to "/loans" (404). The page is "/borrow".
  { href: "/attendance", icon: CalendarDaysIcon, title: "landing.attendance_title", desc: "landing.attendance_desc", tone: "good" },
  { href: "/payouts", icon: BanknotesIcon, title: "landing.salary_title", desc: "landing.salary_desc", tone: "info" },
  { href: "/borrow", icon: ArrowsRightLeftIcon, title: "landing.loan_title", desc: "landing.loan_desc", tone: "bad" },
];

export default function LandingPage() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-3xl">
      <section className="py-12 text-center sm:py-20">
        <p className="mb-4 text-sm text-muted">{t("landing.testimony_farmers")} · {t("landing.feature_attendance")} · {t("landing.feature_loans")}</p>
        <h1 className="text-4xl font-semibold tracking-tight text-ink sm:text-5xl">{t("landing.headline")}</h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-muted">{t("landing.subheadline")}</p>
        <div className="mt-8 flex justify-center">
          <GetStartedButton textKey="landing.get_started" />
        </div>
      </section>

      <section className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
        {FEATURES.map(({ href, icon, title, desc, tone }) => (
          <Link key={href} href={href} className="group bg-surface p-6 transition-colors hover:bg-subtle">
            <IconChip icon={icon} tone={tone} className="mb-4" />
            <h3 className="font-medium text-ink">{t(title)}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{t(desc)}</p>
            <p className="mt-4 text-sm text-ink opacity-0 transition-opacity group-hover:opacity-100">{t("landing.btn")} →</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
