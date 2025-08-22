import { Suspense } from "react";
import ResetPasswordForm from "../../components/resetPassword.js";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<p className="text-black">Loading...</p>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
