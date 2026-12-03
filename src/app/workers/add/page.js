"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import { Button, Card, Field, Input, Loading, Notice, PageHeader, Segmented } from "@/app/components/ui";
import { INDIAN_PHONE_REGEX, cleanPhone } from "@/lib/validation";

export default function AddWorkerPage() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [wageType] = useState("daily"); // only daily wages are offered (same as before)
  const [wageAmount, setWageAmount] = useState("");
  const [hasBorrowed, setHasBorrowed] = useState(false);
  const [borrowedAmount, setBorrowedAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { t } = useTranslation();

  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/");
  }, [status, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const trimmedPhone = cleanPhone(phone);

    if (trimmedPhone && !INDIAN_PHONE_REGEX.test(trimmedPhone)) {
      setError(t("addWorker.invalidPhone"));
      return;
    }

    // (Removed a pre-check that called GET /api/workers?phone=… and read
    // `exists`, which that endpoint never returns. The server's own
    // duplicate-phone check below is the one that actually works.)
    setLoading(true);
    try {
      const res = await fetch("/api/workers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          phone: trimmedPhone || null,
          wageType,
          wageAmount: Number(wageAmount),
          borrowedAmount: hasBorrowed ? Number(borrowedAmount) : 0,
        }),
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        router.push("/workers");
        return; // keep the button disabled while navigating
      }
      setError(
        data.error === "Phone number already exists" ? t("addWorker.phoneExists") : data.error || t("addWorker.registrationFailed")
      );
    } catch (err) {
      console.error("Error registering worker:", err);
      setError(t("addWorker.error"));
    }
    // Bug fix: on a network error the button used to stay disabled forever.
    setLoading(false);
  };

  if (status === "loading") return <Loading />;
  if (!session) return <Notice>{t("addWorker.loginRequired")}</Notice>;

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title={t("addWorker.title")} back={{ href: "/workers", label: t("navlinks.workers") }} />

      <Card className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t("addWorker.firstName")} htmlFor="firstName">
              <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} required autoComplete="off" />
            </Field>
            <Field label={t("addWorker.lastName")} htmlFor="lastName">
              <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} required autoComplete="off" />
            </Field>
          </div>

          <Field label={t("addWorker.phoneNumber")} optional={t("addWorker.optional")} htmlFor="phone">
            <Input id="phone" type="tel" inputMode="numeric" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" />
          </Field>

          <Field label={t("addWorker.wageType")}>
            <div className="flex h-11 items-center rounded-lg bg-subtle px-3.5 text-[15px] text-ink">
              {t("addWorker.dailyWage")}
            </div>
          </Field>

          <Field label={`${t("addWorker.wageAmount")} (${t("addWorker.perDay")})`} htmlFor="wage">
            <Input id="wage" type="number" inputMode="numeric" min="0" value={wageAmount} onChange={(e) => setWageAmount(e.target.value)} required />
          </Field>

          <Field label={t("addWorker.borrowQuestion")}>
            <Segmented
              value={hasBorrowed}
              onChange={(v) => {
                setHasBorrowed(v);
                if (!v) setBorrowedAmount("");
              }}
              options={[
                { value: true, label: t("addWorker.yes") },
                { value: false, label: t("addWorker.no") },
              ]}
            />
          </Field>

          {hasBorrowed && (
            <Field label={t("addWorker.enterBorrowedAmount")} htmlFor="borrowed">
              <Input id="borrowed" type="number" inputMode="numeric" min="0" value={borrowedAmount} onChange={(e) => setBorrowedAmount(e.target.value)} required />
            </Field>
          )}

          <Notice tone="error">{error}</Notice>

          <Button type="submit" size="lg" block loading={loading}>
            {loading ? t("addWorker.registering") : t("addWorker.register")}
          </Button>
        </form>
      </Card>
    </div>
  );
}
