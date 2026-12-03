"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Button, Card, Field, Input, Notice, PageHeader } from "@/app/components/ui";
import { INDIAN_PHONE_REGEX, cleanPhone } from "@/lib/validation";

export default function EditWorkerForm({ worker }) {
  const [firstName, setFirstName] = useState(worker.firstName);
  const [lastName, setLastName] = useState(worker.lastName);
  const [phone, setPhone] = useState(worker.phone || "");
  const [wageType] = useState(worker.wageType || "daily");
  const [wageAmount, setWageAmount] = useState(worker.wageAmount ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { t } = useTranslation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const trimmedPhone = cleanPhone(phone);

    if (trimmedPhone && !INDIAN_PHONE_REGEX.test(trimmedPhone)) {
      setError(t("addWorker.invalidPhone"));
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/workers/${worker._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          phone: trimmedPhone || null, // null clears it
          wageType,
          wageAmount: Number(wageAmount),
        }),
      });
      if (res.ok) {
        router.push("/workers");
        router.refresh();
        return;
      }
      const err = await res.json();
      setError(err.error || "Failed to update worker");
    } catch {
      setError(t("addWorker.error"));
    }
    setLoading(false);
  };

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title={t("workers.editWorker")} back={{ href: "/workers", label: t("navlinks.workers") }} />
      <Card className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={t("addWorker.firstName")} htmlFor="firstName">
              <Input id="firstName" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </Field>
            <Field label={t("addWorker.lastName")} htmlFor="lastName">
              <Input id="lastName" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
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

          <Field label={`${t("addWorker.wageAmount")} (₹)`} htmlFor="wage">
            <Input id="wage" type="number" inputMode="numeric" min="0" value={wageAmount} onChange={(e) => setWageAmount(e.target.value)} required />
          </Field>

          <Notice tone="error">{error}</Notice>

          <Button type="submit" size="lg" block loading={loading}>
            {loading ? t("owner.saving") : t("owner.saveChanges")}
          </Button>
        </form>
      </Card>
    </div>
  );
}
