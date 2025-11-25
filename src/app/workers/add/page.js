'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useTranslation } from 'react-i18next';

export default function AddWorkerPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [wageType, setWageType] = useState('daily'); // default selection
  const [wageAmount, setWageAmount] = useState('');
  const [hasBorrowed, setHasBorrowed] = useState(false); // New field
  const [borrowedAmount, setBorrowedAmount] = useState(0); // New field
  const [loading, setLoading] = useState(false);
  const {t} = useTranslation(); 

  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/');
  }, [status, router]);

  function isValidIndianPhone(phone) {
    const regex = /^[6-9]\d{9}$/; 
    return regex.test(phone);
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedPhone = phone.replace(/\s+/g, '').trim();

    try {
      // Validate only if phone is entered
      if (trimmedPhone && !isValidIndianPhone(trimmedPhone)) {
        alert("Please enter a valid 10-digit Indian mobile number");
        return;
      }

      // Check if phone exists only if entered
      if (trimmedPhone) {
        const checkRes = await fetch(`/api/workers?phone=${trimmedPhone}`);
        const checkData = await checkRes.json();
        if (checkData.exists) {
          alert("Phone number already registered!");
          return;
        }
      }

      setLoading(true);

      // Register worker
      const res = await fetch('/api/workers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          phone: trimmedPhone || null, // optional
          wageType,
          wageAmount: Number(wageAmount),
          borrowedAmount: hasBorrowed ? Number(borrowedAmount) : 0,
        }),
        credentials: 'include',
      });

      const data = await res.json();
      setLoading(false);

      if (res.ok && data.success) router.push('/workers');
      else alert(data.error || 'Worker registration failed');
    } catch (error) {
      console.error('Error registering worker:', error);
      alert('Something went wrong.');
    }
  };

  if (status === 'loading') return <p className="text-center text-black mt-20">Loading...</p>;
  if (!session) return <p className="text-center text-black mt-20">{t("addWorker.loginRequired")}</p>;

  return (
    <form onSubmit={handleSubmit}>
      <div className="max-w-md mx-auto mt-20 p-8 border border-gray-300 rounded-lg shadow-md bg-white">
        <h2 className="text-2xl font-semibold mb-6 text-center text-black"> {t("addWorker.title")}</h2>

        {/* First Name */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">{t("addWorker.firstName")}</label>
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
          <label className="block text-sm font-medium text-black mb-1">{t("addWorker.lastName")}</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
            autoComplete="on"
          />
        </div>

        {/* Phone (optional now) */}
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
          />
        </div>

        {/* Wage Type */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-2">{t("addWorker.wageType")}</label>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setWageType('daily')}
              className={`w-1/2 py-3 px-4 rounded-lg shadow text-black text-lg font-semibold transition ${wageType === 'daily' ? 'bg-blue-500 text-white' : 'bg-white hover:bg-blue-500 hover:text-white'}`}
            >
              {t("addWorker.dailyWage")}

            </button>
          </div>
        </div>

        {/* Wage Amount */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">
            {t("addWorker.wageAmount")} ({wageType === 'daily' ? t("addWorker.perDay") : t("addWorker.perMonth")})
          </label>
          <input
            type="number"
            min="0"
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={wageAmount}
            onChange={(e) => setWageAmount(e.target.value)}
            required
          />
        </div>

        {/* Borrow Money */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">{t("addWorker.borrowQuestion")}</label>
          <div className="flex gap-4 mb-2">
            <button
              type="button"
              onClick={() => setHasBorrowed(true)}
              className={`py-2 px-4 rounded ${hasBorrowed ? 'bg-blue-500 text-white' : 'bg-gray-200 text-black'}`}
            >
              {t("addWorker.yes")}

            </button>
            <button
              type="button"
              onClick={() => { setHasBorrowed(false); setBorrowedAmount(0); }}
              className={`py-2 px-4 rounded ${!hasBorrowed ? 'bg-blue-500 text-white' : 'bg-gray-200 text-black'}`}
            >
              {t("addWorker.no")}
            </button>
          </div>
          {hasBorrowed && (
            <input
              type="number"
              min="0"
              placeholder={t("addWorker.enterBorrowedAmount")}
              className="w-full border border-gray-300 px-4 py-2 rounded text-black"
              value={borrowedAmount}
              onChange={(e) => setBorrowedAmount(e.target.value)}
              required
            />
          )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-700 text-white py-2 mt-4 rounded transition 
           hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? t("addWorker.registering") : t("addWorker.register")}
        </button>
      </div>
    </form>
  );
}
