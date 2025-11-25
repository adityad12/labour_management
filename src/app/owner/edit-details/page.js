"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
export default function OwnerProfile() {
  const {t} = useTranslation();
  const router = useRouter();
  const { data: session, status } = useSession();
  const [user, setUser] = useState(null);
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,}$/;
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    organisation: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/owner/login");
  }, [status, router]);

  useEffect(() => {
    if (session?.user) {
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
          console.log(u.hasPassword);
        });
    }
  }, [session]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Only validate password if it's being set
    if ((!user.password || user.password === "") && form.password) {
      if (!passwordRegex.test(form.password)) {
        alert(
          "Password must be at least 12 characters long, include 1 uppercase letter, 1 lowercase letter, and 1 number."
        );
        return;
      }

      if (form.password !== form.confirmPassword) {
        alert("Passwords do not match!");
        return;
      }
    }

    setLoading(true);

    const res = await fetch("/api/owner/update", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await res.json();
    setLoading(false);

    if (data.success) {
      alert("Profile updated!");
      router.push("/dashboard");
    } else {
      alert(data.error || "Error updating profile");
    }
  };

  if (!user) return <p>Loading...</p>;

  return (
    <div className="max-w-md mx-auto mt-10 text-black p-6 bg-white shadow rounded-2xl">
      <h1 className="text-xl text-black font-bold mb-4">{t("owner.editDetails")}
</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          name="firstName"
          value={form.firstName}
          onChange={handleChange}
          placeholder={t("owner.firstName")}
          className="w-full p-2 border rounded"
        />
        <input
          name="lastName"
          value={form.lastName}
          onChange={handleChange}
          placeholder={t("owner.lastName")}
          className="w-full p-2 border rounded"
        />
        <input
          name="email"
          value={form.email}
          placeholder={t("owner.email")}
          className="w-full p-2 border rounded bg-gray-100 cursor-not-allowed"
          disabled
        />
        <input
          name="organisation"
          value={form.organisation}
          onChange={handleChange}
          placeholder={`${t("owner.organisation")} (${t("owner.optional")})`}
          className="w-full p-2 border rounded"
        />
        <input
          name="phone"
          value={form.phone}
          onChange={handleChange}
          placeholder={t("owner.phone")}
          className="w-full p-2 border rounded"
        />

        {/* Password fields only if password is null */}
        {!user.hasPassword && (
          <>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder={t("owner.setPassword")}
              className="w-full placeholder-black p-2 border rounded"
            />
            <input
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={handleChange}
              placeholder={t("owner.reEnterPassword")}
              className="w-full placeholder-black p-2 border rounded"
            />
          </>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? t("common.saving") : t("owner.saveChanges") }
        </button>
      </form>
    </div>
  );
}
