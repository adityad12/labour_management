"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";

export default function EditWorkerForm({ worker }) {
  const [firstName, setFirstName] = useState(worker.firstName);
  const [lastName, setLastName] = useState(worker.lastName);
  const [phone, setPhone] = useState(worker.phone || ""); // allow empty
  const [wageType, setWageType] = useState(worker.wageType || "daily");
  const [wageAmount, setWageAmount] = useState(worker.wageAmount || "");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const {t} = useTranslation();
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const trimmedPhone = phone.trim();

    // Optional phone validation — only validate if entered
    if (trimmedPhone && !/^[6-9]\d{9}$/.test(trimmedPhone)) {
      alert("Please enter a valid 10-digit Indian mobile number");
      setLoading(false);
      return;
    }

    const res = await fetch(`/api/workers/${worker._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName,
        lastName,
        phone: trimmedPhone || null, // send null if left blank
        wageType,
        wageAmount: Number(wageAmount),
      }),
    });

    setLoading(false);

    if (res.ok) {
      router.push("/workers");
      router.refresh();
    } else {
      const err = await res.json();
      alert(err.error || "Failed to update worker");
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="max-w-md mx-auto mt-20 p-8 border border-gray-300 rounded-lg shadow-md bg-white">
        <h2 className="text-2xl font-semibold mb-6 text-center text-black">
          {t("workers.editWorker")}
        </h2>

        {/* First Name */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">
           {t("addWorker.firstName")}
          </label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
            autoComplete="on"
          />
        </div>

        {/* Last Name */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">
            {t("addWorker.lastName")}
          </label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
            autoComplete="on"
          />
        </div>

        {/* Phone (optional) */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">
            {t("addWorker.phoneNumber")} <span className="text-gray-500">({t("addWorker.optional")})</span>
          </label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            autoComplete="on"
            placeholder="Enter 10-digit phone or leave blank"
          />
        </div>

        {/* Wage Type */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">
            {t("addWorker.wageType")}
          </label>
          <div className="flex gap-4">
            <button
              type="button"
              className={`flex-1 py-3 px-4 rounded-lg shadow text-white ${
                wageType === "daily" ? "bg-blue-600" : "bg-gray-400"
              } hover:bg-blue-700`}
              onClick={() => setWageType("daily")}
            >
              {t("addWorker.dailyWage")}
            </button>
          </div>
        </div>

        {/* Wage Amount */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">
            {t("addWorker.wageAmount")} (₹)
          </label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={wageAmount}
            onChange={(e) => setWageAmount(e.target.value)}
            type="number"
            required
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-green-700 text-white py-2 mt-4 rounded transition
                    hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? t("owner.saving") : t("owner.saveChanges")}
        </button>
      </div>
    </form>
  );
}
