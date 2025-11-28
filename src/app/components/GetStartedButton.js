'use client';

import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useTranslation } from 'react-i18next';

export default function GetStartedButton({ textKey = "landing.get_started" }) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { t } = useTranslation();

  const handleClick = () => {
    if (status === 'loading') return;

    if (session) {
      router.push('/dashboard'); 
    } else {
      router.push('/owner/register'); 
    }
  };

  return (
    <button
      onClick={handleClick}
      className="bg-blue-700 text-white px-6 py-3 rounded-full text-lg hover:bg-blue-800"
    >
      {t(textKey)}
    </button>
  );
}
