"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { toast } from "react-hot-toast";

export const dynamic = "force-dynamic";

export default function VerifyEmailPage() {
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [expired, setExpired] = useState(false);
  const [email, setEmail] = useState("");
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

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
          setTimeout(() => router.push("/owner/login"), 3000); // redirect after 3s
        } else if (data.message?.includes("expired")) {
          setExpired(true);
          setEmail(data.email); // API should return email of expired token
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
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success("New verification link sent to your email!");
      } else {
        toast.error(data.message || "Failed to resend verification email");
      }
    } catch (err) {
      console.error(err);
      toast.error("Server error");
    }
  };

  return (
    <div className="max-w-md mx-auto mt-20 p-8 border border-gray-300 rounded-lg shadow-md bg-white text-center">
      {loading ? (
        <p className="text-black">Verifying your email...</p>
      ) : verified ? (
        <p className="text-green-600 font-medium">
          Your email has been verified! Redirecting to login...
        </p>
      ) : expired ? (
        <>
          <p className="text-red-600 font-medium">
            Verification link expired. Please request a new link.
          </p>
          <button
            onClick={handleResend}
            className="mt-4 bg-blue-600 text-white py-2 px-4 rounded hover:bg-blue-700"
          >
            Resend Verification Email
          </button>
        </>
      ) : (
        <p className="text-red-600 font-medium">
          Verification failed. Please try again or contact support.Or check for latest Emails
        </p>
      )}
    </div>
  );
}
