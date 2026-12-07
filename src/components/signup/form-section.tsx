"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, type Variants } from "framer-motion";

import { useRegisterMutation, useLazyGetMeQuery } from "@/features/auth/authApi";

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 24 },
  },
};

export function FormSection() {
  const router = useRouter();

  const [register, { isLoading }] = useRegisterMutation();
  const [getMe] = useLazyGetMeQuery();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState("");

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");

    if (password.length < 8) {
      setFormError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setFormError("Passwords don't match.");
      return;
    }

    try {
      // Backend stores names as first_name / last_name (users table).
      const [firstName = "", ...rest] = fullName.trim().split(/\s+/);
      await register({ firstName, lastName: rest.join(" "), email, password }).unwrap();
    } catch {
      setFormError("Couldn't create the account. Please try again.");
      return;
    }

    // Prime the auth cache so /feed knows who signed in (same as login).
    // Best-effort: the account exists even if this call fails.
    try {
      await getMe().unwrap();
    } catch {
      /* the feed will fetch it lazily on first use */
    }

    router.push("/feed");
  };

  return (
    <motion.div variants={itemVariants} className="w-full">
      <div className="theme-terminal ml-auto w-full max-w-2xl rounded-[1.6rem] border border-border bg-card/90 shadow-[0_30px_80px_-30px_hsl(var(--primary)/0.45)] backdrop-blur">
        <div className="flex items-center border-b border-border px-4 py-3">
          <span className="text-sm text-muted-foreground">account-setup</span>
        </div>

        <form onSubmit={handleRegister} className="space-y-4 p-6 sm:p-8">
          <div className="space-y-2">
            <label htmlFor="signup-name" className="text-sm font-medium text-foreground">
              Full name
            </label>
            <input
              id="signup-name"
              type="text"
              name="fullName"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Alex Morgan"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="signup-email" className="text-sm font-medium text-foreground">
              Email address
            </label>
            <input
              id="signup-email"
              type="email"
              name="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@university.edu"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="signup-password" className="text-sm font-medium text-foreground">
              Password
            </label>
            <input
              id="signup-password"
              type="password"
              name="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <p className="text-xs text-muted-foreground">
              At least 8 characters required
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="signup-confirm" className="text-sm font-medium text-foreground">
              Confirm password
            </label>
            <input
              id="signup-confirm"
              type="password"
              name="confirmPassword"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {formError && (
            <p className="text-sm text-red-500" role="alert">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="theme-button-primary mt-2 w-full px-6 py-3 font-medium transition-all disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Creating account..." : "Create account"}
          </button>
        </form>
      </div>
    </motion.div>
  );
}
