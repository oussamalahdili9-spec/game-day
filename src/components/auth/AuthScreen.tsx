"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowLeft, Crown, Eye, EyeOff, MailCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/lib/auth";
import { FREE_LAUNCH, PRICING } from "@/lib/config";
import type { Billing, Plan } from "@/lib/types";
import { cn, isValidEmail, money } from "@/lib/utils";
import { AuthBrandPanel } from "./AuthBrandPanel";

type Mode = "login" | "signup";
type Errors = Partial<Record<"name" | "email" | "password", string>>;

function validate(mode: Mode, name: string, email: string, password: string): Errors {
  const errors: Errors = {};
  if (mode === "signup" && name.trim().length < 2) errors.name = "Please enter your name.";
  if (!email.trim()) errors.email = "Please enter your email address.";
  else if (!isValidEmail(email)) errors.email = "That email address doesn't look right.";
  if (!password) errors.password = "Please enter your password.";
  else if (mode === "signup" && password.length < 8) errors.password = "Use at least 8 characters.";
  return errors;
}

function Field({
  id,
  label,
  error,
  aside,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="font-display font-extrabold text-ink">
          {label}
        </label>
        {aside}
      </div>
      {children}
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            id={`${id}-error`}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="text-sm font-semibold text-coral-600"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const inputClass = (invalid: boolean) =>
  cn(
    "h-12 w-full rounded-xl border-2 bg-white px-4 text-base text-ink placeholder:text-slate-400 transition focus:outline-none focus:ring-4",
    invalid ? "border-coral-400 focus:ring-coral-100" : "border-slate-200 focus:border-brand-500 focus:ring-brand-100",
  );

export function AuthScreen({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const { user, login, signup, loginWithGoogle, continueAsGuest } = useAuth();
  const uid = useId();

  const plan: Plan = params.get("plan") === "pro" ? "pro" : "free";
  const billing: Billing = params.get("billing") === "monthly" ? "monthly" : "yearly";
  const next = params.get("next") || "/dashboard";
  const query = params.toString() ? `?${params.toString()}` : "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"form" | "google" | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);

  const isSignup = mode === "signup";
  const recheck = (n = name, e = email, p = password) => {
    if (submitted) setErrors(validate(mode, n, e, p));
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setSubmitted(true);
    setFormError(null);
    const found = validate(mode, name, email, password);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`${uid}-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setBusy("form");
    try {
      if (isSignup) await signup(name, email, password, plan);
      else await login(email, password);
      router.push(next);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(null);
    }
  };

  const onGoogle = async () => {
    setBusy("google");
    await loginWithGoogle(plan);
    router.push(next);
  };

  const onGuest = () => {
    continueAsGuest();
    router.push("/dashboard");
  };

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 font-display font-bold text-ink-soft hover:bg-slate-100 hover:text-ink"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Home
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          {user && (
            <p className="mb-5 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-ink-soft ring-1 ring-slate-200">
              You&apos;re signed in as <strong className="text-ink">{user.email}</strong>.{" "}
              <Link href="/dashboard" className="font-bold text-brand-700 underline underline-offset-2">
                Go to your dashboard
              </Link>
            </p>
          )}

          <div className="relative grid grid-cols-2 rounded-2xl bg-slate-100 p-1.5" role="tablist" aria-label="Log in or create an account">
            {(["login", "signup"] as Mode[]).map((m) => (
              <Link
                key={m}
                href={`/${m}${query}`}
                role="tab"
                aria-selected={mode === m}
                className={cn(
                  "relative grid h-11 place-items-center rounded-xl font-display font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300",
                  mode === m ? "text-ink" : "text-ink-soft hover:text-ink",
                )}
              >
                {mode === m && <motion.span layoutId="auth-tab" className="absolute inset-0 rounded-xl bg-white shadow-card" />}
                <span className="relative">{m === "login" ? "Log In" : "Create Account"}</span>
              </Link>
            ))}
          </div>

          {plan === "pro" && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3 ring-1 ring-brand-200"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-600 text-white">
                <Crown className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display font-black text-ink">Pro plan selected</p>
                <p className="text-sm text-ink-soft">
                  {FREE_LAUNCH
                    ? "Free during our launch. No payment needed."
                    : `${billing === "yearly" ? `${money(PRICING.proYearly, PRICING.currency)} per year` : `${money(PRICING.proMonthly, PRICING.currency)} per month`}. Demo checkout, no payment taken.`}
                </p>
              </div>
              <Link href="/#pricing" className="text-sm font-bold text-brand-700 underline underline-offset-2">
                Change
              </Link>
            </motion.div>
          )}

          <h1 className="mt-8 text-4xl font-black tracking-tight text-ink">
            {isSignup ? (plan === "pro" ? "Create your Pro account" : "Create your free account") : "Welcome back"}
          </h1>
          <p className="mt-2 text-ink-soft">
            {isSignup ? "Start building question sets your class will want to play." : "Log in to your question sets and games."}
          </p>

          <Button variant="secondary" size="lg" className="mt-7 w-full" onClick={onGoogle} loading={busy === "google"} disabled={busy !== null}>
            {busy !== "google" && (
              <span className="grid size-6 place-items-center rounded-full border-2 border-slate-300 font-display text-sm font-black text-ink" aria-hidden="true">
                G
              </span>
            )}
            Continue with Google
          </Button>

          <div className="my-6 flex items-center gap-3 text-sm font-semibold text-ink-soft">
            <span className="h-px flex-1 bg-slate-200" />
            or use your email
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
            {isSignup && (
              <Field id={`${uid}-name`} label="Your name" error={errors.name}>
                <input
                  id={`${uid}-name`}
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    recheck(e.target.value);
                  }}
                  placeholder="e.g. Nguyen Thi Lan"
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? `${uid}-name-error` : undefined}
                  className={inputClass(!!errors.name)}
                />
              </Field>
            )}
            <Field id={`${uid}-email`} label="Email" error={errors.email}>
              <input
                id={`${uid}-email`}
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  recheck(name, e.target.value);
                }}
                placeholder="you@school.edu"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? `${uid}-email-error` : undefined}
                className={inputClass(!!errors.email)}
              />
            </Field>
            <Field
              id={`${uid}-password`}
              label="Password"
              error={errors.password}
              aside={
                isSignup ? (
                  <span className="text-sm text-ink-soft">At least 8 characters</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setForgotOpen(true)}
                    className="text-sm font-bold text-brand-700 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
                  >
                    Forgot Password?
                  </button>
                )
              }
            >
              <div className="relative">
                <input
                  id={`${uid}-password`}
                  type={showPassword ? "text" : "password"}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    recheck(name, email, e.target.value);
                  }}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? `${uid}-password-error` : undefined}
                  className={cn(inputClass(!!errors.password), "pr-14")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-1.5 top-1.5 grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-slate-100 hover:text-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-300"
                >
                  {showPassword ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
                </button>
              </div>
            </Field>

            {formError && (
              <p role="alert" className="flex items-center gap-2 rounded-xl bg-coral-50 px-4 py-3 text-sm font-semibold text-coral-700">
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" /> {formError}
              </p>
            )}

            <Button type="submit" size="lg" className="mt-2 w-full" loading={busy === "form"} disabled={busy !== null}>
              {isSignup ? (plan === "pro" ? "Create account and start Pro" : "Create free account") : "Log In"}
            </Button>
          </form>

          <Button variant="ghost" size="md" className="mt-3 w-full" onClick={onGuest} disabled={busy !== null}>
            <UserRound className="size-5" aria-hidden="true" /> Continue as Guest (Demo)
          </Button>

          <p className="mt-6 text-center text-ink-soft">
            {isSignup ? "Already have an account? " : "New here? "}
            <Link href={`/${isSignup ? "login" : "signup"}${query}`} className="font-bold text-brand-700 underline-offset-2 hover:underline">
              {isSignup ? "Log in" : "Create an account"}
            </Link>
          </p>
        </div>
      </main>

      <AuthBrandPanel />
      <ForgotPasswordModal open={forgotOpen} onClose={() => setForgotOpen(false)} initialEmail={email} />
    </div>
  );
}

function ForgotPasswordModal({ open, onClose, initialEmail }: { open: boolean; onClose: () => void; initialEmail: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setEmail(initialEmail);
  }, [open, initialEmail]);

  const close = () => {
    onClose();
    setTimeout(() => {
      setSent(false);
      setError(null);
    }, 200);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    setBusy(true);
    await new Promise((r) => setTimeout(r, 700));
    setBusy(false);
    setSent(true);
  };

  return (
    <Modal open={open} onClose={close} title={sent ? "Check your inbox" : "Reset your password"} size="sm">
      {sent ? (
        <div className="flex flex-col items-start gap-4">
          <span className="grid size-14 place-items-center rounded-2xl bg-emerald-100 text-emerald-700">
            <MailCheck className="size-7" aria-hidden="true" />
          </span>
          <p className="text-ink-soft">
            If an account exists for <strong className="text-ink">{email}</strong>, a reset link is on its way. In this
            demo build no email is actually sent.
          </p>
          <Button onClick={close} data-autofocus className="w-full">
            Back to log in
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <p className="text-ink-soft">Enter the email you signed up with and we&apos;ll send you a link to choose a new password.</p>
          <label htmlFor="reset-email" className="sr-only">
            Email
          </label>
          <input
            id="reset-email"
            data-autofocus
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            placeholder="you@school.edu"
            aria-invalid={!!error}
            aria-describedby={error ? "reset-email-error" : undefined}
            className={inputClass(!!error)}
          />
          {error && (
            <p id="reset-email-error" className="-mt-2 text-sm font-semibold text-coral-600">
              {error}
            </p>
          )}
          <Button type="submit" loading={busy} className="w-full">
            Send reset link
          </Button>
        </form>
      )}
    </Modal>
  );
}
