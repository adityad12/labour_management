'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';

export default function OwnerLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLogin = async (e) => {
    e.preventDefault();

    const result = await signIn('credentials', {
      redirect: false,
      email,
      password,
    });

    if (result.error) {
      // If the error contains "not verified" flag
      if (result.error === 'EmailNotVerified') {
        toast.error('Please verify your email before logging in.');
      } else {
        setError('Invalid email or password');
      }
    } else {
      router.push('/dashboard');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-6 border border-black rounded shadow">
      <h1 className="text-2xl text-black font-bold mb-4">Owner Login</h1>
      {error && <p className="text-red-500 mb-2">{error}</p>}
      <form onSubmit={handleLogin} className="space-y-4">
        <input
          type="email"
          placeholder="Email"
          className="w-full border border-black text-black placeholder-black p-2 rounded"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete='email'
        />
        <input
          type="password"
          placeholder="Password"
          className="w-full border border-black text-black placeholder-black p-2 rounded"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700"
        >
          Login
        </button>
      </form>

      <p className="mt-4 text-sm text-center text-gray-600">
        New here?{' '}
        <Link href="/owner/register" className="text-blue-600 hover:underline">
          Register
        </Link>
      </p>

      <p className="mt-4 text-sm text-center text-gray-600">
        Forgot Password{' '}
        <Link href="/owner/forgot-password" className="text-blue-600 hover:underline">
          Click here
        </Link>
      </p>
    </div>
  );
}
