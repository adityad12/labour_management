'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';

export default function AddWorkerPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [wageType, setWageType] = useState('daily'); // default selection
  const [wageAmount, setWageAmount] = useState('');

  const { data: session, status } = useSession();
  const router = useRouter();

  // Redirect to login if unauthenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/');
    }
  }, [status, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      // Step 1: Check if phone already exists
      const checkRes = await fetch(`/api/workers?phone=${phone}`);
      const checkData = await checkRes.json();

      if (checkData.exists) {
        alert("Phone number already registered!");
        return;
      }

      // Step 2: Register worker
      const res = await fetch('/api/workers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          phone,
          wageType,
          wageAmount: Number(wageAmount)
        }),
        credentials: 'include',
      });

      const data = await res.json();

      if (res.ok && data.success) {
        router.push('/dashboard');
      } else {
        alert(data.error || 'Worker registration failed');
      }
    } catch (error) {
      console.error('Error registering worker:', error);
      alert('Something went wrong.');
    }
  };

  if (status === 'loading') return <p className="text-center text-black mt-20">Loading...</p>;
  if (!session) {
    return (
      <p className="text-center text-black mt-20">
        Please log in to register a worker.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="max-w-md mx-auto mt-20 p-8 border border-gray-300 rounded-lg shadow-md bg-white">
        <h2 className="text-2xl font-semibold mb-6 text-center text-black">
          Register Worker
        </h2>

        {/* First Name */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">First Name</label>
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
          <label className="block text-sm font-medium text-black mb-1">Last Name</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            autoComplete="on"
            required
          />
        </div>

        {/* Phone */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">Phone Number</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            required
            autoComplete="on"
          />
        </div>

        {/* Wage Type */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-2">Wage Type</label>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setWageType('daily')}
              className={`w-1/2 mr-2 py-3 px-4 rounded-lg shadow text-black text-lg font-semibold transition ${
                wageType === 'daily' ? 'bg-blue-500' : 'bg-white hover:bg-blue-500'
              }`}
            >
              Daily Wage
            </button>
            <button
              type="button"
              onClick={() => setWageType('monthly')}
              className={`w-1/2 mr-2 py-3 px-4 rounded-lg shadow text-black text-lg font-semibold transition ${
                wageType === 'monthly' ? 'bg-blue-500' : 'bg-white hover:bg-blue-500'
              }`}
            >
              Monthly Wage
            </button>
          </div>
        </div>

        {/* Wage Amount */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">
            Wage Amount ({wageType === 'daily' ? '₹ per day' : '₹ per month'})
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

        {/* Submit */}
        <button
          type="submit"
          className="w-full bg-blue-700 text-white py-2 mt-4 rounded hover:bg-blue-800 transition"
        >
          Register Worker
        </button>
      </div>
    </form>
  );
}
