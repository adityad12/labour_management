"use client";

import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import { Button } from "@/app/components/ui";

// Logged in -> dashboard. Logged out -> registration.
export default function GetStartedButton({ textKey = "landing.get_started" }) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const { t } = useTranslation();

  return (
    <Button
      size="lg"
      onClick={() => {
        if (status === "loading") return;
        router.push(session ? "/dashboard" : "/owner/register");
      }}
    >
      {t(textKey)} →
    </Button>
  );
}
