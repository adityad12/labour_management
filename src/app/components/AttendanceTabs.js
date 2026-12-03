"use client";
// One tab bar for the four attendance pages, so they feel like one section.
import { useTranslation } from "react-i18next";
import { LinkTabs } from "@/app/components/ui";

export default function AttendanceTabs() {
  const { t } = useTranslation();
  return (
    <LinkTabs
      tabs={[
        { href: "/attendance", label: t("attendance.tabToday") },
        { href: "/attendance/history", label: t("attendance.tabEdit") },
        { href: "/attendance/past", label: t("attendance.tabPast") },
        { href: "/attendance/daily", label: t("attendance.tabByDate") },
      ]}
    />
  );
}
