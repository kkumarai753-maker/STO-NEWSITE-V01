"use client";

/** Ask for a password reset link. The answer is the same whether or not the email is an admin's. */
import { useActionState, useId } from "react";
import { LoaderCircle } from "lucide-react";
import { requestPasswordReset, type ForgotPasswordState } from "@/app/actions/admin";
import { authButton } from "./auth-card";
import { Alert } from "./ui";
import { Field } from "./form-fields";

const INITIAL: ForgotPasswordState = { status: "idle" };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, INITIAL);
  const emailId = `${useId()}-email`;

  if (state.status === "sent") {
    return (
      <Alert tone="success">
        If <strong>{state.email}</strong> belongs to an admin, a reset link is on its way. Check your inbox (and spam).
        The link works once and expires in 30 minutes.
      </Alert>
    );
  }

  return (
    <form action={formAction} aria-busy={pending} className="flex flex-col gap-5">
      {state.status === "error" && state.message && !pending ? <Alert tone="error">{state.message}</Alert> : null}
      <Field id={emailId} label="Admin email">
        <input
          id={emailId}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          required
          placeholder="you@company.com"
          defaultValue={state.email ?? ""}
          className="field-control"
        />
      </Field>
      <button type="submit" disabled={pending} className={authButton}>
        {pending ? (
          <>
            <LoaderCircle className="size-4 animate-spin" aria-hidden /> Sending…
          </>
        ) : (
          "Email me a reset link"
        )}
      </button>
    </form>
  );
}
