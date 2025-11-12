"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "react-hot-toast";
import { FcGoogle } from "react-icons/fc"; 
import { signIn } from "next-auth/react"; 

export default function RegisterPage() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [retypePassword, setRetypePassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Trim phone: remove spaces anywhere
    const trimmedPhone = phone.replace(/\s+/g, '').trim();

    // Optional: trim email too
    const trimmedEmail = email.trim();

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
    if (!phoneRegex.test(trimmedPhone)) {
      alert("Enter a valid Indian Phone Number");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      alert("Please enter a valid email address.");
      return;
    }

    setLoading(true);

    const res = await fetch("/api/owner/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        firstName, 
        lastName, 
        organisation, 
        phone: trimmedPhone, // use trimmed phone
        email: trimmedEmail, // use trimmed email
        password 
      }),
    });

    const data = await res.json();
    setLoading(false);

    if (res.ok) {
      toast.success(
        "Registration successful! Please check your email for a verification link before logging in. Check Spam!!"
      );
      router.push("/owner/login");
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

  const handleGoogleSignUp = () => {
    signIn('google', { callbackUrl: '/dashboard' });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="max-w-md mx-auto mt-20 p-8 border border-gray-300 rounded-lg shadow-md bg-white">
        <h2 className="text-2xl font-semibold mb-6 text-center text-black">Register</h2>

        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">First Name</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={firstName} onChange={(e) => setFirstName(e.target.value)}
            required autoComplete="on"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">Last Name</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={lastName} onChange={(e) => setLastName(e.target.value)}
            required autoComplete="on"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">Organisation Name
            <span className="text-gray-500 text-sm">(optional)</span>
          </label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={organisation} onChange={(e) => setOrganisation(e.target.value)}
            autoComplete="on"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">Phone Number</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={phone} onChange={(e) => setPhone(e.target.value)}
            type="tel" required autoComplete="on"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">Email</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={email} onChange={(e) => setEmail(e.target.value)}
            type="email" required autoComplete="on"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-black mb-1">Password</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={password} onChange={(e) => setPassword(e.target.value)}
            type="password" required
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-black mb-1">Retype Password</label>
          <input
            className="w-full border border-gray-300 px-4 py-2 rounded text-black"
            value={retypePassword} onChange={(e) => setRetypePassword(e.target.value)}
            type="password" required
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-700 text-white py-2 mt-4 rounded hover:bg-blue-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Registering..." : "Register"}
        </button>

        <button
          type="button"
          onClick={handleGoogleSignUp}
          className="w-full flex items-center text-black justify-center mt-4 py-2 border rounded hover:bg-gray-100 transition"
        >
          <FcGoogle className="mr-2 text-2xl" /> Sign up with Google
        </button>

        <p className="mt-4 text-sm text-center text-gray-600">
          Existing Account?{" "}
          <Link href="/owner/login" className="text-blue-600 hover:underline">Login</Link>
        </p>
      </div>
    </form>
  );
}
