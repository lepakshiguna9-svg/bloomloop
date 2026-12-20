"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import type { Role } from "@/lib/domain";
import { roleLabel } from "@/lib/format";
import { setRole } from "@/lib/store";
import { Logo } from "@/components/logo";

const options: { role: Role; does: string }[] = [
  { role: "admin", does: "See every step. Run the optimizer and the what-if simulator. Best place to start." },
  { role: "organizer", does: "Register events, see forecasts, declare actual waste and follow it." },
  { role: "recycler", does: "Accept or reject recovery requests, confirm intake and processing." },
  { role: "collector", does: "Schedule pickups and record collected weight." },
];

export function LoginView() {
  const router = useRouter();

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-4 py-12">
      <Link href="/" className="mb-10 inline-flex self-start rounded-lg">
        <Logo />
      </Link>
      <h1 className="text-2xl font-semibold text-balance">Choose a demo role</h1>
      <p className="mt-2 text-sm text-pretty text-stone-600">
        No account needed. Demo data stays in this browser and is synthetic. You can switch roles at any time from the
        sidebar. For the real app with shared data, use <Link href="/live/signin" className="font-semibold text-forest underline underline-offset-4">Try live</Link>.
      </p>

      <ul className="mt-8 space-y-2">
        {options.map((o) => (
          <li key={o.role}>
            <button
              type="button"
              onClick={() => {
                setRole(o.role);
                router.push("/dashboard");
              }}
              className="flex w-full items-center justify-between gap-4 rounded-xl border border-stone-200 bg-white px-4 py-4 text-left hover:border-forest hover:bg-forest/5"
            >
              <span>
                <span className="block font-medium">{roleLabel[o.role]}</span>
                <span className="mt-0.5 block text-sm text-pretty text-stone-600">{o.does}</span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-stone-500" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
