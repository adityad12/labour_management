import { Suspense } from "react";
import VerifyEmailForm from "../../components/verifyEmail.js";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <VerifyEmailForm />
    </Suspense>
  );
}
