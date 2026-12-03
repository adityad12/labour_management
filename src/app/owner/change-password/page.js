"use client";

import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import AuthCard from "@/app/components/AuthCard";
import { Button, Field, Input } from "@/app/components/ui";
import { PASSWORD_HINT, isStrongPassword } from "@/lib/validation";

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  const router = useRouter();
  const { status } = useSession();

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword === currentPassword) return toast.error("New password cannot be the same as the current password");
    if (!isStrongPassword(newPassword)) return toast.error(PASSWORD_HINT);
    if (newPassword !== confirmPassword) return toast.error("New passwords do not match");

    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(data.message);
        router.push("/dashboard");
      } else {
        toast.error(data.message);
      }
    } catch (err) {
      console.error(err);
      toast.error("Server error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard
      title={t("changePassword.changePassword")}
      footer={
        <>
          <p>
            {t("changePassword.forgotPassword")}?{" "}
            <Link href="/owner/forgot-password" className="font-medium text-ink underline-offset-4 hover:underline">
              {t("changePassword.clickHere")}
            </Link>
          </p>
          <p>
            {t("changePassword.setPassword")}?{" "}
            <Link href="/owner/edit-details" className="font-medium text-ink underline-offset-4 hover:underline">
              {t("changePassword.clickHere")}
            </Link>
          </p>
        </>
      }
    >
      <form onSubmit={handleChangePassword} className="space-y-4">
        <Field label={t("changePassword.currentPassword")} htmlFor="cur">
          <Input id="cur" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required autoComplete="current-password" />
        </Field>
        <Field label={t("changePassword.newPassword")} htmlFor="new" hint={PASSWORD_HINT}>
          <Input id="new" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required autoComplete="new-password" />
        </Field>
        <Field label={t("changePassword.confirmNewPassword")} htmlFor="confirm">
          <Input id="confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required autoComplete="new-password" />
        </Field>
        <Button type="submit" size="lg" block loading={loading}>
          {loading ? t("changePassword.changing") : t("changePassword.changePassword")}
        </Button>
      </form>
    </AuthCard>
  );
}
