import type { Metadata } from "next";
import { AuthCard } from "@/components/admin/auth-card";
import { ForgotPasswordForm } from "@/components/admin/forgot-password-form";

export const metadata: Metadata = { title: "Forgot password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Forgot password" description="Enter your admin email and we'll send you a link to choose a new password.">
      <ForgotPasswordForm />
    </AuthCard>
  );
}
