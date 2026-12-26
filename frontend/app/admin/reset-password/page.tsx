import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/admin/auth-card";
import { ResetPasswordForm } from "@/components/admin/reset-password-form";
import { Alert } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default async function ResetPasswordPage({ searchParams }: PageProps<"/admin/reset-password">) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";
  return (
    <AuthCard title="Choose a new password" description="After saving, every signed-in device is signed out.">
      {value ? (
        <ResetPasswordForm token={value} />
      ) : (
        <Alert tone="error">
          This page needs the link from your reset email.{" "}
          <Link href="/admin/forgot-password" className="font-medium underline underline-offset-2">
            Request a reset link
          </Link>
        </Alert>
      )}
    </AuthCard>
  );
}
