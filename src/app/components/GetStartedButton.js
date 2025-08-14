'use client';

import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';

export default function GetStartedButton() {
  const router = useRouter();
  const { data: session, status } = useSession();

  const handleClick = () => {
    if (status === 'loading') return; // avoid routing before knowing session state

    if (session) {
      router.push('/dashboard'); // already logged in
    } else {
      router.push('/owner/register'); // not logged in
    }
  };

  return (
    <button
      onClick={handleClick}
      className="bg-blue-700 text-white px-6 py-3 rounded-full text-lg hover:bg-blue-800"
    >
      Get Started Today
    </button>
  );
}
  