"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Logo } from "@/components/logo";
import { Button, Field, InlineError, inputStyles } from "@/components/ui";
import { authMessage, confirmSignUp, resendCode, signIn, signUp } from "@/lib/live/auth";
import { useLiveSession } from "@/lib/live/session";

type Mode = "signin" | "signup" | "verify";

export function SignInView() {
  const router = useRouter();
  const { status, refresh, error: sessionError } = useLiveSession();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (status === "ready") router.replace("/live/dashboard");
    if (status === "needs-onboarding") router.replace("/live/onboard");
  }, [status, router]);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await fn();
    } catch (e) {
      const msg = authMessage(e);
      setError(msg);
      if ((e as { code?: string }).code === "UserNotConfirmedException") setMode("verify");
    } finally {
      setBusy(false);
    }
  }

  function submit(ev: FormEvent) {
    ev.preventDefault();
    if (mode === "signin") {
      void run(async () => {
        await signIn(email, password);
        await refresh();
      });
    } else if (mode === "signup") {
      void run(async () => {
        await signUp(email, password);
        setMode("verify");
        setInfo(`We sent a 6-digit code to ${email.trim()}. Enter it below.`);
      });
    } else {
      void run(async () => {
        await confirmSignUp(email, code);
        await signIn(email, password);
        await refresh();
      });
    }
  }

  const title = mode === "signin" ? "Sign in" : mode === "signup" ? "Create your account" : "Verify your email";

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-12">
      <Link href="/" className="mb-10 inline-flex self-start rounded-lg">
        <Logo />
      </Link>
      <h1 className="display text-3xl text-forest">{title}</h1>
      <p className="mt-2 text-sm text-pretty text-olive-2">
        {mode === "verify"
          ? "Enter the code from your email to finish creating the account."
          : "This is the live version. Your data is saved on the BloomLoop server and other roles can see what concerns them."}
      </p>

      <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
        <Field label="Email" htmlFor="email">
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputStyles} disabled={mode === "verify"} />
        </Field>
        {mode !== "verify" ? (
          <Field label="Password" htmlFor="password" hint={mode === "signup" ? "At least 10 characters with upper case, lower case, a number and a symbol." : undefined}>
            <input
              id="password"
              type="password"
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputStyles}
              aria-describedby={mode === "signup" ? "password-hint" : undefined}
            />
          </Field>
        ) : (
          <Field label="Verification code" htmlFor="code">
            <input id="code" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} className={inputStyles} />
          </Field>
        )}
        {info && <p className="text-sm text-forest">{info}</p>}
        <InlineError message={error ?? (status === "error" ? `Signed in, but the server could not be reached: ${sessionError ?? "unknown error"}` : null)} />
        <Button type="submit" disabled={busy || !email || (mode === "verify" ? !code : !password)} className="w-full">
          {busy ? "Please wait" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Verify and continue"}
        </Button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        {mode === "signin" && (
          <button type="button" className="font-semibold text-forest underline underline-offset-4" onClick={() => { setMode("signup"); setError(null); }}>
            New here? Create an account
          </button>
        )}
        {mode === "signup" && (
          <button type="button" className="font-semibold text-forest underline underline-offset-4" onClick={() => { setMode("signin"); setError(null); }}>
            Already have an account? Sign in
          </button>
        )}
        {mode === "verify" && (
          <button
            type="button"
            className="font-semibold text-forest underline underline-offset-4"
            onClick={() => void run(async () => { await resendCode(email); setInfo("A new code is on its way."); })}
          >
            Send the code again
          </button>
        )}
        <Link href="/login" className="text-olive-2 underline underline-offset-4">
          Back to demo
        </Link>
      </div>
    </div>
  );
}
