"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { FcGoogle } from "react-icons/fc";
import { useTranslation } from "react-i18next";
import AuthCard from "@/app/components/AuthCard";
import { Button, Field, Input, Notice } from "@/app/components/ui";

export default function OwnerLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { t } = useTranslation();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await signIn("credentials", { redirect: false, email, password });
    setLoading(false);

    if (result?.error) {
      if (result.error === "EmailNotVerified") toast.error("Please verify your email before logging in.");
      else setError("Invalid email or password");
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <AuthCard
      title={t("auth.loginTitle")}
      footer={
        <>
          <p>
            New here?{" "}
            <Link href="/owner/register" className="font-medium text-ink underline-offset-4 hover:underline">
              {t("navbar.register")}
            </Link>
          </p>
          <p>
            <Link href="/owner/forgot-password" className="font-medium text-ink underline-offset-4 hover:underline">
              {t("auth.forgotPasswordTitle")}?
            </Link>
          </p>
        </>
      }
    >
      <form onSubmit={handleLogin} className="space-y-4">
        <Field label={t("auth.email")} htmlFor="email">
          <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </Field>
        <Field label={t("auth.password")} htmlFor="password">
          <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </Field>
        <Notice tone="error">{error}</Notice>
        <Button type="submit" size="lg" block loading={loading}>
          {loading ? "Logging in..." : t("navbar.login")}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3 text-xs text-faint">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>

      <Button variant="secondary" size="lg" block onClick={() => signIn("google", { callbackUrl: "/dashboard" })}>
        <FcGoogle className="text-2xl" /> Continue with Google
      </Button>
    </AuthCard>
  );
}
