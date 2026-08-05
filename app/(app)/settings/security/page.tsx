"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { todayISO } from "@/lib/dates";

type Factor = {
  id: string;
  friendly_name?: string;
  factor_type: string;
  status: string;
};

export default function SecuritySettingsPage() {
  const [factors, setFactors] = useState<Factor[]>([]);
  const [enrolling, setEnrolling] = useState(false);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const supabase = createClient();
    const { data, error: listError } = await supabase.auth.mfa.listFactors();
    if (listError) {
      setError(listError.message);
      return;
    }
    setFactors([...(data?.totp ?? [])] as Factor[]);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function startEnroll() {
    setError(null);
    setMessage(null);
    setBusy(true);
    const supabase = createClient();
    const { data, error: enrollError } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Authenticator",
    });
    setBusy(false);
    if (enrollError) {
      setError(enrollError.message);
      return;
    }
    setFactorId(data.id);
    setQr(data.totp.qr_code);
    setSecret(data.totp.secret);
    setEnrolling(true);
  }

  async function confirmEnroll(e: FormEvent) {
    e.preventDefault();
    if (!factorId) return;
    setError(null);
    setBusy(true);
    const supabase = createClient();
    const { data: challenge, error: challengeError } =
      await supabase.auth.mfa.challenge({ factorId });
    if (challengeError) {
      setBusy(false);
      setError(challengeError.message);
      return;
    }
    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: code.trim(),
    });
    setBusy(false);
    if (verifyError) {
      setError(verifyError.message);
      return;
    }
    setEnrolling(false);
    setFactorId(null);
    setQr(null);
    setSecret(null);
    setCode("");
    setMessage("Authenticator enabled.");
    await refresh();
  }

  async function unenroll(id: string) {
    if (!confirm("Turn off this authenticator?")) return;
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const { error: unenrollError } = await supabase.auth.mfa.unenroll({
      factorId: id,
    });
    setBusy(false);
    if (unenrollError) {
      setError(unenrollError.message);
      return;
    }
    setMessage("Authenticator removed.");
    await refresh();
  }

  const verified = factors.filter((f) => f.status === "verified");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 px-1">
        <div>
          <h1 className="font-display text-[1.1rem] text-ink">Security</h1>
          <p className="mt-0.5 text-[0.75rem] text-muted">
            Two-factor authentication
          </p>
        </div>
        <Link href={`/day/${todayISO()}`} className="btn-ghost">
          Back
        </Link>
      </div>

      <div className="sheet p-4 sm:p-5">
        <p className="text-[0.875rem] text-muted">
          Use an authenticator app (Google Authenticator, Authy, etc.) for an
          extra code after sign-in.
        </p>

        {verified.length > 0 && (
          <ul className="mt-4 divide-y divide-line">
            {verified.map((factor) => (
              <li
                key={factor.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="text-[0.875rem] text-ink">
                    {factor.friendly_name || "Authenticator"}
                  </p>
                  <p className="text-[0.75rem] text-muted">Enabled</p>
                </div>
                <button
                  type="button"
                  className="btn-text"
                  disabled={busy}
                  onClick={() => unenroll(factor.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}

        {!enrolling && verified.length === 0 && (
          <button
            type="button"
            className="btn-primary mt-4"
            disabled={busy}
            onClick={startEnroll}
          >
            Set up authenticator
          </button>
        )}

        {!enrolling && verified.length > 0 && (
          <button
            type="button"
            className="btn-ghost mt-4"
            disabled={busy}
            onClick={startEnroll}
          >
            Add another authenticator
          </button>
        )}

        {enrolling && (
          <div className="mt-4 space-y-3">
            <p className="text-[0.8125rem] text-ink">
              Scan this QR code in your authenticator app, then enter the code.
            </p>
            {qr && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qr}
                alt="Authenticator QR code"
                className="mx-auto h-44 w-44 rounded-md bg-white p-2"
              />
            )}
            {secret && (
              <p className="break-all text-center text-[0.75rem] text-muted">
                Or enter secret: <span className="text-ink">{secret}</span>
              </p>
            )}
            <form onSubmit={confirmEnroll} className="space-y-2">
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="field"
                placeholder="6-digit code"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    setEnrolling(false);
                    setFactorId(null);
                    setQr(null);
                    setSecret(null);
                    setCode("");
                  }}
                >
                  Cancel
                </button>
                <button type="submit" disabled={busy} className="btn-primary">
                  Confirm
                </button>
              </div>
            </form>
          </div>
        )}

        {error && (
          <p className="mt-3 text-[0.8125rem] text-red-400" role="alert">
            {error}
          </p>
        )}
        {message && (
          <p className="mt-3 text-[0.8125rem] text-ink" role="status">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
