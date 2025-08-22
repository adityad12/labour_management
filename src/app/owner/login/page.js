'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { FcGoogle } from 'react-icons/fc';

export default function OwnerLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);

    const result = await signIn('credentials', {
      redirect: false,
      email,
      password,
    });

    setLoading(false)

    if (result.error) {
      if (result.error === 'EmailNotVerified') {
        toast.error('Please verify your email before logging in.');
      } else {
        setError('Invalid email or password');
      }
    } else {
      router.push('/dashboard');
    }
  };

  const handleGoogleLogin = async () => {
    // Redirect to Google OAuth, then back to dashboard
    await signIn('google', { callbackUrl: '/dashboard' });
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
          disabled={loading}
          className="w-full bg-blue-600 text-white py-2 rounded transition
             hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>

      {/* Google Login Button */}
      <button
        onClick={handleGoogleLogin}
        className="w-full mt-4 flex text-black items-center justify-center border border-gray-400 rounded py-2 hover:bg-gray-100 transition"
      >
        <FcGoogle className="mr-2 text-2xl" />
        Continue with Google
      </button>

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
