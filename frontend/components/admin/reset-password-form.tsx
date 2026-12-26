"use client";

/** Choose a new password from a reset link. The backend checks the link and the rules. */
import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { resetPassword, type ResetPasswordState } from "@/app/actions/admin";
import { PASSWORD_MIN, type ResetPasswordField } from "@/lib/validation/admin";
import { authButton } from "./auth-card";
import { Alert } from "./ui";
import { Field, PasswordInput, fieldA11y } from "./form-fields";

const INITIAL: ResetPasswordState = { status: "idle" };

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPassword, INITIAL);
  const [errors, setErrors] = useState<Partial<Record<ResetPasswordField, string>>>({});
  const [prevState, setPrevState] = useState(state);
  const uid = useId();
  const id = (field: string) => `${uid}-${field}`;

  if (state !== prevState) {
    setPrevState(state);
    setErrors(state.fieldErrors ?? {});
  }
  const expired = state.status === "error" && state.message?.includes("request a new one");

  return (
    <form action={formAction} aria-busy={pending} className="flex flex-col gap-5">
      {state.status === "error" && state.message && !pending ? (
        <Alert tone="error">
          {state.message}{" "}
          {expired ? (
            <Link href="/admin/forgot-password" className="font-medium underline underline-offset-2">
              Request a new link
            </Link>
          ) : null}
        </Alert>
      ) : null}
      <input type="hidden" name="token" value={token} />
      <fieldset disabled={pending} className="flex flex-col gap-5">
        <legend className="sr-only">Choose a new password</legend>
        <Field
          id={id("newPassword")}
          label="New password"
          error={errors.newPassword}
          hint={`At least ${PASSWORD_MIN} characters, with a letter and a number.`}
        >
          <PasswordInput
            id={id("newPassword")}
            name="newPassword"
            autoComplete="new-password"
            {...fieldA11y(id("newPassword"), errors.newPassword, `At least ${PASSWORD_MIN}`)}
          />
        </Field>
        <Field id={id("confirmPassword")} label="Confirm new password" error={errors.confirmPassword}>
          <PasswordInput
            id={id("confirmPassword")}
            name="confirmPassword"
            autoComplete="new-password"
            {...fieldA11y(id("confirmPassword"), errors.confirmPassword)}
          />
        </Field>
      </fieldset>
      <button type="submit" disabled={pending} className={authButton}>
        {pending ? (
          <>
            <LoaderCircle className="size-4 animate-spin" aria-hidden /> Saving…
          </>
        ) : (
          "Set new password"
        )}
      </button>
    </form>
  );
}
