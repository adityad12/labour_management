"use client";
// The frame around every page: a quiet top bar, the page, and (when logged
// in, on phones) a bottom navigation bar.
//
// Everything the original navbar offered is still here:
//   nav links · language (en/hi/mr) · edit account · archive · change password
//   · install app · delete account (with confirm) · logout (with confirm)

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useTranslation } from "react-i18next";
import {
  HomeIcon,
  UsersIcon,
  CalendarDaysIcon,
  BanknotesIcon,
  ArrowsRightLeftIcon,
  BookOpenIcon,
} from "@heroicons/react/24/outline";
import i18n, { LANGUAGES, changeLanguage } from "@/app/i18n";
import InstallGuide from "@/app/components/InstallPrompt";
import { Avatar, ConfirmDialog, Modal, cx } from "@/app/components/ui";

export const NAV_ITEMS = [
  { href: "/dashboard", key: "navlinks.dashboard", icon: HomeIcon },
  { href: "/workers", key: "navlinks.workers", icon: UsersIcon },
  { href: "/attendance", key: "navlinks.attendance", icon: CalendarDaysIcon },
  { href: "/payouts", key: "navlinks.payouts", icon: BanknotesIcon },
  { href: "/borrow", key: "navlinks.borrow", icon: ArrowsRightLeftIcon },
  { href: "/ledger", key: "navlinks.ledger", icon: BookOpenIcon },
];

const isActive = (pathname, href) => pathname === href || pathname.startsWith(href + "/");

function Logo() {
  return (
    <span className="flex items-center gap-2 font-semibold tracking-tight text-ink">
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-600 text-sm text-white" aria-hidden>🌾</span>
      FarmEasy
    </span>
  );
}

function LanguagePicker({ onPicked }) {
  const { i18n: i } = useTranslation(); // re-render on language change
  return (
    <div className="flex gap-1">
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => {
            changeLanguage(l.code);
            onPicked?.();
          }}
          aria-pressed={i.language === l.code}
          className={cx(
            "h-8 flex-1 rounded-md px-2 text-sm transition-colors",
            i.language === l.code ? "bg-brand-600 text-white" : "text-muted hover:bg-subtle hover:text-ink"
          )}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}

/** The account menu content, shared by the desktop dropdown and the mobile sheet. */
function AccountMenu({ t, onNavigate, onInstall, onLogout, onDelete, onLanguage }) {
  const item = "block w-full rounded-md px-3 py-2 text-left text-sm text-ink hover:bg-subtle";
  return (
    <div className="space-y-1">
      <div className="px-3 pb-2 pt-1">
        <p className="mb-2 text-xs font-medium text-faint">{t("navbar.language")}</p>
        <LanguagePicker onPicked={onLanguage} />
      </div>
      <div className="border-t border-line pt-1">
        <button className={item} onClick={() => onNavigate("/owner/edit-details")}>{t("navbar.editAccount")}</button>
        <button className={item} onClick={() => onNavigate("/owner/change-password")}>{t("navbar.changePassword")}</button>
        <button className={item} onClick={() => onNavigate("/archive")}>{t("navbar.archive")}</button>
        <button className={item} onClick={onInstall}>{t("installPrompt.button")}</button>
      </div>
      <div className="border-t border-line pt-1">
        <button className={item} onClick={onLogout}>{t("navbar.logout")}</button>
        <button className={cx(item, "!text-bad")} onClick={onDelete}>{t("navbar.deleteAccount")}</button>
      </div>
    </div>
  );
}

export default function AppShell({ children }) {
  const { t } = useTranslation();
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const menuRef = useRef(null);

  const [menuOpen, setMenuOpen] = useState(false); // desktop dropdown
  const [sheetOpen, setSheetOpen] = useState(false); // mobile sheet
  const [langOpen, setLangOpen] = useState(false); // logged-out language picker
  const [installOpen, setInstallOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loggedIn = status === "authenticated" && !!session;

  useEffect(() => {
    setMenuOpen(false);
    setSheetOpen(false);
  }, [pathname]);

  // Close the desktop dropdown on outside click.
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuOpen]);

  const closeMenus = () => {
    setMenuOpen(false);
    setSheetOpen(false);
  };

  const menuHandlers = {
    t,
    onNavigate: (href) => {
      closeMenus();
      router.push(href);
    },
    onInstall: () => {
      closeMenus();
      setInstallOpen(true);
    },
    onLogout: () => {
      closeMenus();
      setConfirmLogout(true);
    },
    onDelete: () => {
      closeMenus();
      setConfirmDelete(true);
    },
    onLanguage: closeMenus,
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      const res = await fetch("/api/owner/delete", { method: "DELETE", credentials: "include" });
      const data = await res.json();
      if (data.success) {
        alert("Account deleted successfully");
        signOut({ callbackUrl: "/" });
      } else {
        alert(data.error || "Failed to delete account");
      }
    } catch (err) {
      console.error(err);
      alert("Server error");
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  const name = session?.user?.name || session?.user?.email || "";
  const [first, ...rest] = name.split(" ");

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur print:hidden">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-8 px-4">
          <Link href={loggedIn ? "/dashboard" : "/"}>
            <Logo />
          </Link>

          {loggedIn && (
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
              {NAV_ITEMS.map(({ href, key }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive(pathname, href) ? "page" : undefined}
                  className={cx(
                    "rounded-md px-2.5 py-1.5 text-sm transition-colors",
                    isActive(pathname, href) ? "bg-brand-50 font-medium text-brand-700" : "text-muted hover:bg-subtle hover:text-ink"
                  )}
                >
                  {t(key)}
                </Link>
              ))}
            </nav>
          )}

          <div className="ml-auto flex items-center gap-1">
            {status === "loading" ? null : loggedIn ? (
              <>
                {/* Desktop: dropdown */}
                <div className="relative hidden md:block" ref={menuRef}>
                  <button
                    onClick={() => setMenuOpen((o) => !o)}
                    className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-sm text-muted hover:bg-subtle hover:text-ink"
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                  >
                    <Avatar first={first} last={rest.join(" ")} className="!h-7 !w-7" />
                    <span className="max-w-[10rem] truncate">{name}</span>
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 mt-2 w-64 rounded-xl border border-line bg-surface p-1.5 shadow-lg">
                      <AccountMenu {...menuHandlers} />
                    </div>
                  )}
                </div>
                {/* Mobile: sheet */}
                <button onClick={() => setSheetOpen(true)} className="md:hidden" aria-label={name}>
                  <Avatar first={first} last={rest.join(" ")} className="!h-8 !w-8" />
                </button>
              </>
            ) : (
              <>
                <button onClick={() => setLangOpen(true)} className="rounded-md px-2.5 py-1.5 text-sm text-muted hover:text-ink">
                  {LANGUAGES.find((l) => l.code === i18n.language)?.label ?? "English"}
                </button>
                <Link href="/owner/login" className="rounded-md px-2.5 py-1.5 text-sm text-muted hover:text-ink">
                  {t("navbar.login")}
                </Link>
                <Link href="/owner/register" className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700">
                  {t("navbar.register")}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className={cx("mx-auto w-full max-w-5xl px-4 py-8", loggedIn ? "pb-28 md:pb-12" : "pb-12")}>{children}</main>

      {/* Bottom navigation (phones) */}
      {loggedIn && (
        <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur md:hidden print:hidden">
          <ul className="mx-auto grid max-w-lg grid-cols-6">
            {NAV_ITEMS.map(({ href, key, icon: Icon }) => {
              const active = isActive(pathname, href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cx("flex h-14 flex-col items-center justify-center gap-1 text-[10px]", active ? "font-medium text-brand-600" : "text-faint")}
                  >
                    <Icon className="h-5 w-5" strokeWidth={active ? 2 : 1.5} aria-hidden />
                    <span className="max-w-full truncate px-0.5">{t(key)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}

      <Modal open={sheetOpen} onClose={() => setSheetOpen(false)} title={name}>
        <AccountMenu {...menuHandlers} />
      </Modal>

      <Modal open={langOpen} onClose={() => setLangOpen(false)} title={t("navbar.language")}>
        <LanguagePicker onPicked={() => setLangOpen(false)} />
      </Modal>

      <InstallGuide open={installOpen} onClose={() => setInstallOpen(false)} />

      <ConfirmDialog
        open={confirmLogout}
        title={t("navbar.logout")}
        confirmLabel={t("common.yes")}
        cancelLabel={t("common.no")}
        onConfirm={async () => {
          setConfirmLogout(false);
          await signOut({ callbackUrl: "/owner/login" });
        }}
        onCancel={() => setConfirmLogout(false)}
      >
        {t("auth.logoutConfirm")}
      </ConfirmDialog>

      <ConfirmDialog
        open={confirmDelete}
        danger
        loading={deleting}
        title={t("navbar.deleteAccount")}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        onConfirm={handleDeleteAccount}
        onCancel={() => setConfirmDelete(false)}
      >
        <p>{t("auth.deleteAccountConfirm")}</p>
        <p className="mt-2 font-medium text-ink">{session?.user?.email}</p>
        <p className="mt-2 text-bad">{t("auth.irreversible")}</p>
      </ConfirmDialog>
    </>
  );
}
