"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "react-hot-toast";
import AuthCard from "@/app/components/AuthCard";
import { Button, Field, Input } from "@/app/components/ui";
import { PASSWORD_HINT, isStrongPassword } from "@/lib/validation";

export default function ResetPasswordForm() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const token = useSearchParams().get("token"); // from the reset email link

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return toast.error("Invalid or expired reset link");
    if (newPassword !== confirmPassword) return toast.error("Passwords do not match");
    if (!isStrongPassword(newPassword)) return toast.error(PASSWORD_HINT);

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Password reset successfully. Please log in.");
        router.push("/owner/login");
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
    <AuthCard title="Reset Password">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="New Password" htmlFor="new" hint={PASSWORD_HINT}>
          <Input id="new" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required autoComplete="new-password" />
        </Field>
        <Field label="Confirm New Password" htmlFor="confirm">
          <Input id="confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required autoComplete="new-password" />
        </Field>
        <Button type="submit" size="lg" block loading={loading}>
          {loading ? "Resetting..." : "Reset Password"}
        </Button>
      </form>
    </AuthCard>
  );
}
