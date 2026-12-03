"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { FcGoogle } from "react-icons/fc";
import { signIn } from "next-auth/react";
import { useTranslation } from "react-i18next";
import AuthCard from "@/app/components/AuthCard";
import { Button, Field, Input, Notice } from "@/app/components/ui";
import { EMAIL_REGEX, INDIAN_PHONE_REGEX, PASSWORD_HINT, cleanPhone, isStrongPassword } from "@/lib/validation";

export default function RegisterPage() {
  const [form, setForm] = useState({ firstName: "", lastName: "", organisation: "", phone: "", email: "", password: "", retypePassword: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const { t } = useTranslation();

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const phone = cleanPhone(form.phone);
    const email = form.email.trim();

    if (form.password !== form.retypePassword) return setError("Passwords do not match");
    if (!isStrongPassword(form.password)) return setError(PASSWORD_HINT);
    if (!INDIAN_PHONE_REGEX.test(phone)) return setError("Enter a valid Indian Phone Number");
    if (!EMAIL_REGEX.test(email)) return setError("Please enter a valid email address.");

    setLoading(true);
    try {
      const res = await fetch("/api/owner/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.firstName,
          lastName: form.lastName,
          organisation: form.organisation,
          phone,
          email,
          password: form.password,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        toast.success("Registration successful! Please check your email for a verification link before logging in. Check Spam!!");
        router.push("/owner/login");
        return;
      }
      const msg = data.message?.toLowerCase() || "";
      if (msg.includes("user already exists")) {
        alert("Email already exists. Please login.");
        router.push("/owner/login");
      } else if (msg.includes("phone number already registered")) {
        alert("Phone number already registered.");
        router.push("/owner/login");
      } else {
        setError(data.message || "Registration failed");
      }
    } catch {
      setError("Server error, please try again.");
    }
    setLoading(false);
  };

  return (
    <AuthCard
      title={t("auth.registerTitle")}
      footer={
        <p>
          Existing Account?{" "}
          <Link href="/owner/login" className="font-medium text-ink underline-offset-4 hover:underline">
            {t("navbar.login")}
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("owner.firstName")} htmlFor="fn">
            <Input id="fn" value={form.firstName} onChange={set("firstName")} required autoComplete="given-name" />
          </Field>
          <Field label={t("owner.lastName")} htmlFor="ln">
            <Input id="ln" value={form.lastName} onChange={set("lastName")} required autoComplete="family-name" />
          </Field>
        </div>
        <Field label={t("owner.organisation")} optional={t("owner.optional")} htmlFor="org">
          <Input id="org" value={form.organisation} onChange={set("organisation")} autoComplete="organization" />
        </Field>
        <Field label={t("owner.phone")} htmlFor="phone">
          <Input id="phone" type="tel" inputMode="numeric" value={form.phone} onChange={set("phone")} required autoComplete="tel" />
        </Field>
        <Field label={t("auth.email")} htmlFor="email">
          <Input id="email" type="email" value={form.email} onChange={set("email")} required autoComplete="email" />
        </Field>
        <Field label={t("auth.password")} htmlFor="pw" hint={PASSWORD_HINT}>
          <Input id="pw" type="password" value={form.password} onChange={set("password")} required autoComplete="new-password" />
        </Field>
        <Field label={t("auth.confirmPassword")} htmlFor="pw2">
          <Input id="pw2" type="password" value={form.retypePassword} onChange={set("retypePassword")} required autoComplete="new-password" />
        </Field>

        <Notice tone="error">{error}</Notice>

        <Button type="submit" size="lg" block loading={loading}>
          {loading ? "Registering..." : t("auth.createAccount")}
        </Button>
        <Button variant="secondary" size="lg" block onClick={() => signIn("google", { callbackUrl: "/dashboard" })}>
          <FcGoogle className="text-2xl" /> Sign up with Google
        </Button>
      </form>
    </AuthCard>
  );
}
