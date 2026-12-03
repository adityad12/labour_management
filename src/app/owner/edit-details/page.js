"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Button, Card, Field, Input, Loading, Notice, PageHeader } from "@/app/components/ui";
import { PASSWORD_HINT, isStrongPassword } from "@/lib/validation";

export default function OwnerProfile() {
  const { t } = useTranslation();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [user, setUser] = useState(null);
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", organisation: "", phone: "", password: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/owner/me")
      .then((res) => res.json())
      .then((data) => {
        const u = data.user;
        setUser(u);
        setForm({
          firstName: u.firstName || "",
          lastName: u.lastName || "",
          email: u.email || "",
          organisation: u.organisation || "",
          phone: u.phone || "",
          password: "",
          confirmPassword: "",
        });
      });
  }, [session]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Bug fix: this checked `user.password`, which /api/owner/me never sends
    // (it sends `hasPassword`). The check only worked by accident.
    if (!user.hasPassword && form.password) {
      if (!isStrongPassword(form.password)) return setError(PASSWORD_HINT);
      if (form.password !== form.confirmPassword) return setError("Passwords do not match!");
    }

    setLoading(true);
    try {
      const res = await fetch("/api/owner/update", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        alert(t("owner.profileUpdated"));
        router.push("/dashboard");
        return;
      }
      setError(data.error || "Error updating profile");
    } catch {
      setError("Server error");
    }
    setLoading(false);
  };

  if (!user) return <Loading label={t("common.loading")} />;

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader title={t("owner.editDetails")} />
      <Card className="p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("owner.firstName")} htmlFor="firstName">
              <Input id="firstName" name="firstName" value={form.firstName} onChange={handleChange} />
            </Field>
            <Field label={t("owner.lastName")} htmlFor="lastName">
              <Input id="lastName" name="lastName" value={form.lastName} onChange={handleChange} />
            </Field>
          </div>
          <Field label={t("owner.email")} htmlFor="email">
            <Input id="email" name="email" value={form.email} disabled />
          </Field>
          <Field label={t("owner.organisation")} optional={t("owner.optional")} htmlFor="organisation">
            <Input id="organisation" name="organisation" value={form.organisation} onChange={handleChange} />
          </Field>
          <Field label={t("owner.phone")} htmlFor="phone">
            <Input id="phone" name="phone" type="tel" inputMode="numeric" value={form.phone} onChange={handleChange} />
          </Field>

          {/* Only for accounts without a password yet (Google sign-ups) */}
          {!user.hasPassword && (
            <div className="space-y-4 rounded-lg bg-subtle p-4">
              <Field label={t("owner.setPassword")} htmlFor="password" hint={PASSWORD_HINT}>
                <Input id="password" name="password" type="password" value={form.password} onChange={handleChange} autoComplete="new-password" />
              </Field>
              <Field label={t("owner.reEnterPassword")} htmlFor="confirmPassword">
                <Input id="confirmPassword" name="confirmPassword" type="password" value={form.confirmPassword} onChange={handleChange} autoComplete="new-password" />
              </Field>
            </div>
          )}

          <Notice tone="error">{error}</Notice>

          <Button type="submit" size="lg" block loading={loading}>
            {loading ? t("common.saving") : t("owner.saveChanges")}
          </Button>
        </form>
      </Card>
    </div>
  );
}
