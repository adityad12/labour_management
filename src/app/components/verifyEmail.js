"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { CheckCircleIcon, ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import AuthCard from "@/app/components/AuthCard";
import { Button, Spinner } from "@/app/components/ui";

export default function VerifyEmailForm() {
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [expired, setExpired] = useState(false);
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);
  const router = useRouter();
  const token = useSearchParams().get("token");

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        toast.error("Invalid verification link");
        setLoading(false);
        return;
      }
      try {
        const res = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          setVerified(true);
          toast.success("Email verified successfully!");
          setTimeout(() => router.push("/owner/login"), 3000);
        } else if (data.message?.includes("expired")) {
          setExpired(true);
          setEmail(data.email);
          toast.error(data.message);
        } else {
          toast.error(data.message || "Verification failed");
        }
      } catch (err) {
        console.error(err);
        toast.error("Server error");
      } finally {
        setLoading(false);
      }
    };
    verifyEmail();
  }, [token, router]);

  const handleResend = async () => {
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok && data.success) toast.success("New verification link sent to your email!");
      else toast.error(data.message || "Failed to resend verification email");
    } catch (err) {
      console.error(err);
      toast.error("Server error");
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthCard title="Email verification">
      <div className="flex flex-col items-center py-4 text-center">
        {loading ? (
          <>
            <Spinner className="h-10 w-10" />
            <p className="mt-4 text-ink">Verifying your email...</p>
          </>
        ) : verified ? (
          <>
            <CheckCircleIcon className="h-10 w-10 text-good" aria-hidden />
            <p className="mt-3 font-medium text-good">Your email has been verified! Redirecting to login...</p>
          </>
        ) : (
          <>
            <ExclamationTriangleIcon className="h-10 w-10 text-bad" aria-hidden />
            <p className="mt-3 font-semibold text-bad">
              {expired
                ? "Verification link expired. Please request a new link."
                : "Verification failed. Please try again or contact support. Or check for the latest emails."}
            </p>
            {expired && (
              <Button className="mt-5" onClick={handleResend} loading={resending}>
                Resend Verification Email
              </Button>
            )}
          </>
        )}
      </div>
    </AuthCard>
  );
}
