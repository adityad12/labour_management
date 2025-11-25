"use client";

import { useState, useEffect } from "react";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { useTranslation } from "react-i18next";

export default function ChangePasswordPage() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const {t} = useTranslation();

  const router = useRouter();
  const { data: session, status } = useSession();

  // Redirect if not logged in
  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  const handleChangePassword = async (e) => {
    e.preventDefault();

    // ✅ Check if new password = current password
    if (newPassword === currentPassword) {
      toast.error("New password cannot be the same as the current password");
      return;
    }

    // ✅ Check regex format
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,}$/;
    if (!passwordRegex.test(newPassword)) {
      toast.error(
        "Password must be at least 12 characters long, include 1 uppercase letter, 1 lowercase letter, and 1 number."
      );
      return;
    }

    // ✅ Check if new password = confirm password
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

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
    <div className="max-w-md mx-auto mt-10 bg-white p-6 rounded shadow text-black">
      <h1 className="text-xl font-bold mb-4">{t("changePassword.changePassword")}</h1>
      <form onSubmit={handleChangePassword} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">{t("changePassword.currentPassword")}</label>
          <input
            type="password"
            className="w-full border px-3 py-2 rounded"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">{t("changePassword.newPassword")}
</label>
          <input
            type="password"
            className="w-full border px-3 py-2 rounded"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">{t("changePassword.confirmNewPassword")}</label>
          <input
            type="password"
            className="w-full border px-3 py-2 rounded"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? t("changePassword.changing") : t("changePassword.changePassword")}
        </button>
      </form>
      <p className="mt-4 text-sm text-center text-gray-600">
        {t("changePassword.forgotPassword")}{' '}
        <Link href="/owner/forgot-password" className="text-blue-600 hover:underline">
          {t("changePassword.clickHere")}

        </Link>
      </p>
      <p className="mt-4 text-sm text-center text-gray-600">
              {t("changePassword.setPassword")}{' '}
              <Link href="/owner/edit-details" className="text-blue-600 hover:underline">
                {t("changePassword.clickHere")}

              </Link>
      </p>
    </div>
  );
}
