import { Suspense } from "react";
import VerifyEmailForm from "../../components/verifyEmail.js";
import { Loading } from "@/app/components/ui";

// useSearchParams() inside the form needs a Suspense boundary.
export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<Loading />}>
      <VerifyEmailForm />
    </Suspense>
  );
}
