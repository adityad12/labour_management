"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [retypePassword, setRetypePassword] = useState('');
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== retypePassword) {
      alert("Passwords do not match");
      return;
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,}$/;
    if (!passwordRegex.test(password)) {
      alert("Password must be at least 12 characters long, include 1 uppercase letter, 1 lowercase letter, and 1 number.");
      return;
    }

    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      alert("Enter a valid Indian Phone Number");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      alert("Please enter a valid email address.");
      return;
    }

    const res = await fetch("/api/owner/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ firstName, lastName, organisation, phone, email, password }),
    });

    const data = await res.json();

    if (res.ok) {
      await signIn("credentials", { email, password, redirect: true, callbackUrl: "/dashboard" });
    } else {
      if (data.message?.toLowerCase().includes("user already exists")) {
        alert("Email already exists. Please login.");
        router.push("/owner/login");
      } else if (data.message?.toLowerCase().includes("phone number already registered")) {
        alert("Phone number already registered.");
        router.push("/owner/login");
      } else {
        alert(data.message || "Registration failed");
      }
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="max-w-md mx-auto mt-20 p-8 border border-gray-300 rounded-lg shadow-md bg-white">
        <h2 className="text-2xl font-semibold mb-6 text-center text-black">Register</h2>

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

        {/* Organisation */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">Organisation Name</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={organisation}
            onChange={(e) => setOrganisation(e.target.value)}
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

        {/* Email */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">Email</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            autoComplete="on"
            required
          />
        </div>

        {/* Password */}
        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">Password</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            required
          />
        </div>

        {/* Retype Password */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-black mb-1">Retype Password</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={retypePassword}
            onChange={(e) => setRetypePassword(e.target.value)}
            type="password"
            required
          />
        </div>

        <button
          type="submit"
          className="w-full bg-blue-700 text-white py-2 mt-4 rounded hover:bg-blue-800 transition"
        >
          Register
        </button>
        <p className="mt-4 text-sm text-center text-gray-600">
          Existing Account?{" "}
          <Link href="/owner/login" className="text-blue-600 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </form>
  );
}
