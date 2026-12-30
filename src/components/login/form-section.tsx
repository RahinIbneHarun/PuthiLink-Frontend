
"use client";

<<<<<<< Updated upstream
import { useState } from "react";
=======
import { motion, type Variants } from "framer-motion";
import Link from "next/link";
>>>>>>> Stashed changes
import { useRouter } from "next/navigation";
import { motion, type Variants } from "framer-motion";

import {
  useLoginMutation,
  useLazyGetMeQuery,
} from "@/features/auth/authApi";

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

  const [login, { isLoading }] = useLoginMutation();
  const [getMe] = useLazyGetMeQuery();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState("");

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");

    try {
      // 1. Send email and password to the backend
      await login({ email, password }).unwrap();

      // 2. Get the authenticated user's information
      await getMe().unwrap();

      // 3. Navigate after successful authentication
      router.push("/feed");
    } catch (err) {
      console.error("Login failed:", err);
      setFormError("Invalid email or password. Please try again.");
    }
  };

  return (
    <motion.div variants={itemVariants} className="w-full">
      <div className="theme-terminal ml-auto w-full max-w-2xl rounded-[1.6rem] border border-border bg-card/90 shadow-[0_30px_80px_-30px_hsl(var(--primary)/0.45)] backdrop-blur">

        <div className="flex items-center border-b border-border px-4 py-3">
          <span className="text-sm text-muted-foreground">
            account-access
          </span>
        </div>

        <form onSubmit={handleLogin} className="space-y-4 p-6 sm:p-8">
          <div className="space-y-2">
            <label htmlFor="login-email" className="text-sm font-medium text-foreground">
              Email address
            </label>

            <input
              id="login-email"
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@university.edu"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="login-password" className="text-sm font-medium text-foreground">
              Password
            </label>

            <input
              id="login-password"
              type="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
          </div>

<<<<<<< Updated upstream
          {formError && (
            <p className="text-sm text-destructive" role="alert">{formError}</p>
=======
          <div className="text-right">
            <Link href="/forgot-password" className="text-sm text-primary hover:underline">
              Forgot password?
            </Link>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
>>>>>>> Stashed changes
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="theme-button-primary mt-2 flex w-full items-center justify-center px-6 py-3 font-medium transition-all disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? "Logging in..." : "Login"}
          </button>
        </form>
      </div>
    </motion.div>
  );
}
