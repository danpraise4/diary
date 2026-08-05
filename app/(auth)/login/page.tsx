"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Mode = "password" | "otp";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<Mode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "auth" ? "Sign-in failed. Try again." : null,
  );
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function afterSession() {
    const supabase = createClient();
    const { data: aal } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (
      aal &&
      aal.currentLevel === "aal1" &&
      aal.nextLevel === "aal2"
    ) {
      router.push("/auth/mfa");
      router.refresh();
      return;
    }
    router.push("/");
    router.refresh();
  }

  async function onPasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    await afterSession();
  }

  async function sendOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);
    const supabase = createClient();
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setLoading(false);
    if (otpError) {
      setError(otpError.message);
      return;
    }
    setOtpSent(true);
    setMessage("Check your email for a 6-digit code.");
  }

  async function verifyOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: otp.trim(),
      type: "email",
    });
    setLoading(false);
    if (verifyError) {
      setError(verifyError.message);
      return;
    }
    await afterSession();
  }

  async function signInWithGoogle() {
    setError(null);
    setLoading(true);
    const supabase = createClient();
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (oauthError) {
      setLoading(false);
      setError(oauthError.message);
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-ink">Daylogue</h1>
      <p className="mt-2 text-muted">Your simple daily log.</p>

      <button
        type="button"
        onClick={signInWithGoogle}
        disabled={loading}
        className="btn-ghost mt-8 w-full"
      >
        Continue with Google
      </button>

      <div className="my-6 flex items-center gap-3 text-[0.75rem] text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <div className="mb-4 flex gap-3 text-[0.8125rem]">
        <button
          type="button"
          onClick={() => setMode("password")}
          className={mode === "password" ? "font-medium text-ink" : "text-muted"}
        >
          Password
          {mode === "password" && (
            <span className="mt-0.5 block h-[2px] rounded-full bg-accent" />
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("otp");
            setOtpSent(false);
            setOtp("");
            setMessage(null);
          }}
          className={mode === "otp" ? "font-medium text-ink" : "text-muted"}
        >
          Email code
          {mode === "otp" && (
            <span className="mt-0.5 block h-[2px] rounded-full bg-accent" />
          )}
        </button>
      </div>

      {mode === "password" ? (
        <form onSubmit={onPasswordSubmit} className="space-y-4">
          <label className="block space-y-2">
            <span className="text-sm text-muted">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
            />
          </label>
          <label className="block space-y-2">
            <span className="text-sm text-muted">Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="field"
            />
          </label>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      ) : !otpSent ? (
        <form onSubmit={sendOtp} className="space-y-4">
          <label className="block space-y-2">
            <span className="text-sm text-muted">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="field"
            />
          </label>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Sending…" : "Send code"}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="space-y-4">
          <label className="block space-y-2">
            <span className="text-sm text-muted">Code from email</span>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              className="field"
              placeholder="123456"
            />
          </label>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Verifying…" : "Verify code"}
          </button>
          <button
            type="button"
            className="btn-text w-full"
            onClick={() => {
              setOtpSent(false);
              setOtp("");
              setMessage(null);
            }}
          >
            Use a different email
          </button>
        </form>
      )}

      {error && (
        <p className="mt-4 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="mt-4 text-sm text-ink/80" role="status">
          {message}
        </p>
      )}

      <p className="mt-8 text-muted">
        New here?{" "}
        <Link href="/signup" className="text-ink underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="text-muted">Loading…</div>}>
      <LoginForm />
    </Suspense>
  );
}
