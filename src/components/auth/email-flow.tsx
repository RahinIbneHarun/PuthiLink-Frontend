"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, type FormEvent } from "react";
import {
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyEmailMutation,
} from "@/features/auth/authApi";

type Kind = "forgot" | "reset" | "verify";

function getErrorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "data" in error) {
    const data = error.data;
    if (typeof data === "string") return data;
    if (typeof data === "object" && data !== null && "message" in data) {
      if (typeof data.message === "string") return data.message;
      if (Array.isArray(data.message)) {
        const msgs = data.message.filter((m): m is string => typeof m === "string");
        if (msgs.length > 0) return msgs.join(". ");
      }
    }
  }
  return "Request failed. Please try again.";
}

function EmailFlowForm({ kind }: { kind: Kind }) {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const verified = useRef(false);
  const [requestReset] = useForgotPasswordMutation();
  const [resetPassword] = useResetPasswordMutation();
  const [verifyEmail] = useVerifyEmailMutation();

  async function submit(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result =
        kind === "forgot"
          ? await requestReset({ email }).unwrap()
          : kind === "reset"
            ? await resetPassword({ token, newPassword: password }).unwrap()
            : await verifyEmail({ token }).unwrap();

      setMessage(
        result.message ||
          (kind === "forgot"
            ? "If the account exists, a password reset email has been sent."
            : "Done. Check your email for the next step."),
      );
      if (kind === "reset") setPassword("");
    } catch (cause) {
      setError(getErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (kind === "verify" && token && !verified.current) {
      verified.current = true;
      void submit();
    }
    // Submit once when the verification token becomes available.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, token]);

  const title = kind === "forgot" ? "Reset your password" : kind === "reset" ? "Choose a new password" : "Verify your email";
  return (
    <main className="mx-auto flex min-h-screen max-w-lg items-center px-5 py-16">
      <section className="w-full rounded-2xl border border-border bg-card p-7 shadow-xl sm:p-9">
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {kind === "forgot" ? "Enter your account email and we’ll send you a reset link." : kind === "reset" ? "Use a new password with at least 8 characters." : "We’re checking your verification link."}
        </p>
        {kind === "verify" ? (
          !token ? <p className="mt-5 text-sm text-destructive">This verification link is missing its token.</p> : <p className="mt-5 text-sm text-muted-foreground">{busy ? "Verifying…" : message || error}</p>
        ) : (
          <form className="mt-6 space-y-4" onSubmit={submit}>
            {kind === "forgot" ? (
              <label className="block space-y-2 text-sm font-medium">Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3" /></label>
            ) : (
              <label className="block space-y-2 text-sm font-medium">New password<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3" /></label>
            )}
            {kind === "reset" && !token && (
              <p role="alert" className="text-sm text-destructive">
                This password reset link is missing its token.
              </p>
            )}
            {message && <p role="status" className="text-sm text-green-600">{message}</p>}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <button disabled={busy || (kind === "reset" && !token)} className="theme-button-primary w-full cursor-pointer px-5 py-3 disabled:cursor-not-allowed disabled:opacity-60">{busy ? "Sending…" : kind === "forgot" ? "Send reset link" : "Update password"}</button>
          </form>
        )}
        <Link href="/login" className="mt-6 inline-block text-sm text-primary hover:underline">Back to login</Link>
      </section>
    </main>
  );
}

export function EmailFlow({ kind }: { kind: Kind }) {
  return <Suspense><EmailFlowForm kind={kind} /></Suspense>;
}
