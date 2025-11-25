'use client';

import React from 'react';
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

export default function NavLinks({ onNavClick, mobile = false, closeMenu }) {
  const router = useRouter();
  const { t } = useTranslation();

  const handleClick = (e, href) => {
    e.preventDefault();

    if (onNavClick) onNavClick(href);
    else router.push(href);

    if (mobile && closeMenu) {
      closeMenu(); // Close mobile menu
    }
  };

  const baseClasses = mobile
    ? "block w-full text-left px-4 py-2 rounded-lg hover:bg-blue-100 text-lg text-black"
    : "hover:text-blue-600 text-lg text-black";

  return (
    <>
      <Link href="/dashboard" onClick={(e) => handleClick(e, "/dashboard")} className={baseClasses}>
        {t("navlinks.dashboard")}
      </Link>

      <Link href="/workers" onClick={(e) => handleClick(e, "/workers")} className={baseClasses}>
        {t("navlinks.workers")}
      </Link>

      <Link href="/attendance" onClick={(e) => handleClick(e, "/attendance")} className={baseClasses}>
        {t("navlinks.attendance")}
      </Link>

      <Link href="/payouts" onClick={(e) => handleClick(e, "/payouts")} className={baseClasses}>
        {t("navlinks.payouts")}
      </Link>

      <Link href="/borrow" onClick={(e) => handleClick(e, "/borrow")} className={baseClasses}>
        {t("navlinks.borrow")}
      </Link>

      <Link href="/ledger" onClick={(e) => handleClick(e, "/ledger")} className={baseClasses}>
        {t("navlinks.ledger")}
      </Link>
    </>
  );
}
