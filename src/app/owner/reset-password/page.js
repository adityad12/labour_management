import { Suspense } from "react";
import ResetPasswordForm from "../../components/resetPassword.js";
import { Loading } from "@/app/components/ui";

// useSearchParams() inside the form needs a Suspense boundary.
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Loading />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
