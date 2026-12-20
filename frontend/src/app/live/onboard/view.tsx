"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Logo } from "@/components/logo";
import { Button, Field, InlineError, inputStyles } from "@/components/ui";
import { api, errorText, type S } from "@/lib/live/api";
import { useLiveSession } from "@/lib/live/session";
import { cn } from "@/lib/utils";

type PickRole = "organizer" | "decorator" | "recycler" | "collector";
const roles: { role: PickRole; title: string; does: string; orgLabel: string }[] = [
  { role: "organizer", title: "Organizer", does: "Venue or event organiser. Register events and declare floral waste.", orgLabel: "Venue or organisation" },
  { role: "decorator", title: "Decorator", does: "Decorator or event planner. Same tools as an organizer.", orgLabel: "Studio or business name" },
  { role: "recycler", title: "Recycler", does: "Processing partner. Register your facility and confirm intake and processing.", orgLabel: "Facility or organisation" },
  { role: "collector", title: "Collector", does: "Logistics partner. Pick up waste and record collected weight.", orgLabel: "Transport business name" },
];

export function OnboardView() {
  const router = useRouter();
  const { status, refresh } = useLiveSession();
  const [role, setRole] = useState<PickRole>("organizer");
  const [name, setName] = useState("");
  const [org, setOrg] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "signed-out") router.replace("/live/signin");
    if (status === "ready") router.replace("/live/dashboard");
  }, [status, router]);

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body: S["OnboardRequest"] = { role, display_name: name.trim(), ...(org.trim() ? { org_name: org.trim() } : {}), ...(phone.trim() ? { phone: phone.trim() } : {}) };
      await api.post("/v1/me", body);
      await refresh();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  const current = roles.find((r) => r.role === role)!;

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-12">
      <div className="mb-8 inline-flex self-start">
        <Logo />
      </div>
      <h1 className="display text-3xl text-forest">Choose your role</h1>
      <p className="mt-2 text-sm text-pretty text-olive-2">You cannot change this later. The coordinator account is created by the BloomLoop team.</p>
      <form onSubmit={submit} className="mt-8 space-y-6">
        <fieldset>
          <legend className="sr-only">Role</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {roles.map((r) => (
              <label
                key={r.role}
                className={cn(
                  "cursor-pointer rounded-xl border-2 bg-white/80 p-4 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest",
                  role === r.role ? "border-forest bg-forest/5" : "border-forest/15 hover:border-forest/40",
                )}
              >
                <input type="radio" name="role" value={r.role} checked={role === r.role} onChange={() => setRole(r.role)} className="sr-only" />
                <span className="block font-bold text-forest">{r.title}</span>
                <span className="mt-1 block text-sm text-pretty text-olive-2">{r.does}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Your name" htmlFor="name">
          <input id="name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className={inputStyles} autoComplete="name" />
        </Field>
        <Field label={current.orgLabel} htmlFor="org">
          <input id="org" maxLength={160} value={org} onChange={(e) => setOrg(e.target.value)} className={inputStyles} autoComplete="organization" />
        </Field>
        <Field label="Phone (optional)" htmlFor="phone" hint="Only you and the coordinator see it.">
          <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputStyles} autoComplete="tel" aria-describedby="phone-hint" placeholder="+91 98000 00000" />
        </Field>
        <InlineError message={error} />
        <Button type="submit" disabled={busy || !name.trim()} className="w-full">
          {busy ? "Saving" : "Continue"}
        </Button>
      </form>
    </div>
  );
}
