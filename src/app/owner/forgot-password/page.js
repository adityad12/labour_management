"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";
import AuthCard from "@/app/components/AuthCard";
import { Button, Field, Input } from "@/app/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return toast.error(t("auth.enterEmailError"));

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(t("auth.resetLinkSent"));
        setEmail("");
      } else {
        toast.error(data.message || t("auth.somethingWentWrong"));
      }
    } catch (err) {
      console.error(err);
      toast.error(t("auth.serverError"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title={t("auth.forgotPasswordTitle")}
      subtitle={t("auth.forgotPasswordDescription")}
      footer={
        <Link href="/owner/login" className="font-medium text-ink underline-offset-4 hover:underline">
          ← {t("navbar.login")}
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label={t("auth.emailAddress")} htmlFor="email">
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </Field>
        <Button type="submit" size="lg" block loading={loading}>
          {loading ? t("auth.sending") : t("auth.sendResetLink")}
        </Button>
      </form>
    </AuthCard>
  );
}
